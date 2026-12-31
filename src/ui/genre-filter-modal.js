import { element } from "./dom.js";
export function createGenreFilterModal(WayfinderCore, WayfinderFilter, WayfinderSort) {
  return function genreFilterModal(snapshot, tracks, tagGenres) {
    const dialog = element("dialog", "", "wf-studio wf-gf-dialog");
    dialog.setAttribute("aria-label", "Genre Filter");
    let classified = WayfinderFilter.classify(tracks, WayfinderCore);
    let closed = false;
    let loading = false;
    let result = null;
    const included = new Set();
    const excluded = new Set();
    let query = "";
    let groupSimilar = true;
    let filterNoise = true;
    let matchAll = false;
    let sortMetric = "original";
    const head = element("div", "", "wf-st-head");
    const headLeft = element("div", "", "wf-st-head-left");
    headLeft.append(element("h2", "Genre Filter"), element("span", snapshot.name, "wf-st-pl-pill"));
    const closeX = element("button", "✕", "wf-st-close");
    closeX.type = "button";
    closeX.setAttribute("aria-label", "Close");
    head.append(headLeft, closeX);
    const srcBar = element("div", "", "wf-gf-sources");
    srcBar.append(element("span", "SOURCES:", "wf-gf-src-lbl"));
    const srcPill = element("span", "Spotify (Artist) · Loading…", "wf-gf-src-pill");
    srcBar.append(srcPill);
    const searchWrap = element("div", "", "wf-gf-search-row");
    const searchInput = element("input", "", "wf-gf-search");
    searchInput.type = "search";
    searchInput.placeholder = "Search genres…";
    const clearBtn = element("button", "Clear", "wf-st-chip-btn");
    clearBtn.type = "button";
    searchWrap.append(searchInput, clearBtn);
    const metaRow = element("div", "", "wf-gf-meta-row");
    const selStatus = element("span", "No genres selected", "wf-gf-sel-txt");
    const legend = element("div", "", "wf-gf-legend");
    const legInc = element("span", "", "wf-gf-leg-item");
    legInc.append(element("i", "", "wf-gf-dot is-green"), document.createTextNode("Left-click to include"));
    const legExc = element("span", "", "wf-gf-leg-item");
    legExc.append(element("i", "", "wf-gf-dot is-red"), document.createTextNode("Right-click to exclude"));
    legend.append(legInc, legExc);
    metaRow.append(selStatus, legend);
    const box = element("div", "", "wf-gf-box");
    const cloud = element("div", "", "wf-gf-cloud");
    const boxFoot = element("div", "", "wf-gf-box-foot");
    const totalLbl = element("span", `Total tracks: ${tracks.length} (${tracks.length})`);
    const filtLbl = element("span", "Filtered tracks: 0");
    boxFoot.append(totalLbl, filtLbl);
    box.append(cloud, boxFoot);
    const ctrlCard = element("div", "", "wf-gf-ctrl-card");
    const sortCol = element("div", "", "wf-gf-sort-col");
    sortCol.append(element("label", "Sort Order", "wf-gf-sort-lbl"));
    const sortSelect = element("select", "", "wf-st-select");
    const origOpt = element("option", "Original Order");
    origOpt.value = "original";
    sortSelect.append(origOpt);
    for (const m of WayfinderSort.SORT_METRICS) {
      const opt = element("option", m.label);
      opt.value = m.id;
      sortSelect.append(opt);
    }
    sortSelect.onchange = () => {
      sortMetric = sortSelect.value;
    };
    sortCol.append(sortSelect);
    const toggleCol = element("div", "", "wf-gf-toggle-col");
    function makeSwitch(labelText, initial, onChange) {
      const row = element("label", "", "wf-sw-row");
      const txt = element("span", labelText);
      const sw = element("span", "", "wf-sw");
      const cb = element("input");
      cb.type = "checkbox";
      cb.checked = initial;
      const track = element("span", "", "wf-sw-track");
      sw.append(cb, track);
      row.append(txt, sw);
      cb.onchange = () => onChange(cb.checked);
      return { row, cb };
    }
    const swGroup = makeSwitch("Group Similar Genres", groupSimilar, (v) => {
      groupSimilar = v;
      included.clear();
      excluded.clear();
      render();
    });
    const swNoise = makeSwitch("Filter Noise Tags", filterNoise, (v) => {
      filterNoise = v;
      render();
    });
    const swMatchAll = makeSwitch("Match All Selected", matchAll, (v) => {
      matchAll = v;
      render();
    });
    toggleCol.append(swGroup.row, swNoise.row, swMatchAll.row);
    ctrlCard.append(sortCol, toggleCol);
    const foot = element("div", "", "wf-gf-foot");
    const queueBtn = element("button", "Add to Queue", "wf-st-btn is-ghost");
    queueBtn.type = "button";
    const modifyBtn = element("button", "Modify Current", "wf-st-btn is-sec");
    modifyBtn.type = "button";
    const createBtn = element("button", "Create Playlist", "wf-st-btn is-primary");
    createBtn.type = "button";
    foot.append(queueBtn, modifyBtn, createBtn);
    dialog.append(head, srcBar, searchWrap, metaRow, box, ctrlCard, foot);
    let latestState = null;
    function normTrackGenres(t) {
      let arr = t.genres || [];
      if (filterNoise) arr = arr.filter((g) => !WayfinderFilter.isNoiseGenre(g));
      if (groupSimilar) arr = [...new Set(arr.map(WayfinderFilter.groupGenre))];
      return arr;
    }
    function render() {
      const counts = new Map();
      for (const t of classified) {
        for (const g of normTrackGenres(t)) counts.set(g, (counts.get(g) || 0) + 1);
      }
      const q = query.trim().toLowerCase();
      const sorted = [...counts.entries()].filter(([g]) => !q || g.includes(q)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      cloud.replaceChildren();
      if (!sorted.length) {
        cloud.append(element("div", loading ? "Scanning artist genres…" : counts.size ? "No genres match your search." : "No artist genres available for these tracks.", "wf-st-empty"));
      } else {
        for (const [g, cnt] of sorted) {
          const isInc = included.has(g), isExc = excluded.has(g);
          const pill = element("button", "", "wf-gf-pill" + (isInc ? " is-inc" : isExc ? " is-exc" : ""));
          pill.type = "button";
          pill.append(element("span", g), element("b", String(cnt)));
          pill.onclick = () => {
            excluded.delete(g);
            if (included.has(g)) included.delete(g);
            else included.add(g);
            render();
          };
          pill.oncontextmenu = (e) => {
            e.preventDefault();
            included.delete(g);
            if (excluded.has(g)) excluded.delete(g);
            else excluded.add(g);
            render();
          };
          cloud.append(pill);
        }
      }
      const active = included.size > 0 || excluded.size > 0;
      const parts = [];
      if (included.size) parts.push(`${included.size} included`);
      if (excluded.size) parts.push(`${excluded.size} excluded`);
      selStatus.textContent = parts.length ? parts.join(" · ") : "No genres selected";
      clearBtn.disabled = !active;
      const rules = {
        genres: [...included],
        excludeGenres: [...excluded],
        genreMatchAll: matchAll,
        groupSimilarGenres: groupSimilar,
        filterNoiseTags: filterNoise
      };
      const { keep, remove, unknown } = WayfinderFilter.evaluate(classified, rules);
      const unknownSet = new Set(unknown.map((t) => t.uid));
      const matches = active ? keep.filter((t) => !unknownSet.has(t.uid)) : [];
      latestState = { rules, classified, keep, remove, unknown, matches };
      const taggedCount = classified.filter((t) => (t.genres || []).length > 0).length;
      totalLbl.textContent = `Total tracks: ${tracks.length} (${taggedCount} tagged)`;
      filtLbl.textContent = `Filtered tracks: ${matches.length}`;
      queueBtn.disabled = loading || !active || !matches.length;
      modifyBtn.disabled = loading || !active || !matches.length || !remove.length || !snapshot.canEdit;
      createBtn.disabled = loading || !active || !matches.length;
    }
    function submit(destination) {
      if (!latestState) return;
      const tagSummary = [...included].slice(0, 3).join(", ");
      const copyTitle = `${snapshot.name} · ${tagSummary || "Genre Filter"}`.slice(0, 100);
      result = {
        existing: destination === "existing",
        destination,
        name: copyTitle,
        sortMetric,
        classified: latestState.classified,
        rules: latestState.rules,
        keep: latestState.keep,
        remove: latestState.remove,
        unknown: latestState.unknown
      };
      dialog.close();
    }
    clearBtn.onclick = () => {
      included.clear();
      excluded.clear();
      render();
    };
    searchInput.oninput = () => {
      query = searchInput.value;
      render();
    };
    closeX.onclick = () => dialog.close();
    queueBtn.onclick = () => !queueBtn.disabled && submit("queue");
    modifyBtn.onclick = () => !modifyBtn.disabled && submit("existing");
    createBtn.onclick = () => !createBtn.disabled && submit("copy");
    render();
    document.body.append(dialog);
    (async () => {
      if (!tagGenres) {
        srcPill.textContent = "Spotify (Artist)";
        return;
      }
      loading = true;
      render();
      try {
        const tagged = await tagGenres(tracks, (n, total) => {
          if (!closed) srcPill.textContent = `Spotify (Artist) · ${n}/${total}`;
        }, () => closed);
        if (closed) return;
        classified = WayfinderFilter.classify(tagged, WayfinderCore);
        srcPill.textContent = "Spotify (Artist)";
        srcPill.className = "wf-gf-src-pill is-ready";
      } catch {
        if (!closed) srcPill.textContent = "Spotify (Artist) · Unavailable";
      } finally {
        loading = false;
        if (!closed) render();
      }
    })();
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
