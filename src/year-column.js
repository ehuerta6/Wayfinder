// "Year" column in playlist track lists: the release year of each track, right before the duration.
export async function initYearColumn({ WayfinderPlaylist, WayfinderUI, skipMount = false, onReady = null }) {
  while (!window.Spicetify?.Platform?.PlaylistAPI || !Spicetify.Platform.History) await new Promise((r) => setTimeout(r, 300));
  const { Platform } = Spicetify;
  const YEAR_WIDTH = 64;
  const NATIVE = ["main-trackList-rowSectionIndex", "main-trackList-rowSectionStart", "main-trackList-rowSectionVariable", "main-trackList-rowSectionEnd"];

  // Years for the playlist on screen: track uri -> year
  let years = { uri: null, map: new Map(), loading: null, missesAt: 0 };
  const playlistUri = () => {
    const m = /^\/playlist\/([A-Za-z0-9]+)/.exec(Platform.History.location?.pathname || "");
    return m ? `spotify:playlist:${m[1]}` : null;
  };
  async function loadYears(uri) {
    const contents = await Platform.PlaylistAPI.getContents(uri, { offset: 0, limit: 10000 });
    const map = new Map();
    for (const it of contents.items || []) {
      if (!it) continue;
      const iso = it.release?.isoString || it.album?.releaseDate?.isoString;
      if (it.uri && iso) map.set(it.uri, iso.slice(0, 4));
    }
    return map;
  }
  function ensureYears(uri) {
    if (years.uri === uri && !years.loading) return;
    if (years.uri === uri && years.loading) return;
    years = { uri, map: new Map(), loading: null, missesAt: 0 };
    years.loading = loadYears(uri).then((map) => { if (years.uri === uri) { years.map = map; years.loading = null; refresh(true); } })
      .catch((e) => { console.warn("[Wayfinder] years", e); years.loading = null; });
  }

  // Track uri behind a row: walk up the React fiber to the component that renders the track
  function rowTrackUri(row) {
    const key = Object.keys(row).find((k) => k.startsWith("__reactFiber"));
    let f = key && row[key];
    for (let d = 0; f && d < 20; d++, f = f.return) {
      const p = f.memoizedProps;
      if (!p || typeof p !== "object") continue;
      for (const v of [p.uri, p.item?.uri, p.track?.uri, p.value?.item?.uri]) {
        if (typeof v === "string" && v.startsWith("spotify:track:")) return v;
      }
    }
    return null;
  }

  const nativeCells = (row) => [...row.children].filter((c) => !c.classList.contains("wayfinder-year") && NATIVE.some((n) => c.classList.contains(n)) && getComputedStyle(c).display !== "none");

  // Keep Spotify's proportions, add a fixed-width year track before [last]
  function templateFor(header) {
    const cells = nativeCells(header);
    if (cells.length < 3) return null;
    const w = cells.map((c) => c.getBoundingClientRect().width);
    const last = Math.max(w[w.length - 1], 1);
    const parts = [`[index] ${Math.round(w[0])}px`, `[first] ${(w[1] / last).toFixed(3)}fr`];
    for (let i = 2; i < cells.length - 1; i++) parts.push(`[var${i - 1}] ${(w[i] / last).toFixed(3)}fr`);
    parts.push(`[var${cells.length - 2}] ${YEAR_WIDTH}px`, "[last] minmax(120px,1fr)");
    return { key: cells.length, css: parts.join(" ") };
  }

  function addCell(row, isHeader) {
    const end = row.querySelector(":scope > .main-trackList-rowSectionEnd");
    if (!end) return null;
    let cell = row.querySelector(":scope > .wayfinder-year");
    // Spotify may insert its own cells after ours when it re-renders a row: keep ours right before the duration
    if (cell && cell.nextElementSibling !== end) row.insertBefore(cell, end);
    if (!cell) {
      cell = document.createElement("div");
      cell.className = "main-trackList-rowSectionVariable wayfinder-year";
      cell.setAttribute("role", isHeader ? "columnheader" : "gridcell");
      cell.style.cssText = "display:flex;align-items:center;";
      const span = document.createElement("span");
      span.className = isHeader ? "wayfinder-year-head" : "wayfinder-year-text";
      cell.appendChild(span);
      if (isHeader) {
        cell.style.cursor = "pointer";
        cell.title = "Sort this playlist by release year";
        cell.addEventListener("click", () => sortByYear(playlistUri()));
      }
      row.insertBefore(cell, end);
    }
    return cell;
  }

  // One stylesheet rule per track list. Spotify re-renders rows and resets inline styles; a rule survives that.
  const rules = new Map(); // grid id -> css
  let gridSeq = 0;
  function writeRules() {
    sheet.textContent = BASE_CSS + [...rules].map(([id, css]) =>
      `[data-wayfinder-grid="${id}"] :is(.main-trackList-trackListHeaderRow,.main-trackList-trackListRow){grid-template-columns:${css}!important}`).join("\n");
  }

  function apply(grid, force) {
    const header = grid.querySelector(".main-trackList-trackListHeaderRow");
    if (!header) return;
    const id = grid.dataset.wayfinderGrid || (grid.dataset.wayfinderGrid = String(++gridSeq));
    const count = nativeCells(header).length;
    if (force || grid.dataset.wayfinderYearKey !== String(count) || !rules.has(id)) {
      const t = templateFor(header);
      if (!t) return;
      grid.dataset.wayfinderYearKey = String(t.key);
      if (rules.get(id) !== t.css) { rules.set(id, t.css); writeRules(); }
    }
    const head = addCell(header, true);
    if (head && head.firstChild.textContent !== "Year") head.firstChild.textContent = "Year";
    let misses = 0;
    for (const row of grid.querySelectorAll(".main-trackList-trackListRow")) {
      const cell = addCell(row, false);
      if (!cell) continue;
      const uri = row.dataset.wayfinderUri || (row.dataset.wayfinderUri = rowTrackUri(row) || "");
      const y = uri ? years.map.get(uri) : null;
      if (!y && uri && !years.loading) misses++;
      if (cell.firstChild.textContent !== (y || "")) cell.firstChild.textContent = y || "";
    }
    // Rows recycle while scrolling: a new uri on a reused row needs a fresh lookup
    for (const row of grid.querySelectorAll(".main-trackList-trackListRow[data-wayfinder-uri]")) {
      const now = rowTrackUri(row);
      if (now && now !== row.dataset.wayfinderUri) {
        row.dataset.wayfinderUri = now;
        const txt = row.querySelector(".wayfinder-year-text");
        if (txt) txt.textContent = years.map.get(now) || "";
      }
    }
    // Prune stale rules for detached grids on long sessions
    if (rules.size > 8) {
      let pruned = false;
      for (const gridId of rules.keys()) {
        if (!document.querySelector(`[data-wayfinder-grid="${gridId}"]`)) {
          rules.delete(gridId);
          pruned = true;
        }
      }
      if (pruned) writeRules();
    }
    // A track added to the playlist after loading: reload, at most every 10 s
    const curUri = playlistUri();
    if (misses && curUri && Date.now() - years.missesAt > 10000) {
      years.missesAt = Date.now();
      years.uri = null;
      ensureYears(curUri);
    }
  }

  // Click on "Year": reorder the playlist itself by release year (Spotify has no year sort for playlists).
  const direction = new Map();
  function sortByYear(uri) {
    if (!uri) return;
    return WayfinderPlaylist.run(uri, async () => {
      const snapshot = await WayfinderPlaylist.read(uri);
      const asc = direction.get(uri) !== "asc";
      const year = (it) => (it.release?.isoString || it.album?.releaseDate?.isoString || "").slice(0, 4);
      const target = snapshot.items.slice().sort((a, b) => {
        const x = year(a), y = year(b);
        if (!x || !y) return Number(!x) - Number(!y);
        return asc ? x.localeCompare(y) : y.localeCompare(x);
      });
      if (!await WayfinderUI.confirm(snapshot.name, "Sort by year", target.length)) return;
      if (!await WayfinderPlaylist.applyConfirmed(uri, snapshot, target)) return;
      direction.set(uri, asc ? "asc" : "desc");
      // Show the playlist in its own order ("Custom order"), not in a view sort like "Recently added"
      const L = Platform.LocalStorageAPI;
      const st = { ...(L?.getItem("sortedState") || {}) };
      if (st[uri]) { delete st[uri]; L.setItem("sortedState", st); }
      Spicetify.showNotification(`Wayfinder: sorted by year, ${asc ? "oldest" : "newest"} first`);
    });
  }

  function clear() {
    document.querySelectorAll(".wayfinder-year").forEach((c) => c.remove());
    if (rules.size) { rules.clear(); writeRules(); }
  }

  let timer = null, refreshTimer = null, pendingForce = false, busy = false, observer = null;
  function refresh(force) {
    if (busy) return;
    busy = true;
    try { refreshNow(force); }
    finally {
      observer?.takeRecords?.();
      busy = false;
    }
  }
  function scheduleRefresh(force = false, delay = 100) {
    pendingForce = pendingForce || force;
    if (refreshTimer) return;
    refreshTimer = setTimeout(() => {
      const f = pendingForce;
      refreshTimer = null;
      pendingForce = false;
      refresh(f);
    }, delay);
  }
  function refreshNow(force) {
    const uri = playlistUri();
    if (!uri) return clear();
    ensureYears(uri);
    document.querySelectorAll(".main-trackList-trackListHeaderRow").forEach((h) => {
      const grid = h.closest('[role="grid"]') || h.parentElement?.parentElement;
      if (grid) apply(grid, force);
    });
  }
  const BASE_CSS = `.wayfinder-year-text{color:var(--text-subdued,#a7a7a7);font-size:.875rem;font-variant-numeric:tabular-nums}
.wayfinder-year-head{color:var(--text-subdued,#a7a7a7);font-size:.875rem}
.wayfinder-year[role="columnheader"]:hover .wayfinder-year-head{color:var(--text-base,#fff)}
.main-trackList-trackListRow:hover .wayfinder-year-text,.main-trackList-selected .wayfinder-year-text{color:var(--text-base,#fff)}
`;
  onReady?.({ sortByYear });
  if (skipMount) return { sortByYear };
  const sheet = document.createElement("style");
  sheet.textContent = BASE_CSS;
  document.head?.appendChild(sheet);
  const isYearNode = (n) => n?.nodeType === 1 && (n.classList?.contains("wayfinder-year") || Boolean(n.closest?.(".wayfinder-year")));
  // Only react to changes inside track lists; ignore our own year cells and debounce bursts
  observer = new MutationObserver((muts) => {
    if (busy || !playlistUri()) return;
    for (const m of muts) {
      const t = /** @type {any} */ (m.target);
      if (t.nodeType !== 1 || isYearNode(t)) continue;
      const touched = [...m.addedNodes, ...m.removedNodes];
      if (touched.length && touched.every(isYearNode)) continue;
      if (t.closest?.('[role="grid"]') || [...m.addedNodes].some((/** @type {any} */ n) => n.nodeType === 1 && (n.matches?.('[role="grid"], .main-trackList-trackListRow, .main-trackList-trackListHeaderRow') || n.querySelector?.(".main-trackList-trackListHeaderRow")))) {
        scheduleRefresh(false, 100);
        return;
      }
    }
  });
  const obsRoot = document.querySelector(".Root__main-view") || document.body;
  if (obsRoot) observer.observe(obsRoot, { childList: true, subtree: true });
  window.addEventListener("resize", () => { clearTimeout(timer); timer = setTimeout(() => scheduleRefresh(true, 0), 200); });
  Platform.History.listen(() => scheduleRefresh(true, 300));
  scheduleRefresh(true, 0);
  return { sortByYear };
}
