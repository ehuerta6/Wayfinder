import { trackArt } from "./track-art.js";
import { element } from "./dom.js";
export function createCustomFilterModal(WayfinderCore, WayfinderFilter, WayfinderSort) {
  return function customFilterModal(snapshot, tracks, enrich, preset = "") {
    const dialog = element("dialog", "", "wf-studio wf-cf-dialog");
    dialog.setAttribute("aria-label", "Custom Filter");
    let classified = WayfinderFilter.classify(tracks, WayfinderCore);
    let closed = false;
    let busy = false;
    let statsLoading = false;
    let result = null;
    let activeTab = "filters";
    let searchQuery = "";
    const excluded = new Set();
    let kwEnabled = false;
    let kwMode = "exclude";
    let kwWholeWord = false;
    let kwTitle = true;
    let kwAlbum = true;
    let kwArtistsOn = true;
    let kwList = [];
    let artistKwList = [];
    const versions = { live: "any", remix: "any", acoustic: "any", instrumental: "any" };
    let followed = "any";
    let removeUnavailable = preset === "unavailable";
    let excludeLanguage = false;
    let likedMode = ["exclude", "only"].includes(preset) ? preset : "any";
    let explicitMode = "any";
    const relTypes = new Set(["album", "ep", "single", "compilation"]);
    let quickDedup = false;
    let quickOneArtist = preset === "artist";
    let langVal = "all";
    const features = ["Danceability", "Valence", "Acousticness", "Instrumentalness", "Speechiness"];
    const featureRanges = new Map();
    let rangesEnabled = true;
    let keyOpen = false;
    let harmonicKeys = false;
    const camelotKeys = new Set();
    let sortMetric = "original";
    let sortDir = "desc";
    function dataBounds(getter, fallbackMin, fallbackMax) {
      let lo = Infinity, hi = -Infinity;
      for (const t of classified) {
        const v = getter(t);
        if (Number.isFinite(v)) {
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
      }
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { min: fallbackMin, max: fallbackMax, has: false };
      if (lo === hi) return { min: lo, max: hi + 1, has: true };
      return { min: lo, max: hi, has: true };
    }
    function dateBounds(getter) {
      const vals = classified.map(getter).filter((s) => typeof s === "string" && s.length >= 4).map((s) => s.slice(0, 10)).sort();
      if (!vals.length) return { min: "", max: "", has: false };
      return { min: vals[0].length === 4 ? `${vals[0]}-01-01` : vals[0], max: vals[vals.length - 1].length === 4 ? `${vals[vals.length - 1]}-12-31` : vals[vals.length - 1], has: true };
    }
    let bounds = {};
    let rangeState = {};
    function recalcBounds(resetValues = false) {
      const prev = bounds;
      bounds = {
        plays: dataBounds((t) => t.playcount, 0, 1e8),
        pop: dataBounds((t) => t.popularity, 0, 100),
        dur: dataBounds((t) => Number.isFinite(t.durationMs) ? Math.round(t.durationMs / 1e3) : null, 30, 600),
        bpm: dataBounds((t) => Number.isFinite(t.bpm) ? Math.round(t.bpm) : null, 60, 200),
        energy: dataBounds((t) => Number.isFinite(t.energy) ? Math.round(t.energy * 100) : null, 0, 100),
        rel: dateBounds((t) => t.releaseDate || (t.year ? `${t.year}-01-01` : "")),
        added: dateBounds((t) => t.addedAt || "")
      };
      const sync = (key, minK, maxK) => {
        const untouched = resetValues || rangeState[minK] == null || !prev[key]?.has || (rangeState[minK] === prev[key].min && rangeState[maxK] === prev[key].max);
        if (untouched) {
          rangeState[minK] = bounds[key].min;
          rangeState[maxK] = bounds[key].max;
        }
      };
      sync("plays", "playsMin", "playsMax");
      sync("pop", "popMin", "popMax");
      sync("dur", "durMin", "durMax");
      sync("bpm", "bpmMin", "bpmMax");
      sync("energy", "energyMin", "energyMax");
      sync("rel", "relMin", "relMax");
      sync("added", "addedMin", "addedMax");
    }
    recalcBounds(true);
    const head = element("div", "", "wf-st-head");
    const headLeft = element("div", "", "wf-st-head-left");
    headLeft.append(element("h2", "Custom Filter"), element("span", snapshot.name, "wf-st-pl-pill"));
    const headRight = element("div", "", "wf-st-controls");
    const statsBtn = element("button", "Load Plays & Liked", "wf-st-chip-btn");
    statsBtn.type = "button";
    const closeX = element("button", "✕", "wf-st-close");
    closeX.type = "button";
    headRight.append(statsBtn, closeX);
    head.append(headLeft, headRight);
    const navBar = element("div", "", "wf-cf-nav");
    const tabBtns = {};
    for (const [id, lbl] of [["filters", "FILTERS"], ["tracks", "TRACKLIST"]]) {
      const btn = element("button", lbl, "wf-cf-tab" + (id === activeTab ? " is-active" : ""));
      btn.type = "button";
      btn.onclick = () => {
        activeTab = id;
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
    function makeSwitch(checked, onChange, disabled = false) {
      const sw = element("label", "", "wf-sw");
      const cb = element("input");
      cb.type = "checkbox";
      cb.checked = checked;
      cb.disabled = disabled;
      const track = element("span", "", "wf-sw-track");
      sw.append(cb, track);
      cb.onchange = () => onChange(cb.checked);
      return sw;
    }
    function makeSeg(options, value, onChange, disabled = false) {
      const wrap = element("div", "", "wf-seg");
      for (const [val, lbl] of options) {
        const b = element("button", lbl, value === val ? "is-on" : "");
        b.type = "button";
        b.disabled = disabled;
        b.onclick = () => onChange(val);
        wrap.append(b);
      }
      return wrap;
    }
    function fmtTotalDur(list) {
      const ms = list.reduce((s, t) => s + (Number.isFinite(t.durationMs) ? t.durationMs : 0), 0);
      const mins = Math.round(ms / 6e4);
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return h ? `${h}h ${m}m` : `${m}m`;
    }
    function fmtSec(sec) {
      if (!Number.isFinite(sec)) return "—";
      const s = Math.max(0, Math.round(sec));
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    }
    function buildRules() {
      const rules = {};
      if (kwEnabled && (kwList.length || artistKwList.length)) {
        rules.keywordMode = kwMode;
        rules.keywordWholeWord = kwWholeWord;
        rules.keywordMatchTitle = kwTitle;
        rules.keywordMatchAlbum = kwAlbum;
        if (kwList.length) rules.keywords = kwList.slice();
        if (kwArtistsOn && artistKwList.length) rules.artistKeywords = artistKwList.slice();
      }
      if (Object.values(versions).some((v) => v !== "any")) rules.versions = { ...versions };
      if (followed !== "any") rules.followed = followed;
      if (removeUnavailable) rules.removeUnavailable = true;
      if (likedMode !== "any") rules.liked = likedMode;
      if (explicitMode !== "any") rules.explicit = explicitMode;
      if (relTypes.size < 4) rules.releaseTypes = [...relTypes];
      if (quickDedup) rules.quickRemoveDuplicates = true;
      if (quickOneArtist) rules.quickOnePerArtist = true;
      if (langVal !== "all") rules[excludeLanguage ? "excludeLanguages" : "languages"] = [langVal];
      if (rangesEnabled) {
        if (bounds.plays.has && (rangeState.playsMin > bounds.plays.min || rangeState.playsMax < bounds.plays.max)) {
          rules.minPlaycount = rangeState.playsMin;
          rules.maxPlaycount = rangeState.playsMax;
        }
        if (bounds.pop.has && (rangeState.popMin > bounds.pop.min || rangeState.popMax < bounds.pop.max)) {
          rules.minPopularity = rangeState.popMin;
          rules.maxPopularity = rangeState.popMax;
        }
        if (bounds.dur.has && (rangeState.durMin > bounds.dur.min || rangeState.durMax < bounds.dur.max)) {
          rules.minDurationSec = Math.max(1, rangeState.durMin);
          rules.maxDurationSec = Math.max(1, rangeState.durMax);
        }
        if (bounds.bpm.has && (rangeState.bpmMin > bounds.bpm.min || rangeState.bpmMax < bounds.bpm.max)) {
          rules.minBpm = Math.max(1, rangeState.bpmMin);
          rules.maxBpm = Math.max(1, rangeState.bpmMax);
        }
        if (bounds.energy.has && (rangeState.energyMin > bounds.energy.min || rangeState.energyMax < bounds.energy.max)) {
          rules.minEnergy = rangeState.energyMin / 100;
          rules.maxEnergy = rangeState.energyMax / 100;
        }
        if (bounds.rel.has && (rangeState.relMin > bounds.rel.min || rangeState.relMax < bounds.rel.max)) {
          if (rangeState.relMin) rules.minReleaseDate = rangeState.relMin;
          if (rangeState.relMax) rules.maxReleaseDate = rangeState.relMax;
        }
        if (bounds.added.has && (rangeState.addedMin > bounds.added.min || rangeState.addedMax < bounds.added.max)) {
          if (rangeState.addedMin) rules.minAddedAt = rangeState.addedMin;
          if (rangeState.addedMax) rules.maxAddedAt = rangeState.addedMax;
        }
        for (const [key, [lo, hi]] of featureRanges) {
          rules["min" + key] = lo / 100;
          rules["max" + key] = hi / 100;
        }
        if (camelotKeys.size) {
          rules.camelotKeys = [...camelotKeys];
          rules.harmonicKeys = harmonicKeys;
        }
      }
      if (excluded.size) rules.excludedUids = [...excluded];
      return rules;
    }
    function activeFilterBadges(rules) {
      const chips = [];
      if (excluded.size) chips.push({ label: "Excluded tracks (" + excluded.size + ")", clear: () => { excluded.clear(); renderBody(); } });
      if (rules.keywords?.length) chips.push({ label: `${rules.keywordMode === "keep" ? "Keep" : "Exclude"}: ${rules.keywords.join(", ")}`, clear: () => { kwList = []; renderBody(); } });
      if (rules.artistKeywords?.length) chips.push({ label: `Artists (${rules.keywordMode}): ${rules.artistKeywords.join(", ")}`, clear: () => { artistKwList = []; renderBody(); } });
      for (const [k, v] of Object.entries(rules.versions || {})) if (v !== "any") chips.push({ label: `${k}: ${v}`, clear: () => { versions[k] = "any"; renderBody(); } });
      if (rules.followed) chips.push({ label: "Followed artists · " + followed, clear: () => { followed = "any"; renderBody(); } });
      if (rules.removeUnavailable) chips.push({ label: "Unavailable", clear: () => { removeUnavailable = false; renderBody(); } });
      if (rules.excludeLanguages) chips.push({ label: "Exclude language · " + langVal, clear: () => { langVal = "all"; renderBody(); } });
      if (rules.liked) chips.push({ label: `Liked: ${rules.liked}`, clear: () => { likedMode = "any"; renderBody(); } });
      if (rules.explicit) chips.push({ label: `Explicit: ${rules.explicit}`, clear: () => { explicitMode = "any"; renderBody(); } });
      if (rules.releaseTypes) chips.push({ label: `Types: ${rules.releaseTypes.join(", ")}`, clear: () => { for (const t of ["album", "ep", "single", "compilation"]) relTypes.add(t); renderBody(); } });
      if (rules.quickRemoveDuplicates) chips.push({ label: "Remove Duplicates", clear: () => { quickDedup = false; renderBody(); } });
      if (rules.quickOnePerArtist) chips.push({ label: "One Track per Artist", clear: () => { quickOneArtist = false; renderBody(); } });
      if (rules.languages?.length) chips.push({ label: `Language: ${WayfinderFilter.LANGUAGE_LABELS[rules.languages[0]] || rules.languages[0]}`, clear: () => { langVal = "all"; renderBody(); } });
      if (rules.minPlaycount != null || rules.maxPlaycount != null) chips.push({ label: `Plays: ${WayfinderSort.formatCompact(rules.minPlaycount)} – ${WayfinderSort.formatCompact(rules.maxPlaycount)}`, clear: () => { rangeState.playsMin = bounds.plays.min; rangeState.playsMax = bounds.plays.max; renderBody(); } });
      if (rules.minPopularity != null || rules.maxPopularity != null) chips.push({ label: `Popularity: ${rules.minPopularity} – ${rules.maxPopularity}`, clear: () => { rangeState.popMin = bounds.pop.min; rangeState.popMax = bounds.pop.max; renderBody(); } });
      if (rules.minDurationSec != null || rules.maxDurationSec != null) chips.push({ label: `Duration: ${fmtSec(rules.minDurationSec)} – ${fmtSec(rules.maxDurationSec)}`, clear: () => { rangeState.durMin = bounds.dur.min; rangeState.durMax = bounds.dur.max; renderBody(); } });
      if (rules.minReleaseDate || rules.maxReleaseDate) chips.push({ label: `Release: ${rules.minReleaseDate} – ${rules.maxReleaseDate}`, clear: () => { rangeState.relMin = bounds.rel.min; rangeState.relMax = bounds.rel.max; renderBody(); } });
      if (rules.minAddedAt || rules.maxAddedAt) chips.push({ label: `Added: ${rules.minAddedAt} – ${rules.maxAddedAt}`, clear: () => { rangeState.addedMin = bounds.added.min; rangeState.addedMax = bounds.added.max; renderBody(); } });
      if (rules.minBpm != null || rules.maxBpm != null) chips.push({ label: `BPM: ${rules.minBpm} – ${rules.maxBpm}`, clear: () => { rangeState.bpmMin = bounds.bpm.min; rangeState.bpmMax = bounds.bpm.max; renderBody(); } });
      if (rules.minEnergy != null || rules.maxEnergy != null) chips.push({ label: `Energy: ${Math.round(rules.minEnergy * 100)}% – ${Math.round(rules.maxEnergy * 100)}%`, clear: () => { rangeState.energyMin = bounds.energy.min; rangeState.energyMax = bounds.energy.max; renderBody(); } });
      if (rules.camelotKeys?.length) chips.push({ label: `Key: ${rules.camelotKeys.join(", ")}${rules.harmonicKeys ? " (Harmonic)" : ""}`, clear: () => { camelotKeys.clear(); renderBody(); } });
      if (rangesEnabled) for (const [key, [lo, hi]] of featureRanges) {
        chips.push({ label: key + " " + lo + "–" + hi + "%", clear: () => { featureRanges.delete(key); renderBody(); } });
      }
      return chips;
    }
    let latestState = null;
    function updateSummary() {
      const rules = buildRules();
      const chips = activeFilterBadges(rules);
      const { keep, remove, unknown } = WayfinderFilter.evaluate(classified, rules);
      const unknownSet = new Set(unknown.map((t) => t.uid));
      const matches = keep.filter((t) => !unknownSet.has(t.uid));
      latestState = { rules, chips, keep, remove, unknown, matches };
      summaryEl.replaceChildren();
      summaryEl.append(
        element("b", String(matches.length), "is-green"),
        document.createTextNode(` / ${tracks.length} tracks`),
        element("span", "|", "wf-cf-sep"),
        element("b", fmtTotalDur(matches), "is-green"),
        document.createTextNode(` / ${fmtTotalDur(tracks)}`)
      );
      const hasAny = chips.length > 0;
      queueBtn.disabled = busy || !matches.length;
      modifyBtn.disabled = busy || !hasAny || !matches.length || !remove.length || !snapshot.canEdit;
      createBtn.disabled = busy || !matches.length;
      return latestState;
    }
    function parseCompact(raw) {
      const s = String(raw || "").trim().replace(/,/g, "").replace(/\s+/g, "").toUpperCase();
      const m = /^(\d+(?:\.\d+)?)([KMB])?$/.exec(s);
      if (!m) return null;
      const n = Number(m[1]);
      if (!Number.isFinite(n)) return null;
      const mult = m[2] === "B" ? 1e9 : m[2] === "M" ? 1e6 : m[2] === "K" ? 1e3 : 1;
      return Math.round(n * mult);
    }
    function parseDuration(raw) {
      const s = String(raw || "").trim().toLowerCase().replace(/s$/, "");
      if (!s) return null;
      if (s.includes(":")) {
        const parts = s.split(":").map((p) => Number(p));
        if (parts.some((p) => !Number.isFinite(p) || p < 0)) return null;
        if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
        if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
        return null;
      }
      const n = Number(s);
      return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
    }
    function parsePercent(raw) {
      const s = String(raw || "").trim().replace(/%$/, "").trim();
      if (!s) return null;
      const n = Number(s);
      return Number.isFinite(n) ? Math.round(n) : null;
    }
    function parseNumber(raw) {
      const s = String(raw || "").trim().replace(/,/g, "");
      if (!s) return null;
      const n = Number(s);
      return Number.isFinite(n) ? Math.round(n) : null;
    }
    function makeDualSlider(labelText, minVal, maxVal, curMin, curMax, fmt, onInput, disabled = false, useLog = false, parseFn = parseNumber) {
      const logMode = useLog && maxVal > Math.max(1, minVal) * 20;
      const logLo = logMode ? Math.log1p(Math.max(0, minVal)) : 0;
      const logHi = logMode ? Math.log1p(Math.max(0, maxVal)) : 1;
      const toSlider = (v) => logMode ? Math.round((Math.log1p(Math.max(0, v)) - logLo) / Math.max(1e-6, logHi - logLo) * 1e3) : v;
      const fromSlider = (s) => {
        if (!logMode) return s;
        if (s <= 0) return minVal;
        if (s >= 1e3) return maxVal;
        return Math.max(minVal, Math.min(maxVal, Math.round(Math.expm1(logLo + (s / 1e3) * (logHi - logLo)))));
      };
      let valLo = curMin;
      let valHi = curMax;
      const wrap = element("div", "", "wf-cf-slider-block" + (disabled ? " is-dim" : ""));
      const top = element("div", "", "wf-cf-slider-top");
      top.append(element("span", labelText, "wf-cf-slider-lbl"));
      const boxes = element("div", "", "wf-cf-slider-boxes");
      const minBox = element("input", "", "wf-cf-valbox");
      const maxBox = element("input", "", "wf-cf-valbox");
      minBox.type = maxBox.type = "text";
      minBox.inputMode = maxBox.inputMode = "decimal";
      minBox.disabled = maxBox.disabled = disabled;
      minBox.setAttribute("aria-label", `${labelText} min`);
      maxBox.setAttribute("aria-label", `${labelText} max`);
      boxes.append(minBox, element("span", "–", "wf-cf-dash"), maxBox);
      top.append(boxes);
      const trackWrap = element("div", "", "wf-dual-wrap");
      const rail = element("div", "", "wf-dual-rail");
      const fill = element("div", "", "wf-dual-fill");
      const r1 = element("input", "", "wf-dual-in");
      const r2 = element("input", "", "wf-dual-in");
      r1.type = r2.type = "range";
      const sMin = logMode ? 0 : minVal;
      const sMax = logMode ? 1e3 : maxVal;
      r1.min = r2.min = String(sMin);
      r1.max = r2.max = String(sMax);
      r1.value = String(toSlider(curMin));
      r2.value = String(toSlider(curMax));
      r1.disabled = r2.disabled = disabled;
      const paintFill = (lo, hi) => {
        const span = Math.max(1, sMax - sMin);
        const sLo = Math.min(Number(r1.value), Number(r2.value));
        const sHi = Math.max(Number(r1.value), Number(r2.value));
        fill.style.left = `${(sLo - sMin) / span * 100}%`;
        fill.style.width = `${(sHi - sLo) / span * 100}%`;
        minBox.value = fmt(lo);
        maxBox.value = fmt(hi);
      };
      paintFill(valLo, valHi);
      const handleSlider = () => {
        const sLo = Math.min(Number(r1.value), Number(r2.value));
        const sHi = Math.max(Number(r1.value), Number(r2.value));
        valLo = fromSlider(sLo);
        valHi = fromSlider(sHi);
        paintFill(valLo, valHi);
        onInput(valLo, valHi);
      };
      r1.oninput = r2.oninput = handleSlider;
      const clamp = (v) => Math.max(minVal, Math.min(maxVal, v));
      const commitBox = (which) => {
        const parsed = parseFn(which === "min" ? minBox.value : maxBox.value);
        if (parsed == null) {
          minBox.value = fmt(valLo);
          maxBox.value = fmt(valHi);
          return;
        }
        let nextLo = which === "min" ? clamp(parsed) : valLo;
        let nextHi = which === "max" ? clamp(parsed) : valHi;
        if (nextLo > nextHi) [nextLo, nextHi] = [nextHi, nextLo];
        valLo = nextLo;
        valHi = nextHi;
        r1.value = String(toSlider(valLo));
        r2.value = String(toSlider(valHi));
        paintFill(valLo, valHi);
        onInput(valLo, valHi);
      };
      for (const [box, which] of [[minBox, "min"], [maxBox, "max"]]) {
        box.onfocus = () => box.select();
        box.onkeydown = (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            box.blur();
          } else if (e.key === "Escape") {
            e.preventDefault();
            box.value = fmt(which === "min" ? valLo : valHi);
            box.blur();
          }
        };
        box.onblur = () => commitBox(which);
      }
      trackWrap.append(rail, fill, r1, r2);
      wrap.append(top, trackWrap);
      return wrap;
    }
    let activeBar = null;
    function refreshActiveBar() {
      if (!activeBar || !latestState) return;
      activeBar.replaceChildren();
      activeBar.append(element("div", "Active Filters", "wf-cf-active-title"));
      if (!latestState.chips.length) {
        activeBar.append(element("div", "No active filters.", "wf-cf-active-empty"));
      } else {
        const row = element("div", "", "wf-st-pills");
        for (const c of latestState.chips) {
          const b = element("button", `${c.label} ×`, "wf-st-chip-btn is-on");
          b.type = "button";
          b.onclick = c.clear;
          row.append(b);
        }
        activeBar.append(row);
      }
    }
    function renderBody() {
      const state = updateSummary();
      body.replaceChildren();
      if (activeTab === "tracks") {
        const sRow = element("div", "", "wf-vf-bar");
        const sIn = element("input", "", "wf-st-search");
        sIn.type = "search";
        sIn.placeholder = "Search matching tracks…";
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
        thead.append(element("span", "#"), element("span", "Track"), element("span", "Plays · BPM"), element("span", "Year"), element("span", "Duration"));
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
          const skip = element("button", "×", "wf-st-chip-btn");
          skip.setAttribute("aria-label", "Exclude " + t.title);
          skip.onclick = () => {
            excluded.add(t.uid);
            renderBody();
          };
          trackCell.append(art, meta, skip);
          const stat = element("span", t.playcount != null ? WayfinderSort.formatCompact(t.playcount) : t.bpm ? `${Math.round(t.bpm)} BPM` : "—", "wf-st-num is-green");
          const yr = element("span", t.year ? String(t.year) : "—", "wf-st-num");
          const dur = element("span", WayfinderSort.formatDuration(t.durationMs), "wf-st-num");
          row.append(idxEl, trackCell, stat, yr, dur);
          scroll.append(row);
        }
        if (!shown) scroll.append(element("div", "No tracks match the current filters.", "wf-st-empty"));
        tbl.append(thead, scroll);
        body.append(sRow, tbl);
        return;
      }
      const grid = element("div", "", "wf-cf-grid");
      const col1 = element("div", "", "wf-cf-col");
      const kwHead = element("div", "", "wf-cf-card-head");
      kwHead.append(element("strong", "Keyword Filters"), makeSwitch(kwEnabled, (v) => { kwEnabled = v; renderBody(); }));
      const kwBody = element("div", "", "wf-cf-section" + (kwEnabled ? "" : " is-dim"));
      const modeRow = element("div", "", "wf-cf-line");
      modeRow.append(element("span", "Mode:"));
      const radios = element("div", "", "wf-cf-radios");
      for (const [val, lbl] of [["exclude", "Exclude"], ["keep", "Keep"]]) {
        const l = element("label");
        const r = element("input");
        r.type = "radio";
        r.name = "wf-kw-mode";
        r.checked = kwMode === val;
        r.disabled = !kwEnabled;
        r.onchange = () => { kwMode = val; renderBody(); };
        l.append(r, document.createTextNode(lbl));
        radios.append(l);
      }
      modeRow.append(radios);
      const wwRow = element("div", "", "wf-cf-line");
      wwRow.append(element("span", "Match Whole Word:"), makeSwitch(kwWholeWord, (v) => { kwWholeWord = v; renderBody(); }, !kwEnabled));
      const taRow = element("div", "", "wf-cf-line");
      taRow.append(element("span", "Titles/Albums"));
      const taTogs = element("div", "", "wf-cf-inline-togs");
      taTogs.append(element("small", "Title"), makeSwitch(kwTitle, (v) => { kwTitle = v; renderBody(); }, !kwEnabled), element("small", "Album"), makeSwitch(kwAlbum, (v) => { kwAlbum = v; renderBody(); }, !kwEnabled));
      taRow.append(taTogs);
      const kwIn = element("input", "", "wf-st-input");
      kwIn.type = "text";
      kwIn.placeholder = "Add title/album keywords (Enter)…";
      kwIn.disabled = !kwEnabled;
      kwIn.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === ",") {
          e.preventDefault();
          const v = kwIn.value.replace(/,/g, "").trim();
          if (v && !kwList.includes(v)) {
            kwList.push(v);
            kwIn.value = "";
            renderBody();
          }
        }
      };
      const kwChips = element("div", "", "wf-st-pills");
      for (const kw of kwList) {
        const c = element("button", `${kw} ×`, "wf-st-chip-btn is-on");
        c.type = "button";
        c.onclick = () => { kwList = kwList.filter((x) => x !== kw); renderBody(); };
        kwChips.append(c);
      }
      const artRow = element("div", "", "wf-cf-line");
      artRow.append(element("span", "Artists"), makeSwitch(kwArtistsOn, (v) => { kwArtistsOn = v; renderBody(); }, !kwEnabled));
      const artIn = element("input", "", "wf-st-input");
      artIn.type = "text";
      artIn.placeholder = "Add artist name (Enter)…";
      artIn.disabled = !kwEnabled || !kwArtistsOn;
      artIn.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === ",") {
          e.preventDefault();
          const v = artIn.value.replace(/,/g, "").trim();
          if (v && !artistKwList.includes(v)) {
            artistKwList.push(v);
            artIn.value = "";
            renderBody();
          }
        }
      };
      const artChips = element("div", "", "wf-st-pills");
      for (const a of artistKwList) {
        const c = element("button", `${a} ×`, "wf-st-chip-btn is-on");
        c.type = "button";
        c.onclick = () => { artistKwList = artistKwList.filter((x) => x !== a); renderBody(); };
        artChips.append(c);
      }
      const presets = element("select", "", "wf-st-select");
      presets.append(element("option", "Load keyword group…"));
      const saved = WayfinderFilter.loadPresets();
      for (const preset of saved) presets.append(element("option", preset.name));
      presets.onchange = () => {
        const preset = saved[presets.selectedIndex - 1]?.rules;
        if (!preset) return;
        kwEnabled = true;
        kwList = preset.keywords || [];
        artistKwList = preset.artistKeywords || [];
        kwMode = preset.keywordMode || "exclude";
        kwWholeWord = Boolean(preset.keywordWholeWord);
        kwTitle = preset.keywordMatchTitle !== false;
        kwAlbum = preset.keywordMatchAlbum !== false;
        kwArtistsOn = true;
        renderBody();
      };
      const saveGroup = element("button", "Save group", "wf-st-chip-btn");
      const groupName = element("input", "", "wf-st-input");
      groupName.placeholder = "Group name";
      saveGroup.disabled = !kwEnabled || !(kwList.length || artistKwList.length);
      saveGroup.onclick = () => {
        if (!groupName.value.trim()) return;
        const rules = buildRules();
        WayfinderFilter.savePreset(groupName.value, Object.fromEntries(Object.entries(rules).filter(([k]) => k.startsWith("keyword") || k === "artistKeywords")));
        renderBody();
      };
      const groupRow = element("div", "", "wf-cf-line");
      groupRow.append(groupName, saveGroup);
      kwBody.append(presets, modeRow, wwRow, taRow, kwIn, kwChips, artRow, artIn, artChips, groupRow);
      const verHead = element("div", "", "wf-cf-card-head wf-cf-mt");
      const verReset = element("button", "↺", "wf-cf-reset");
      verReset.type = "button";
      verReset.onclick = () => {
        versions.live = versions.remix = versions.acoustic = versions.instrumental = "any";
        renderBody();
      };
      verHead.append(element("strong", "Track Versions"), verReset);
      const verList = element("div", "", "wf-cf-section");
      for (const [k, lbl] of [["live", "Live"], ["remix", "Remix"], ["acoustic", "Acoustic"], ["instrumental", "Instrumental"]]) {
        const r = element("div", "", "wf-cf-line");
        r.append(element("span", lbl), makeSeg([["any", "ANY"], ["exclude", "EXCLUDE"], ["only", "ONLY"]], versions[k], (v) => { versions[k] = v; renderBody(); }));
        verList.append(r);
      }
      col1.append(kwHead, kwBody, verHead, verList);
      const col2 = element("div", "", "wf-cf-col");
      const stHead = element("div", "", "wf-cf-card-head");
      const stReset = element("button", "↺", "wf-cf-reset");
      stReset.type = "button";
      stReset.onclick = () => { followed = likedMode = explicitMode = "any"; renderBody(); };
      stHead.append(element("strong", "Track Status"), stReset);
      const hasLikedData = classified.some((t) => typeof t.isLiked === "boolean");
      const stBody = element("div", "", "wf-cf-section");
      stBody.append(
        element("span", "General", "wf-cf-sublbl"),
        makeSeg([["any", "ANY"], ["exclude", "EXCLUDE LIKED"], ["only", "ONLY LIKED"]], likedMode, (v) => { likedMode = v; renderBody(); }, !hasLikedData),
        makeSeg([["any", "ANY"], ["exclude", "EXCLUDE EXPLICIT"], ["only", "ONLY EXPLICIT"]], explicitMode, (v) => { explicitMode = v; renderBody(); })
      );
      stBody.append(element("span", "Followed Artists", "wf-cf-sublbl"),
        makeSeg([["any", "ALL"], ["main", "MAIN"], ["include", "ANY"], ["exclude", "NOT FOLLOWED"]], followed,
          (v) => { followed = v; renderBody(); }, !classified.some((t) => t.followed?.some((f) => typeof f === "boolean"))));
      const rtHead = element("div", "", "wf-cf-card-head wf-cf-mt");
      rtHead.append(element("strong", "Release Types"));
      const rtRow = element("div", "", "wf-st-pills");
      for (const [id, lbl] of [["album", "Albums"], ["ep", "EPs"], ["single", "Singles"], ["compilation", "Compilations"]]) {
        const b = element("button", lbl, "wf-cf-pill" + (relTypes.has(id) ? " is-on" : ""));
        b.type = "button";
        b.onclick = () => {
          if (relTypes.has(id) && relTypes.size > 1) relTypes.delete(id);
          else relTypes.add(id);
          renderBody();
        };
        rtRow.append(b);
      }
      const qHead = element("div", "", "wf-cf-card-head wf-cf-mt");
      qHead.append(element("strong", "Quick Filters"));
      const qBody = element("div", "", "wf-cf-section");
      const q1 = element("div", "", "wf-cf-line");
      q1.append(element("span", "Remove Duplicates"), makeSwitch(quickDedup, (v) => { quickDedup = v; renderBody(); }));
      const q2 = element("div", "", "wf-cf-line");
      q2.append(element("span", "One Track per Artist"), makeSwitch(quickOneArtist, (v) => { quickOneArtist = v; renderBody(); }));
      const q3 = element("div", "", "wf-cf-line");
      q3.append(element("span", "Remove Unavailable"), makeSwitch(removeUnavailable, (v) => { removeUnavailable = v; renderBody(); }));
      qBody.append(q1, q2, q3, makeSeg([["keep", "INCLUDE LANGUAGE"], ["exclude", "EXCLUDE LANGUAGE"]], excludeLanguage ? "exclude" : "keep", (v) => { excludeLanguage = v === "exclude"; renderBody(); }));
      if (snapshot.exclusionTracks) {
        const playlist = element("input", "", "wf-st-input");
        playlist.placeholder = "Spotify playlist URL or URI";
        const excludeList = element("button", "Exclude via Playlist", "wf-st-chip-btn");
        excludeList.disabled = busy;
        excludeList.onclick = async () => {
          if (busy) return;
          busy = excludeList.disabled = true;
          updateSummary();
          try {
            const uris = await snapshot.exclusionTracks(playlist.value);
            if (closed) return;
            for (const t of tracks) if (uris.has(t.uri)) excluded.add(t.uid);
            renderBody();
          } catch (error) {
            excludeList.textContent = error.message;
          } finally {
            busy = excludeList.disabled = false;
            if (!closed) {
              updateSummary();
              const current = body.querySelector(".wf-exclude-list");
              if (current) current.disabled = false;
            }
          }
        };
        excludeList.classList.add("wf-exclude-list");
        qBody.append(playlist, excludeList);
      }
      const langRow = element("div", "", "wf-cf-line wf-cf-mt-auto");
      const langCounts = new Map();
      for (const t of classified) if (t.language) langCounts.set(t.language, (langCounts.get(t.language) || 0) + 1);
      const langSel = element("select", "", "wf-st-select");
      const lAll = element("option", `All (${langCounts.size})`);
      lAll.value = "all";
      langSel.append(lAll);
      for (const [code, cnt] of [...langCounts.entries()].sort((a, b) => b[1] - a[1])) {
        const opt = element("option", `${WayfinderFilter.LANGUAGE_LABELS[code] || code} (${cnt})`);
        opt.value = code;
        langSel.append(opt);
      }
      langSel.value = langVal;
      langSel.onchange = () => { langVal = langSel.value; renderBody(); };
      const langReset = element("button", "↺", "wf-cf-reset");
      langReset.type = "button";
      langReset.onclick = () => { langVal = "all"; renderBody(); };
      const langCtrl = element("div", "", "wf-st-controls");
      langCtrl.append(langSel, langReset);
      langRow.append(element("strong", "Language"), langCtrl);
      col2.append(stHead, stBody, rtHead, rtRow, qHead, qBody, langRow);
      const col3 = element("div", "", "wf-cf-col");
      const rngHead = element("div", "", "wf-cf-card-head");
      const rngRight = element("div", "", "wf-st-controls");
      const rngReset = element("button", "↺", "wf-cf-reset");
      rngReset.type = "button";
      rngReset.onclick = () => {
        featureRanges.clear();
        recalcBounds(true);
        camelotKeys.clear();
        renderBody();
      };
      rngRight.append(rngReset, makeSwitch(rangesEnabled, (v) => { rangesEnabled = v; renderBody(); }));
      rngHead.append(element("strong", "Range Filters"), rngRight);
      const rngBody = element("div", "", "wf-cf-section" + (rangesEnabled ? "" : " is-dim"));
      rngBody.append(element("span", "GENERAL", "wf-cf-sublbl"));
      rngBody.append(
        makeDualSlider("Plays", bounds.plays.min, bounds.plays.max, rangeState.playsMin, rangeState.playsMax, (v) => WayfinderSort.formatCompact(v), (lo, hi) => {
          rangeState.playsMin = lo;
          rangeState.playsMax = hi;
          updateSummary();
          refreshActiveBar();
        }, !rangesEnabled || !bounds.plays.has, true, parseCompact),
        makeDualSlider("Popularity", bounds.pop.min, bounds.pop.max, rangeState.popMin, rangeState.popMax, (v) => String(Math.round(v)), (lo, hi) => {
          rangeState.popMin = lo;
          rangeState.popMax = hi;
          updateSummary();
          refreshActiveBar();
        }, !rangesEnabled || !bounds.pop.has, false, parseNumber),
        makeDualSlider("Duration", bounds.dur.min, bounds.dur.max, rangeState.durMin, rangeState.durMax, fmtSec, (lo, hi) => {
          rangeState.durMin = lo;
          rangeState.durMax = hi;
          updateSummary();
          refreshActiveBar();
        }, !rangesEnabled || !bounds.dur.has, false, parseDuration)
      );
      const relRow = element("div", "", "wf-cf-date-row");
      relRow.append(element("span", "Release Date", "wf-cf-slider-lbl"));
      const relInputs = element("div", "", "wf-cf-slider-boxes");
      const rMin = element("input", "", "wf-cf-date");
      const rMax = element("input", "", "wf-cf-date");
      rMin.type = rMax.type = "date";
      rMin.value = rangeState.relMin;
      rMax.value = rangeState.relMax;
      rMin.disabled = rMax.disabled = !rangesEnabled || !bounds.rel.has;
      rMin.onchange = () => { rangeState.relMin = rMin.value; updateSummary(); refreshActiveBar(); };
      rMax.onchange = () => { rangeState.relMax = rMax.value; updateSummary(); refreshActiveBar(); };
      relInputs.append(rMin, element("span", "–", "wf-cf-dash"), rMax);
      relRow.append(relInputs);
      const addRow = element("div", "", "wf-cf-date-row");
      addRow.append(element("span", "Date Added", "wf-cf-slider-lbl"));
      const addInputs = element("div", "", "wf-cf-slider-boxes");
      const aMin = element("input", "", "wf-cf-date");
      const aMax = element("input", "", "wf-cf-date");
      aMin.type = aMax.type = "date";
      aMin.value = rangeState.addedMin;
      aMax.value = rangeState.addedMax;
      aMin.disabled = aMax.disabled = !rangesEnabled || !bounds.added.has;
      aMin.onchange = () => { rangeState.addedMin = aMin.value; updateSummary(); refreshActiveBar(); };
      aMax.onchange = () => { rangeState.addedMax = aMax.value; updateSummary(); refreshActiveBar(); };
      addInputs.append(aMin, element("span", "–", "wf-cf-dash"), aMax);
      addRow.append(addInputs);
      rngBody.append(relRow, addRow);
      rngBody.append(element("span", "AUDIO", "wf-cf-sublbl wf-cf-mt-sm"));
      rngBody.append(
        makeDualSlider("BPM", bounds.bpm.min, bounds.bpm.max, rangeState.bpmMin, rangeState.bpmMax, (v) => String(Math.round(v)), (lo, hi) => {
          rangeState.bpmMin = lo;
          rangeState.bpmMax = hi;
          updateSummary();
          refreshActiveBar();
        }, !rangesEnabled || !bounds.bpm.has, false, parseNumber),
        makeDualSlider("Energy %", bounds.energy.min, bounds.energy.max, rangeState.energyMin, rangeState.energyMax, (v) => `${Math.round(v)}%`, (lo, hi) => {
          rangeState.energyMin = lo;
          rangeState.energyMax = hi;
          updateSummary();
          refreshActiveBar();
        }, !rangesEnabled || !bounds.energy.has, false, parsePercent)
      );
      for (const feature of features) {
        const [min, max] = featureRanges.get(feature) || [0, 100];
        const available = classified.some((t) => Number.isFinite(t[feature.toLowerCase()]));
        rngBody.append(makeDualSlider(feature + " %", 0, 100, min, max, (n) => n + "%", (lo, hi) => {
          if (lo === 0 && hi === 100) featureRanges.delete(feature);
          else featureRanges.set(feature, [lo, hi]);
          updateSummary();
          refreshActiveBar();
        }, !rangesEnabled || !available, false, parsePercent));
      }
      const keyHead = element("div", "", "wf-cf-card-head wf-cf-mt-sm");
      const keyToggle = element("button", `${keyOpen ? "▾" : "▸"} Key (Camelot)`, "wf-cf-collapse");
      keyToggle.type = "button";
      keyToggle.onclick = () => { keyOpen = !keyOpen; renderBody(); };
      const keyRight = element("div", "", "wf-st-controls");
      const harmBtn = element("button", "Harmonic", "wf-st-chip-btn" + (harmonicKeys ? " is-on" : ""));
      harmBtn.type = "button";
      harmBtn.onclick = () => { harmonicKeys = !harmonicKeys; renderBody(); };
      const keyReset = element("button", "↺", "wf-cf-reset");
      keyReset.type = "button";
      keyReset.onclick = () => { camelotKeys.clear(); renderBody(); };
      keyRight.append(harmBtn, keyReset);
      keyHead.append(keyToggle, keyRight);
      rngBody.append(keyHead);
      if (keyOpen) {
        const keyGrid = element("div", "", "wf-cf-keygrid");
        for (let n = 1; n <= 12; n++) {
          for (const l of ["A", "B"]) {
            const code = `${n}${l}`;
            const b = element("button", code, "wf-cf-keypill" + (camelotKeys.has(code) ? " is-on" : ""));
            b.type = "button";
            b.onclick = () => {
              if (camelotKeys.has(code)) camelotKeys.delete(code);
              else camelotKeys.add(code);
              renderBody();
            };
            keyGrid.append(b);
          }
        }
        rngBody.append(keyGrid);
      }
      col3.append(rngHead, rngBody);
      grid.append(col1, col2, col3);
      activeBar = element("div", "", "wf-cf-active");
      refreshActiveBar();
      body.append(grid, activeBar);
    }
    async function loadStats() {
      if (!enrich || statsLoading) return;
      statsLoading = statsBtn.disabled = true;
      statsBtn.textContent = "Loading stats…";
      let lastPaint = 0;
      const isTyping = () => {
        const ae = document.activeElement;
        return Boolean(ae && dialog.contains(ae) && (ae.tagName === "INPUT" || ae.tagName === "SELECT") && ae.getAttribute("type") !== "range");
      };
      const applyLive = (force = false) => {
        if (closed) return;
        classified = WayfinderFilter.classify(tracks, WayfinderCore);
        recalcBounds(false);
        const now = Date.now();
        if (!force && (now - lastPaint < 250 || isTyping())) {
          updateSummary();
          refreshActiveBar();
          return;
        }
        lastPaint = now;
        if (!isTyping()) renderBody();
        else {
          updateSummary();
          refreshActiveBar();
        }
      };
      try {
        await enrich(tracks, {
          needPlaycount: true,
          needPopularity: true,
          needReleaseDate: true,
          needLiked: true,
          needFollowed: true,
          needAudio: !bounds.bpm.has || !bounds.energy.has
        }, (n, total) => {
          if (!closed) statsBtn.textContent = `Loading… ${n}/${total}`;
        }, () => closed, () => applyLive(false));
        if (closed) return;
        statsBtn.textContent = "Stats & Liked Loaded";
        statsBtn.className = "wf-st-chip-btn is-on";
      } catch {
        statsBtn.textContent = "Retry Load Stats";
        statsBtn.disabled = false;
      } finally {
        statsLoading = false;
        if (!closed) applyLive(true);
      }
    }
    statsBtn.onclick = () => loadStats();
    function submit(destination) {
      if (!latestState) return;
      result = {
        existing: destination === "existing",
        destination,
        name: `${snapshot.name} · Filtered`.slice(0, 100),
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
    if (enrich && (!bounds.plays.has || !bounds.pop.has || !bounds.bpm.has || !bounds.energy.has || !classified.some((t) => typeof t.isLiked === "boolean"))) {
      loadStats();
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
