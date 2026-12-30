import { element } from "./dom.js";
export function createFilterModal(WayfinderCore, WayfinderFilter) {
  return function filterModal(snapshot, tracks, tagGenres) {
    const dialog = element("dialog", "", "wayfinder-confirm wayfinder-filter");
    dialog.setAttribute("aria-label", "Filter playlist");
    const brand = element("div", "", "wayfinder-brand");
    brand.append(element("i", "", "wayfinder-mark"), element("span", "Wayfinder · Filter playlist"));
    const controls = element("div"), summary = element("div", "", "wayfinder-dna");
    summary.setAttribute("aria-live", "polite");
    const preview = element("div"), note = element("p"), footer = element("footer");
    const back = element("button", "Cancel"), next = element("button", "Review");
    footer.append(back, next);
    dialog.append(brand, element("h2", snapshot.name), controls, summary, preview, note, footer);
    let classified = WayfinderFilter.classify(tracks, WayfinderCore);
    let closed = false, loading = false, review = null, result = null;
    const vibes =  new Set(), genres =  new Set();
    const vibeList = element("div", "", "wayfinder-pills wayfinder-vibes"), genreList = element("div", "", "wayfinder-pills");
    const tags = element("button", "Load artist genres", "wayfinder-pill");
    function choices(list, selected, values, names = {}) {
      const counts =  new Map();
      for (const v of values) if (v) counts.set(v, (counts.get(v) || 0) + 1);
      for (const [id, n] of [...counts].sort((a, b) => b[1] - a[1])) {
        const btn = element("button", (names[id] || id) + " · " + n, "wayfinder-pill");
        btn.setAttribute("aria-pressed", "false");
        btn.onclick = () => {
          if (selected.has(id)) selected.delete(id);
          else selected.add(id);
          btn.setAttribute("aria-pressed", String(selected.has(id)));
          btn.className = "wayfinder-pill" + (selected.has(id) ? " is-cur" : "");
          update();
        };
        list.append(btn);
      }
      return counts.size;
    }
    const labels = Object.fromEntries(WayfinderCore.VIBE_ARCHETYPES.map((v) => [v.id, v.label]));
    controls.append(
      element("p", "Keep any selected vibe and any selected genre within your ranges."),
      element("strong", "Estimated vibe"),
      vibeList,
      tags,
      genreList
    );
    if (!choices(vibeList, vibes, classified.map((t) => t.vibe), labels))
      vibeList.append(element("small", "Not enough audio data", "wayfinder-status"));
    tags.onclick = async () => {
      loading = tags.disabled = true;
      update();
      try {
        const tagged = await tagGenres(tracks, (n, total) => {
          tags.textContent = "Reading artists · " + n + " / " + total;
        }, () => closed);
        if (closed) return;
        classified = WayfinderFilter.classify(tagged, WayfinderCore);
        tags.textContent = choices(genreList, genres, classified.flatMap((t) => t.genres)) ? "Artist genres" : "No artist genres available";
      } catch {
        tags.textContent = "Genres unavailable · Retry";
        tags.disabled = false;
      } finally {
        loading = false;
        if (!closed) update();
      }
    };
    const fields = [];
    for (const [key, label, scale] of [["Bpm", "BPM", 1], ["Energy", "Energy %", 100], ["Year", "Year", 1]]) {
      const row = element("div", "", "wayfinder-range");
      row.append(element("strong", label));
      for (const bound of ["min", "max"]) {
        const input = element("input");
        input.type = "number";
        input.step = key === "Bpm" ? "any" : "1";
        input.placeholder = bound;
        input.setAttribute("aria-label", label + " " + bound);
        input.oninput = () => update();
        row.append(input);
        fields.push({ input, key: bound + key, scale });
      }
      controls.append(row);
    }
    const target = element("select"), targetRow = element("label", "Destination");
    for (const [value, text] of [["copy", "New playlist"], ["existing", "Current playlist"]]) {
      const option = element("option", text);
      option.value = value;
      option.disabled = value === "existing" && !snapshot.canEdit;
      target.append(option);
    }
    target.onchange = () => update();
    targetRow.append(target);
    const name = element("input"), nameRow = element("label", "Name");
    name.type = "text";
    name.maxLength = 100;
    name.value = (snapshot.name + " · Filtered").slice(0, 100);
    name.oninput = () => update();
    nameRow.append(name);
    controls.append(targetRow, nameRow);
    const tracksByUid = new Set(tracks.map((t) => t.uid));
    const other = snapshot.items.filter((t) => !tracksByUid.has(t.uid));
    function update() {
      const existing = target.value === "existing";
      nameRow.style.display = existing ? "none" : "";
      const rules = { vibes: [...vibes], genres: [...genres] };
      next.disabled = true;
      note.textContent = existing ? "Unclassified entries stay in place. Review removals before saving." : "Only matches are copied. The copy gets new dates and attribution.";
      try {
        for (const { input, key, scale } of fields) {
          if (input.validity?.badInput || input.validity?.stepMismatch) throw Error("Check your ranges");
          if (input.value) rules[key] = Number(input.value) / scale;
        }
        const { keep, remove, unknown } = WayfinderFilter.evaluate(classified, rules);
        const matches = keep.length - unknown.length;
        summary.textContent = matches + " matches · " + remove.length + " outside · " + (unknown.length + other.length) + " unclassified";
        next.disabled = loading || !matches || (existing ? !remove.length || !snapshot.canEdit : !name.value.trim()) || !vibes.size && !genres.size && Object.keys(rules).length === 2;
        return { existing, name: name.value.trim(), classified, rules, keep, remove, unknown };
      } catch (e) {
        summary.textContent = e.message;
      }
    }
    function showGroup(label, rows, open) {
      if (!rows.length) return;
      const group = element("details"), list = element("div", "", "wayfinder-review");
      group.open = open;
      group.append(element("summary", label + " · " + rows.length), list);
      for (const t of rows) {
        const row = element("div", t.title || t.name || t.uri);
        row.append(element("small", [
          t.artists?.map((a) => a.name || a).join(", "),
          labels[t.vibe],
          t.genres?.join(", "),
          t.bpm && Math.round(t.bpm) + " BPM",
          t.energy != null && Math.round(t.energy * 100) + "% energy",
          t.year
        ].filter(Boolean).join(" · ")));
        list.append(row);
      }
      preview.append(group);
    }
    back.onclick = () => {
      if (!review) return dialog.close();
      review = null;
      preview.replaceChildren();
      controls.hidden = false;
      back.textContent = "Cancel";
      next.textContent = "Review";
      next.style.background = "";
      update();
    };
    next.onclick = (event) => {
      if (next.disabled || event?.detail > 1) return;
      if (review) {
        result = review;
        return dialog.close();
      }
      const state = update();
      if (!state || next.disabled) return;
      review = state;
      controls.hidden = true;
      const { existing, keep, remove, unknown } = state;
      const uncertain = new Set(unknown.map((t) => t.uid));
      const matches = keep.filter((t) => !uncertain.has(t.uid));
      if (existing) showGroup("Remove", remove, true);
      showGroup(existing ? "Keep" : "Copy", matches, !existing);
      showGroup(existing ? "Keep unclassified" : "Skip unclassified", unknown.concat(other), false);
      note.textContent = existing ? "This removes tracks for everyone. Wayfinder cannot undo removals. Remaining entries keep their dates and contributors." : "Create “" + state.name + "” with new dates and attribution. The original stays untouched.";
      back.textContent = "Back";
      next.textContent = existing ? "Remove " + remove.length : "Create copy";
      next.style.background = existing ? "#ff948e" : "";
      dialog.scrollTop = 0;
      back.focus?.();
    };
    update();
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
