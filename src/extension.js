// Wayfinder for Spicetify: "Wayfinder" in a playlist's context menu.
// Reads key, BPM, Mix extensions and full audio features from Spotify, caches them locally,
// orders tracks like a DJ set and either creates a copy or moves existing entries after confirmation.
(async function Wayfinder() {
  while (!window.Spicetify?.Platform?.PlaylistAPI || !Spicetify.ContextMenu || !Spicetify.showNotification || !Spicetify.URI) {
    await new Promise((r) => setTimeout(r, 300));
  }
  const { Platform, URI } = Spicetify;
  const Core = WayfinderCore;
  const playlists = WayfinderPlaylist;
  const say = (msg, isError = false) => Spicetify.showNotification(`Wayfinder: ${msg}`, isError);
  const log = (...a) => console.log("[Wayfinder]", ...a);

  // --- Local Audio-Features & Credits Cache (IndexedDB with in-memory fallback) ---
  const memCache = new Map();
  const creditsMem = new Map();
  const CREDITS_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  let dbPromise = null;

  function openCacheDB() {
    if (dbPromise) return dbPromise;
    if (typeof indexedDB === "undefined") return Promise.resolve(null);
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open("dj-mix-audio-cache", 2);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("features")) db.createObjectStore("features");
          if (!db.objectStoreNames.contains("credits")) db.createObjectStore("credits");
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = req.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return dbPromise;
  }

  async function cacheGet(ids) {
    const found = Object.create(null);
    const missing = [];
    for (const id of ids) {
      if (memCache.has(id)) found[id] = memCache.get(id);
      else missing.push(id);
    }
    if (!missing.length) return found;
    const db = await openCacheDB();
    if (!db) return found;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction("features", "readonly");
        const store = tx.objectStore("features");
        let left = missing.length;
        for (const id of missing) {
          const req = store.get(id);
          req.onsuccess = () => {
            if (req.result) { found[id] = req.result; memCache.set(id, req.result); }
            if (--left === 0) resolve();
          };
          req.onerror = () => { if (--left === 0) resolve(); };
        }
      } catch {
        resolve();
      }
    });
    return found;
  }

  async function cachePut(entries) {
    const keys = Object.keys(entries);
    if (!keys.length) return;
    for (const k of keys) memCache.set(k, entries[k]);
    const db = await openCacheDB();
    if (!db) return;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction("features", "readwrite");
        const store = tx.objectStore("features");
        for (const k of keys) store.put(entries[k], k);
        tx.oncomplete = () => resolve();
        tx.onerror = tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  const creditsCache = {
    async get(id) {
      if (!id) return null;
      if (creditsMem.has(id)) {
        const rec = creditsMem.get(id);
        if (rec && Date.now() - rec.ts <= CREDITS_TTL_MS) return rec.credits;
        creditsMem.delete(id);
      }
      const db = await openCacheDB();
      if (!db || !db.objectStoreNames?.contains?.("credits")) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction("credits", "readonly");
          const req = tx.objectStore("credits").get(id);
          req.onsuccess = () => {
            const rec = req.result;
            if (!rec || !Array.isArray(rec.credits) || !Number.isFinite(rec.ts)) { resolve(null); return; }
            if (Date.now() - rec.ts > CREDITS_TTL_MS) {
              try { db.transaction("credits", "readwrite").objectStore("credits").delete(id); } catch { /* ignore */ }
              resolve(null);
              return;
            }
            creditsMem.set(id, rec);
            resolve(rec.credits);
          };
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    },
    async put(id, credits) {
      if (!id || !Array.isArray(credits)) return;
      const rec = { ts: Date.now(), credits };
      creditsMem.set(id, rec);
      const db = await openCacheDB();
      if (!db || !db.objectStoreNames?.contains?.("credits")) return;
      await new Promise((resolve) => {
        try {
          const tx = db.transaction("credits", "readwrite");
          tx.objectStore("credits").put(rec, id);
          tx.oncomplete = () => resolve();
          tx.onerror = tx.onabort = () => resolve();
        } catch {
          resolve();
        }
      });
    },
  };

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
      const t = setTimeout(() => { signal.removeEventListener?.("abort", onAbort); resolve(); }, ms);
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

  function matchesCopy(items, uris) {
    return items.length === uris.length && items.every((item, i) => item.uri === uris[i]);
  }

  async function createPlaylist(sources, name, uris) {
    if (!uris.length) throw Error("No tracks to copy");
    const uri = await Platform.RootlistAPI.createPlaylist(name, { before: "start" });
    if (!uri || !URI.isPlaylistV1OrV2(uri) || sources.some(source => source.split(":").pop() === uri.split(":").pop()))
      throw Error("could not verify the new playlist");
    await new Promise((r) => setTimeout(r, 800));
    try {
      for (let i = 0; i < uris.length; i += 100) {
        await Platform.PlaylistAPI.add(uri, uris.slice(i, i + 100), { after: "end" });
        if (i + 100 < uris.length) await new Promise((r) => setTimeout(r, 200));
      }
    } catch (e) {
      throw Error(`copy created but may be incomplete. ${e.message}`);
    }
    for (const delay of [250, 500, 900, 1400, 2000]) {
      await new Promise(resolve => setTimeout(resolve, delay));
      try {
        if (matchesCopy((await playlists.read(uri)).items, uris)) return uri;
      } catch (error) { log("Waiting for copy", error.message); }
    }
    throw Error("Copy created, but Spotify did not confirm every track in order. Check Custom order.");
  }

  function validateOrder(tracks, order) {
    if (!Array.isArray(order) || order.length !== tracks.length || new Set(order).size !== tracks.length ||
        order.some((i) => !Number.isInteger(i) || i < 0 || i >= tracks.length))
      throw Error("could not order every track");
  }

  const mixSnapshots = new Map();
  const trackDigest = (t) => ({
    uri: t.uri, bpm: t.bpm, cam: Core.camStr(t.cam), ks: t.keySource,
    e: t.energy, d: t.danceability, v: t.valence, ac: t.acousticness,
    in: t.instrumentalness, sp: t.speechiness, ld: t.loudness,
    yr: t.year, dur: t.durationMs, cIn: t.cueFadeIn, cOut: t.cueFadeOut,
    voc: t.vocalActivity, mix: t.mixable,
  });

  async function mix(uri, existing, opts = {}) {
    const ac = typeof AbortController === "function" ? new AbortController() : null;
    const cancelOpts = ac ? { onCancel: () => ac.abort() } : undefined;
    let meta, tracks;
    try {
      WayfinderUI.progress(uri, "Reading playlist", "Checking tracks…", null, cancelOpts);
      meta = existing ? await playlists.read(uri, true) : await Platform.PlaylistAPI.getMetadata(uri);
      checkAborted(ac?.signal);
      if (!meta || (existing && !Array.isArray(meta.items))) throw Error("could not read playlist");
      const progress = (done, total) => WayfinderUI.progress(uri, "Analyzing tracks", `${meta.name} · ${done} / ${total}`, total ? (done / total) * 100 : null, cancelOpts);
      tracks = existing ? await describe(meta.items.filter(supported), progress, ac?.signal) : await loadTracks(uri, progress, ac?.signal);
    } catch (e) {
      if (isAbortError(e)) { WayfinderUI.clear(uri); say("Cancelled"); return; }
      throw e;
    }
    if (tracks.length < 3) return say("this playlist needs at least 3 tracks", true);

    const dna = Core.analyzePlaylist ? Core.analyzePlaylist(tracks) : null;
    const defaultGroupByVibe = typeof opts.groupByVibe === "boolean"
      ? opts.groupByVibe
      : !!(dna && (dna.effectiveVibes >= 2.0 || dna.mixProfile === "open_format"));
    const before = Core.check(tracks, tracks.map((_, i) => i), { dna });

    // Diagnostic check: if this playlist was just created/mixed by Wayfinder, verify Before === previous After
    const prevSnap = mixSnapshots.get(uri.split(":").pop());
    if (prevSnap && prevSnap.fluidityScore !== before.fluidityScore) {
      const orderDiffIdx = tracks.findIndex((t, i) => t.uri !== prevSnap.digests[i]?.uri);
      const fieldDiffs = [];
      if (orderDiffIdx === -1 && tracks.length === prevSnap.digests.length) {
        for (let i = 0; i < tracks.length && fieldDiffs.length < 5; i++) {
          const cur = trackDigest(tracks[i]), prev = prevSnap.digests[i];
          const changed = Object.keys(cur).filter((k) => cur[k] !== prev[k]);
          if (changed.length) fieldDiffs.push({ i, uri: cur.uri, changed, prev, cur });
        }
      }
      log("fluidity diff diagnostic", {
        expected: prevSnap.fluidityScore,
        actual: before.fluidityScore,
        prevProfile: prevSnap.profile,
        curProfile: dna?.mixProfile,
        lenDiff: [prevSnap.digests.length, tracks.length],
        orderDiffIdx,
        fieldDiffs,
      });
    }

    // In-place mixes leave episodes and local files in their existing slots.
    const slots = existing ? meta.items.flatMap((item, i) => supported(item) ? [i + 1] : []) : null;
    async function calculate(preset, groupByVibe = defaultGroupByVibe) {
      const order = await Core.order(tracks, { ...opts, preset, groupByVibe, dna });
      validateOrder(tracks, order);
      const cues = Core.analyzeTransitions(tracks, order).flatMap(cue => {
        const i = cue.index;
        if (slots && slots[i] !== slots[i - 1] + 1) return [];
        return [{ ...cue, index: slots ? slots[i - 1] : i }];
      });
      return { preset, groupByVibe, order, before: preset === "auto" ? before : Core.check(tracks, tracks.map((_, i) => i), { dna, preset }), report: Core.check(tracks, order, { dna, preset }), opening: order.slice(0, 3).map((i, j) => ({...tracks[i], position: slots?.[j] ?? j + 1})), cues };
    }

    WayfinderUI.progress(uri, "Finding the best order", `${meta.name} · ${tracks.length} tracks`);
    const first = await calculate(Core.ARC_PRESETS.includes(opts.preset) ? opts.preset : "auto", defaultGroupByVibe);
    WayfinderUI.clear(uri);
    const review = await WayfinderUI.confirm(meta.name, existing ? "Mix existing playlist" : "Create mixed copy",
      tracks.length, { first, before, calculate, existing, dna });
    if (!review) return;
    const { order, report, preset, cues } = review;
    let newUri;
    if (existing) {
      let next = 0;
      const target = meta.items.map((item) => supported(item) ? tracks[order[next++]] : item);
      if (!await playlists.applyConfirmed(uri, meta, target)) return;
      mixSnapshots.set(uri.split(":").pop(), {
        fluidityScore: report.fluidityScore,
        profile: dna?.mixProfile,
        digests: order.map((i) => trackDigest(tracks[i])),
      });
    } else {
      WayfinderUI.progress(uri, "Creating mixed copy", meta.name);
      newUri = await createPlaylist([uri], `Wayfinder — ${meta.name}`, order.map((i) => tracks[i].uri));
      mixSnapshots.set(newUri.split(":").pop(), {
        fluidityScore: report.fluidityScore,
        profile: dna?.mixProfile,
        digests: order.map((i) => trackDigest(tracks[i])),
      });
      Platform.History.push(URI.fromString(newUri).toURLPath(true));
    }
    window.Wayfinder.lastPlan = cues;
    window.Wayfinder.lastDNA = dna;
    log("done", {
      tracks: tracks.length,
      preset,
      profile: dna?.mixProfile,
      autoPreset: dna?.recommendedPreset,
      beforeFluidity: before.fluidityScore,
      afterFluidity: report.fluidityScore,
      v2Keys: tracks.filter((t) => t.keySource === "v2").length,
      bpmCount: tracks.filter((t) => t.bpm != null).length,
      cueCount: tracks.filter((t) => t.cueFadeIn != null || t.cueFadeOut != null).length,
      ...report,
      manualCues: (cues || []).filter((c) => c.manual).length,
    });
    const summaryText = `${tracks.length} tracks · ${report.fluidityScore == null ? "limited data" : "fluidity " + report.fluidityScore + "/100"}`;
    say(`${existing ? "Playlist order verified" : "Mixed copy created"} · ${summaryText}`);
    const targetUri = existing ? uri : newUri;
    const bannerActions = [];
    if (existing) {
      bannerActions.push({ label: "Undo", onClick: () => playlists.run(uri, () => playlists.restore(uri)) });
    }
    if (existing && meta.customMix) {
      bannerActions.push({ label: "Tune transitions", primary: true, onClick: () => playlists.run(uri, () => tuneTransitions(uri)) });
    }
    if (targetUri && bannerActions.length) {
      WayfinderUI.banner?.(targetUri, {
        tone: "ok",
        title: existing ? "Playlist order verified" : "Mixed copy created",
        detail: `${meta.name} · ${summaryText}`,
        actions: bannerActions,
      });
    }
    syncBarAndHub();
    return { newUri, order, tracks, preset, cues, dna, ...report };
  }

  const start = (uri, existing = false, opts = {}) => playlists.run(uri, () => mix(uri, existing, opts));

  // --- Multi-Round Seed Crawler Integration ---
  const TRAY_KEY = "dj-mix-seed-tray";
  function loadTray() {
    try { return JSON.parse(sessionStorage.getItem(TRAY_KEY) || "[]"); } catch { return []; }
  }
  function saveTray(list) {
    try { sessionStorage.setItem(TRAY_KEY, JSON.stringify(list)); } catch { /* ignore */ }
  }

  function seedTypeFromUri(uri) {
    if (URI.isTrack(uri)) return "track";
    if (URI.isArtist(uri)) return "artist";
    if (URI.isPlaylistV1OrV2(uri)) return "playlist";
    return null;
  }

  let sharedCrawlerAdapter = null;
  const getCrawlerAdapter = () => {
    if (!sharedCrawlerAdapter) {
      sharedCrawlerAdapter = WayfinderCrawlerAdapter.create({
        Spicetify, Core, Crawler: WayfinderCrawler, audioFeatures, getToken: token, creditsCache, log,
      });
    }
    return sharedCrawlerAdapter;
  };

  // Resolve artist tags only on demand. An untagged collaborator may still match.
  async function tagGenres(tracks, progress, cancelled) {
    const adapter = getCrawlerAdapter();
    const tags = new Map();
    const ids = [...new Set(tracks.flatMap(t => t.artistIds)
      .filter(id => /^spotify:artist:[a-zA-Z0-9]+$/.test(id)))];
    let cursor = 0;
    async function worker() {
      while (cursor < ids.length && !cancelled()) {
        const id = ids[cursor++];
        const genres = await adapter.getArtistGenres(id);
        tags.set(id, genres);
        progress(tags.size, ids.length);
      }
    }
    await Promise.all([worker(), worker()]);
    return tracks.map(t => ({
      ...t,
      genres: [...new Set(t.artistIds.flatMap(id => tags.get(id) || []))],
      genresIncomplete: !t.artistIds.length || t.artistIds.length < t.artists.length ||
        t.artistIds.some(id => !tags.get(id)?.length),
    }));
  }

  async function filterPlaylist(uri) {
    const ac = typeof AbortController === "function" ? new AbortController() : null;
    const cancelOpts = ac ? { onCancel: () => ac.abort() } : undefined;
    let snapshot, rows, tracks;
    try {
      WayfinderUI.progress(uri, "Reading playlist", "Checking track metadata…", null, cancelOpts);
      snapshot = await playlists.read(uri, true, { allowReadOnly: true });
      checkAborted(ac?.signal);
      rows = snapshot.items.filter(t => supported(t) && !t.isLocal && !t.is_local);
      tracks = await describe(rows, (n, total) =>
        WayfinderUI.progress(uri, "Analyzing tracks", n + " / " + total, total ? (n / total) * 100 : null, cancelOpts), ac?.signal);
    } catch (e) {
      if (isAbortError(e)) { WayfinderUI.clear(uri); say("Cancelled"); return; }
      throw e;
    }
    if (!tracks.length) throw Error("No supported tracks to filter");
    WayfinderUI.clear(uri);
    // Do not interpret a name used for mixer diversity as an artist ID.
    tracks.forEach((track, i) => {
      track.artistIds = (rows[i].artists || []).map(a =>
        a.uri || (/^[a-zA-Z0-9]{22}$/.test(a.id) ? "spotify:artist:" + a.id : null)).filter(Boolean);
    });
    const choice = await WayfinderUI.filterModal(snapshot, tracks, tagGenres);
    if (!choice) return;
    const { rules, classified, existing, name } = choice;
    const { keep, remove, unknown } = WayfinderFilter.evaluate(classified, rules);
    const unverified = new Set(unknown.map(t => t.uid));
    const matches = keep.filter(t => !unverified.has(t.uid));
    if (!matches.length) throw Error("No confirmed matches");
    if (existing) {
      if (!snapshot.canEdit || !remove.length) throw Error("No editable selection");
      WayfinderUI.progress(uri, "Filtering playlist", "Verifying entries…");
      await WayfinderFilter.removeVerified(uri, snapshot, remove, playlists, Platform.PlaylistAPI);
      playlists.forgetOrder(uri);
      say("Removed " + remove.length + " tracks · Remaining order verified");
    } else {
      WayfinderUI.progress(uri, "Creating filtered copy", name);
      const copy = await createPlaylist([uri], name, matches.map(t => t.uri));
      Platform.History.push(URI.fromString(copy).toURLPath(true));
      say("Filtered copy verified · " + matches.length + " tracks");
    }
  }

  async function resolveSeedLabel(uri, type) {
    const adapter = getCrawlerAdapter();
    try {
      if (type === "track") {
        const tr = await adapter.getTrack(uri);
        if (tr?.title) return `${tr.title}${tr.artists?.[0] ? ` — ${tr.artists[0]}` : ""}`;
      } else if (type === "artist") {
        const ag = await adapter.getArtistGraph(uri);
        if (ag?.name) return ag.name;
      } else if (type === "playlist") {
        const meta = await Platform.PlaylistAPI.getMetadata(uri);
        if (meta?.name) return meta.name;
      }
    } catch { /* fallback to ID */ }
    return uri.split(":").pop();
  }

  async function addToTray(uris) {
    const tray = loadTray();
    let added = 0;
    for (const uri of uris) {
      const type = seedTypeFromUri(uri);
      if (!type || tray.some((s) => s.uri === uri)) continue;
      const name = await resolveSeedLabel(uri, type);
      tray.push({ type, uri, name });
      added++;
    }
    saveTray(tray);
    say(added ? `Added ${added} seed${added === 1 ? "" : "s"} to Crawler tray (${tray.length} total)` : `Already in Crawler tray (${tray.length} seeds)`);
  }

  let crawling = false;
  async function openCrawler(extraUris = []) {
    if (crawling) return say("Seed Crawler is already running.");
    crawling = true;
    try { return await runCrawler(extraUris); }
    finally { crawling = false; }
  }

  async function runCrawler(extraUris) {
    const tray = loadTray();
    const merged = [...tray];
    for (const uri of extraUris) {
      const type = seedTypeFromUri(uri);
      if (type && !merged.some((s) => s.uri === uri)) {
        merged.unshift({ type, uri, name: await resolveSeedLabel(uri, type) });
      }
    }
    const adapter = getCrawlerAdapter();
    const cfg = await WayfinderUI.crawlerModal(merged, { onChange: saveTray, search: adapter.searchSeeds });
    if (!cfg) return;

    saveTray(cfg.seeds);
    const jobKey = "crawler:" + Date.now();
    try {
      log("crawl start", { seeds: cfg.seeds, rounds: cfg.rounds, targetSize: cfg.targetSize, mode: cfg.mode, includeSeeds: cfg.includeSeeds });
      const search = mode => {
        const ac = typeof AbortController === "function" ? new AbortController() : null;
        const cancelOpts = ac ? { onCancel: () => ac.abort() } : undefined;
        return WayfinderCrawler.crawl(cfg.seeds, adapter, {
          rounds: cfg.rounds,
          targetSize: cfg.targetSize,
          mode,
          includeSeeds: cfg.includeSeeds,
          signal: ac?.signal,
          onProgress: p => {
            const pct = p.totalRounds ? Math.min(95, Math.round((p.round / p.totalRounds) * 90)) : null;
            WayfinderUI.progress(jobKey, `Finding tracks · Round ${p.round}/${p.totalRounds}`, `${p.phase} (${p.candidates} tracks · ${p.artistsExpanded ?? 0} artists)`, pct, cancelOpts);
          },
        });
      };
      let result = await search(cfg.mode);
      if (!result.tracks.length) {
        log("crawl empty", { stats: result.stats, diag: adapter.getDiagnostics?.() });
        throw Error(cfg.mode === "tight" ? "No verified matches in Tight. Try Balanced or different seeds." : "No tracks found from those seeds");
      }

      if (!result.stats.discoveries) throw Error("No new matches. Try Balanced or change your seeds.");
      if (result.tracks.length < cfg.targetSize) {
        WayfinderUI.clear(jobKey);
        const decision = await WayfinderUI.confirm(cfg.name, `Create ${result.tracks.length} of ${cfg.targetSize} requested tracks`,
          result.tracks.length, null, cfg.mode === "tight");
        if (!decision) return;
        if (decision === "balanced") {
          const wider = await search("balanced");
          WayfinderUI.clear(jobKey);
          const improved = wider.stats.discoveries && wider.tracks.length > result.tracks.length;
          if (improved) result = wider;
          const label = improved ? "Balanced" : "Tight · Balanced found no more tracks";
          if (!await WayfinderUI.confirm(cfg.name, `Create ${result.tracks.length} of ${cfg.targetSize} tracks (${label})`, result.tracks.length)) return;
        }
      }
      let finalTracks = result.tracks;
      let fluidityMsg = "";

      WayfinderUI.progress(jobKey, "Creating playlist", cfg.name);
      const requested = finalTracks.map(t => t.uri);
      const sources = cfg.seeds.filter(s => s.type === "playlist" && s.uri).map(s => s.uri);
      const newUri = await createPlaylist(sources, cfg.name, requested);

      if (cfg.autoMix && finalTracks.length >= 3) {
        WayfinderUI.progress(jobKey, "Mixing crawled playlist", `Loading Spotify v2 audio data & ordering ${finalTracks.length} tracks…`);
        await new Promise((r) => setTimeout(r, 900));
        try {
          await playlists.exclusive(newUri, async () => {
            const meta = await playlists.read(newUri, true);
            if (!matchesCopy(meta.items, requested) || !meta.items.every(supported)) throw Error("Playlist changed or contains unsupported tracks");
            const v2Tracks = await describe(meta.items);
            if (!matchesCopy(v2Tracks, requested)) throw Error("Incomplete audio metadata read");
            const dna = Core.analyzePlaylist(v2Tracks);
            const groupByVibe = !!(dna && (dna.effectiveVibes >= 2.0 || dna.mixProfile === "open_format"));
            const order = await Core.order(v2Tracks, { preset: "auto", groupByVibe, dna });
            validateOrder(v2Tracks, order);
            const rep = Core.check(v2Tracks, order, { dna });
            const target = order.map(i => v2Tracks[i]);
            WayfinderUI.clear(jobKey);
            if (await playlists.applyConfirmed(newUri, meta, target)) {
              finalTracks = order.map((i) => v2Tracks[i]);
              fluidityMsg = rep.fluidityScore == null ? " · limited data" : ` · fluidity ${rep.fluidityScore}/100`;
              mixSnapshots.set(newUri.split(":").pop(), {
                fluidityScore: rep.fluidityScore,
                profile: dna?.mixProfile,
                digests: order.map((i) => trackDigest(v2Tracks[i])),
              });
            }
          });
        } catch (mixErr) {
          throw Error(`Playlist created. Auto Mix not verified. ${mixErr.message}`);
        }
      }

      Platform.History.push(URI.fromString(newUri).toURLPath(true));
      WayfinderUI.clear(jobKey);
      const diagnostics = adapter.getDiagnostics();
      const expansion = result.stats.extraRounds ? " · +" + result.stats.extraRounds + " rounds" : "";
      const repeats = result.stats.diversityRelaxed ? " · Repeat limits eased" : "";
      const credits = diagnostics.creditsRequested ? ` · Credits ${diagnostics.creditsFound}/${diagnostics.creditsRequested}` : "";
      const audio = Math.round(result.stats.audioCoverage * 100);
      say(`Created "${cfg.name}" · ${finalTracks.length} tracks · Audio coverage ${audio}%${expansion}${repeats}${credits}${fluidityMsg}`);
      log("crawl done", result.stats, adapter.getDiagnostics?.());
      return { newUri, ...result, tracks: finalTracks };
    } catch (e) {
      WayfinderUI.clear(jobKey);
      if (isAbortError(e)) { say("Search cancelled"); return; }
      log("crawl error", e?.message || e, adapter.getDiagnostics?.());
      say(e?.message || "crawler failed", true);
    }
  }

  async function tuneTransitions(uri) {
    const api = Platform.PlaylistMixingAPI;
    const T = WayfinderTransitions;
    if (!["getComposedTransitionForTrackPair","getCustomTransitionForTrackPair","invalidateTransitionCache",
          "setTransitionForTrack","playTransitionPreview","stopTransitionPreview"].every(k => typeof api?.[k] === "function"))
      throw Error("This Spotify client does not expose the Mix editor.");
    const read = async () => {
      const snapshot = await playlists.read(uri);
      if (!snapshot.customMix) throw Error("Enable Mix on a playlist you own with editable transitions.");
      return snapshot.items;
    };
    const items = await read();
    const stats = {custom:0,missing:0,unavailable:0,styles:[]};
    const limited=e=>Number(e?.status ?? e?.code)===429;
    // Match Spotify's native preset enum only when the client supplies these styles.
    const styles={1:"Fade",2:"EQ swap",3:"Bass swap",4:"Bass swap + filter in",
      5:"Bass swap + filter out",6:"Bass swap + echo",8:"Filter out",9:"Filter in",10:"Filter in/out",11:"Cut"};
    const ids=Object.keys(styles).map(Number);
    try {
      stats.max=await api.getMaxTransitionLength?.();
      const result=await api.getStylesForPresetIds?.(ids);
      if (result?.presetStyles?.length===ids.length)
        stats.styles=ids.filter((id,i)=>result.presetStyles[i]?.volumeStyle).map(id=>({id,name:styles[id]}));
    } catch(e) { if(limited(e)) throw e; }
    const cache = new Map();
    let lyricCooldown = false;
    async function vocals(t) {
      if (cache.has(t.uri)) return cache.get(t.uri);
      if (lyricCooldown || !Spicetify.CosmosAsync?.get) return null;
      const image = t.album?.images?.[0]?.url || t.images?.[0]?.url || "";
      const path = image ? "/image/"+encodeURIComponent(image) : "";
      let timing = null;
      try {
        const data = await Spicetify.CosmosAsync.get("https://spclient.wg.spotify.com/color-lyrics/v2/track/"+
          t.uri.split(":")[2]+path+"?format=json&vocalRemoval=false");
        if ([401,403,429].includes(Number(data?.code ?? data?.status))) lyricCooldown = true;
        timing = T.intervals(data?.lyrics,t.duration?.milliseconds);
      } catch (e) {
        if ([401,403,429].includes(Number(e?.status ?? e?.code))) lyricCooldown = true;
      }
      cache.set(t.uri,timing);
      return timing;
    }
    const rows=[];
    const scan = WayfinderUI.scanStatus();
    try {
      api.invalidateTransitionCache(uri);
      for (let i=0; i<items.length-1; i++) {
        if (scan.cancelled()) return;
        scan.update(i+1,items.length-1,rows.length);
        const a=items[i], b=items[i+1];
        if (!supported(a) || !supported(b) || !a.duration?.milliseconds || !b.duration?.milliseconds) {
          stats.unavailable++;
          continue;
        }
        if (i) await new Promise(resolve=>setTimeout(resolve,220));
        if (scan.cancelled()) return;
        const ctx=T.context(a,b);
        let current;
        try {
          if (await api.getCustomTransitionForTrackPair(uri,a.uri,b.uri,ctx)) { stats.custom++; continue; }
          current=await api.getComposedTransitionForTrackPair(uri,a.uri,b.uri,ctx);
        } catch(e) {
          if (limited(e)) throw e;
          stats.unavailable++;
          continue;
        }
        const o=current?.overlap;
        // Native Auto can include pre-roll. Only its unedited preview keeps that padding.
        const base=T.recipe(current,a,b,o?.startBMs<0 ? {...o,startBMs:0} : o);
        if (!base) { stats.unavailable++; continue; }
        const A=await vocals(a), B=await vocals(b);
        if (!A || !B) stats.missing++;
        const choices=[];
        if (T.clashMs(current.overlap,A,B)>=350 && api.getAutoTransitionCandidatesForTrackPair) {
          let pair;
          try { pair=await api.getAutoTransitionCandidatesForTrackPair(a.uri,b.uri,ctx); }
          catch(e) { if(limited(e)) throw e; }
          if (pair?.autoTransition) choices.push(pair.autoTransition);
          if (pair?.beatmatchedCandidate && pair.beatmatchOverrideAllowed!==false) choices.push(pair.beatmatchedCandidate);
        }
        const candidate=T.plan(a,b,current,choices,A,B);
        const proposed=stats.max>0 && candidate?.transition.overlap.durationMs>stats.max ? null : candidate;
        if (scan.cancelled()) return;
        rows.push({a,b,index:i,current,base,transition:base,choices,linesA:A,linesB:B,...proposed,
          suggested:proposed?.transition,selected:!!proposed});
      }
    } finally { scan.close(); }
    if (!rows.length) throw Error("No editable Auto transitions found. Existing custom transitions were preserved.");
    let savedTotal = 0;
    const onSave = async (batch, onProgress) => {
      const count = await T.save(api, uri, batch, read, onProgress);
      savedTotal += count;
      return count;
    };
    const selected = await WayfinderUI.tune(rows, stats, api, uri, onSave);
    if (selected?.length) {
      await onSave(selected, (n, total) => WayfinderUI.progress(uri, "Saving transitions", n + " / " + total, total ? (n / total) * 100 : null));
    }
    if (savedTotal > 0) {
      say(`Verified ${savedTotal} custom transition${savedTotal === 1 ? "" : "s"}. Playlist order unchanged.`);
    }
    return savedTotal;
  }

  // --- Unified Playlist Action Bar Button & Wayfinder Hub Drawer (Phase 2) ---
  function activePlaylistUri() {
    const path = Platform.History?.location?.pathname || window.location?.pathname || "";
    const m = /^\/playlist\/([a-zA-Z0-9]+)/.exec(path);
    return m ? `spotify:playlist:${m[1]}` : null;
  }

  function makeHubContext(uri, meta = null) {
    const trayCount = loadTray().length;
    if (!uri) {
      return {
        uri: null,
        name: "Wayfinder",
        trayCount,
        onOpenTray: () => openCrawler([]),
      };
    }
    return {
      uri,
      name: meta?.name || "Current playlist",
      canEdit: meta?.canEdit,
      isMix: !!meta?.isMix,
      customMix: !!meta?.customMix,
      canResume: playlists.canResume(uri),
      resumeInfo: playlists.resumeInfo?.(uri) ?? null,
      canUndo: playlists.canUndo(uri),
      trayCount,
      onMixExisting: () => start(uri, true),
      onMixCopy: () => start(uri, false),
      onFilter: () => playlists.run(uri, () => filterPlaylist(uri)),
      onTune: () => playlists.run(uri, () => tuneTransitions(uri)),
      onResume: () => playlists.run(uri, () => playlists.recover(uri, false)),
      onRollback: () => playlists.run(uri, () => playlists.recover(uri, true)),
      onUndo: () => playlists.run(uri, () => playlists.restore(uri)),
      onCrawlHere: () => openCrawler([uri]),
      onAddTray: async () => { await addToTray([uri]); syncBarAndHub(); },
      onOpenTray: () => openCrawler([]),
    };
  }

  async function loadHubMeta(uri) {
    if (!uri) return null;
    try {
      const m = await Platform.PlaylistAPI.getMetadata(uri);
      if (!m) return null;
      const isMix = m.formatListData?.attributes?.mix === "true";
      const canEdit = typeof m.canEditItems === "boolean" ? m.canEditItems : (m.canAdd ?? m.isOwnedBySelf);
      return {
        name: m.name,
        canEdit,
        isMix,
        customMix: m.isOwnedBySelf === true && isMix && m.formatListData?.attributes?.["mix-type"] !== "only-auto",
      };
    } catch {
      return null;
    }
  }

  async function openHub(preferredTab) {
    const uri = activePlaylistUri();
    WayfinderUI.toggleHub?.(makeHubContext(uri), preferredTab);
    if (!uri) return;
    const meta = await loadHubMeta(uri);
    if (activePlaylistUri() === uri) {
      WayfinderUI.refreshHub?.(makeHubContext(uri, meta));
    }
  }

  function syncBarAndHub() {
    if (typeof document.querySelector !== "function") return;
    const uri = activePlaylistUri();
    const bar = document.querySelector('[data-testid="action-bar-row"]');
    if (bar && uri) {
      let btn = bar.querySelector(".wayfinder-bar-btn");
      if (!btn) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wayfinder-bar-btn";
        btn.setAttribute("aria-label", "Open Wayfinder Hub");
        const mark = document.createElement("i");
        mark.className = "wayfinder-mark";
        mark.style.cssText = "width:26px;height:16px";
        const lbl = document.createElement("span");
        lbl.textContent = "Wayfinder";
        const dot = document.createElement("span");
        dot.className = "wayfinder-bar-dot";
        dot.style.display = "none";
        btn.append(mark, lbl, dot);
        btn.onclick = () => openHub();
        bar.append(btn);
      }
      const dot = btn.querySelector(".wayfinder-bar-dot");
      if (dot) dot.style.display = playlists.canResume(uri) ? "" : "none";
    }
    if (WayfinderUI.isHubOpen?.()) {
      loadHubMeta(uri).then((meta) => {
        if (activePlaylistUri() === uri && WayfinderUI.isHubOpen?.()) WayfinderUI.refreshHub?.(makeHubContext(uri, meta));
      }).catch(() => {});
    }
  }

  if (typeof MutationObserver === "function" && typeof document.querySelector === "function") {
    let barTimer = null;
    const scheduleBar = () => {
      if (barTimer) return;
      barTimer = setTimeout(() => { barTimer = null; syncBarAndHub(); }, 180);
    };
    const obs = new MutationObserver(scheduleBar);
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
    Platform.History?.listen?.(() => {
      WayfinderUI.closeHub?.();
      scheduleBar();
    });
    scheduleBar();
  }

  Spicetify.SVGIcons["wayfinder"] =
    '<g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><circle cx="1.8" cy="10" r="1.15"/><path d="M3 10h1V7a.8.8 0 0 1 1.6 0v5a.8.8 0 0 0 1.6 0V4a.8.8 0 0 1 1.6 0v7a.8.8 0 0 0 1.6 0V7a.8.8 0 0 1 1.6 0v2l2.5-3.5"/></g><path fill="currentColor" d="M12.3 4.8 16 3.6 15.2 7Z"/>';
  const { Item, SubMenu } = Spicetify.ContextMenu;
  const filterAction = () => new Item("Filter playlist", ([uri]) => playlists.run(uri, () => filterPlaylist(uri)),
    uris => uris.length === 1 && URI.isPlaylistV1OrV2(uris[0]), "wayfinder");
  new SubMenu("Wayfinder", [
    new Item("Mix existing playlist", ([uri]) => start(uri, true), ([uri]) => URI.isPlaylistV1OrV2(uri)),
    new Item("Create mixed copy", ([uri]) => start(uri), ([uri]) => URI.isPlaylistV1OrV2(uri)),
    new Item("Undo last reorder", ([uri]) => playlists.run(uri, () => playlists.restore(uri)),
      ([uri]) => URI.isPlaylistV1OrV2(uri) && playlists.canUndo(uri)),
    new Item("Find matching tracks", (uris) => openCrawler(uris)),
    new Item("Add to seed tray", (uris) => addToTray(uris)),
    new Item("Open seed tray", () => openCrawler([])),
    new Item("Tune transitions", ([uri]) => playlists.run(uri, () => tuneTransitions(uri)),
      ([uri]) => URI.isPlaylistV1OrV2(uri)),
    ...["Resume reorder", "Restore original order"].map((label, i) =>
      new Item(label, ([uri]) => playlists.run(uri, () => playlists.recover(uri, i === 1)),
        ([uri]) => URI.isPlaylistV1OrV2(uri) && playlists.canResume(uri))),
    filterAction(),
  ], (uris) => uris.length >= 1 && uris.every((u) => !!seedTypeFromUri(u)), false, "wayfinder").register();
  filterAction().register?.();
  if (Spicetify.Topbar?.Button)
    new Spicetify.Topbar.Button("Wayfinder Hub", "wayfinder", () => openHub(activePlaylistUri() ? "order" : "discover"));
  window.Wayfinder = { run: start, crawl: openCrawler, openHub, loadTracks, core: Core, crawler: WayfinderCrawler, presets: Core.ARC_PRESETS };
  log("loaded");
})();
