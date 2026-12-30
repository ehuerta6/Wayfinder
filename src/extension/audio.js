// Spotify token refresh, audio-features fetching with AbortSignal, and v2 metadata parsers.
export function createAudioClient({ Platform, Spicetify, Core, playlists, cacheGet, cachePut, say }) {
  let tokenRefreshPromise = null;
  async function token(refresh = false) {
    if (refresh || !Platform.Session?.accessToken) {
      if (!tokenRefreshPromise) {
        tokenRefreshPromise = Spicetify.CosmosAsync.get("sp://auth/v2/token")
          .then((res) => {
            if (res?.accessToken) Platform.Session.accessToken = res.accessToken;
            return Platform.Session?.accessToken || "";
          })
          .finally(() => { tokenRefreshPromise = null; });
      }
      return tokenRefreshPromise;
    }
    return Platform.Session.accessToken;
  }

  function parseRetryAfterMs(hdr) {
    if (!hdr) return 0;
    const sec = Number(hdr);
    if (Number.isFinite(sec) && sec >= 0) return sec * 1000;
    const ts = Date.parse(hdr);
    if (Number.isFinite(ts)) return Math.max(0, ts - Date.now());
    return 0;
  }

  // Validate old cache entries as well as network responses. Some clients
  // return HTTP 200 with an empty object or an error envelope.
  function validatedAudio(data, id) {
    if (!data || typeof data !== "object" || Array.isArray(data) || data.error ||
        (data.id && data.id !== id) || (data.uri && data.uri !== "spotify:track:" + id)) return null;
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
      const onAbort = () => { clearTimeout(t); reject(abortError()); };
      const t = setTimeout(() => { signal.removeEventListener?.("abort", onAbort); resolve(undefined); }, ms);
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

  // Full audio features per track from Spotify's internal endpoint with caching, concurrency cap, and 429 backoff.
  let rateLimitUntil = 0;
  async function audioFeatures(ids, progress, signal) {
    checkAborted(signal);
    const uniqueIds = [...new Set((ids || []).filter(Boolean))];
    const out = Object.create(null);
    try {
      const cached = await cacheGet(uniqueIds);
      for (const id of uniqueIds) {
        const valid = validatedAudio(cached[id], id);
        if (valid) out[id] = valid;
      }
    } catch { /* fetch without cache */ }
    checkAborted(signal);
    const toFetch = uniqueIds.filter((id) => !out[id]);
    let done = uniqueIds.length - toFetch.length;
    progress?.(done, uniqueIds.length);
    const fresh = Object.create(null);
    let failed = 0;
    const unavailable = new Set();

    const one = async (id, maxAttempts = 4) => {
      let forceRefresh = false;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        checkAborted(signal);
        while (rateLimitUntil > Date.now()) {
          const cool = rateLimitUntil - Date.now();
          if (cool > 30000) return false;
          await sleep(cool, signal);
        }
        try {
          const tok = await token(forceRefresh);
          forceRefresh = false;
          checkAborted(signal);
          if (rateLimitUntil > Date.now()) continue;
          const res = await fetch(`https://spclient.wg.spotify.com/audio-attributes/v1/audio-features/${id}`, {
            headers: { Authorization: `Bearer ${tok}` },
            signal: buildFetchSignal(signal, 12000),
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
            if (waitMs > 30000) return false;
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
          /* network hiccup: retry */
        }
        if (attempt < maxAttempts - 1) {
          await sleep(400 * Math.pow(2, attempt) + Math.floor(Math.random() * 150), signal);
        }
      }
      return false;
    };

    try {
      // 4-worker concurrent queue avoids 429 bursts while keeping spclient fast
      const failedIds = [];
      let nextIdx = 0;
      const workers = Array.from({ length: Math.min(4, toFetch.length) }, async () => {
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

      // Retry only transient failures, never empty responses or permanent client errors.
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
        try { await cachePut(fresh); } catch { /* ignore storage quota errors */ }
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
    const src = it.vocalActivity != null || it.vocal_activity != null
      ? it
      : (it.playlistAudioAttributes || it.audioAttributes || it);
    const v = src.vocalActivity ?? src.vocal_activity;
    if (v == null) return null;
    const finite = (x) => (typeof x === "number" && Number.isFinite(x) ? x : null);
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
    const validRaw = (v) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);
    const vIn = validRaw(rawIn), vOut = validRaw(rawOut);
    if (vIn == null && vOut == null) return { cueFadeIn: null, cueFadeOut: null };

    const durSec = typeof durationMs === "number" && Number.isFinite(durationMs) && durationMs > 0 ? durationMs / 1000 : null;
    const maxRaw = Math.max(vIn ?? 0, vOut ?? 0);
    const isMs = durSec != null ? maxRaw > durSec * 1.1 : maxRaw > 1000;
    const norm = (v) => {
      if (v == null) return null;
      const s = isMs ? v / 1000 : v;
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
      contents = await Platform.PlaylistAPI.getContents(uri, { offset: 0, limit: 10000, filter: "", ...playlists.audioOptions });
    } catch {
      contents = await Platform.PlaylistAPI.getContents(uri, { offset: 0, limit: 10000, filter: "", trackExtensions: [222] });
    }
    checkAborted(signal);
    if (!Array.isArray(contents.items) || contents.items.length !== contents.totalLength)
      throw Error("could not load the entire playlist");
    return describe(contents.items.filter(supported), progress, signal);
  }

  async function describe(items, progress, signal) {
    checkAborted(signal);
    const ids = [...new Set(items.map((it) => it.uri.split(":")[2]))];
    const { features: f, failed, total } = await audioFeatures(ids, progress, signal);
    checkAborted(signal);
    if (total >= 5 && failed / total > 0.3) {
      say(`warning: audio features unavailable for ${failed}/${total} tracks (using available metadata)`);
    }
    const v2Keys = ids.map((id) => "v2:" + id);
    let v2Cached = {};
    try { v2Cached = await cacheGet(v2Keys); } catch { v2Cached = {}; }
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

      if (rawCamV2 || rawBpmV2 != null || rawCues.cueFadeIn != null || rawCues.cueFadeOut != null ||
          rawVocal != null || rawMixable != null || rawYear != null || rawDurationMs != null) {
        const merged = {
          camelotKey: rawCamV2 ? Core.camStr(rawCamV2) : prevV2.camelotKey ?? null,
          bpm: rawBpmV2 ?? prevV2.bpm ?? null,
          cueFadeIn: rawCues.cueFadeIn ?? prevV2.cueFadeIn ?? null,
          cueFadeOut: rawCues.cueFadeOut ?? prevV2.cueFadeOut ?? null,
          vocalActivity: rawVocal ?? prevV2.vocalActivity ?? null,
          mixable: rawMixable ?? prevV2.mixable ?? null,
          year: rawYear ?? prevV2.year ?? null,
          durationMs: rawDurationMs ?? prevV2.durationMs ?? null,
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
        cueFadeOut: rawCues.cueFadeOut ?? effV2.cueFadeOut ?? null,
      };
    });
    if (Object.keys(v2Fresh).length) {
      try { await cachePut(v2Fresh); } catch { /* ignore storage quota errors */ }
    }
    return described;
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
  };
}
