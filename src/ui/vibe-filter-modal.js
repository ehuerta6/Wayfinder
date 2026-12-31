import { trackArt } from "./track-art.js";
import { VIBE_DEFS } from "./vibe-profiles.js";
import { element } from "./dom.js";
export function createVibeFilterModal(WayfinderCore, WayfinderFilter, WayfinderSort) {
  return function vibeFilterModal(snapshot, tracks) {
    const dialog = element("dialog", "", "wf-studio wf-vf-dialog");
    dialog.setAttribute("aria-label", "Vibe Filter");
    const classified = tracks.map((t) => ({ ...t, filterScores: WayfinderCore.filterVibeScores(t) }));
    let selectionMode = "grid";
    let result = null;
    let activeTab = "grid";
    let strictness = "balanced";
    let sortMetric = "original";
    let sortDir = "desc";
    let searchQuery = "";
    const selectedVibes = new Set();
    const mixerPct = Object.create(null);
    let mixerLimit = "";
    const vibeDefs = VIBE_DEFS;
    const vibeLabels = Object.fromEntries(vibeDefs.map((v) => [v.id, v.label]));
    const vibeCounts = new Map();
    function icon(v) {
      const img = element("img", "", "wf-vibe-icon");
      img.alt = "";
      img.src = "data:image/svg+xml," + encodeURIComponent(v.icon.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replaceAll("currentColor", v.color));
      return img;
    }
    const head = element("div", "", "wf-st-head");
    const headLeft = element("div", "", "wf-st-head-left");
    headLeft.append(element("h2", "Vibe Filter"), element("span", snapshot.name, "wf-st-pl-pill"));
    const closeX = element("button", "✕", "wf-st-close");
    closeX.type = "button";
    head.append(headLeft, closeX);
    const navBar = element("div", "", "wf-cf-nav");
    const tabBtns = {};
    for (const [id, lbl] of [["grid", "Grid"], ["mixer", "Mixer"], ["tracks", "Tracklist"]]) {
      const btn = element("button", lbl, "wf-cf-tab" + (id === activeTab ? " is-active" : ""));
      btn.type = "button";
      btn.onclick = () => {
        activeTab = id;
        if (id !== "tracks") selectionMode = id;
        for (const [k, b] of Object.entries(tabBtns)) b.className = "wf-cf-tab" + (k === activeTab ? " is-active" : "");
        renderBody();
      };
      tabBtns[id] = btn;
      navBar.append(btn);
    }
    const body = element("div", "", "wf-st-body");
    const foot = element("div", "", "wf-cf-foot");
    const sortWrap = element("div", "", "wf-cf-sort");
    sortWrap.append(element("span", "Sort By:"));
    const sortSelect = element("select", "", "wf-st-select");
    const o0 = element("option", "Original Order");
    o0.value = "original";
    sortSelect.append(o0);
    for (const m of WayfinderSort.SORT_METRICS) {
      const opt = element("option", m.label);
      opt.value = m.id;
      sortSelect.append(opt);
    }
    sortSelect.onchange = () => {
      sortMetric = sortSelect.value;
      if (activeTab === "tracks") renderBody();
    };
    const dirBtn = element("button", "↓", "wf-cf-dir-btn");
    dirBtn.type = "button";
    dirBtn.onclick = () => {
      sortDir = sortDir === "desc" ? "asc" : "desc";
      if (activeTab === "tracks") renderBody();
      dirBtn.textContent = sortDir === "desc" ? "↓" : "↑";
    };
    sortWrap.append(sortSelect, dirBtn);
    const summaryEl = element("div", "", "wf-cf-summary");
    const actions = element("div", "", "wf-st-actions");
    const queueBtn = element("button", "Add to Queue", "wf-st-btn is-ghost");
    queueBtn.type = "button";
    const modifyBtn = element("button", "Modify Current", "wf-st-btn is-sec");
    modifyBtn.type = "button";
    const createBtn = element("button", "Create New Playlist", "wf-st-btn is-primary");
    createBtn.type = "button";
    actions.append(queueBtn, modifyBtn, createBtn);
    foot.append(sortWrap, summaryEl, actions);
    dialog.append(head, navBar, body, foot);
    function fmtTotalDur(list) {
      const ms = list.reduce((s, t) => s + (Number.isFinite(t.durationMs) ? t.durationMs : 0), 0);
      const mins = Math.round(ms / 6e4);
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return h ? `${h}h ${m}m` : `${m}m`;
    }
    let latestState = null;
    function computeState() {
      const rules = { vibeStrictness: strictness };
      if (selectionMode === "mixer") {
        const activeMixer = {};
        for (const [k, v] of Object.entries(mixerPct)) if (v > 0) activeMixer[k] = v;
        if (Object.keys(activeMixer).length) {
          rules.vibeMixer = activeMixer;
          if (Number(mixerLimit) > 0) rules.mixerLimit = Number(mixerLimit);
        }
      } else {
        rules.vibes = [...selectedVibes];
      }
      const active = Boolean(rules.vibes?.length || rules.vibeMixer);
      const { keep, remove, unknown } = WayfinderFilter.evaluate(classified, rules);
      const unknownSet = new Set(unknown.map((t) => t.uid));
      const matches = keep.filter((t) => !unknownSet.has(t.uid));
      latestState = { rules, active, keep, remove, unknown, matches };
      summaryEl.replaceChildren();
      const cntB = element("b", String(matches.length), "is-green");
      const durB = element("b", fmtTotalDur(matches), "is-green");
      summaryEl.append(
        cntB,
        document.createTextNode(` / ${tracks.length} tracks`),
        element("span", "|", "wf-cf-sep"),
        durB,
        document.createTextNode(` / ${fmtTotalDur(tracks)}`)
      );
      queueBtn.disabled = !active || !matches.length;
      modifyBtn.disabled = !active || !matches.length || !remove.length || !snapshot.canEdit;
      createBtn.disabled = !active || !matches.length;
      return latestState;
    }
    function renderBody() {
      const threshold = { broad: 0.4, balanced: 0.6, strict: 0.8 }[strictness];
      for (const v of vibeDefs) vibeCounts.set(v.id, classified.filter((t) => t.filterScores?.[v.id] >= threshold).length);
      const state = computeState();
      body.replaceChildren();
      if (activeTab !== "tracks") {
        const topRow = element("div", "", "wf-vf-bar");
        topRow.append(element("span", "Vibe Match Strictness Level", "wf-st-sec-title"));
        const seg = element("div", "", "wf-vibe-strict");
        for (const [id, lbl] of [["broad", "Broad"], ["balanced", "Balanced"], ["strict", "Strict"]]) {
          const b = element("button", lbl + " Match", strictness === id ? "is-on" : "");
          b.type = "button";
          b.onclick = () => {
            strictness = id;
            renderBody();
          };
          seg.append(b);
        }
        const clearBtn = element("button", "Clear Selection", "wf-st-chip-btn");
        clearBtn.type = "button";
        clearBtn.disabled = !selectedVibes.size;
        clearBtn.onclick = () => {
          selectedVibes.clear();
          renderBody();
        };
        if (activeTab === "grid") topRow.append(clearBtn);
        body.append(topRow, seg);
      }
      if (activeTab === "grid") {
        const grid = element("div", "", "wf-vf-grid");
        const orderedVibes = vibeDefs;
        for (const v of orderedVibes) {
          const cnt = vibeCounts.get(v.id) || 0;
          const card = element("button", "", "wf-vf-card" + (selectedVibes.has(v.id) ? " is-on" : ""));
          card.type = "button";
          card.disabled = cnt === 0 && !selectedVibes.has(v.id);
          const top = element("div", "", "wf-vf-card-top");
          top.append(element("strong", v.label), element("span", String(cnt), "wf-vf-cnt"));
          card.append(icon(v), top);
          card.setAttribute("aria-pressed", String(selectedVibes.has(v.id)));
          card.onmouseenter = card.onfocus = () => showInfo(v);
          card.onclick = () => {
            if (selectedVibes.has(v.id)) selectedVibes.delete(v.id);
            else selectedVibes.add(v.id);
            renderBody();
          };
          grid.append(card);
        }
        const panel = element("aside", "", "wf-vibe-info");
        function showInfo(v) {
          panel.replaceChildren(icon(v), element("h3", v.label), element("p", v.long_desc), element("strong", vibeCounts.get(v.id) + " matching tracks"));
        }
        showInfo(vibeDefs.find((v) => selectedVibes.has(v.id)) || vibeDefs[0]);
        const layout = element("div", "", "wf-vibe-layout");
        layout.append(grid, panel);
        body.append(layout);
      } else if (activeTab === "mixer") {
        const bar = element("div", "", "wf-vf-bar");
        const totalPct = Object.values(mixerPct).reduce((s, n) => s + (Number(n) || 0), 0);
        bar.append(element("span", `Total Mix Allocation: ${totalPct}%`, "wf-st-sec-title"));
        const limitIn = element("input", "", "wf-st-input");
        limitIn.type = "number";
        limitIn.min = "1";
        limitIn.style.width = "210px";
        limitIn.placeholder = "Target track count (optional)";
        limitIn.value = mixerLimit;
        limitIn.oninput = () => {
          mixerLimit = limitIn.value;
          computeState();
        };
        const resetBtn = element("button", "Reset Mixer", "wf-st-chip-btn");
        resetBtn.type = "button";
        resetBtn.onclick = () => {
          for (const k of Object.keys(mixerPct)) mixerPct[k] = 0;
          mixerLimit = "";
          renderBody();
        };
        bar.append(limitIn, resetBtn);
        const list = element("div", "", "wf-vf-mixer");
        const present = vibeDefs.filter((v) => (vibeCounts.get(v.id) || 0) > 0 || mixerPct[v.id]).sort((a, b) => (vibeCounts.get(b.id) || 0) - (vibeCounts.get(a.id) || 0));
        for (const v of present) {
          const val = Number(mixerPct[v.id] || 0);
          const row = element("div", "", "wf-vf-mix-row");
          const info = element("div", "", "wf-vf-mix-info");
          info.append(icon(v), element("strong", v.label), element("small", `${vibeCounts.get(v.id)} tracks`));
          const slider = element("input", "", "wf-slider");
          slider.type = "range";
          slider.min = "0";
          slider.max = "100";
          slider.step = "1";
          slider.setAttribute("aria-label", v.label);
          slider.value = String(val);
          const pctEl = element("span", `${val}%`, "wf-vf-mix-pct");
          slider.oninput = () => {
            mixerPct[v.id] = Number(slider.value);
            pctEl.textContent = `${slider.value}%`;
            const tot = Object.values(mixerPct).reduce((s, n) => s + (Number(n) || 0), 0);
            bar.firstChild.textContent = `Total Mix Allocation: ${tot}%`;
            computeState();
          };
          row.append(info, slider, pctEl);
          list.append(row);
        }
        body.append(bar, list);
      } else {
        const sRow = element("div", "", "wf-vf-bar");
        const sIn = element("input", "", "wf-st-search");
        sIn.type = "search";
        sIn.placeholder = "Search matched tracks…";
        sIn.value = searchQuery;
        sIn.oninput = () => {
          searchQuery = sIn.value;
          const cursor = sIn.selectionStart;
          renderBody();
          const next = body.querySelector("input[type=search]");
          next.focus();
          next.setSelectionRange(cursor, cursor);
        };
        sRow.append(sIn);
        const tbl = element("div", "", "wf-st-pane-table");
        const thead = element("div", "", "wf-st-thead cols-track");
        thead.append(element("span", "#"), element("span", "Track"), element("span", "Vibe · BPM"), element("span", "Energy"), element("span", "Duration"));
        const scroll = element("div", "", "wf-st-pane-scroll");
        const q = searchQuery.trim().toLowerCase();
        let shown = 0;
        const preview = sortMetric === "original" ? state.matches : WayfinderSort.sortOrder(state.matches, { metric: sortMetric, direction: sortDir }).order.map((i) => state.matches[i]);
        for (let i = 0; i < preview.length; i++) {
          const t = preview[i];
          if (q && ![t.title, ...(t.artists || []), t.albumName].filter(Boolean).join(" ").toLowerCase().includes(q)) continue;
          shown++;
          const row = element("div", "", "wf-st-row cols-track");
          const idxEl = element("span", String(i + 1), "wf-st-num");
          idxEl.style.textAlign = "left";
          const trackCell = element("div", "", "wf-st-track");
          const art = trackArt(t, snapshot.playTrack);
          const meta = element("div", "", "wf-st-meta");
          meta.append(element("span", t.title || t.uri, "wf-st-title"), element("span", [t.artists?.join(", "), t.albumName].filter(Boolean).join(" · "), "wf-st-sub"));
          trackCell.append(art, meta);
          const vb = element("span", "", "wf-st-num");
          if (t.filterScores) vb.append(element("span", vibeLabels[Object.keys(t.filterScores || {}).sort((a,b) => t.filterScores[b] - t.filterScores[a])[0]] || t.vibe, "wf-st-badge is-vibe"));
          if (t.bpm) vb.append(document.createTextNode(" " + Math.round(t.bpm)));
          const en = element("span", t.energy != null ? `${Math.round(t.energy * 100)}%` : "—", "wf-st-num is-green");
          const dur = element("span", WayfinderSort.formatDuration(t.durationMs), "wf-st-num");
          row.append(idxEl, trackCell, vb, en, dur);
          scroll.append(row);
        }
        if (!shown) scroll.append(element("div", "No matching tracks yet. Select vibes in Vibe Grid or Vibe Mixer.", "wf-st-empty"));
        tbl.append(thead, scroll);
        body.append(sRow, tbl);
      }
    }
    function submit(destination) {
      if (!latestState) return;
      const names = (selectionMode === "grid" ? [...selectedVibes] : []).map((id) => vibeLabels[id] || id).slice(0, 3).join(", ");
      result = {
        existing: destination === "existing",
        destination,
        name: `${snapshot.name} · ${names || "Vibe Mix"}`.slice(0, 100),
        sortMetric,
        sortDir,
        classified,
        rules: latestState.rules,
        keep: latestState.keep,
        remove: latestState.remove,
        unknown: latestState.unknown
      };
      dialog.close();
    }
    closeX.onclick = () => dialog.close();
    queueBtn.onclick = () => !queueBtn.disabled && submit("queue");
    modifyBtn.onclick = () => !modifyBtn.disabled && submit("existing");
    createBtn.onclick = () => !createBtn.disabled && submit("copy");
    renderBody();
    document.body.append(dialog);
    return new Promise((resolve) => {
      dialog.onclose = () => {
        dialog.remove();
        resolve(result);
      };
      dialog.showModal();
    });
  };
}
