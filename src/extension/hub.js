// Action bar button and Wayfinder Hub drawer controller.
export function createHubController({
  Platform,
  playlists,
  WayfinderUI,
  loadTray,
  start,
  filterPlaylist,
  tuneTransitions,
  openCrawler,
  addToTray,
}) {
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
      let btn = /** @type {HTMLButtonElement | null} */ (bar.querySelector(".wayfinder-bar-btn"));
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
      const dot = /** @type {HTMLElement | null} */ (btn.querySelector(".wayfinder-bar-dot"));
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

  return { activePlaylistUri, makeHubContext, loadHubMeta, openHub, syncBarAndHub };
}
