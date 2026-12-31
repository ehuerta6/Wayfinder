const WayfinderTransitions = (() => {
  const finite = Number.isFinite;
  const length = (t) => t.duration?.milliseconds ?? t.durationMs;
  const context = (a, b) => ({ trackAUid: a.uid, trackBUid: b.uid });
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const PHRASE_BARS = new Set([2, 4, 8, 16]);
  function parseCam(c) {
    if (!c) return null;
    if (typeof c === "object" && Number.isInteger(c.n) && (c.l === "A" || c.l === "B")) return c;
    const m = /^(\d{1,2})([AB])$/.exec(String(c).trim().toUpperCase());
    return m && +m[1] >= 1 && +m[1] <= 12 ? { n: +m[1], l: m[2] } : null;
  }
  const camStr = (c) => {
    const p = parseCam(c);
    return p ? `${p.n}${p.l}` : "";
  };
  function foldedBpmGap(bpmA, bpmB) {
    if (!finite(bpmA) || bpmA <= 0 || !finite(bpmB) || bpmB <= 0) return { pct: null, mult: 1 };
    let bestPct = Infinity;
    let bestMult = 1;
    for (const mult of [1, 2, 0.5]) {
      const bm = bpmB * mult;
      const pct = Math.abs(bm - bpmA) / Math.sqrt(bpmA * bm);
      if (pct < bestPct) {
        bestPct = pct;
        bestMult = mult;
      }
    }
    return { pct: bestPct, mult: bestMult };
  }
  function classifyKey(a, b) {
    const ca = parseCam(a?.cam);
    const cb = parseCam(b?.cam);
    if (!ca || !cb) return { status: "unknown", label: "", relative: false };
    const dn = (cb.n - ca.n + 12) % 12;
    const same = ca.l === cb.l;
    const label = `${ca.n}${ca.l} → ${cb.n}${cb.l}`;
    if (same && (dn === 0 || dn === 1 || dn === 11)) return { status: "match", label, relative: false };
    if (!same && dn === 0) return { status: "match", label, relative: true };
    if (same && (dn === 2 || dn === 7)) return { status: "energy", label, relative: false };
    if (ca.l === "A" && cb.l === "B" && dn === 1 || ca.l === "B" && cb.l === "A" && dn === 11) return { status: "energy", label, relative: false };
    return { status: "clash", label, relative: false };
  }
  function boundaryBounds(a, b) {
    const lenA = length(a);
    const lenB = length(b);
    const minStartA = finite(lenA) && lenA > 0 ? Math.max(0, lenA - Math.min(28e3, Math.round(lenA * 0.22))) : 0;
    const minEndA = finite(lenA) && lenA > 0 ? Math.max(0, lenA - Math.min(12e3, Math.round(lenA * 0.1))) : 0;
    const maxStartB = finite(lenB) && lenB > 0 ? Math.min(4e3, Math.round(lenB * 0.04)) : Infinity;
    return { lenA, lenB, minStartA, minEndA, maxStartB };
  }
  function hasMidSongIssue(a, b, o) {
    if (!o) return false;
    const { minStartA, minEndA, maxStartB } = boundaryBounds(a, b);
    const endA = o.startAMs + o.durationMs;
    return o.startAMs < minStartA || endA < minEndA || o.startBMs > maxStartB;
  }
  function midLine(lines, t) {
    return !!lines && lines.some(([s, e]) => s < t && t < e);
  }
  function analyzePair(a, b, o, clash = null, lyricsKnown = true) {
    const bpmA = finite(a?.bpm) && a.bpm > 0 ? a.bpm : null;
    const bpmB = finite(b?.bpm) && b.bpm > 0 ? b.bpm : null;
    const { pct: bpmGap, mult: bpmMult } = foldedBpmGap(bpmA, bpmB);
    const speedStretch = o?.isBeatmatched && finite(o.speedB) && o.speedB > 0 ? Math.abs(o.speedB - 1) : null;
    const stretch = speedStretch != null ? speedStretch : bpmGap ?? 0;
    const key = classifyKey(a, b);
    const meterClash = finite(a?.timeSignature) && a.timeSignature > 0 && finite(b?.timeSignature) && b.timeSignature > 0 && a.timeSignature !== b.timeSignature;
    const percussive = finite(a?.instrumentalness) && a.instrumentalness >= 0.65 && finite(b?.instrumentalness) && b.instrumentalness >= 0.65;
    const lenA = length(a);
    const lenB = length(b);
    const minLen = finite(lenA) && finite(lenB) ? Math.min(lenA, lenB) : finite(lenA) ? lenA : finite(lenB) ? lenB : Infinity;
    const veryShort = minLen < 125e3;
    const shortTrack = minLen < 155e3;
    const speechHeavy = (finite(a?.speechiness) && a.speechiness >= 0.22 || finite(b?.speechiness) && b.speechiness >= 0.22) && !percussive;
    const verySpeechHeavy = (finite(a?.speechiness) && a.speechiness >= 0.33 || finite(b?.speechiness) && b.speechiness >= 0.33) && !percussive;
    const bothVocal = finite(a?.instrumentalness) && a.instrumentalness < 0.15 && finite(b?.instrumentalness) && b.instrumentalness < 0.15;
    const anyVocal = finite(a?.instrumentalness) && a.instrumentalness < 0.2 || finite(b?.instrumentalness) && b.instrumentalness < 0.2;
    const midSong = hasMidSongIssue(a, b, o);
    let maxSafeBars = 16;
    if (meterClash) maxSafeBars = 2;
    else if (stretch > 0.08) maxSafeBars = 2;
    else if (stretch > 0.06) maxSafeBars = 4;
    else if (stretch > 0.03) maxSafeBars = 8;
    if (veryShort) maxSafeBars = Math.min(maxSafeBars, 2);
    else if (shortTrack) maxSafeBars = Math.min(maxSafeBars, 4);
    if (verySpeechHeavy) maxSafeBars = Math.min(maxSafeBars, 2);
    else if (speechHeavy) maxSafeBars = Math.min(maxSafeBars, 4);
    if (key.status === "clash" && !percussive) maxSafeBars = Math.min(maxSafeBars, 2);
    else if (key.status === "energy" && !percussive) maxSafeBars = Math.min(maxSafeBars, 4);
    else if (key.relative && anyVocal && !percussive) maxSafeBars = Math.min(maxSafeBars, 4);
    if (!lyricsKnown && bothVocal && !percussive) maxSafeBars = Math.min(maxSafeBars, 4);
    if (clash != null && clash >= 350) maxSafeBars = Math.min(maxSafeBars, 4);
    let maxSafeFreeMs = meterClash || stretch > 0.08 || key.status === "clash" && !percussive ? 2500 : 8e3;
    if (veryShort || verySpeechHeavy) maxSafeFreeMs = Math.min(maxSafeFreeMs, 3e3);
    else if (shortTrack || speechHeavy || !lyricsKnown && bothVocal) maxSafeFreeMs = Math.min(maxSafeFreeMs, 4500);
    return {
      bpmA,
      bpmB,
      bpmGap,
      bpmMult,
      stretch,
      key,
      meterClash,
      percussive,
      veryShort,
      shortTrack,
      speechHeavy,
      bothVocal,
      midSong,
      maxSafeBars,
      maxSafeFreeMs
    };
  }
  function needsAttention(a, b, o, linesA, linesB) {
    if (!o) return false;
    const clash = clashMs(o, linesA, linesB);
    if (clash != null && clash >= 350) return true;
    const info = analyzePair(a, b, o, clash, !!(linesA && linesB));
    if (info.midSong) return true;
    if (o.isBeatmatched) {
      if (o.durationBars > info.maxSafeBars) return true;
      if (o.durationBars >= 3 && !PHRASE_BARS.has(o.durationBars)) return true;
    } else if (o.durationMs > info.maxSafeFreeMs) {
      return true;
    }
    return false;
  }
  function intervals(lyrics, duration) {
    if (!["LINE_SYNCED", "SYLLABLE_SYNCED"].includes(lyrics?.syncType) || !Array.isArray(lyrics.lines) || !finite(duration)) return null;
    const result = [];
    let prev = -1;
    for (let i = 0; i < lyrics.lines.length; i++) {
      const line = lyrics.lines[i];
      const start = Number(line?.startTimeMs);
      if (line?.startTimeMs == null || !finite(start) || start < prev || start < 0 || start > duration) return null;
      prev = start;
      if (!/[\p{L}\p{N}]/u.test(line.words || "")) continue;
      const end = Number(line.endTimeMs);
      const next = Number(lyrics.lines[i + 1]?.startTimeMs);
      const until = end > start ? end : next > start ? next : Math.min(duration, start + 6500);
      const last = result.at(-1);
      const stop = Math.min(duration, until + 250);
      if (last && start - 250 <= last[1]) last[1] = Math.max(last[1], stop);
      else result.push([Math.max(0, start - 250), stop]);
    }
    return result.length ? result : null;
  }
  function clashMs(o, linesA, linesB) {
    if (!linesA || !linesB) return null;
    let total = 0;
    const speed = o.speedB || 1;
    for (const [from, to] of linesA) {
      if (to <= o.startAMs) continue;
      if (from >= o.startAMs + o.durationMs) break;
      for (const [start, end] of linesB) {
        if (end <= o.startBMs) continue;
        if (start >= o.startBMs + o.durationMs * speed) break;
        const lo = Math.max(0, from - o.startAMs, (start - o.startBMs) / speed);
        const hi = Math.min(o.durationMs, to - o.startAMs, (end - o.startBMs) / speed);
        total += Math.max(0, hi - lo);
      }
    }
    return Math.round(total);
  }
  function fits(o, a, b) {
    return !!o && !!a.uid && !!b.uid && a.uid !== b.uid && (!o.trackARowId || o.trackARowId === a.uid) && (!o.trackBRowId || o.trackBRowId === b.uid) && finite(length(a)) && finite(length(b)) && finite(o.speedB ?? 1) && (o.speedB ?? 1) > 0 && o.trackAUri === a.uri && o.trackBUri === b.uri && finite(o.durationMs) && o.durationMs > 0 && finite(o.startAMs) && finite(o.startBMs) && o.startAMs >= 0 && o.startBMs >= 0 && o.startAMs + o.durationMs <= length(a) && o.startBMs + o.durationMs * (o.speedB || 1) <= length(b) && (!o.isBeatmatched || finite(o.speedB) && o.speedB > 0 && Number.isInteger(o.durationBars) && o.durationBars > 0);
  }
  function recipe(base, a, b, o) {
    if (base?.preset?.id == null || !fits(o, a, b)) return null;
    return {
      ...base,
      isOverlapOverride: true,
      isPresetIdOverride: true,
      overlap: { ...o, trackARowId: a.uid, trackBRowId: b.uid }
    };
  }
  function recommendStyle(a, b, o, clash, availableStyles = []) {
    if (!o || !Array.isArray(availableStyles) || !availableStyles.length) return null;
    const byId = new Map(availableStyles.map((s) => [s.id, s]));
    const pick = (ids, reason) => {
      for (const id of ids) {
        if (byId.has(id)) return { id, name: byId.get(id).name, reason };
      }
      return null;
    };
    const info = analyzePair(a, b, o, clash);
    if (o.durationMs <= 1500) {
      return pick([11, 6, 8, 1], "Short transition — clean cut");
    }
    if (info.meterClash) {
      return pick([6, 8, 11, 1], "Time signature change — echo or filter exit");
    }
    if (info.stretch > 0.08 || !o.isBeatmatched) {
      const pct = info.stretch > 0.08 ? ` (${Math.round(info.stretch * 100)}% tempo gap)` : "";
      return pick([8, 6, 11, 1], `Free timing / tempo shift${pct} — filter or echo exit`);
    }
    if (info.key.status === "clash" && !info.percussive) {
      return pick([6, 8, 5, 11], `Key clash (${info.key.label}) — short echo or filter exit`);
    }
    if (clash != null && clash >= 200) {
      return pick([5, 6, 8, 2], "Vocal overlap — clear mids with filter or echo");
    }
    if (info.veryShort || info.speechHeavy && o.durationBars <= 2) {
      return pick([6, 8, 11, 5], "Short or vocal-dense track — clean echo or filter exit");
    }
    if (info.key.status === "energy" || info.stretch > 0.06) {
      const detail = info.key.status === "energy" ? `Harmonic lift (${info.key.label})` : `Moderate tempo stretch (${Math.round(info.stretch * 100)}%)`;
      return pick([5, 2, 6, 3], `${detail} — tight EQ/filter swap`);
    }
    if (o.durationBars >= 8) {
      const kTxt = info.key.status === "match" ? `In-key (${info.key.label}) ` : "";
      return pick([3, 2, 5, 1], `${kTxt}long beatmatched blend — swap bass cleanly`);
    }
    if (o.durationBars >= 4) {
      const kTxt = info.key.status === "match" ? `In-key (${info.key.label}) ` : "";
      return pick([2, 3, 5, 1], `${kTxt}4-bar phrase blend — EQ or bass swap`);
    }
    return pick([6, 5, 11, 2], "Quick phrase handover — echo or filter exit");
  }
  function presetsFor(row, stats) {
    const base = row?.base;
    const o = base?.overlap;
    if (!o || !row?.a || !row?.b) return [];
    const maxMs = stats?.max > 0 ? stats.max : Infinity;
    const styles = Array.isArray(stats?.styles) ? stats.styles : [];
    const styleId = (ids) => {
      for (const id of ids) {
        if (styles.some((s) => s.id === id)) return id;
      }
      return base.preset?.id;
    };
    const withPreset = (id) => id == null ? base : { ...base, preset: { ...base.preset, id } };
    const barMs = o.isBeatmatched && o.durationBars > 0 ? o.durationMs / o.durationBars : null;
    const bounds = boundaryBounds(row.a, row.b);
    const lenA = bounds.lenA;
    const rawEndA = Math.min(lenA, o.startAMs + o.durationMs);
    const endA = rawEndA < bounds.minEndA ? lenA : rawEndA;
    const startBMs = o.startBMs > bounds.maxStartB ? 0 : o.startBMs;
    const makeBeatPreset = (label, bars, preferredStyles) => {
      if (!barMs) return null;
      const durationMs = Math.round(barMs * bars);
      if (durationMs > maxMs || durationMs <= 0) return null;
      const startAMs = Math.max(0, Math.min(lenA - durationMs, Math.round(endA - durationMs)));
      const next = { ...o, startAMs, startBMs, durationMs, durationBars: bars, isBeatmatched: true };
      const rec = recipe(withPreset(styleId(preferredStyles)), row.a, row.b, next);
      return rec ? { label, transition: rec } : null;
    };
    const makeFreePreset = (label, durationMs, preferredStyles) => {
      if (durationMs > maxMs || durationMs <= 0) return null;
      const startAMs = Math.max(0, Math.min(lenA - durationMs, Math.round(endA - durationMs)));
      const next = { ...o, startAMs, startBMs, durationMs, durationBars: 0, isBeatmatched: false, speedB: 1 };
      const rec = recipe(withPreset(styleId(preferredStyles)), row.a, row.b, next);
      return rec ? { label, transition: rec } : null;
    };
    const list = barMs ? [
      makeBeatPreset("8-bar Bass Swap", 8, [3, 2, 1]),
      makeBeatPreset("4-bar EQ Swap", 4, [2, 3, 1]),
      makeBeatPreset("4-bar Filter Out", 4, [5, 8, 6, 1]),
      makeBeatPreset("2-bar Echo / Cut", 2, [6, 11, 5, 1])
    ] : [
      makeFreePreset("8s Blend", 8e3, [1, 2, 3]),
      makeFreePreset("4s Filter Out", 4e3, [8, 5, 1]),
      makeFreePreset("2s Echo Out", 2e3, [6, 8, 1]),
      makeFreePreset("1s Hard Cut", 1e3, [11, 6, 1])
    ];
    return list.filter(Boolean);
  }
  function plan(a, b, current, candidates, linesA, linesB, opts = {}) {
    const original = current?.overlap;
    if (!original || original.trackAUri !== a.uri || original.trackBUri !== b.uri) return null;
    const bounds = boundaryBounds(a, b);
    const lyricsKnown = !!(linesA && linesB);
    const initial = clashMs(original, linesA, linesB);
    const hasVocalIssue = initial != null && initial >= 350;
    const origInfo = analyzePair(a, b, original, initial, lyricsKnown);
    const hasMidSong = origInfo.midSong;
    const hasMusicalIssue = hasMidSong || (original.isBeatmatched ? original.durationBars > origInfo.maxSafeBars || original.durationBars >= 3 && !PHRASE_BARS.has(original.durationBars) : original.durationMs > origInfo.maxSafeFreeMs);
    if (!hasVocalIssue && !hasMusicalIssue) return null;
    const windowPenalty = (window, conflict) => {
      const info = analyzePair(a, b, window, conflict, lyricsKnown);
      let pen = (conflict ?? 0) * 2.5;
      if (info.midSong) pen += 1e5;
      if (midLine(linesA, window.startAMs + window.durationMs)) pen += 800;
      if (midLine(linesB, window.startBMs)) pen += 800;
      if (window.isBeatmatched) {
        if (window.durationBars > info.maxSafeBars) pen += (window.durationBars - info.maxSafeBars) * 320;
        if (window.durationBars >= 3 && !PHRASE_BARS.has(window.durationBars)) pen += 320;
        if (PHRASE_BARS.has(window.durationBars) && window.durationBars >= 4) pen -= 40;
        else if (window.durationBars === 2) pen -= 15;
      } else if (window.durationMs > info.maxSafeFreeMs) {
        pen += (window.durationMs - info.maxSafeFreeMs) * 0.35;
      }
      return pen;
    };
    const initialPenalty = windowPenalty(original, initial);
    let best = null, cost = initialPenalty;
    for (const base of [current, ...candidates]) {
      const consider = (window) => {
        if (!fits(window, a, b) || window.durationMs > original.durationMs) return;
        const exit = window.startAMs + window.durationMs;
        if (window.startAMs < bounds.minStartA || exit < bounds.minEndA || window.startBMs > bounds.maxStartB) return;
        const conflict = clashMs(window, linesA, linesB);
        if (hasVocalIssue && !hasMidSong && conflict != null && initial - conflict < 350) return;
        if (!hasVocalIssue && !hasMidSong && initial != null && conflict != null && conflict > initial + 100) return;
        if (linesA && exit < original.startAMs + original.durationMs && midLine(linesA, exit)) return;
        if (linesB && window.startBMs > original.startBMs && midLine(linesB, window.startBMs)) return;
        const lost = hasMidSong ? Math.max(0, bounds.lenA - exit) + window.startBMs : Math.max(0, original.startAMs + original.durationMs - exit) + Math.max(0, window.startBMs - original.startBMs);
        const score = windowPenalty(window, conflict) + 0.35 * lost + 0.25 * window.startBMs + 0.04 * (original.durationMs - window.durationMs);
        if (score >= cost) return;
        const recommendedStyle = opts?.styles ? recommendStyle(a, b, window, conflict, opts.styles) : null;
        const styledBase = recommendedStyle && (hasMusicalIssue || base.preset?.id === 1) ? { ...base, preset: { ...base.preset, id: recommendedStyle.id } } : base;
        const transition = recipe(styledBase, a, b, window);
        if (!transition) return;
        cost = score;
        best = { transition, initial, conflict, recommendedStyle };
      };
      const o = base?.overlap;
      if (!o || base.preset?.id == null || o.trackAUri !== a.uri || o.trackBUri !== b.uri) continue;
      consider(o);
      if (!o.isBeatmatched) {
        const end = Math.min(bounds.lenA, o.startAMs + o.durationMs);
        const exits = [...new Set([
          bounds.lenA,
          end,
          ...(linesA || []).map(([start]) => start),
          ...(linesA || []).map(([, stop]) => stop)
        ])].filter((t) => finite(t) && t <= bounds.lenA && t >= bounds.minEndA);
        const entries = [...new Set([
          0,
          o.startBMs,
          ...(linesB || []).map(([, stop]) => stop)
        ])].filter((t) => finite(t) && t >= 0 && t <= bounds.maxStartB);
        for (const durationMs of [o.durationMs, 8e3, 4e3, 2e3, 1e3]) {
          if (durationMs > o.durationMs) continue;
          for (const exit of exits) for (const startBMs of entries)
            consider({ ...o, startAMs: exit - durationMs, startBMs, durationMs, durationBars: 0 });
        }
        continue;
      }
      if (!finite(o.speedB) || o.speedB <= 0 || !Number.isInteger(o.durationBars) || o.durationBars < 2 || o.durationBars > 64 || !(o.durationMs > 0)) continue;
      const bar = o.durationMs / o.durationBars;
      const lastVocalEndA = linesA?.at(-1)?.[1];
      const introY = Math.ceil(-o.startBMs / (bar * o.speedB));
      const startBCandidates = [...new Set([
        0,
        ...[0, -1, 1, -2, introY, introY + 1].map((y) => Math.round(o.startBMs + y * bar * o.speedB))
      ])].filter((t) => t >= 0 && t <= bounds.maxStartB);
      for (const n of new Set([o.durationBars, 16, 8, 4, 2])) {
        if (n > o.durationBars) continue;
        const outroX = Math.floor((bounds.lenA - o.startAMs - n * bar) / bar);
        const xSet = new Set([0, -1, 1, -2, 2, -4, 4, -6, 6, o.durationBars - n, outroX, outroX - 1, outroX - 2, outroX - 4]);
        if (finite(lastVocalEndA)) {
          xSet.add(Math.ceil((lastVocalEndA - o.startAMs) / bar));
          xSet.add(Math.floor((lastVocalEndA - o.startAMs) / bar));
        }
        for (const x of xSet) {
          for (const startBMs of startBCandidates) {
            consider({
              ...o,
              startAMs: Math.round(o.startAMs + x * bar),
              startBMs,
              durationBars: n,
              durationMs: Math.round(bar * n)
            });
          }
        }
      }
    }
    return best;
  }
  function sameRecipe(x, y) {
    const a = x?.overlap, b = y?.overlap;
    return !!a && !!b && x.preset?.id === y.preset?.id && a.trackAUri === b.trackAUri && a.trackBUri === b.trackBUri && (!a.trackARowId || !b.trackARowId || a.trackARowId === b.trackARowId) && (!a.trackBRowId || !b.trackBRowId || a.trackBRowId === b.trackBRowId) && a.isBeatmatched === b.isBeatmatched && a.durationBars === b.durationBars && Math.abs(a.startAMs - b.startAMs) <= 2 && Math.abs(a.startBMs - b.startBMs) <= 2 && Math.abs(a.durationMs - b.durationMs) <= 2 && Math.abs((a.speedB || 1) - (b.speedB || 1)) < 1e-4;
  }
  function intersects(left, right) {
    return !!left && !!right && left.startBMs + left.durationMs * (left.speedB || 1) >= right.startAMs;
  }
  function collision(rows) {
    const byIndex = new Map(rows.map((r) => [r.index, r]));
    return rows.find((r) => intersects(r.transition?.overlap, byIndex.get(r.index + 1)?.transition?.overlap));
  }
  async function save(api, uri, rows, read, progress, opts = {}) {
    if (collision(rows)) throw Error("Adjacent transitions overlap. Shorten them before saving.");
    if (opts.fast && rows.length > 1) {
      const live = await read();
      const matches = (track, i, items = live) => items[i]?.uid === track.uid && items[i]?.uri === track.uri;
      const validRows = rows.filter(({ a, b, index, transition }) => matches(a, index) && matches(b, index + 1) && fits(transition.overlap, a, b) && transition.overlap.trackARowId === a.uid && transition.overlap.trackBRowId === b.uid);
      if (!validRows.length) return 0;
      const withGuard = (promise, ms) => new Promise((resolve, reject) => {
        if (opts.signal?.aborted) return reject(Error("Cancelled"));
        let settled = false;
        const doneGuard = (fn, val) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          opts.signal?.removeEventListener?.("abort", onAbort);
          fn(val);
        };
        const onAbort = () => doneGuard(reject, Error("Cancelled"));
        const timer = setTimeout(() => doneGuard(reject, Error("Timed out")), ms);
        opts.signal?.addEventListener?.("abort", onAbort, { once: true });
        Promise.resolve(promise).then((v) => doneGuard(resolve, v), (e) => doneGuard(reject, e));
      });
      const timeoutMs = opts.timeoutMs || 4500;
      const workerCount = Math.min(opts.concurrency || 12, validRows.length);
      let maxActive = workerCount;
      let active = 0;
      let cooldownUntil = 0;
      let saved = 0;
      let skipped = 0;
      let processed = 0;
      const inFlight = new Set();
      const queue = [
        ...validRows.filter((r) => r.index % 2 === 0),
        ...validRows.filter((r) => r.index % 2 !== 0)
      ];
      const worker = async () => {
        while (!opts.signal?.aborted) {
          if (!queue.length) return;
          const now = Date.now();
          if (now < cooldownUntil) {
            await wait(Math.min(150, cooldownUntil - now));
            continue;
          }
          if (active >= maxActive) {
            await wait(15);
            continue;
          }
          const pickIdx = queue.findIndex((r) => !inFlight.has(r.index - 1) && !inFlight.has(r.index) && !inFlight.has(r.index + 1));
          if (pickIdx < 0) {
            await wait(10);
            continue;
          }
          const [row] = queue.splice(pickIdx, 1);
          inFlight.add(row.index);
          active++;
          let requeued = false;
          try {
            await withGuard(api.setTransitionForTrack(uri, row.a.uid, row.transition, { previousTransition: { type: "auto", transition: row.current } }), timeoutMs);
            saved++;
          } catch (e) {
            const is429 = Number(e?.status ?? e?.code) === 429;
            if (is429 && !row._retried && !opts.signal?.aborted) {
              maxActive = Math.max(2, Math.floor(maxActive / 2));
              cooldownUntil = Math.max(cooldownUntil, Date.now() + (opts.retryDelayMs ?? 1500));
              row._retried = true;
              queue.push(row);
              requeued = true;
            } else {
              skipped++;
            }
          } finally {
            active--;
            inFlight.delete(row.index);
            if (!requeued) {
              processed++;
              progress?.(processed, validRows.length, { saved, skipped });
            }
          }
        }
      };
      await Promise.all(Array.from({ length: workerCount }, () => worker()));
      api.invalidateTransitionCache(uri);
      return saved;
    }
    let verified = 0;
    let live = null;
    for (const row of rows) {
      const { a, b, index, transition } = row;
      try {
        if (!live) live = await read();
        const matches = (track, i, items = live) => items[i]?.uid === track.uid && items[i]?.uri === track.uri;
        if (!matches(a, index) || !matches(b, index + 1) || !fits(transition.overlap, a, b) || transition.overlap.trackARowId !== a.uid || transition.overlap.trackBRowId !== b.uid)
          throw Error("Track pair changed");
        const custom = async () => {
          api.invalidateTransitionCache(uri);
          return api.getCustomTransitionForTrackPair(uri, a.uri, b.uri, context(a, b));
        };
        if (await custom()) throw Error("A custom transition appeared");
        async function neighbor(i) {
          const x = live[i], y = live[i + 1];
          if (x?.type !== "track" || y?.type !== "track") return null;
          const t = await api.getComposedTransitionForTrackPair(uri, x.uri, y.uri, context(x, y));
          if (!t?.overlap) throw Error("Could not check adjacent transition");
          return t.overlap;
        }
        const [prevOverlap, nextOverlap] = await Promise.all([neighbor(index - 1), neighbor(index + 1)]);
        if (intersects(prevOverlap, transition.overlap) || intersects(transition.overlap, nextOverlap))
          throw Error("Edit overlaps an adjacent transition");
        await api.setTransitionForTrack(uri, a.uid, transition, { previousTransition: { type: "auto", transition: row.current } });
        let saved;
        for (const delay of [0, 100, 250, 600, 1200]) {
          if (delay) await wait(delay);
          saved = await custom();
          if (saved) break;
        }
        if (!sameRecipe(saved, transition)) throw Error("Spotify did not confirm the transition");
        const after = await read();
        if (!matches(a, index, after) || !matches(b, index + 1, after)) throw Error("Order changed while saving");
        live = after;
        verified++;
        progress?.(verified, rows.length);
      } catch (e) {
        throw Error(`Stopped at #${index + 1} after ${verified} verified. ${e.message}. Check Spotify Mix before retrying.`);
      }
    }
    return verified;
  }
  return { intervals, clashMs, plan, recipe, save, context, collision, recommendStyle, presetsFor, analyzePair, needsAttention, camStr };
})();
if (typeof module !== "undefined") module.exports = WayfinderTransitions;
