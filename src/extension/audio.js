export function createAudioClient({ Platform, Spicetify, Core, playlists, cacheGet, cachePut, say }) {
  let tokenRefreshPromise = null;
  async function token(refresh = false) {
    if (refresh || !Platform.Session?.accessToken) {
      if (!tokenRefreshPromise) {
        tokenRefreshPromise = Spicetify.CosmosAsync.get("sp://auth/v2/token").then((res) => {
          if (res?.accessToken) Platform.Session.accessToken = res.accessToken;
          return Platform.Session?.accessToken || "";
        }).finally(() => {
          tokenRefreshPromise = null;
        });
      }
      return tokenRefreshPromise;
    }
    return Platform.Session.accessToken;
  }
  function parseRetryAfterMs(hdr) {
    if (!hdr) return 0;
    const sec = Number(hdr);
    if (Number.isFinite(sec) && sec >= 0) return sec * 1e3;
    const ts = Date.parse(hdr);
    if (Number.isFinite(ts)) return Math.max(0, ts - Date.now());
    return 0;
  }
  function validatedAudio(data, id) {
    if (!data || typeof data !== "object" || Array.isArray(data) || data.error || data.id && data.id !== id || data.uri && data.uri !== "spotify:track:" + id) return null;
    const result = {};
    for (const field of ["energy", "danceability", "valence", "acousticness", "instrumentalness", "speechiness", "liveness"]) {
      const v = data[field];
      if (Number.isFinite(v) && v >= 0 && v <= 1) result[field] = v;
    }
    if (Number.isFinite(data.tempo) && data.tempo > 0) result.tempo = data.tempo;
    if (Number.isFinite(data.loudness)) result.loudness = data.loudness;
    if (Number.isInteger(data.time_signature) && data.time_signature > 0) result.time_signature = data.time_signature;
    if (Core.camelot(data.key, data.mode)) {
      result.key = data.key;
      result.mode = data.mode;
    }
    if (!Object.keys(result).length) return null;
    if (Number.isFinite(data.duration_ms) && data.duration_ms > 0) result.duration_ms = data.duration_ms;
    return result;
  }
  function abortError(msg = "Cancelled") {
    const e = Error(msg);
    e.name = "AbortError";
    return e;
  }
  const isAbortError = (e) => e?.name === "AbortError";
  function checkAborted(signal) {
    if (signal?.aborted) throw abortError();
  }
  function sleep(ms, signal) {
    if (!signal) return new Promise((r) => setTimeout(r, ms));
    if (signal.aborted) return Promise.reject(abortError());
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        clearTimeout(t);
        reject(abortError());
      };
      const t = setTimeout(() => {
        signal.removeEventListener?.("abort", onAbort);
        resolve(void 0);
      }, ms);
      signal.addEventListener?.("abort", onAbort, { once: true });
    });
  }
  function buildFetchSignal(signal, timeoutMs) {
    const timeoutSig = globalThis.AbortSignal?.timeout?.(timeoutMs);
    if (signal && timeoutSig && typeof globalThis.AbortSignal?.any === "function") {
      return globalThis.AbortSignal.any([signal, timeoutSig]);
    }
    return signal || timeoutSig;
  }
  let rateLimitUntil = 0;
  async function audioFeatures(ids, progress, signal) {
    checkAborted(signal);
    const uniqueIds = [...new Set((ids || []).filter(Boolean))];
    const out =  Object.create(null);
    try {
      const cached = await cacheGet(uniqueIds);
      for (const id of uniqueIds) {
        const valid = validatedAudio(cached[id], id);
        if (valid) out[id] = valid;
      }
    } catch {
    }
    checkAborted(signal);
    const toFetch = uniqueIds.filter((id) => !out[id]);
    let done = uniqueIds.length - toFetch.length;
    progress?.(done, uniqueIds.length);
    const fresh =  Object.create(null);
    let failed = 0;
    const unavailable =  new Set();
    const one = async (id, maxAttempts = 4) => {
      let forceRefresh = false;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        checkAborted(signal);
        while (rateLimitUntil > Date.now()) {
          const cool = rateLimitUntil - Date.now();
          if (cool > 3e4) return false;
          await sleep(cool, signal);
        }
        try {
          const tok = await token(forceRefresh);
          forceRefresh = false;
          checkAborted(signal);
          if (rateLimitUntil > Date.now()) continue;
          const res = await fetch(`https://spclient.wg.spotify.com/audio-attributes/v1/audio-features/${id}`, {
            headers: { Authorization: `Bearer ${tok}` },
            signal: buildFetchSignal(signal, 12e3)
          });
          if (res.status === 401) {
            forceRefresh = true;
            continue;
          }
          if (res.status === 429) {
            const retryMs = parseRetryAfterMs(res.headers?.get?.("Retry-After"));
            const jitter = Math.floor(Math.random() * 250);
            const waitMs = Math.max(retryMs, 600 * Math.pow(2, attempt) + jitter);
            rateLimitUntil = Math.max(rateLimitUntil, Date.now() + waitMs);
            if (waitMs > 3e4) return false;
            continue;
          }
          if (res.ok) {
            const data = validatedAudio(await res.json(), id);
            if (data) {
              out[id] = data;
              fresh[id] = data;
              return true;
            }
            unavailable.add(id);
            return false;
          }
          if (res.status >= 400 && res.status < 500 && res.status !== 408) {
            unavailable.add(id);
            return false;
          }
        } catch (e) {
          if (signal?.aborted || isAbortError(e)) throw abortError();
        }
        if (attempt < maxAttempts - 1) {
          await sleep(400 * Math.pow(2, attempt) + Math.floor(Math.random() * 150), signal);
        }
      }
      return false;
    };
    try {
      const failedIds = [];
      let nextIdx = 0;
      const workers = Array.from({ length: Math.min(16, toFetch.length) }, async () => {
        while (nextIdx < toFetch.length) {
          checkAborted(signal);
          const id = toFetch[nextIdx++];
          if (!await one(id, 3)) {
            if (unavailable.has(id)) failed++;
            else failedIds.push(id);
          }
          if (!signal?.aborted) progress?.(++done, uniqueIds.length);
        }
      });
      await Promise.all(workers);
      if (failedIds.length > 0 && failedIds.length <= 25) {
        await sleep(1500, signal);
        for (const id of failedIds) {
          checkAborted(signal);
          if (!await one(id, 2)) failed++;
        }
      } else {
        failed += failedIds.length;
      }
    } finally {
      if (Object.keys(fresh).length) {
        try {
          await cachePut(fresh);
        } catch {
        }
      }
    }
    return { features: out, failed, total: uniqueIds.length };
  }
  const supported = (it) => it?.type === "track" && /^spotify:track:[a-zA-Z0-9]+$/.test(it.uri);
  function parseYear(it) {
    const iso = it.release?.isoString || it.album?.releaseDate?.isoString;
    if (!iso) return null;
    const y = Number(iso.slice(0, 4));
    return Number.isFinite(y) && y > 1900 && y < 2100 ? y : null;
  }
  function parseMixable(it) {
    const m = it.mixability ?? it.playlistAudioAttributes?.mixability ?? it.audioAttributes?.mixability;
    if (m == null) return null;
    if (typeof m === "boolean") return m;
    if (typeof m === "object") {
      if (typeof m.isMixable === "boolean") return m.isMixable;
      if (typeof m.mixable === "boolean") return m.mixable;
    }
    return null;
  }
  function parseVocalActivity(it) {
    if (!it || typeof it !== "object") return null;
    const src = it.vocalActivity != null || it.vocal_activity != null ? it : it.playlistAudioAttributes || it.audioAttributes || it;
    const v = src.vocalActivity ?? src.vocal_activity;
    if (v == null) return null;
    const finite = (x) => typeof x === "number" && Number.isFinite(x) ? x : null;
    if (typeof v === "number") return finite(v);
    if (typeof v === "object") {
      return finite(v.ratio) ?? finite(v.score) ?? finite(v.activity);
    }
    return null;
  }
  function parseCuepoints(it, durationMs = null) {
    const c = it?.cuepoints || it?.cuePoints || it?.playlistAudioAttributes?.cuepoints || it?.audioAttributes?.cuepoints;
    if (!c || typeof c !== "object") return { cueFadeIn: null, cueFadeOut: null };
    const rawIn = c.best_fade_in ?? c.bestFadeIn ?? c.fadeIn ?? c.fade_in;
    const rawOut = c.best_fade_out ?? c.bestFadeOut ?? c.fadeOut ?? c.fade_out;
    const validRaw = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
    const vIn = validRaw(rawIn), vOut = validRaw(rawOut);
    if (vIn == null && vOut == null) return { cueFadeIn: null, cueFadeOut: null };
    const durSec = typeof durationMs === "number" && Number.isFinite(durationMs) && durationMs > 0 ? durationMs / 1e3 : null;
    const maxRaw = Math.max(vIn ?? 0, vOut ?? 0);
    const isMs = durSec != null ? maxRaw > durSec * 1.1 : maxRaw > 1e3;
    const norm = (v) => {
      if (v == null) return null;
      const s = isMs ? v / 1e3 : v;
      if (durSec != null && s > durSec * 1.05) return null;
      return s;
    };
    const cueFadeIn = norm(vIn);
    const cueFadeOut = norm(vOut);
    if (cueFadeIn != null && cueFadeOut != null && cueFadeIn >= cueFadeOut) {
      return { cueFadeIn: null, cueFadeOut: null };
    }
    return { cueFadeIn, cueFadeOut };
  }
  function parseBpmV2(it) {
    const raw = it.bpm ?? it.playlistAudioAttributes?.bpm ?? it.audioAttributes?.bpm;
    return typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? raw : null;
  }
  function parseCamelotV2(it) {
    return Core.parseCamelot(
      it.key?.camelotKey ?? it.playlistAudioAttributes?.key?.camelotKey ?? it.audioAttributes?.key?.camelotKey ?? it.camelotKey
    );
  }
  async function loadTracks(uri, progress, signal) {
    checkAborted(signal);
    let contents;
    try {
      contents = await Platform.PlaylistAPI.getContents(uri, { offset: 0, limit: 1e4, filter: "", ...playlists.audioOptions });
    } catch {
      contents = await Platform.PlaylistAPI.getContents(uri, { offset: 0, limit: 1e4, filter: "", trackExtensions: [222] });
    }
    checkAborted(signal);
    if (!Array.isArray(contents.items) || contents.items.length !== contents.totalLength)
      throw Error("could not load the entire playlist");
    return describe(contents.items.filter(supported), progress, signal);
  }
  async function describe(items, progress, signal, opts = {}) {
    checkAborted(signal);
    const ids = [...new Set(items.map((it) => it.uri.split(":")[2]))];
    const v2Keys = ids.map((id) => "v2:" + id);
    let f = Object.create(null);
    let failed = 0;
    let total = ids.length;
    let v2Cached = {};
    if (opts.skipAudioFetch) {
      const [rawAudio, v2Res] = await Promise.all([
        cacheGet(ids).catch(() => ({})),
        cacheGet(v2Keys).catch(() => ({}))
      ]);
      v2Cached = v2Res || {};
      for (const id of ids) {
        const valid = validatedAudio(rawAudio?.[id], id);
        if (valid) f[id] = valid;
      }
      progress?.(ids.length, ids.length);
    } else {
      const [afRes, v2Res] = await Promise.all([
        audioFeatures(ids, progress, signal),
        cacheGet(v2Keys).catch(() => ({}))
      ]);
      f = afRes.features;
      failed = afRes.failed;
      total = afRes.total;
      v2Cached = v2Res || {};
      if (total >= 5 && failed / total > 0.3) {
        say(`warning: audio features unavailable for ${failed}/${total} tracks (using available metadata)`);
      }
    }
    checkAborted(signal);
    const v2Fresh = {};
    const described = items.map((it) => {
      const tid = it.uri.split(":")[2];
      const a = f[tid] || {};
      const prevV2 = v2Cached["v2:" + tid] || {};
      const rawDurationMs = it.duration?.milliseconds ?? a.duration_ms ?? null;
      const durationMs = rawDurationMs ?? prevV2.durationMs ?? null;
      const rawYear = parseYear(it);
      const rawCamV2 = parseCamelotV2(it);
      const rawBpmV2 = parseBpmV2(it);
      const rawCues = parseCuepoints(it, durationMs);
      const rawVocal = parseVocalActivity(it);
      const rawMixable = parseMixable(it);
      if (rawCamV2 || rawBpmV2 != null || rawCues.cueFadeIn != null || rawCues.cueFadeOut != null || rawVocal != null || rawMixable != null || rawYear != null || rawDurationMs != null) {
        const merged = {
          camelotKey: rawCamV2 ? Core.camStr(rawCamV2) : prevV2.camelotKey ?? null,
          bpm: rawBpmV2 ?? prevV2.bpm ?? null,
          cueFadeIn: rawCues.cueFadeIn ?? prevV2.cueFadeIn ?? null,
          cueFadeOut: rawCues.cueFadeOut ?? prevV2.cueFadeOut ?? null,
          vocalActivity: rawVocal ?? prevV2.vocalActivity ?? null,
          mixable: rawMixable ?? prevV2.mixable ?? null,
          year: rawYear ?? prevV2.year ?? null,
          durationMs: rawDurationMs ?? prevV2.durationMs ?? null
        };
        v2Fresh["v2:" + tid] = merged;
        v2Cached["v2:" + tid] = merged;
      }
      const effV2 = v2Cached["v2:" + tid] || {};
      const camV2 = rawCamV2 || Core.parseCamelot(effV2.camelotKey);
      const camV1 = camV2 ? null : Core.camelot(a.key, a.mode);
      return {
        uri: it.uri,
        uid: it.uid,
        title: it.name || "",
        artists: (it.artists || []).map((x) => x.name),
        artistIds: (it.artists || []).map((x) => x.uri || x.id || x.name).filter(Boolean),
        album: it.album?.uri || it.album?.name || "",
        albumName: it.album?.name || "",
        isrc: it.isrc || it.external_ids?.isrc || null,
        albumTrackCount: it.album?.totalTracks ?? it.album?.total_tracks,
        albumType: String(it.album?.albumType || it.album?.type || "").toLowerCase(),
        albumImage: it.album?.images?.[0]?.url || it.images?.[0]?.url || "",
        releaseDate: it.release?.isoString || it.album?.releaseDate?.isoString || null,
        addedAt: it.addedAt || null,
        addedBy: it.addedBy?.displayName || it.addedBy?.username || it.addedBy?.uri || null,
        unavailable: [it.isPlayable, it.is_playable, it.playability?.playable].includes(false),
        explicit: it.isExplicit ?? it.explicit ?? null,
        popularity: Number.isFinite(it.popularity) ? it.popularity : null,
        playcount: it.playcount != null && it.playcount !== "" && Number.isFinite(Number(it.playcount)) ? Number(it.playcount) : null,
        durationMs,
        year: rawYear ?? effV2.year ?? null,
        cam: camV2 || camV1,
        keySource: camV2 ? "v2" : camV1 ? "v1" : null,
        bpm: rawBpmV2 ?? effV2.bpm ?? a.tempo ?? null,
        energy: a.energy ?? null,
        danceability: a.danceability ?? null,
        valence: a.valence ?? null,
        acousticness: a.acousticness ?? null,
        instrumentalness: a.instrumentalness ?? null,
        speechiness: a.speechiness ?? null,
        loudness: a.loudness ?? null,
        liveness: a.liveness ?? null,
        timeSignature: a.time_signature ?? null,
        mixable: rawMixable ?? effV2.mixable ?? null,
        vocalActivity: rawVocal ?? effV2.vocalActivity ?? null,
        cueFadeIn: rawCues.cueFadeIn ?? effV2.cueFadeIn ?? null,
        cueFadeOut: rawCues.cueFadeOut ?? effV2.cueFadeOut ?? null
      };
    });
    if (Object.keys(v2Fresh).length) {
      try {
        await cachePut(v2Fresh);
      } catch {
      }
    }
    return described;
  }
  function rgbToHsl(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
      else if (max === gn) h = ((bn - rn) / d + 2) / 6;
      else h = ((rn - gn) / d + 4) / 6;
    }
    const hex = "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
    return { h, s, l, hex };
  }
  function extractImageColor(url) {
    if (!url || typeof Image === "undefined" || typeof document === "undefined") return Promise.resolve(null);
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      const timer = setTimeout(() => resolve(null), 4e3);
      img.onload = () => {
        clearTimeout(timer);
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 16;
          canvas.height = 16;
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0, 16, 16);
          const data = ctx.getImageData(0, 0, 16, 16).data;
          let rSum = 0, gSum = 0, bSum = 0, wSum = 0;
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
            if (a < 128) continue;
            const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
            const w = 0.25 + sat * 1.5;
            rSum += r * w;
            gSum += g * w;
            bSum += b * w;
            wSum += w;
          }
          resolve(wSum > 0 ? rgbToHsl(rSum / wSum, gSum / wSum, bSum / wSum) : null);
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      img.src = url;
    });
  }
  async function fetchWebApiJson(url, signal) {
    checkAborted(signal);
    if (typeof Spicetify.CosmosAsync?.get === "function") {
      try {
        const res = await Promise.race([
          Spicetify.CosmosAsync.get(url),
          new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 1e4))
        ]);
        if (res && typeof res === "object" && !res.error) return res;
      } catch (e) {
        if (signal?.aborted || isAbortError(e)) throw abortError();
      }
    }
    for (let attempt = 0; attempt < 2; attempt++) {
      checkAborted(signal);
      const tok = await token(attempt > 0);
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${tok}` },
        signal: buildFetchSignal(signal, 1e4)
      });
      if (res.status === 401 && attempt === 0) continue;
      if (res.ok) return res.json();
      return null;
    }
    return null;
  }
  async function enrichTrackStats(tracks, opts = {}, progress, signal, onPartial) {
    checkAborted(signal);
    const {
      needPlaycount = false,
      needPopularity = false,
      needMonthlyListeners = false,
      needAlbumColor = false,
      needReleaseDate = false,
      needTrueReleaseDate = false,
      needFollowed = false,
      needLiked = false,
      needAudio = false
    } = opts;
    const fresh = Object.create(null);
    const tids = [...new Set(tracks.map((t) => t.uri?.split(":")[2]).filter(Boolean))];
    let progDone = 0;
    let progTotal = 0;
    const addProgTotal = (n) => {
      if (n > 0) {
        progTotal += n;
        if (!signal?.aborted) progress?.(progDone, progTotal);
      }
    };
    const bumpProg = (n = 1) => {
      if (n > 0) {
        progDone += n;
        if (!signal?.aborted) progress?.(Math.min(progDone, progTotal), Math.max(progTotal, progDone));
      }
    };
    const tasks = [];
    if ((needLiked || needFollowed) && typeof Platform.LibraryAPI?.contains === "function") {
      tasks.push((async () => {
        const uris = [...new Set(tracks.flatMap((t) => [
          ...(needLiked ? [t.uri] : []),
          ...(needFollowed ? (t.artistIds || []).filter((id) => id.startsWith("spotify:artist:")) : [])
        ]))];
        const batches = [];
        for (let i = 0; i < uris.length; i += 50) batches.push(uris.slice(i, i + 50));
        addProgTotal(batches.length);
        const likedMap = new Map();
        let bIdx = 0;
        const workers = Array.from({ length: Math.min(8, batches.length) }, async () => {
          while (bIdx < batches.length) {
            checkAborted(signal);
            const batch = batches[bIdx++];
            try {
              const flags = await Platform.LibraryAPI.contains(...batch);
              if (Array.isArray(flags)) batch.forEach((u, idx) => { if (typeof flags[idx] === "boolean") likedMap.set(u, flags[idx]); });
            } catch (e) {
              if (signal?.aborted || isAbortError(e)) throw abortError();
            }
            bumpProg(1);
          }
        });
        await Promise.all(workers);
        for (const t of tracks) {
          if (needFollowed) t.followed = (t.artistIds || []).map((id) => likedMap.get(id));
          if (likedMap.has(t.uri)) t.isLiked = likedMap.get(t.uri);
        }
        if (!signal?.aborted) onPartial?.("liked");
      })());
    }
    if (needPopularity || needReleaseDate || needTrueReleaseDate) {
      tasks.push((async () => {
        const metaKeys = tids.map((id) => "trm:" + id);
        const cached = await cacheGet(metaKeys).catch(() => ({}));
        const applyMeta = () => {
          for (const t of tracks) {
            const rec = cached["trm:" + t.uri?.split(":")[2]];
            if (!rec) continue;
            if (rec.popularity != null && t.popularity == null) t.popularity = rec.popularity;
            if (rec.releaseDate && !t.releaseDate) {
              t.releaseDate = rec.releaseDate;
              const y = Number(String(rec.releaseDate).slice(0, 4));
              if (!t.year && Number.isFinite(y) && y > 1900 && y < 2100) t.year = y;
            }
            t.isrc ??= rec.isrc;
            t.albumTrackCount ??= rec.albumTrackCount;
            if (rec.albumType) t.albumType = rec.albumType;
            if (rec.albumName && !t.albumName) t.albumName = rec.albumName;
          }
        };
        const missing = tids.filter((id) => !cached["trm:" + id]);
        if (missing.length < tids.length) {
          applyMeta();
          if (!signal?.aborted) onPartial?.("meta");
        }
        const batches = [];
        for (let i = 0; i < missing.length; i += 50) batches.push(missing.slice(i, i + 50));
        addProgTotal(missing.length);
        let bIdx = 0;
        const workers = Array.from({ length: Math.min(6, batches.length) }, async () => {
          while (bIdx < batches.length) {
            checkAborted(signal);
            const batch = batches[bIdx++];
            try {
              const json = await fetchWebApiJson(`https://api.spotify.com/v1/tracks?ids=${batch.join(",")}`, signal);
              for (const item of json?.tracks || []) {
                if (!item?.id) continue;
                const rec = {
                  popularity: Number.isFinite(item.popularity) ? item.popularity : null,
                  releaseDate: item.album?.release_date || null,
                  isrc: item.external_ids?.isrc,
                  albumTrackCount: item.album?.total_tracks,
                  albumType: String(item.album?.album_type || "").toLowerCase(),
                  albumName: item.album?.name || ""
                };
                cached["trm:" + item.id] = rec;
                fresh["trm:" + item.id] = rec;
              }
            } catch (e) {
              if (signal?.aborted || isAbortError(e)) throw abortError();
            }
            bumpProg(batch.length);
          }
        });
        await Promise.all(workers);
        applyMeta();
        if (needTrueReleaseDate) {
          const earliest = new Map();
          const normKey = (t) => `${String(t.title || "").toLowerCase().replace(/\s*[(\[].*$/, "").replace(/\s+[-–—]\s+.*$/, "").trim()}|${String(t.artists?.[0] || "").toLowerCase().trim()}`;
          for (const t of tracks) {
            const k = normKey(t);
            const raw = t.releaseDate || (t.year ? `${t.year}-01-01` : null);
            if (!raw) continue;
            const ms = Date.parse(raw);
            if (!Number.isFinite(ms)) continue;
            const prev = earliest.get(k);
            if (!prev || ms < prev.ms) earliest.set(k, { ms, raw, year: Number(String(raw).slice(0, 4)) });
          }
          for (const t of tracks) {
            const best = earliest.get(normKey(t));
            if (best) {
              t.trueReleaseDate = best.raw;
              t.trueReleaseYear = best.year;
            }
          }
        }
        if (!signal?.aborted) onPartial?.("meta");
      })());
    }
    if (needPlaycount && Spicetify.GraphQL?.Request) {
      tasks.push((async () => {
        const parsePc = (v) => v != null && v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : null;
        const pcKeys = tids.map((id) => "pc:" + id);
        const cached = await cacheGet(pcKeys).catch(() => ({}));
        const applyPc = () => {
          for (const t of tracks) {
            const val = cached["pc:" + t.uri?.split(":")[2]];
            if (Number.isFinite(val)) t.playcount = val;
          }
        };
        const missingSet = new Set(tids.filter((id) => !Number.isFinite(cached["pc:" + id])));
        if (missingSet.size < tids.length) {
          applyPc();
          if (!signal?.aborted) onPartial?.("playcount");
        }
        addProgTotal(missingSet.size);
        const defs = Spicetify.GraphQL.Definitions || {};
        let newlyFound = 0;
        if (missingSet.size && defs.getAlbum) {
          const albumUris = [...new Set(
            tracks
              .filter((t) => missingSet.has(t.uri?.split(":")[2]) && /^spotify:album:[a-zA-Z0-9]+$/.test(t.album || ""))
              .map((t) => t.album)
          )];
          let aIdx = 0;
          const aWorkers = Array.from({ length: Math.min(16, albumUris.length) }, async () => {
            while (aIdx < albumUris.length) {
              checkAborted(signal);
              const albumUri = albumUris[aIdx++];
              try {
                const res = await Promise.race([
                  Spicetify.GraphQL.Request(defs.getAlbum, { uri: albumUri, locale: "", offset: 0, limit: 300 }),
                  new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 6e3))
                ]);
                const items = res?.data?.albumUnion?.tracksV2?.items || res?.data?.albumUnion?.tracks?.items || [];
                let hit = 0;
                for (const entry of items) {
                  const tr = entry?.track || entry;
                  const id = tr?.uri?.split(":")[2];
                  const raw = parsePc(tr?.playcount);
                  if (id && raw != null) {
                    cached["pc:" + id] = raw;
                    fresh["pc:" + id] = raw;
                    if (missingSet.delete(id)) hit++;
                  }
                }
                if (hit > 0) {
                  bumpProg(hit);
                  newlyFound += hit;
                  if (newlyFound >= 25) {
                    newlyFound = 0;
                    applyPc();
                    if (!signal?.aborted) onPartial?.("playcount");
                  }
                }
              } catch (e) {
                if (signal?.aborted || isAbortError(e)) throw abortError();
              }
            }
          });
          await Promise.all(aWorkers);
          applyPc();
          if (!signal?.aborted) onPartial?.("playcount");
        }
        const stillMissing = [...missingSet];
        if (stillMissing.length && defs.getTrack) {
          let idx = 0;
          const workers = Array.from({ length: Math.min(16, stillMissing.length) }, async () => {
            while (idx < stillMissing.length) {
              checkAborted(signal);
              const id = stillMissing[idx++];
              try {
                const res = await Promise.race([
                  Spicetify.GraphQL.Request(defs.getTrack, { uri: "spotify:track:" + id }),
                  new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 5e3))
                ]);
                const raw = parsePc(res?.data?.trackUnion?.playcount);
                if (raw != null) {
                  cached["pc:" + id] = raw;
                  fresh["pc:" + id] = raw;
                }
              } catch (e) {
                if (signal?.aborted || isAbortError(e)) throw abortError();
              }
              bumpProg(1);
            }
          });
          await Promise.all(workers);
        } else if (stillMissing.length) {
          bumpProg(stillMissing.length);
        }
        applyPc();
        if (!signal?.aborted) onPartial?.("playcount");
      })());
    }
    if (needAudio) {
      tasks.push((async () => {
        const missingAudioIds = [...new Set(tracks.filter((t) => t.energy == null || t.bpm == null).map((t) => t.uri?.split(":")[2]).filter(Boolean))];
        if (!missingAudioIds.length) return;
        addProgTotal(missingAudioIds.length);
        let lastDone = 0;
        const { features: f } = await audioFeatures(missingAudioIds, (d) => {
          const delta = d - lastDone;
          if (delta > 0) {
            lastDone = d;
            bumpProg(delta);
          }
        }, signal);
        for (const t of tracks) {
          const a = f[t.uri?.split(":")[2]];
          if (!a) continue;
          if (t.bpm == null && a.tempo != null) t.bpm = a.tempo;
          if (!t.cam) {
            const c = Core.camelot(a.key, a.mode);
            if (c) {
              t.cam = c;
              t.keySource = "v1";
            }
          }
          t.energy ??= a.energy ?? null;
          t.danceability ??= a.danceability ?? null;
          t.valence ??= a.valence ?? null;
          t.acousticness ??= a.acousticness ?? null;
          t.instrumentalness ??= a.instrumentalness ?? null;
          t.speechiness ??= a.speechiness ?? null;
          t.loudness ??= a.loudness ?? null;
          t.liveness ??= a.liveness ?? null;
          t.timeSignature ??= a.time_signature ?? null;
        }
        if (!signal?.aborted) onPartial?.("audio");
      })());
    }
    if (needMonthlyListeners) {
      tasks.push((async () => {
        const aids = [...new Set(tracks.map((t) => {
          const first = t.artistIds?.[0] || "";
          return /^spotify:artist:[a-zA-Z0-9]+$/.test(first) ? first.split(":")[2] : /^[a-zA-Z0-9]{22}$/.test(first) ? first : null;
        }).filter(Boolean))];
        const mlKeys = aids.map((id) => "ml:" + id);
        const cached = await cacheGet(mlKeys).catch(() => ({}));
        const missing = aids.filter((id) => !Number.isFinite(cached["ml:" + id]));
        addProgTotal(missing.length);
        if (missing.length && Spicetify.GraphQL?.Request && Spicetify.GraphQL?.Definitions?.queryArtistOverview) {
          let idx = 0;
          const workers = Array.from({ length: Math.min(14, missing.length) }, async () => {
            while (idx < missing.length) {
              checkAborted(signal);
              const id = missing[idx++];
              try {
                const res = await Promise.race([
                  Spicetify.GraphQL.Request(Spicetify.GraphQL.Definitions.queryArtistOverview, { uri: "spotify:artist:" + id, locale: "", includePrerelease: false }),
                  new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 5e3))
                ]);
                const raw = Number(res?.data?.artistUnion?.stats?.monthlyListeners);
                if (Number.isFinite(raw) && raw >= 0) {
                  cached["ml:" + id] = raw;
                  fresh["ml:" + id] = raw;
                }
              } catch (e) {
                if (signal?.aborted || isAbortError(e)) throw abortError();
              }
              bumpProg(1);
            }
          });
          await Promise.all(workers);
        }
        for (const t of tracks) {
          const first = t.artistIds?.[0] || "";
          const aid = /^spotify:artist:[a-zA-Z0-9]+$/.test(first) ? first.split(":")[2] : /^[a-zA-Z0-9]{22}$/.test(first) ? first : null;
          if (aid && Number.isFinite(cached["ml:" + aid])) t.monthlyListeners = cached["ml:" + aid];
        }
        if (!signal?.aborted) onPartial?.("monthlyListeners");
      })());
    }
    if (needAlbumColor) {
      tasks.push((async () => {
        const urls = [...new Set(tracks.map((t) => t.albumImage).filter(Boolean))];
        const colKeys = urls.map((u) => "col:" + u);
        const cached = await cacheGet(colKeys).catch(() => ({}));
        const missing = urls.filter((u) => !cached["col:" + u]);
        addProgTotal(missing.length);
        let idx = 0;
        const workers = Array.from({ length: Math.min(16, missing.length) }, async () => {
          while (idx < missing.length) {
            checkAborted(signal);
            const url = missing[idx++];
            const col = await extractImageColor(url);
            if (col) {
              cached["col:" + url] = col;
              fresh["col:" + url] = col;
            }
            bumpProg(1);
          }
        });
        await Promise.all(workers);
        for (const t of tracks) {
          if (t.albumImage && cached["col:" + t.albumImage]) t.albumColor = cached["col:" + t.albumImage];
        }
        if (!signal?.aborted) onPartial?.("albumColor");
      })());
    }
    try {
      await Promise.all(tasks);
    } finally {
      if (Object.keys(fresh).length) {
        cachePut(fresh).catch(() => {});
      }
    }
    return tracks;
  }
  return {
    token,
    abortError,
    isAbortError,
    checkAborted,
    sleep,
    audioFeatures,
    supported,
    loadTracks,
    describe,
    enrichTrackStats
  };
}
