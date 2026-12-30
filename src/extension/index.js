import { createCache } from "./cache.js";
import { createAudioClient } from "./audio.js";
import { createHubController } from "./hub.js";
import { createOrderRunner } from "./order-worker.js";
export async function initExtension({
  WayfinderCore,
  WayfinderCrawler,
  WayfinderCrawlerAdapter,
  WayfinderTransitions,
  WayfinderFilter,
  WayfinderUI,
  WayfinderPlaylist
}) {
  while (!window.Spicetify?.Platform?.PlaylistAPI || !Spicetify.ContextMenu || !Spicetify.showNotification || !Spicetify.URI) {
    await new Promise((r) => setTimeout(r, 300));
  }
  const { Platform, URI } = Spicetify;
  const Core = WayfinderCore;
  const playlists = WayfinderPlaylist;
  const say = (msg, isError = false) => Spicetify.showNotification(`Wayfinder: ${msg}`, isError);
  const log = (...a) => console.log("[Wayfinder]", ...a);
  const { runOrder } = createOrderRunner(Core);
  const { cacheGet, cachePut, creditsCache } = createCache();
  const {
    token,
    isAbortError,
    checkAborted,
    audioFeatures,
    supported,
    loadTracks,
    describe
  } = createAudioClient({ Platform, Spicetify, Core, playlists, cacheGet, cachePut, say });
  function matchesCopy(items, uris) {
    return items.length === uris.length && items.every((item, i) => item.uri === uris[i]);
  }
  async function createPlaylist(sources, name, uris) {
    if (!uris.length) throw Error("No tracks to copy");
    const uri = await Platform.RootlistAPI.createPlaylist(name, { before: "start" });
    if (!uri || !URI.isPlaylistV1OrV2(uri) || sources.some((source) => source.split(":").pop() === uri.split(":").pop()))
      throw Error("could not verify the new playlist");
    await new Promise((r) => setTimeout(r, 300));
    try {
      for (let i = 0; i < uris.length; i += 100) {
        await Platform.PlaylistAPI.add(uri, uris.slice(i, i + 100), { after: "end" });
        if (i + 100 < uris.length) await new Promise((r) => setTimeout(r, 80));
      }
    } catch (e) {
      throw Error(`copy created but may be incomplete. ${e.message}`);
    }
    for (const delay of [120, 250, 500, 1e3, 1800]) {
      await new Promise((resolve) => setTimeout(resolve, delay));
      try {
        if (matchesCopy((await playlists.read(uri)).items, uris)) return uri;
      } catch (error) {
        log("Waiting for copy", error.message);
      }
    }
    throw Error("Copy created, but Spotify did not confirm every track in order. Check Custom order.");
  }
  function validateOrder(tracks, order) {
    if (!Array.isArray(order) || order.length !== tracks.length || new Set(order).size !== tracks.length || order.some((i) => !Number.isInteger(i) || i < 0 || i >= tracks.length))
      throw Error("could not order every track");
  }
  const mixSnapshots =  new Map();
  const trackDigest = (t) => ({
    uri: t.uri,
    bpm: t.bpm,
    cam: Core.camStr(t.cam),
    ks: t.keySource,
    e: t.energy,
    d: t.danceability,
    v: t.valence,
    ac: t.acousticness,
    in: t.instrumentalness,
    sp: t.speechiness,
    ld: t.loudness,
    yr: t.year,
    dur: t.durationMs,
    cIn: t.cueFadeIn,
    cOut: t.cueFadeOut,
    voc: t.vocalActivity,
    mix: t.mixable
  });
  async function mix(uri, existing, opts = {}) {
    const ac = typeof AbortController === "function" ? new AbortController() : null;
    const cancelOpts = ac ? { onCancel: () => ac.abort() } : void 0;
    let meta, tracks;
    try {
      WayfinderUI.progress(uri, "Reading playlist", "Checking tracks…", null, cancelOpts);
      meta = existing ? await playlists.read(uri, true) : await Platform.PlaylistAPI.getMetadata(uri);
      checkAborted(ac?.signal);
      if (!meta || existing && !Array.isArray(meta.items)) throw Error("could not read playlist");
      const progress = (done, total) => WayfinderUI.progress(uri, "Analyzing tracks", `${meta.name} · ${done} / ${total}`, total ? done / total * 100 : null, cancelOpts);
      tracks = existing ? await describe(meta.items.filter(supported), progress, ac?.signal) : await loadTracks(uri, progress, ac?.signal);
    } catch (e) {
      if (isAbortError(e)) {
        WayfinderUI.clear(uri);
        say("Cancelled");
        return;
      }
      throw e;
    }
    if (tracks.length < 3) return say("this playlist needs at least 3 tracks", true);
    const dna = Core.analyzePlaylist ? Core.analyzePlaylist(tracks) : null;
    const defaultGroupByVibe = typeof opts.groupByVibe === "boolean" ? opts.groupByVibe : !!(dna && (dna.effectiveVibes >= 2 || dna.mixProfile === "open_format"));
    const before = Core.check(tracks, tracks.map((_, i) => i), { dna });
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
        fieldDiffs
      });
    }
    const slots = existing ? meta.items.flatMap((item, i) => supported(item) ? [i + 1] : []) : null;
    async function calculate(preset2, groupByVibe = defaultGroupByVibe) {
      const order2 = await runOrder(tracks, { ...opts, preset: preset2, groupByVibe, dna });
      validateOrder(tracks, order2);
      const cues2 = Core.analyzeTransitions(tracks, order2).flatMap((cue) => {
        const i = cue.index;
        if (slots && slots[i] !== slots[i - 1] + 1) return [];
        return [{ ...cue, index: slots ? slots[i - 1] : i }];
      });
      return { preset: preset2, groupByVibe, order: order2, before: preset2 === "auto" ? before : Core.check(tracks, tracks.map((_, i) => i), { dna, preset: preset2 }), report: Core.check(tracks, order2, { dna, preset: preset2 }), opening: order2.slice(0, 3).map((i, j) => ({ ...tracks[i], position: slots?.[j] ?? j + 1 })), cues: cues2 };
    }
    WayfinderUI.progress(uri, "Finding the best order", `${meta.name} · ${tracks.length} tracks`);
    const first = await calculate(Core.ARC_PRESETS.includes(opts.preset) ? opts.preset : "auto", defaultGroupByVibe);
    WayfinderUI.clear(uri);
    const review = await WayfinderUI.confirm(
      meta.name,
      existing ? "Mix existing playlist" : "Create mixed copy",
      tracks.length,
      { first, before, calculate, existing, dna }
    );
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
        digests: order.map((i) => trackDigest(tracks[i]))
      });
    } else {
      WayfinderUI.progress(uri, "Creating mixed copy", meta.name);
      newUri = await createPlaylist([uri], `Wayfinder — ${meta.name}`, order.map((i) => tracks[i].uri));
      mixSnapshots.set(newUri.split(":").pop(), {
        fluidityScore: report.fluidityScore,
        profile: dna?.mixProfile,
        digests: order.map((i) => trackDigest(tracks[i]))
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
      manualCues: (cues || []).filter((c) => c.manual).length
    });
    let tunedCount = 0;
    let tuneSkipped = false;
    if (existing && meta.customMix && hasMixingApi()) {
      try {
        tunedCount = await tuneTransitions(uri, { autoApply: true, audioTracks: tracks }) || 0;
      } catch (tuneErr) {
        tuneSkipped = true;
        log("auto-tune skipped", tuneErr?.message || tuneErr);
      }
    }
    const tuneSuffix = tunedCount > 0 ? ` · ${tunedCount} transition${tunedCount === 1 ? "" : "s"} tuned` : "";
    const summaryText = `${tracks.length} tracks · ${report.fluidityScore == null ? "limited data" : "fluidity " + report.fluidityScore + "/100"}${tuneSuffix}`;
    say(`${existing ? (tunedCount > 0 ? "Mix complete" : "Playlist order verified") : "Mixed copy created"} · ${summaryText}`);
    const targetUri = existing ? uri : newUri;
    const bannerActions = [];
    if (existing) {
      bannerActions.push({ label: "Undo", onClick: () => playlists.run(uri, () => playlists.restore(uri)) });
    }
    if (existing && meta.customMix) {
      bannerActions.push({ label: tunedCount > 0 ? "Review transitions" : "Tune transitions", primary: !tunedCount || tuneSkipped, onClick: () => playlists.run(uri, () => tuneTransitions(uri)) });
    }
    if (targetUri && bannerActions.length) {
      WayfinderUI.banner?.(targetUri, {
        tone: "ok",
        title: existing ? (tunedCount > 0 ? "Mix complete" : "Playlist order verified") : "Mixed copy created",
        detail: `${meta.name} · ${summaryText}`,
        actions: bannerActions
      });
    }
    syncBarAndHub();
    refreshOpenHub();
    return { newUri, order, tracks, preset, cues, dna, ...report };
  }
  const start = (uri, existing = false, opts = {}) => playlists.run(uri, () => mix(uri, existing, opts));
  const TRAY_KEY = "dj-mix-seed-tray";
  function loadTray() {
    try {
      return JSON.parse(sessionStorage.getItem(TRAY_KEY) || "[]");
    } catch {
      return [];
    }
  }
  function saveTray(list) {
    try {
      sessionStorage.setItem(TRAY_KEY, JSON.stringify(list));
    } catch {
    }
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
        Spicetify,
        Core,
        Crawler: WayfinderCrawler,
        audioFeatures,
        getToken: token,
        creditsCache,
        log
      });
    }
    return sharedCrawlerAdapter;
  };
  async function tagGenres(tracks, progress, cancelled) {
    const adapter = getCrawlerAdapter();
    const tags =  new Map();
    const ids = [...new Set(tracks.flatMap((t) => t.artistIds).filter((id) => /^spotify:artist:[a-zA-Z0-9]+$/.test(id)))];
    let cursor = 0;
    async function worker() {
      while (cursor < ids.length && !cancelled()) {
        const id = ids[cursor++];
        const genres = await adapter.getArtistGenres(id);
        tags.set(id, genres);
        progress(tags.size, ids.length);
      }
    }
    await Promise.all(Array.from({ length: Math.min(6, ids.length) }, () => worker()));
    return tracks.map((t) => ({
      ...t,
      genres: [...new Set(t.artistIds.flatMap((id) => tags.get(id) || []))],
      genresIncomplete: !t.artistIds.length || t.artistIds.length < t.artists.length || t.artistIds.some((id) => !tags.get(id)?.length)
    }));
  }
  async function filterPlaylist(uri) {
    const ac = typeof AbortController === "function" ? new AbortController() : null;
    const cancelOpts = ac ? { onCancel: () => ac.abort() } : void 0;
    let snapshot, rows, tracks;
    try {
      WayfinderUI.progress(uri, "Reading playlist", "Checking track metadata…", null, cancelOpts);
      snapshot = await playlists.read(uri, true, { allowReadOnly: true });
      checkAborted(ac?.signal);
      rows = snapshot.items.filter((t) => supported(t) && !t.isLocal && !t.is_local);
      tracks = await describe(rows, (n, total) => WayfinderUI.progress(uri, "Analyzing tracks", n + " / " + total, total ? n / total * 100 : null, cancelOpts), ac?.signal);
    } catch (e) {
      if (isAbortError(e)) {
        WayfinderUI.clear(uri);
        say("Cancelled");
        return;
      }
      throw e;
    }
    if (!tracks.length) throw Error("No supported tracks to filter");
    WayfinderUI.clear(uri);
    tracks.forEach((track, i) => {
      track.artistIds = (rows[i].artists || []).map((a) => a.uri || (/^[a-zA-Z0-9]{22}$/.test(a.id) ? "spotify:artist:" + a.id : null)).filter(Boolean);
    });
    const choice = await WayfinderUI.filterModal(snapshot, tracks, tagGenres);
    if (!choice) return;
    const { rules, classified, existing, name } = choice;
    const { keep, remove, unknown } = WayfinderFilter.evaluate(classified, rules);
    const unverified = new Set(unknown.map((t) => t.uid));
    const matches = keep.filter((t) => !unverified.has(t.uid));
    if (!matches.length) throw Error("No confirmed matches");
    if (existing) {
      if (!snapshot.canEdit || !remove.length) throw Error("No editable selection");
      WayfinderUI.progress(uri, "Filtering playlist", "Verifying entries…");
      await WayfinderFilter.removeVerified(uri, snapshot, remove, playlists, Platform.PlaylistAPI);
      playlists.forgetOrder(uri);
      say("Removed " + remove.length + " tracks · Remaining order verified");
    } else {
      WayfinderUI.progress(uri, "Creating filtered copy", name);
      const copy = await createPlaylist([uri], name, matches.map((t) => t.uri));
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
    } catch {
    }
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
    try {
      return await runCrawler(extraUris);
    } finally {
      crawling = false;
    }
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
      const search = (mode) => {
        const ac = typeof AbortController === "function" ? new AbortController() : null;
        const cancelOpts = ac ? { onCancel: () => ac.abort() } : void 0;
        return WayfinderCrawler.crawl(cfg.seeds, adapter, {
          rounds: cfg.rounds,
          targetSize: cfg.targetSize,
          mode,
          includeSeeds: cfg.includeSeeds,
          signal: ac?.signal,
          onProgress: (p) => {
            const pct = p.totalRounds ? Math.min(95, Math.round(p.round / p.totalRounds * 90)) : null;
            WayfinderUI.progress(jobKey, `Finding tracks · Round ${p.round}/${p.totalRounds}`, `${p.phase} (${p.candidates} tracks · ${p.artistsExpanded ?? 0} artists)`, pct, cancelOpts);
          }
        });
      };
      let result = await search(cfg.mode);
      if (!result.tracks.length) {
        log("crawl empty", { stats: result.stats, diag: adapter.getDiagnostics?.() });
        throw Error(cfg.mode === "tight" ? "No verified matches in Tight. Try Balanced or different seeds." : "No tracks found from those seeds");
      }
      if (!result.stats.discoveries) throw Error("No new matches. Try Balanced or change your seeds.");
      WayfinderUI.clear(jobKey);
      let playlistName = cfg.name;
      let finalTracks = result.tracks;
      const offerBalanced = result.tracks.length < cfg.targetSize && cfg.mode === "tight";
      if (typeof WayfinderUI.crawlerPreviewModal === "function") {
        let preview = await WayfinderUI.crawlerPreviewModal(cfg, result, { offerBalanced });
        if (!preview) return;
        if (preview.action === "balanced") {
          const wider = await search("balanced");
          WayfinderUI.clear(jobKey);
          const improved = wider.stats.discoveries && wider.tracks.length > result.tracks.length;
          if (improved) result = wider;
          const subtitle = improved ? "Balanced" : "Tight · Balanced found no more tracks";
          preview = await WayfinderUI.crawlerPreviewModal(cfg, result, { offerBalanced: false, subtitle });
          if (!preview || preview.action !== "create") return;
        }
        playlistName = preview.name || cfg.name;
        finalTracks = preview.tracks || [];
        if (!finalTracks.length) return;
      } else if (result.tracks.length < cfg.targetSize) {
        const decision = await WayfinderUI.confirm(
          cfg.name,
          `Create ${result.tracks.length} of ${cfg.targetSize} requested tracks`,
          result.tracks.length,
          null,
          cfg.mode === "tight"
        );
        if (!decision) return;
        if (decision === "balanced") {
          const wider = await search("balanced");
          WayfinderUI.clear(jobKey);
          const improved = wider.stats.discoveries && wider.tracks.length > result.tracks.length;
          if (improved) result = wider;
          const label = improved ? "Balanced" : "Tight · Balanced found no more tracks";
          if (!await WayfinderUI.confirm(cfg.name, `Create ${result.tracks.length} of ${cfg.targetSize} tracks (${label})`, result.tracks.length)) return;
        }
        finalTracks = result.tracks;
      }
      let fluidityMsg = "";
      WayfinderUI.progress(jobKey, "Creating playlist", playlistName);
      const requested = finalTracks.map((t) => t.uri);
      const sources = cfg.seeds.filter((s) => s.type === "playlist" && s.uri).map((s) => s.uri);
      const newUri = await createPlaylist(sources, playlistName, requested);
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
            const groupByVibe = !!(dna && (dna.effectiveVibes >= 2 || dna.mixProfile === "open_format"));
            const order = await runOrder(v2Tracks, { preset: "auto", groupByVibe, dna });
            validateOrder(v2Tracks, order);
            const rep = Core.check(v2Tracks, order, { dna });
            const target = order.map((i) => v2Tracks[i]);
            WayfinderUI.clear(jobKey);
            if (await playlists.applyConfirmed(newUri, meta, target)) {
              finalTracks = order.map((i) => v2Tracks[i]);
              fluidityMsg = rep.fluidityScore == null ? " · limited data" : ` · fluidity ${rep.fluidityScore}/100`;
              mixSnapshots.set(newUri.split(":").pop(), {
                fluidityScore: rep.fluidityScore,
                profile: dna?.mixProfile,
                digests: order.map((i) => trackDigest(v2Tracks[i]))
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
      say(`Created "${playlistName}" · ${finalTracks.length} tracks · Audio coverage ${audio}%${expansion}${repeats}${credits}${fluidityMsg}`);
      log("crawl done", result.stats, adapter.getDiagnostics?.());
      return { newUri, ...result, tracks: finalTracks };
    } catch (e) {
      WayfinderUI.clear(jobKey);
      if (isAbortError(e)) {
        say("Search cancelled");
        return;
      }
      log("crawl error", e?.message || e, adapter.getDiagnostics?.());
      say(e?.message || "crawler failed", true);
    }
  }
  function hasMixingApi() {
    const api = Platform.PlaylistMixingAPI;
    return [
      "getComposedTransitionForTrackPair",
      "getCustomTransitionForTrackPair",
      "invalidateTransitionCache",
      "setTransitionForTrack",
      "playTransitionPreview",
      "stopTransitionPreview"
    ].every((k) => typeof api?.[k] === "function");
  }
  async function tuneTransitions(uri, { autoApply = false, audioTracks = null, notify = false } = {}) {
    const api = Platform.PlaylistMixingAPI;
    const T = WayfinderTransitions;
    if (!hasMixingApi())
      throw Error("This Spotify client does not expose the Mix editor.");
    const read = async () => {
      const snapshot = await playlists.read(uri);
      if (!snapshot.customMix) throw Error("Enable Mix on a playlist you own with editable transitions.");
      return snapshot.items;
    };
    if (autoApply && !notify) await new Promise((resolve) => setTimeout(resolve, 350));
    const items = await read();
    const supportedItems = items.filter(supported);
    const lyrKeys = [...new Set(supportedItems.map((it) => "lyr:" + it.uri.split(":")[2]))];
    const styles = {
      1: "Fade",
      2: "EQ swap",
      3: "Bass swap",
      4: "Bass swap + filter in",
      5: "Bass swap + filter out",
      6: "Bass swap + echo",
      8: "Filter out",
      9: "Filter in",
      10: "Filter in/out",
      11: "Cut"
    };
    const ids = Object.keys(styles).map(Number);
    const limited = (e) => Number(e?.status ?? e?.code) === 429;
    const [described, lyrStored, maxLen, styleRes] = await Promise.all([
      Array.isArray(audioTracks) && audioTracks.length ? Promise.resolve(audioTracks) : describe(supportedItems).catch(() => []),
      cacheGet(lyrKeys).catch(() => ({})),
      api.getMaxTransitionLength?.().catch((e) => {
        if (limited(e)) throw e;
        return void 0;
      }),
      api.getStylesForPresetIds?.(ids).catch((e) => {
        if (limited(e)) throw e;
        return null;
      })
    ]);
    const audioByUri = new Map();
    for (const t of described || []) {
      if (t?.uri) audioByUri.set(t.uri, t);
    }
    const withAudio = (item) => {
      const m = audioByUri.get(item?.uri);
      return m ? { ...item, bpm: m.bpm, cam: m.cam, energy: m.energy, timeSignature: m.timeSignature, instrumentalness: m.instrumentalness, speechiness: m.speechiness } : item;
    };
    const stats = { custom: 0, missing: 0, unavailable: 0, styles: [], max: maxLen };
    if (styleRes?.presetStyles?.length === ids.length)
      stats.styles = ids.filter((id, i) => styleRes.presetStyles[i]?.volumeStyle).map((id) => ({ id, name: styles[id] }));
    const lyricMem = new Map();
    for (const it of supportedItems) {
      const tid = it.uri.split(":")[2];
      const rec = lyrStored["lyr:" + tid];
      if (Array.isArray(rec)) lyricMem.set(it.uri, rec);
    }
    const lyricInFlight = new Map();
    const freshLyrics = Object.create(null);
    let lyricCooldown = false;
    function vocals(t) {
      if (lyricMem.has(t.uri)) return Promise.resolve(lyricMem.get(t.uri));
      if (lyricInFlight.has(t.uri)) return lyricInFlight.get(t.uri);
      if (lyricCooldown || !Spicetify.CosmosAsync?.get) return Promise.resolve(null);
      const p = (async () => {
        const tid = t.uri.split(":")[2];
        const image = t.album?.images?.[0]?.url || t.images?.[0]?.url || "";
        const path = image ? "/image/" + encodeURIComponent(image) : "";
        let timing = null;
        try {
          const data = await Promise.race([
            Spicetify.CosmosAsync.get("https://spclient.wg.spotify.com/color-lyrics/v2/track/" + tid + path + "?format=json&vocalRemoval=false"),
            new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 6e3))
          ]);
          if ([401, 403, 429].includes(Number(data?.code ?? data?.status))) lyricCooldown = true;
          timing = T.intervals(data?.lyrics, t.duration?.milliseconds);
        } catch (e) {
          if ([401, 403, 429].includes(Number(e?.status ?? e?.code))) lyricCooldown = true;
        }
        lyricMem.set(t.uri, timing);
        if (Array.isArray(timing)) freshLyrics["lyr:" + tid] = timing;
        lyricInFlight.delete(t.uri);
        return timing;
      })();
      lyricInFlight.set(t.uri, p);
      return p;
    }
    const rows = [];
    let autoCancelled = false;
    const totalPairs = Math.max(0, items.length - 1);
    const scan = autoApply ? {
      cancelled: () => autoCancelled,
      update: (done, total) => WayfinderUI.progress(uri, "Tuning DJ transitions", `Scanning ${done} / ${total}`, total ? Math.round(done / total * 100) : null, { onCancel: () => { autoCancelled = true; } }),
      close: () => WayfinderUI.clear(uri)
    } : WayfinderUI.scanStatus();
    let cursor = 0;
    let done = 0;
    let rateLimitErr = null;
    try {
      api.invalidateTransitionCache(uri);
      const worker = async () => {
        while (cursor < totalPairs && !scan.cancelled() && !rateLimitErr) {
          const i = cursor++;
          const a = withAudio(items[i]), b = withAudio(items[i + 1]);
          if (!supported(a) || !supported(b) || !a.duration?.milliseconds || !b.duration?.milliseconds) {
            stats.unavailable++;
            scan.update(++done, totalPairs, rows.length);
            continue;
          }
          const ctx = T.context(a, b);
          let current;
          let A = null, B = null;
          try {
            const guardRpc = (p) => Promise.race([p, new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 6e3))]);
            if (await guardRpc(api.getCustomTransitionForTrackPair(uri, a.uri, b.uri, ctx))) {
              stats.custom++;
              scan.update(++done, totalPairs, rows.length);
              continue;
            }
            [current, A, B] = await Promise.all([
              guardRpc(api.getComposedTransitionForTrackPair(uri, a.uri, b.uri, ctx)),
              vocals(a),
              vocals(b)
            ]);
          } catch (e) {
            if (limited(e)) {
              rateLimitErr = e;
              return;
            }
            stats.unavailable++;
            scan.update(++done, totalPairs, rows.length);
            continue;
          }
          if (scan.cancelled() || rateLimitErr) return;
          const o = current?.overlap;
          const base = T.recipe(current, a, b, o?.startBMs < 0 ? { ...o, startBMs: 0 } : o);
          if (!base) {
            stats.unavailable++;
            scan.update(++done, totalPairs, rows.length);
            continue;
          }
          if (!A || !B) stats.missing++;
          const choices = [];
          if (T.needsAttention(a, b, current.overlap, A, B) && api.getAutoTransitionCandidatesForTrackPair) {
            try {
              const pair = await Promise.race([
                api.getAutoTransitionCandidatesForTrackPair(a.uri, b.uri, ctx),
                new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 6e3))
              ]);
              if (pair?.autoTransition) choices.push(pair.autoTransition);
              if (pair?.beatmatchedCandidate && pair.beatmatchOverrideAllowed !== false) choices.push(pair.beatmatchedCandidate);
            } catch (e) {
              if (limited(e)) {
                rateLimitErr = e;
                return;
              }
            }
          }
          if (scan.cancelled() || rateLimitErr) return;
          const candidate = T.plan(a, b, current, choices, A, B, { styles: stats.styles });
          const proposed = stats.max > 0 && candidate?.transition.overlap.durationMs > stats.max ? null : candidate;
          const activeTransition = proposed?.transition || base;
          const recommendedStyle = proposed?.recommendedStyle || T.recommendStyle?.(a, b, activeTransition.overlap, T.clashMs(activeTransition.overlap, A, B), stats.styles) || null;
          rows.push({
            a,
            b,
            index: i,
            current,
            base,
            transition: base,
            choices,
            linesA: A,
            linesB: B,
            ...proposed,
            recommendedStyle,
            suggested: proposed?.transition,
            selected: !!proposed
          });
          scan.update(++done, totalPairs, rows.length);
        }
      };
      await Promise.all(Array.from({ length: Math.min(8, totalPairs) }, () => worker()));
      if (rateLimitErr) throw rateLimitErr;
      if (scan.cancelled()) return 0;
    } finally {
      scan.close();
      if (Object.keys(freshLyrics).length) {
        cachePut(freshLyrics).catch(() => {});
      }
    }
    rows.sort((x, y) => x.index - y.index);
    if (!rows.length) {
      if (autoApply) {
        if (notify) say("All transitions already look clean.");
        return 0;
      }
      throw Error("No editable Auto transitions found. Existing custom transitions were preserved.");
    }
    let savedTotal = 0;
    const onSave = async (batch, onProgress, saveOpts) => {
      const count = await T.save(api, uri, batch, read, onProgress, saveOpts);
      savedTotal += count;
      return count;
    };
    if (autoApply) {
      const proposedRows = rows.filter((r) => r.suggested).map((r) => ({ ...r, transition: r.suggested }));
      const safeBatch = [];
      for (const row of proposedRows) {
        const prev = safeBatch.at(-1);
        if (!prev || prev.index + 1 !== row.index || !T.collision([prev, row])) safeBatch.push(row);
      }
      if (!safeBatch.length) {
        if (notify) say("All transitions already look clean.");
        return 0;
      }
      const saveAc = typeof AbortController === "function" ? new AbortController() : null;
      const saveCancelOpts = saveAc ? { onCancel: () => saveAc.abort() } : void 0;
      const saveStart = Date.now();
      const formatEta = (doneCount, totalCount, info) => {
        const skippedSuffix = info?.skipped ? ` · ${info.skipped} skipped` : "";
        if (doneCount < 3 || doneCount >= totalCount) return `${doneCount} / ${totalCount}${skippedSuffix}`;
        const remainSec = Math.max(1, Math.round((Date.now() - saveStart) / doneCount * (totalCount - doneCount) / 1e3));
        const eta = remainSec >= 60 ? `~${Math.floor(remainSec / 60)}m ${remainSec % 60}s left` : `~${remainSec}s left`;
        return `${doneCount} / ${totalCount} · ${eta}${skippedSuffix}`;
      };
      try {
        WayfinderUI.progress(uri, "Applying DJ transitions", `0 / ${safeBatch.length}`, 0, saveCancelOpts);
        await onSave(
          safeBatch,
          (n, total, info) => WayfinderUI.progress(uri, "Applying DJ transitions", formatEta(n, total, info), total ? Math.round(n / total * 100) : null, saveCancelOpts),
          { fast: true, signal: saveAc?.signal }
        );
      } finally {
        WayfinderUI.clear(uri);
        log("auto-tune save", { saved: savedTotal, total: safeBatch.length, ms: Date.now() - saveStart });
      }
      if (notify && savedTotal > 0) {
        say(`Auto-tuned ${savedTotal} transition${savedTotal === 1 ? "" : "s"}. Playlist order unchanged.`);
      }
      return savedTotal;
    }
    const selected = await WayfinderUI.tune(rows, stats, api, uri, onSave);
    if (selected?.length) {
      await onSave(selected, (n, total) => WayfinderUI.progress(uri, "Saving transitions", n + " / " + total, total ? n / total * 100 : null));
    }
    if (savedTotal > 0) {
      say(`Verified ${savedTotal} custom transition${savedTotal === 1 ? "" : "s"}. Playlist order unchanged.`);
    }
    return savedTotal;
  }
  const { activePlaylistUri, openHub, syncBarAndHub, refreshOpenHub } = createHubController({
    Platform,
    playlists,
    WayfinderUI,
    loadTray,
    start,
    filterPlaylist,
    tuneTransitions,
    openCrawler,
    addToTray
  });
  Spicetify.SVGIcons["wayfinder"] = '<g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><circle cx="1.8" cy="10" r="1.15"/><path d="M3 10h1V7a.8.8 0 0 1 1.6 0v5a.8.8 0 0 0 1.6 0V4a.8.8 0 0 1 1.6 0v7a.8.8 0 0 0 1.6 0V7a.8.8 0 0 1 1.6 0v2l2.5-3.5"/></g><path fill="currentColor" d="M12.3 4.8 16 3.6 15.2 7Z"/>';
  const { Item, SubMenu } = Spicetify.ContextMenu;
  const filterAction = () => new Item(
    "Filter playlist",
    ([uri]) => playlists.run(uri, () => filterPlaylist(uri)),
    (uris) => uris.length === 1 && URI.isPlaylistV1OrV2(uris[0]),
    "wayfinder"
  );
  new SubMenu("Wayfinder", [
    new Item("Mix existing playlist", ([uri]) => start(uri, true), ([uri]) => URI.isPlaylistV1OrV2(uri)),
    new Item("Create mixed copy", ([uri]) => start(uri), ([uri]) => URI.isPlaylistV1OrV2(uri)),
    new Item(
      "Undo last reorder",
      ([uri]) => playlists.run(uri, () => playlists.restore(uri)),
      ([uri]) => URI.isPlaylistV1OrV2(uri) && playlists.canUndo(uri)
    ),
    new Item("Find matching tracks", (uris) => openCrawler(uris)),
    new Item("Add to seed tray", (uris) => addToTray(uris)),
    new Item("Open seed tray", () => openCrawler([])),
    new Item(
      "Auto-tune transitions",
      ([uri]) => playlists.run(uri, () => tuneTransitions(uri, { autoApply: true, notify: true })),
      ([uri]) => URI.isPlaylistV1OrV2(uri)
    ),
    new Item(
      "Tune transitions",
      ([uri]) => playlists.run(uri, () => tuneTransitions(uri)),
      ([uri]) => URI.isPlaylistV1OrV2(uri)
    ),
    ...["Resume reorder", "Restore original order"].map((label, i) => new Item(
      label,
      ([uri]) => playlists.run(uri, () => playlists.recover(uri, i === 1)),
      ([uri]) => URI.isPlaylistV1OrV2(uri) && playlists.canResume(uri)
    )),
    filterAction()
  ], (uris) => uris.length >= 1 && uris.every((u) => !!seedTypeFromUri(u)), false, "wayfinder").register();
  filterAction().register?.();
  if (Spicetify.Topbar?.Button)
    new Spicetify.Topbar.Button("Wayfinder Hub", "wayfinder", () => openHub(activePlaylistUri() ? "order" : "discover"));
  window.Wayfinder = { run: start, crawl: openCrawler, openHub, loadTracks, core: Core, crawler: WayfinderCrawler, presets: Core.ARC_PRESETS };
  log("loaded");
}
