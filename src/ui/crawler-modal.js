import { element } from "./dom.js";

export function crawlerModal(initialSeeds, { defaultName = "", onChange = undefined, search = undefined } = {}) {
  const dialog = element("dialog", "", "wayfinder-confirm wayfinder-tray");
  dialog.setAttribute("aria-label", "Find Matching Tracks");
  const brand = element("div", "", "wayfinder-brand");
  brand.append(element("i", "", "wayfinder-mark"), element("span", "Wayfinder · Find Matching Tracks"));
  const input = element("input");
  input.type = "search";
  input.autocomplete = "off";
  input.placeholder = "Search artists, songs or playlists to seed…";
  input.setAttribute("aria-label", input.placeholder);
  const tabs = element("div", "", "wayfinder-tabs");
  const hits = element("div", "", "wayfinder-results");
  const status = element("small", "", "wayfinder-status");
  status.setAttribute("role", "status");
  const selection = element("div", "", "wayfinder-selection");
  const count = element("strong");
  const clearBtn = element("button", "Clear all");
  selection.append(count, clearBtn);
  const seedWrap = element("div", "", "wayfinder-seeds");
  const settings = element("details");
  settings.append(element("summary", "Advanced options (name, rounds, auto-mix)"));
  const actions = element("footer");
  const cancel = element("button", "Close");
  const accept = element("button", "Find matching tracks");
  const typeTag = { track: "Song", artist: "Artist", playlist: "Playlist" };
  let seeds = [...initialSeeds], results = [], category = "all";
  let generation = 0, timer, customName = !!defaultName;
  let selectedMode = "balanced";
  let selectedSize = 50;

  function renderResults() {
    hits.replaceChildren();
    const visible = results.filter(s => category === "all" || s.type === category);
    for (const seed of visible) {
      const active = seeds.some(s => s.uri === seed.uri);
      const row = element("button", "", "wayfinder-hit");
      row.setAttribute("aria-pressed", String(active));
      const art = element("span", typeTag[seed.type][0], "wayfinder-cover");
      if (seed.type === "artist") art.style.borderRadius = "50%";
      if (seed.image) {
        const image = element("img");
        image.alt = "";
        image.loading = "lazy";
        image.src = seed.image;
        image.onerror = () => image.remove();
        art.append(image);
      }
      const text = element("span");
      text.append(element("strong", seed.name), element("small", [typeTag[seed.type], seed.detail].filter(Boolean).join(" · ")));
      row.append(art, text, element("span", active ? "✓" : "+", "wayfinder-toggle"));
      row.onclick = () => {
        if (active) seeds = seeds.filter(s => s.uri !== seed.uri);
        else seeds.push(seed);
        const top = hits.scrollTop;
        renderSeeds(true);
        hits.scrollTop = top;
        input.focus({ preventScroll: true });
        input.select();
      };
      hits.append(row);
    }
    if (results.length) status.textContent = visible.length ? "" : "No matches in this category.";
  }
  for (const [key, title] of Object.entries({ all:"All", artist:"Artists", track:"Songs", playlist:"Playlists" })) {
    const btn = element("button", title);
    btn.setAttribute("aria-pressed", String(key === category));
    btn.onclick = () => {
      category = key;
      for (const child of tabs.children) child.setAttribute("aria-pressed", String(child === btn));
      renderResults();
      hits.scrollTop = 0;
    };
    tabs.append(btn);
  }
  input.oninput = () => {
    dialog.scrollTop = 0;
    clearTimeout(timer);
    const request = ++generation;
    const query = input.value.trim();
    results = [];
    renderResults();
    status.textContent = query ? "Searching Spotify…" : "";
    if (!query) return;
    let retried = false;
    const lookup = async () => {
      if (request !== generation) return;
      try {
        const matches = await search(query);
        if (request !== generation) return;
        results = matches;
        status.textContent = matches.length ? "" : "No matches. Try another name.";
        renderResults();
        hits.scrollTop = 0;
      } catch (error) {
        if (request !== generation) return;
        status.textContent = error.message || "Search unavailable";
      }
    };
    timer = setTimeout(lookup, 450);
  };
  input.onkeydown = event => {
    if (event.key === "ArrowDown" && hits.firstChild) {
      event.preventDefault();
      hits.firstChild.focus();
    }
  };
  function renderSeeds(changed = false) {
    if (changed) onChange?.(seeds);
    count.textContent = seeds.length + (seeds.length === 1 ? " seed selected" : " seeds selected");
    clearBtn.disabled = accept.disabled = !seeds.length;
    seedWrap.replaceChildren();
    if (!seeds.length) seedWrap.append(element("small", "Pick one or more artists, songs, or playlists above to start.", "wayfinder-status"));
    for (const seed of seeds) {
      const chip = element("button", "", "wayfinder-chip");
      const name = seed.name || seed.uri.split(":").pop();
      chip.title = [typeTag[seed.type], name, seed.detail].filter(Boolean).join(" · ");
      chip.setAttribute("aria-label", "Remove " + chip.title);
      chip.append(element("small", typeTag[seed.type]), element("span", name), element("b", "×"));
      chip.onclick = () => { seeds = seeds.filter(s => s.uri !== seed.uri); renderSeeds(true); };
      seedWrap.append(chip);
    }
    if (!customName) nameInput.value = "Wayfinder — " + (seeds[0]?.name || "Custom Mix");
    renderResults();
  }

  // Vibe & Strictness Preset Cards (Phase 2 Guided Discovery)
  const presetGrid = element("div", "", "wayfinder-preset-grid");
  const presetDefs = [
    { id: "tight", title: "Tight Mix", desc: "Strict BPM & harmonic match · seamless flow", rounds: 3 },
    { id: "balanced", title: "Balanced Vibe", desc: "Same scene · fresh artists · smart variety", rounds: 3 },
    { id: "deep", title: "Deep Cuts", desc: "Hidden gems · lower popularity · deeper dig", rounds: 4 },
  ];
  for (const p of presetDefs) {
    const card = element("button", "", "wayfinder-preset-card");
    card.type = "button";
    card.setAttribute("aria-pressed", String(p.id === selectedMode));
    card.append(element("strong", p.title), element("small", p.desc));
    card.onclick = () => {
      selectedMode = p.id;
      roundsCtl.sel.value = String(p.rounds);
      for (const child of presetGrid.children) child.setAttribute("aria-pressed", String(child === card));
    };
    presetGrid.append(card);
  }

  // Track Count Pills
  const sizeRow = element("div", "", "wayfinder-size-row");
  sizeRow.append(element("strong", "Target tracks"));
  const sizePills = element("div", "", "wayfinder-size-pills");
  for (const sz of [30, 50, 75, 100, 150]) {
    const btn = element("button", String(sz));
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(sz === selectedSize));
    btn.onclick = () => {
      selectedSize = sz;
      for (const child of sizePills.children) child.setAttribute("aria-pressed", String(child === btn));
    };
    sizePills.append(btn);
  }
  sizeRow.append(sizePills);

  const nameRow = element("label", "Playlist name");
  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.value = defaultName || `Wayfinder — ${seeds[0]?.name || "Custom Mix"}`;
  nameInput.style.cssText = "background:var(--wayfinder-surface);color:var(--wayfinder-text);font:inherit;border:1px solid #696969;padding:8px 10px;border-radius:8px;width:58%;font-weight:400";
  nameInput.oninput = () => { customName = !!nameInput.value.trim(); };
  nameRow.append(nameInput);

  const makeSelectRow = (labelText, options, value) => {
    const row = element("label", labelText);
    const sel = element("select");
    for (const [val, txt] of options) {
      const opt = element("option", txt);
      opt.value = String(val);
      sel.append(opt);
    }
    sel.value = String(value);
    row.append(sel);
    return { row, sel };
  };

  const roundsCtl = makeSelectRow("Search depth", [[1, "1 round (fast)"], [2, "2 rounds"], [3, "3 rounds (default)"], [4, "4 rounds (deep)"]], 3);

  const checkRow = (labelText, checked) => {
    const row = element("label", labelText);
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = checked;
    box.style.cssText = "width:18px;height:18px;accent-color:#65dcff;cursor:pointer";
    row.append(box);
    return { row, box };
  };
  const incSeedsCtl = checkRow("Include seed tracks", true);
  const autoMixCtl = checkRow("Order result with Wayfinder", true);

  const note = element("p", "Tight requires matching audio features. If fewer tracks match than requested, you'll review the count before anything is created.");

  clearBtn.onclick = () => { seeds = []; renderSeeds(true); };
  cancel.onclick = () => dialog.close();
  accept.onclick = () => { if (!accept.disabled) dialog.close("crawl"); };
  actions.append(cancel, accept);

  settings.append(nameRow, roundsCtl.row, incSeedsCtl.row, autoMixCtl.row, note);
  dialog.append(brand, input, tabs, status, hits, selection, seedWrap, presetGrid, sizeRow, settings, actions);
  renderSeeds();
  document.body.append(dialog);
  return new Promise((resolve) => {
    dialog.onclose = () => {
      ++generation;
      clearTimeout(timer);
      dialog.remove();
      if (dialog.returnValue !== "crawl" || !seeds.length) return resolve(null);
      resolve({
        seeds,
        name: nameInput.value.trim() || `Wayfinder — ${seeds[0]?.name || "Custom Mix"}`,
        rounds: Number(roundsCtl.sel.value),
        targetSize: selectedSize,
        mode: selectedMode,
        includeSeeds: incSeedsCtl.box.checked,
        autoMix: autoMixCtl.box.checked,
      });
    };
    dialog.showModal();
    input.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  });
}
