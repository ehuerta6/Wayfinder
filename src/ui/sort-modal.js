import { trackArt } from "./track-art.js";
import { element } from "./dom.js";
export function createSortModal(WayfinderCore, WayfinderSort) {
  return function sortModal(snapshot, tracks, enrich, initial = "playcount") {
    const dialog = element("dialog", "", "wf-studio");
    dialog.setAttribute("aria-label", "Sort & Smart Shuffle");
    let closed = false;
    let loading = false;
    let result = null;
    let mode = "sort";
    let shuffleMode = "artist";
    let shuffleSeed = Date.now() & 65535;
    let currentOrder = tracks.map((_, i) => i);
    let query = "";
    const loadedNeeds = new Set();
    const head = element("div", "", "wf-st-head");
    const headLeft = element("div", "", "wf-st-head-left");
    headLeft.append(
      element("h2", "Sort & Smart Shuffle"),
      element("span", snapshot.name, "wf-st-pl-pill")
    );
    const closeX = element("button", "✕", "wf-st-close");
    closeX.type = "button";
    head.append(headLeft, closeX);
    const toolbar = element("div", "", "wf-st-toolbar");
    const tabsWrap = element("div", "", "wf-st-tabs");
    const searchInput = element("input", "", "wf-st-search");
    searchInput.type = "search";
    searchInput.placeholder = "Filter preview tracks…";
    toolbar.append(tabsWrap, searchInput);
    const modeBtns = {};
    for (const [id, label] of [["sort", "Sort by Metric"], ["shuffle", "Smart Shuffle"]]) {
      const btn = element("button", label, "wf-st-tab" + (mode === id ? " is-active" : ""));
      btn.type = "button";
      btn.onclick = () => {
        mode = id;
        for (const [k, b] of Object.entries(modeBtns)) b.className = "wf-st-tab" + (k === mode ? " is-active" : "");
        sortControls.hidden = mode !== "sort";
        shuffleControls.hidden = mode !== "shuffle";
        recompute();
      };
      modeBtns[id] = btn;
      tabsWrap.append(btn);
    }
    const split = element("div", "", "wf-st-split");
    const leftPane = element("div", "", "wf-st-pane");
    const sortControls = element("div");
    sortControls.style.cssText = "display:flex;flex-direction:column;gap:10px";
    const metricSelect = element("select", "", "wf-st-select");
    for (const m of WayfinderSort.SORT_METRICS) {
      const opt = element("option", m.label);
      opt.value = m.id;
      metricSelect.append(opt);
    }
    const dirRow = element("div", "", "wf-st-pills");
    let direction = "desc";
    const dirBtns = {};
    for (const [v, lbl] of [["desc", "High → Low"], ["asc", "Low → High"]]) {
      const btn = element("button", lbl, "wf-st-chip-btn" + (direction === v ? " is-on" : ""));
      btn.type = "button";
      btn.onclick = () => {
        direction = v;
        for (const [k, b] of Object.entries(dirBtns)) b.className = "wf-st-chip-btn" + (k === direction ? " is-on" : "");
        recompute();
      };
      dirBtns[v] = btn;
      dirRow.append(btn);
    }
    const loadBtn = element("button", "Load Metric Data", "wf-st-chip-btn");
    loadBtn.type = "button";
    loadBtn.style.display = "none";
    sortControls.append(
      element("div", "Sort Metric", "wf-st-sec-title"),
      metricSelect,
      element("div", "Direction", "wf-st-sec-title"),
      dirRow,
      loadBtn
    );
    const shuffleControls = element("div");
    shuffleControls.hidden = true;
    shuffleControls.style.cssText = "display:flex;flex-direction:column;gap:10px";
    const shufPills = element("div", "", "wf-st-pills");
    const shufBtns = {};
    for (const [id, lbl] of [["artist", "Artist-Spaced Shuffle"], ["vibe_flow", "Vibe & Flow Shuffle"]]) {
      const btn = element("button", lbl, "wf-st-chip-btn" + (shuffleMode === id ? " is-on" : ""));
      btn.type = "button";
      btn.onclick = () => {
        shuffleMode = id;
        for (const [k, b] of Object.entries(shufBtns)) b.className = "wf-st-chip-btn" + (k === shuffleMode ? " is-on" : "");
        recompute();
      };
      shufBtns[id] = btn;
      shufPills.append(btn);
    }
    const rerollBtn = element("button", "Re-shuffle Order", "wf-st-chip-btn");
    rerollBtn.type = "button";
    rerollBtn.onclick = () => {
      shuffleSeed = (shuffleSeed + 7919) & 65535;
      recompute();
    };
    shuffleControls.append(
      element("div", "Shuffle Algorithm", "wf-st-sec-title"),
      shufPills,
      rerollBtn
    );
    const nameInput = element("input", "", "wf-st-input");
    nameInput.type = "text";
    nameInput.maxLength = 100;
    const noteText = element("small", "Sorting in place keeps each entry’s date and contributor. Copies start with new dates and attribution.");
    noteText.style.cssText = "color:#9a9a9a;line-height:1.45;font-size:12px";
    leftPane.append(
      sortControls,
      shuffleControls,
      element("div", "Copy Playlist Name", "wf-st-sec-title"),
      nameInput,
      noteText
    );
    const rightPane = element("div", "", "wf-st-pane-table");
    const thead = element("div", "", "wf-st-thead cols-track");
    const hIdx = element("span", "#");
    const hTrk = element("span", "Track");
    const hVal = element("span", "Metric");
    hVal.style.textAlign = "right";
    const hYr = element("span", "Year");
    hYr.style.textAlign = "right";
    const hDur = element("span", "Duration");
    hDur.style.textAlign = "right";
    thead.append(hIdx, hTrk, hVal, hYr, hDur);
    const tableScroll = element("div", "", "wf-st-pane-scroll");
    rightPane.append(thead, tableScroll);
    split.append(leftPane, rightPane);
    const foot = element("div", "", "wf-st-foot");
    const statsPill = element("div", "", "wf-st-stats");
    const actions = element("div", "", "wf-st-actions");
    const closeBtn = element("button", "Close", "wf-st-btn is-ghost");
    closeBtn.type = "button";
    const queueBtn = element("button", "Add to Queue", "wf-st-btn is-ghost");
    queueBtn.type = "button";
    const copyBtn = element("button", "Create Copy", "wf-st-btn is-sec");
    copyBtn.type = "button";
    const applyBtn = element("button", "Sort In Place", "wf-st-btn is-primary");
    applyBtn.type = "button";
    actions.append(closeBtn, queueBtn, copyBtn, applyBtn);
    foot.append(statsPill, actions);
    dialog.append(head, toolbar, split, foot);
    function currentMetricDef() {
      return WayfinderSort.SORT_METRICS.find((m) => m.id === metricSelect.value) || WayfinderSort.SORT_METRICS[0];
    }
    async function ensureMetricData() {
      const def = currentMetricDef();
      if (!def.needs || loadedNeeds.has(def.needs) || !enrich) return;
      loading = true;
      metricSelect.disabled = true;
      recompute();
      loadBtn.style.display = "";
      loadBtn.disabled = true;
      applyBtn.disabled = true;
      try {
        await enrich(tracks, WayfinderSort.needsFor(def.id), (n, total) => {
          if (!closed) loadBtn.textContent = `Loading ${def.label}… ${n} / ${total}`;
        }, () => closed);
        if (closed) return;
        loadedNeeds.add(def.needs);
        loadBtn.style.display = "none";
      } catch {
        loadBtn.textContent = `Retry ${def.label}`;
        loadBtn.disabled = false;
      } finally {
        metricSelect.disabled = false;
        loading = false;
        if (!closed) recompute();
      }
    }
    loadBtn.onclick = () => ensureMetricData();
    metricSelect.onchange = () => {
      const def = currentMetricDef();
      direction = def.defaultDir;
      for (const [k, b] of Object.entries(dirBtns)) b.className = "wf-st-chip-btn" + (k === direction ? " is-on" : "");
      recompute();
      if (def.needs && !loadedNeeds.has(def.needs)) ensureMetricData();
    };
    searchInput.oninput = () => {
      query = searchInput.value;
      renderRows();
    };
    nameInput.addEventListener("input", () => {
      nameInput.dataset.touched = "1";
      recompute();
    });
    function renderRows() {
      const def = currentMetricDef();
      hVal.textContent = mode === "sort" ? def.label : "BPM · Key";
      const q = query.trim().toLowerCase();
      tableScroll.replaceChildren();
      let shown = 0;
      for (let pos = 0; pos < currentOrder.length; pos++) {
        const t = tracks[currentOrder[pos]];
        if (q && ![t.title, ...(t.artists || []), t.albumName].filter(Boolean).join(" ").toLowerCase().includes(q)) continue;
        shown++;
        const row = element("div", "", "wf-st-row cols-track");
        const idxEl = element("span", String(pos + 1), "wf-st-num");
        idxEl.style.textAlign = "left";
        const trackCell = element("div", "", "wf-st-track");
        const art = trackArt(t, snapshot.playTrack);
        const meta = element("div", "", "wf-st-meta");
        meta.append(
          element("span", t.title || t.uri, "wf-st-title"),
          element("span", [t.artists?.join(", "), t.albumName || t.album].filter(Boolean).join(" · "), "wf-st-sub")
        );
        trackCell.append(art, meta);
        const valCell = element("span", "", "wf-st-num is-green");
        if (mode === "sort") {
          if (def.id === "albumColor" && t.albumColor?.hex) {
            const sw = element("span", "", "wf-st-swatch");
            sw.style.background = t.albumColor.hex;
            valCell.append(sw);
          }
          valCell.append(document.createTextNode(WayfinderSort.formatMetricValue(t, def.id, WayfinderCore)));
        } else {
          valCell.textContent = [t.bpm && Math.round(t.bpm) + " BPM", t.cam && WayfinderCore.camStr(t.cam)].filter(Boolean).join(" · ") || "—";
        }
        const yr = element("span", t.year ? String(t.year) : "—", "wf-st-num");
        const dur = element("span", WayfinderSort.formatDuration(t.durationMs), "wf-st-num");
        row.append(idxEl, trackCell, valCell, yr, dur);
        tableScroll.append(row);
      }
      if (!shown) tableScroll.append(element("div", "No tracks match your filter.", "wf-st-empty"));
    }
    function recompute() {
      const def = currentMetricDef();
      if (!nameInput.dataset.touched) {
        const suffix = mode === "sort" ? `(${def.label})` : shuffleMode === "vibe_flow" ? "(Vibe & Flow)" : "(Smart Shuffle)";
        nameInput.value = `${snapshot.name} ${suffix}`.slice(0, 100);
      }
      let extraLabel = "";
      let extraVal = "";
      if (mode === "sort") {
        const res = WayfinderSort.sortOrder(tracks, { metric: def.id, direction });
        currentOrder = res.order;
        extraLabel = "MISSING";
        extraVal = String(res.missingCount);
      } else {
        currentOrder = WayfinderSort.smartShuffle(tracks, { mode: shuffleMode, Core: WayfinderCore, seed: shuffleSeed });
        let b2b = 0;
        for (let i = 1; i < currentOrder.length; i++) {
          const a = tracks[currentOrder[i - 1]].artists?.[0]?.toLowerCase();
          const b = tracks[currentOrder[i]].artists?.[0]?.toLowerCase();
          if (a && a === b) b2b++;
        }
        extraLabel = "BACK-TO-BACK";
        extraVal = String(b2b);
      }
      statsPill.replaceChildren();
      const sTot = element("span", "TRACKS");
      sTot.append(element("b", String(tracks.length)));
      const sEx = element("span", extraLabel);
      sEx.append(element("b", extraVal, extraVal === "0" ? "is-green" : ""));
      statsPill.append(sTot, sEx);
      applyBtn.textContent = mode === "sort" ? "Sort In Place" : "Shuffle In Place";
      const missingAll = mode === "sort" && Number(extraVal) === tracks.length;
      applyBtn.disabled = missingAll || loading || !tracks.length || !snapshot.canEdit;
      copyBtn.disabled = missingAll || loading || !tracks.length || !nameInput.value.trim();
      queueBtn.disabled = missingAll || loading || !tracks.length;
      renderRows();
    }
    function submit(destination) {
      result = {
        mode,
        metric: metricSelect.value,
        direction,
        shuffleMode,
        destination,
        name: nameInput.value.trim() || snapshot.name,
        order: currentOrder
      };
      dialog.close();
    }
    closeX.onclick = closeBtn.onclick = () => dialog.close();
    queueBtn.onclick = () => !queueBtn.disabled && submit("queue");
    copyBtn.onclick = () => !copyBtn.disabled && submit("copy");
    applyBtn.onclick = () => !applyBtn.disabled && submit("existing");
    if (initial === "shuffle") modeBtns.shuffle.click();
    else {
      metricSelect.value = initial;
      metricSelect.onchange();
    }
    document.body.append(dialog);
    return new Promise((resolve) => {
      dialog.onclose = () => {
        closed = true;
        dialog.remove();
        resolve(result);
      };
      dialog.showModal();
    });
  };
}
