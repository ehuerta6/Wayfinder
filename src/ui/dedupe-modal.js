import { trackArt } from "./track-art.js";
import { element } from "./dom.js";
export function createDedupeModal(WayfinderDedupe, WayfinderSort) {
  return function dedupeModal(snapshot, tracks, enrich) {
    const dialog = element("dialog", "", "wf-studio");
    dialog.setAttribute("aria-label", "Duplicate Tracks Manager");
    let closed = false;
    let loading = false;
    let result = null;
    let mode = "exact";
    let priority = "playcount";
    let query = "";
    let groups = [];
    const uncheckedUids = new Set();
    const head = element("div", "", "wf-st-head");
    const headLeft = element("div", "", "wf-st-head-left");
    headLeft.append(
      element("h2", "Duplicate Tracks Manager"),
      element("span", snapshot.name, "wf-st-pl-pill")
    );
    const closeX = element("button", "✕", "wf-st-close");
    closeX.type = "button";
    closeX.setAttribute("aria-label", "Close");
    head.append(headLeft, closeX);
    const toolbar = element("div", "", "wf-st-toolbar");
    const tabsWrap = element("div", "", "wf-st-tabs");
    const searchInput = element("input", "", "wf-st-search");
    searchInput.type = "search";
    searchInput.placeholder = "Filter tracks or artists…";
    toolbar.append(tabsWrap, searchInput);
    const subbar = element("div", "", "wf-st-subbar");
    const subText = element("span", "Verified duplicates pre-selected for removal. Remaining tracks keep Date added & Added by.");
    const ctrlWrap = element("div", "", "wf-st-controls");
    const prioSelect = element("select", "", "wf-st-select");
    for (const p of WayfinderDedupe.DEDUPE_PRIORITIES) {
      const opt = element("option", `Keep: ${p.label}`);
      opt.value = p.id;
      prioSelect.append(opt);
    }
    const statsBtn = element("button", "Load Plays & Popularity", "wf-st-chip-btn");
    statsBtn.type = "button";
    const strategy = element("select", "", "wf-st-select");
    strategy.setAttribute("aria-label", "Duplicate strategy");
    for (const m of WayfinderDedupe.DEDUPE_MODES) {
      const opt = element("option", m.label);
      opt.value = m.id;
      strategy.append(opt);
    }
    strategy.onchange = () => tabBtns.get(strategy.value).btn.click();
    ctrlWrap.append(strategy, prioSelect, statsBtn);
    subbar.append(subText, ctrlWrap);
    const body = element("div", "", "wf-st-body");
    const foot = element("div", "", "wf-st-foot");
    const statsPill = element("div", "", "wf-st-stats");
    const actions = element("div", "", "wf-st-actions");
    const closeBtn = element("button", "Close", "wf-st-btn is-ghost");
    closeBtn.type = "button";
    const copyBtn = element("button", "Create Clean Copy", "wf-st-btn is-sec");
    copyBtn.type = "button";
    const removeBtn = element("button", "Remove Selected", "wf-st-btn is-danger");
    removeBtn.type = "button";
    const more = element("select", "", "wf-st-select");
    more.setAttribute("aria-label", "Selected tracks");
    for (const [value, label] of [["", "More…"], ["archive", "Archive to playlist"], ["txt", "Export text"], ["json", "Export JSON"]]) {
      const option = element("option", label);
      option.value = value;
      more.append(option);
    }
    more.onchange = () => {
      const format = more.value;
      more.value = "";
      const { selected, kept } = selectedRemovals();
      if (!format || !selected.length) return;
      if (format === "archive") {
        result = { mode, destination: "archive", name: (snapshot.name + " · Duplicates").slice(0, 100), keep: kept, remove: selected };
        dialog.close();
        return;
      }
      const rows = selected.map(({ title, artists, albumName, uri, isrc, durationMs }) => ({ title, artists, albumName, uri, isrc, durationMs }));
      const text = format === "json" ? JSON.stringify(rows, null, 2) : rows.map((t) => [t.title, t.artists?.join(", "), t.albumName, t.uri].join(" · ")).join("\n");
      const link = element("a");
      link.href = URL.createObjectURL(new Blob([text], { type: format === "json" ? "application/json" : "text/plain" }));
      link.download = "wayfinder-duplicates." + format;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };
    actions.append(closeBtn, more, copyBtn, removeBtn);
    foot.append(statsPill, actions);
    dialog.append(head, toolbar, subbar, body, foot);
    const tabBtns = new Map();
    for (const m of WayfinderDedupe.DEDUPE_MODES) {
      const btn = element("button", "", "wf-st-tab" + (m.id === mode ? " is-active" : ""));
      btn.type = "button";
      const lbl = element("span", m.label);
      const cnt = element("span", "0", "wf-st-tab-cnt");
      btn.append(lbl, cnt);
      btn.onclick = () => {
        mode = strategy.value = m.id;
        uncheckedUids.clear();
        for (const [id, b] of tabBtns) b.btn.className = "wf-st-tab" + (id === mode ? " is-active" : "");
        analyze();
      };
      tabBtns.set(m.id, { btn, cnt });
      if (["exact", "possible"].includes(m.id)) tabsWrap.append(btn);
    }
    function refreshTabCounts() {
      for (const m of WayfinderDedupe.DEDUPE_MODES) {
        const res = WayfinderDedupe.analyze(tracks, { mode: m.id, priority });
        const item = tabBtns.get(m.id);
        if (item) item.cnt.textContent = String(res.remove.length);
      }
    }
    function selectedRemovals() {
      const { remove } = WayfinderDedupe.applySwaps(tracks, groups);
      const selected = remove.filter((t) => !uncheckedUids.has(t.uid));
      const remSet = new Set(selected.map((t) => t.uid));
      const kept = tracks.filter((t) => !remSet.has(t.uid));
      return { selected, kept };
    }
    function formatDelta(ms, refMs) {
      if (!Number.isFinite(ms) || !Number.isFinite(refMs)) return "";
      const diff = Math.round((ms - refMs) / 1e3);
      if (diff === 0) return "";
      return (diff > 0 ? "+" : "") + diff + "s";
    }
    function render() {
      const { selected, kept } = selectedRemovals();
      const q = query.trim().toLowerCase();
      const visibleGroups = q
        ? groups.filter((g) => g.entries.some((e) => [e.track.title, ...(e.track.artists || []), e.track.albumName].filter(Boolean).join(" ").toLowerCase().includes(q)))
        : groups;
      const allDupUids = [];
      for (const g of visibleGroups) {
        g.entries.forEach((e, idx) => {
          if (idx !== g.keepIndex && e.track.uid) allDupUids.push(e.track.uid);
        });
      }
      const allChecked = allDupUids.length > 0 && allDupUids.every((uid) => !uncheckedUids.has(uid));
      body.replaceChildren();
      const thead = element("div", "", "wf-st-thead cols-dedupe");
      const selAll = element("input", "", "wf-st-chk");
      selAll.type = "checkbox";
      selAll.checked = allChecked;
      selAll.disabled = !allDupUids.length;
      selAll.onchange = () => {
        for (const uid of allDupUids) {
          if (selAll.checked) uncheckedUids.delete(uid);
          else uncheckedUids.add(uid);
        }
        render();
      };
      const selLabel = element("span", `Select All (${allDupUids.length})`);
      const hMatch = element("span", "Status");
      hMatch.style.textAlign = "right";
      const hPlays = element("span", "Plays", "wf-st-hide-sm");
      hPlays.style.textAlign = "right";
      const hYear = element("span", "Year", "wf-st-hide-sm");
      hYear.style.textAlign = "right";
      const hDur = element("span", "Duration");
      hDur.style.textAlign = "right";
      const hAct = element("span", "");
      thead.append(selAll, selLabel, hMatch, hPlays, hYear, hDur, hAct);
      body.append(thead);
      if (!visibleGroups.length) {
        body.append(element("div", groups.length ? "No duplicate groups match your filter." : `No duplicates found across ${tracks.length} tracks in this mode.`, "wf-st-empty"));
      } else {
        for (const g of visibleGroups) {
          const card = element("div", "", "wf-st-group");
          const keptEntry = g.entries[g.keepIndex] || g.entries[0];
          const keptTrack = keptEntry.track;
          const ordered = [g.keepIndex, ...g.entries.map((_, i) => i).filter((i) => i !== g.keepIndex)];
          for (const idx of ordered) {
            const entry = g.entries[idx];
            const t = entry.track;
            const isKept = idx === g.keepIndex;
            const row = element("div", "", `wf-st-row cols-dedupe ${isKept ? "is-kept" : "is-dup"}`);
            const leftCell = element("div");
            if (!isKept) {
              const chk = element("input", "", "wf-st-chk");
              chk.type = "checkbox";
              chk.checked = !uncheckedUids.has(t.uid);
              chk.onchange = () => {
                if (chk.checked) uncheckedUids.delete(t.uid);
                else uncheckedUids.add(t.uid);
                renderFooterOnly();
              };
              leftCell.append(chk);
            }
            const trackCell = element("div", "", "wf-st-track");
            const art = trackArt(t, snapshot.playTrack);
            const meta = element("div", "", "wf-st-meta");
            meta.append(
              element("span", t.title || t.uri, "wf-st-title"),
              element("span", [t.artists?.join(", "), t.albumName || t.album, t.isrc, t.addedBy, String(t.addedAt ?? "").slice(0, 10)].filter(Boolean).join(" · "), "wf-st-sub")
            );
            trackCell.append(art, meta);
            const badges = element("div", "", "wf-st-badges");
            badges.append(element("span", isKept ? "Kept" : "Duplicate", `wf-st-badge ${isKept ? "is-kept" : "is-dup"}`));
            const matchTag = isKept
              ? entry.bucket.toUpperCase()
              : t.uri === keptTrack.uri ? "Same URI" : t.isrc && t.isrc === keptTrack.isrc ? "Same ISRC" : mode === "possible" ? "Similar title" : entry.bucket.toUpperCase();
            badges.append(element("span", matchTag, `wf-st-badge ${t.uri === keptTrack.uri || isKept ? "is-same" : "is-match"}`));
            const plays = element("span", t.playcount != null ? WayfinderSort.formatCompact(t.playcount) : t.popularity != null ? `${t.popularity}/100` : "—", "wf-st-num is-green wf-st-hide-sm");
            const yr = element("span", t.year ? String(t.year) : "—", "wf-st-num wf-st-hide-sm");
            const dur = element("span", WayfinderSort.formatDuration(t.durationMs), "wf-st-num");
            if (!isKept) {
              const delta = formatDelta(t.durationMs, keptTrack.durationMs);
              if (delta) dur.append(element("span", delta, "wf-st-delta"));
            }
            const actCell = element("div");
            actCell.style.display = "flex";
            actCell.style.justifyContent = "flex-end";
            if (!isKept) {
              const swap = element("button", "Keep ⇄", "wf-st-swap");
              swap.type = "button";
              swap.onclick = () => {
                if (uncheckedUids.has(t.uid)) uncheckedUids.add(keptTrack.uid);
                else uncheckedUids.delete(keptTrack.uid);
                uncheckedUids.delete(t.uid);
                g.keepIndex = idx;
                render();
              };
              actCell.append(swap);
            }
            row.append(leftCell, trackCell, badges, plays, yr, dur, actCell);
            card.append(row);
          }
          body.append(card);
        }
      }
      renderFooterOnly(selected, kept);
    }
    function renderFooterOnly(preSel, preKept) {
      const { selected, kept } = preSel && preKept ? { selected: preSel, kept: preKept } : selectedRemovals();
      statsPill.replaceChildren();
      const sTot = element("span", "TOTAL");
      sTot.append(element("b", String(tracks.length)));
      const sRem = element("span", "REMOVE");
      sRem.append(element("b", String(selected.length), "is-red"));
      const sKep = element("span", "KEPT");
      sKep.append(element("b", String(kept.length), "is-green"));
      statsPill.append(sTot, sRem, sKep);
      copyBtn.textContent = `Create Clean Copy (${kept.length})`;
      more.disabled = copyBtn.disabled = loading || !selected.length;
      removeBtn.textContent = `Remove Selected (${selected.length})`;
      removeBtn.disabled = loading || !selected.length || !snapshot.canEdit;
    }
    function analyze() {
      const res = WayfinderDedupe.analyze(tracks, { mode, priority });
      groups = res.groups;
      subText.textContent = WayfinderDedupe.DEDUPE_MODES.find((m) => m.id === mode).desc;
      if (mode === "possible") {
        for (const track of tracks) uncheckedUids.add(track.uid);
      }
      refreshTabCounts();
      render();
    }
    statsBtn.onclick = async () => {
      if (!enrich || loading) return;
      loading = statsBtn.disabled = true;
      try {
        await enrich(tracks, { needPlaycount: true, needPopularity: true, needReleaseDate: true }, (n, total) => {
          if (!closed) statsBtn.textContent = `Loading stats… ${n} / ${total}`;
        }, () => closed);
        if (closed) return;
        statsBtn.textContent = "Plays & Popularity Loaded";
        statsBtn.className = "wf-st-chip-btn is-on";
      } catch {
        statsBtn.textContent = "Stats Unavailable · Retry";
        statsBtn.disabled = false;
      } finally {
        loading = false;
        if (!closed) render();
      }
    };
    prioSelect.onchange = () => {
      priority = prioSelect.value;
      analyze();
    };
    searchInput.oninput = () => {
      query = searchInput.value;
      render();
    };
    closeX.onclick = closeBtn.onclick = () => dialog.close();
    copyBtn.onclick = () => {
      if (copyBtn.disabled) return;
      const { selected, kept } = selectedRemovals();
      result = { mode, destination: "copy", name: `${snapshot.name} · Clean`.slice(0, 100), keep: kept, remove: selected, groups };
      dialog.close();
    };
    removeBtn.onclick = () => {
      if (removeBtn.disabled) return;
      const { selected, kept } = selectedRemovals();
      result = { mode, destination: "existing", name: snapshot.name, keep: kept, remove: selected, groups };
      dialog.close();
    };
    analyze();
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
