export function createHubController({
  Platform,
  playlists,
  WayfinderUI,
  loadTray,
  start,
  filterPlaylist,
  sortOrShufflePlaylist,
  dedupePlaylist,
  tuneTransitions,
  openCrawler,
  addToTray
}) {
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
        onOpenTray: () => openCrawler([])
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
      onSortShuffle: (metric) => playlists.run(uri, () => sortOrShufflePlaylist(uri, metric)),
      onDedupe: () => playlists.run(uri, () => dedupePlaylist(uri)),
      onGenreFilter: () => playlists.run(uri, () => filterPlaylist(uri, "genre")),
      onVibeFilter: () => playlists.run(uri, () => filterPlaylist(uri, "vibe")),
      onCustomFilter: (preset) => playlists.run(uri, () => filterPlaylist(uri, "custom", preset)),
      onFilter: () => playlists.run(uri, () => filterPlaylist(uri, "custom")),
      onAutoTune: () => playlists.run(uri, () => tuneTransitions(uri, { autoApply: true, notify: true })),
      onTune: () => playlists.run(uri, () => tuneTransitions(uri)),
      onResume: () => playlists.run(uri, () => playlists.recover(uri, false)),
      onRollback: () => playlists.run(uri, () => playlists.recover(uri, true)),
      onUndo: () => playlists.run(uri, () => playlists.restore(uri)),
      onCrawlHere: () => openCrawler([uri]),
      onAddTray: async () => {
        await addToTray([uri]);
        refreshOpenHub();
      },
      onOpenTray: () => openCrawler([])
    };
  }
  async function loadHubMeta(uri) {
    if (!uri) return null;
    try {
      const m = await Platform.PlaylistAPI.getMetadata(uri);
      if (!m) return null;
      const isMix = m.formatListData?.attributes?.mix === "true";
      const canEdit = typeof m.canEditItems === "boolean" ? m.canEditItems : m.canAdd ?? m.isOwnedBySelf;
      return {
        name: m.name,
        canEdit,
        isMix,
        customMix: m.isOwnedBySelf === true && isMix && m.formatListData?.attributes?.["mix-type"] !== "only-auto"
      };
    } catch {
      return null;
    }
  }
  let hubReqSeq = 0;
  async function refreshOpenHub() {
    if (!WayfinderUI.isHubOpen?.()) return;
    const uri = activePlaylistUri();
    const seq = ++hubReqSeq;
    const meta = uri ? await loadHubMeta(uri) : null;
    if (seq === hubReqSeq && activePlaylistUri() === uri && WayfinderUI.isHubOpen?.()) {
      WayfinderUI.refreshHub?.(makeHubContext(uri, meta));
    }
  }
  async function openHub(preferredTab) {
    const uri = activePlaylistUri();
    WayfinderUI.toggleHub?.(makeHubContext(uri), preferredTab);
    if (!uri || !WayfinderUI.isHubOpen?.()) return;
    const seq = ++hubReqSeq;
    const meta = await loadHubMeta(uri);
    if (seq === hubReqSeq && activePlaylistUri() === uri && WayfinderUI.isHubOpen?.()) {
      WayfinderUI.refreshHub?.(makeHubContext(uri, meta));
    }
  }
  function isOwnNode(node) {
    if (!node || node.nodeType !== 1) return false;
    return Boolean(
      node.classList?.contains("wayfinder-hub") || node.classList?.contains("wayfinder-stack") || node.classList?.contains("wayfinder-bar-btn") || node.classList?.contains("wayfinder-year") || node.closest?.(".wayfinder-hub, .wayfinder-stack, .wayfinder-confirm, .wayfinder-year")
    );
  }
  function syncBarAndHub() {
    if (typeof document.querySelector !== "function") return;
    const uri = activePlaylistUri();
    const bar = document.querySelector('[data-testid="action-bar-row"]');
    if (bar && uri) {
      let btn = bar.querySelector(".wayfinder-bar-btn");
      if (!btn) {
        const created = document.createElement("button");
        created.type = "button";
        created.className = "wayfinder-bar-btn";
        created.setAttribute("aria-label", "Open Wayfinder Hub");
        const mark = document.createElement("i");
        mark.className = "wayfinder-mark";
        mark.style.cssText = "width:26px;height:16px";
        const lbl = document.createElement("span");
        lbl.textContent = "Wayfinder";
        const dot2 = document.createElement("span");
        dot2.className = "wayfinder-bar-dot";
        dot2.style.display = "none";
        created.append(mark, lbl, dot2);
        created.onclick = () => openHub();
        bar.append(created);
        btn = created;
      }
      const dot = btn.querySelector(".wayfinder-bar-dot");
      const wantDisplay = playlists.canResume(uri) ? "" : "none";
      if (dot instanceof HTMLElement && dot.style.display !== wantDisplay) dot.style.display = wantDisplay;
    }
  }
  if (typeof MutationObserver === "function" && typeof document.querySelector === "function") {
    let barTimer = null;
    const scheduleBar = () => {
      if (barTimer) return;
      barTimer = setTimeout(() => {
        barTimer = null;
        syncBarAndHub();
      }, 250);
    };
    const obs = new MutationObserver((muts) => {
      const uri = activePlaylistUri();
      if (!uri) return;
      if (Array.isArray(muts) && muts.length) {
        const relevant = muts.some((m) => {
          if (isOwnNode(m.target)) return false;
          const touched = [...m.addedNodes || [], ...m.removedNodes || []];
          if (touched.length && touched.every(isOwnNode)) return false;
          return true;
        });
        if (!relevant) return;
      }
      const bar = document.querySelector('[data-testid="action-bar-row"]');
      if (bar && bar.querySelector(".wayfinder-bar-btn")) return;
      scheduleBar();
    });
    const target = document.querySelector(".Root__main-view") || document.body;
    if (target) obs.observe(target, { childList: true, subtree: true });
    Platform.History?.listen?.(() => {
      WayfinderUI.closeHub?.();
      scheduleBar();
    });
    scheduleBar();
  }
  return { activePlaylistUri, makeHubContext, loadHubMeta, openHub, syncBarAndHub, refreshOpenHub };
}
