const WayfinderSort = (() => {
  const num = (x) => typeof x === "number" && Number.isFinite(x);
  const SORT_METRICS = [
    { id: "playcount", label: "Global Play Count", defaultDir: "desc", needs: "playcount" },
    { id: "popularity", label: "Popularity (0–100)", defaultDir: "desc", needs: "popularity" },
    { id: "monthlyListeners", label: "Monthly Listeners", defaultDir: "desc", needs: "monthlyListeners" },
    { id: "releaseDate", label: "Release Date", defaultDir: "desc", needs: "releaseDate" },
    { id: "trueReleaseDate", label: "Earliest Release in Playlist", defaultDir: "asc", needs: "trueReleaseDate" },
    { id: "artistDate", label: "Artist & Date", defaultDir: "asc", needs: "releaseDate" },
    { id: "liked", label: "Liked Status", defaultDir: "desc", needs: "liked" },
    { id: "bpm", label: "BPM (Tempo)", defaultDir: "asc", needs: "audio" },
    { id: "key", label: "Camelot Key", defaultDir: "asc", needs: "audio" },
    { id: "energy", label: "Energy", defaultDir: "desc", needs: "audio" },
    { id: "danceability", label: "Danceability", defaultDir: "desc", needs: "audio" },
    { id: "valence", label: "Valence (Mood)", defaultDir: "desc", needs: "audio" },
    { id: "acousticness", label: "Acousticness", defaultDir: "desc", needs: "audio" },
    { id: "instrumentalness", label: "Instrumentalness", defaultDir: "desc", needs: "audio" },
    { id: "speechiness", label: "Speechiness", defaultDir: "desc", needs: "audio" },
    { id: "loudness", label: "Loudness (dB)", defaultDir: "desc", needs: "audio" },
    { id: "energyWave", label: "Energy Wave", defaultDir: "asc", needs: "audio" },
    { id: "albumColor", label: "Album Color", defaultDir: "asc", needs: "albumColor" },
    { id: "duration", label: "Duration", defaultDir: "asc" },
    { id: "title", label: "Track Name", defaultDir: "asc" },
    { id: "artist", label: "Artist Name", defaultDir: "asc" },
    { id: "addedAt", label: "Date Added", defaultDir: "desc" }
  ];
  function parseDateMs(raw, fallbackYear) {
    if (typeof raw === "number" && Number.isFinite(raw)) return raw;
    if (typeof raw === "string" && raw.trim()) {
      const s = raw.trim();
      if (/^\d{4}$/.test(s)) return Date.UTC(Number(s), 0, 1);
      if (/^\d{4}-\d{2}$/.test(s)) return Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, 1);
      const t = Date.parse(s);
      if (Number.isFinite(t)) return t;
    }
    if (Number.isInteger(fallbackYear) && fallbackYear > 1900 && fallbackYear < 2100) {
      return Date.UTC(fallbackYear, 0, 1);
    }
    return null;
  }
  function camelotIndex(c) {
    if (!c || !Number.isInteger(c.n)) return null;
    return (c.n - 1) * 2 + (c.l === "B" ? 1 : 0);
  }
  function albumColorKey(c) {
    if (!c || typeof c !== "object") return null;
    if (num(c.s) && c.s < 0.12) return 1e3 + (num(c.l) ? c.l : 0.5);
    return num(c.h) ? c.h * 360 + (num(c.l) ? c.l * 0.1 : 0) : null;
  }
  function metricValue(track, metric) {
    switch (metric) {
      case "liked":
        return typeof track.isLiked === "boolean" ? Number(track.isLiked) : null;
      case "playcount":
        return num(track.playcount) ? track.playcount : null;
      case "popularity":
        return num(track.popularity) ? track.popularity : null;
      case "monthlyListeners":
        return num(track.monthlyListeners) ? track.monthlyListeners : null;
      case "releaseDate":
        return parseDateMs(track.releaseDate, track.year);
      case "trueReleaseDate":
        return parseDateMs(track.trueReleaseDate ?? track.releaseDate, track.trueReleaseYear ?? track.year);
      case "bpm":
        return num(track.bpm) && track.bpm > 0 ? track.bpm : null;
      case "key":
        return camelotIndex(track.cam);
      case "energy":
      case "danceability":
      case "valence":
      case "acousticness":
      case "instrumentalness":
      case "speechiness":
      case "loudness":
        return num(track[metric]) ? track[metric] : null;
      case "albumColor":
        return albumColorKey(track.albumColor);
      case "duration":
        return num(track.durationMs) && track.durationMs > 0 ? track.durationMs : null;
      case "title":
        return (track.title || "").trim().toLowerCase() || null;
      case "artistDate":
      case "artist":
        return (track.artists?.[0] || "").trim().toLowerCase() || null;
      case "addedAt":
        return parseDateMs(track.addedAt, null);
      default:
        return null;
    }
  }
  function energyWaveOrder(tracks, direction = "asc") {
    const n = tracks.length;
    const scored = [];
    const missing = [];
    for (let i = 0; i < n; i++) {
      const t = tracks[i];
      const e = num(t.energy) ? t.energy : num(t.danceability) ? t.danceability : null;
      if (e == null) missing.push(i);
      else scored.push({ i, e });
    }
    scored.sort((a, b) => a.e - b.e || a.i - b.i);
    if (direction === "desc") scored.reverse();
    const m = scored.length;
    if (m <= 2) return { order: scored.map((x) => x.i).concat(missing), missingCount: missing.length };
    const cycles = Math.max(1, Math.min(4, Math.round(m / 18)));
    const slots = Array.from({ length: m }, (_, pos) => {
      const u = m > 1 ? pos / (m - 1) : 0;
      const wave = 0.5 - 0.5 * Math.cos(u * cycles * 2 * Math.PI);
      return { pos, wave };
    });
    const slotsByWave = slots.slice().sort((a, b) => a.wave - b.wave || a.pos - b.pos);
    const out = new Array(m);
    for (let k = 0; k < m; k++) out[slotsByWave[k].pos] = scored[k].i;
    return { order: out.concat(missing), missingCount: missing.length };
  }
  function sortOrder(tracks, { metric = "playcount", direction = null } = {}) {
    const def = SORT_METRICS.find((m) => m.id === metric) || SORT_METRICS[0];
    const dir = direction === "asc" || direction === "desc" ? direction : def.defaultDir;
    if (def.id === "energyWave") return energyWaveOrder(tracks, dir);
    const rows = tracks.map((t, i) => ({ i, v: metricValue(t, def.id) }));
    const missingCount = rows.filter((r) => r.v == null).length;
    const mult = dir === "desc" ? -1 : 1;
    rows.sort((a, b) => {
      if (a.v == null && b.v == null) return a.i - b.i;
      if (a.v == null) return 1;
      if (b.v == null) return -1;
      if (typeof a.v === "string" && typeof b.v === "string") {
        const cmp = a.v.localeCompare(b.v);
        if (cmp) return cmp * mult;
        if (metric === "artistDate") {
          const x = metricValue(tracks[a.i], "releaseDate");
          const y = metricValue(tracks[b.i], "releaseDate");
          if (x !== y) return x == null ? 1 : y == null ? -1 : (x - y) * mult;
        }
        return a.i - b.i;
      }
      if (a.v !== b.v) return (a.v < b.v ? -1 : 1) * mult;
      return a.i - b.i;
    });
    return { order: rows.map((r) => r.i), missingCount };
  }
  function makeRng(seed) {
    let s = (Number.isInteger(seed) ? seed : Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    return () => {
      s = s + 1831565813 >>> 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function primaryArtist(t) {
    const id = t.artistIds?.[0] || t.artists?.[0] || "";
    return String(id).trim().toLowerCase();
  }
  function fisherYates(arr, rnd) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }
  function artistSpacedShuffle(tracks, rnd) {
    const n = tracks.length;
    if (n <= 2) return fisherYates(tracks.map((_, i) => i), rnd);
    const byArtist = new Map();
    for (let i = 0; i < n; i++) {
      const a = primaryArtist(tracks[i]) || `__anon_${i}`;
      if (!byArtist.has(a)) byArtist.set(a, []);
      byArtist.get(a).push(i);
    }
    const groups = fisherYates([...byArtist.values()], rnd).sort((a, b) => b.length - a.length);
    const order = new Array(n);
    let slot = 0;
    for (const group of groups) {
      for (const index of fisherYates(group, rnd)) {
        if (slot >= n) slot = 1;
        order[slot] = index;
        slot += 2;
      }
    }
    return order;
  }
  function vibeFlowShuffle(tracks, rnd, Core) {
    const n = tracks.length;
    if (n <= 2) return artistSpacedShuffle(tracks, rnd);
    const pool = tracks.map((_, i) => i);
    const artists = tracks.map((t, i) => primaryArtist(t) || `__anon_${i}`);
    const energies = tracks.map((t) => num(t.energy) ? t.energy : num(t.danceability) ? t.danceability : 0.5);
    const start = Math.floor(rnd() * n);
    pool[start] = pool.at(-1);
    pool.pop();
    const order = [start];
    const lastArtist = new Map([[artists[start], 0]]);
    const cycles = Math.max(1, Math.min(4, Math.round(n / 20)));
    while (pool.length) {
      const pos = order.length;
      const prevIdx = order[pos - 1];
      const prev = tracks[prevIdx];
      const u = n > 1 ? pos / (n - 1) : 0;
      const targetE = 0.25 + 0.65 * (0.5 - 0.5 * Math.cos(u * cycles * 2 * Math.PI));
      const sample = Math.min(40, pool.length);
      let bestSlot = 0;
      let bestCost = Infinity;
      for (let slot = 0; slot < sample; slot++) {
        const random = slot + Math.floor(rnd() * (pool.length - slot));
        [pool[slot], pool[random]] = [pool[random], pool[slot]];
        const idx = pool[slot];
        const cur = tracks[idx];
        const aGap = lastArtist.has(artists[idx]) ? pos - lastArtist.get(artists[idx]) : 99;
        const artistPen = aGap === 1 ? 8 : aGap === 2 ? 2.5 : aGap <= 4 ? 0.8 : 0;
        const energyCost = Math.abs(energies[idx] - targetE) * 1.8 + Math.abs(energies[idx] - energies[prevIdx]) * 1.1;
        let bpmPen = 0;
        if (num(prev.bpm) && prev.bpm > 0 && num(cur.bpm) && cur.bpm > 0) {
          const pct = Core?.bpmDiffPct ? Core.bpmDiffPct(prev.bpm, cur.bpm).pct : Math.abs(cur.bpm - prev.bpm) / Math.max(prev.bpm, cur.bpm);
          bpmPen = Math.min(3, (pct ?? 0) * 12);
        }
        const keyPen = Core?.keyCost && prev.cam && cur.cam ? Core.keyCost(prev.cam, cur.cam) * 0.65 : 0;
        const cost = artistPen + energyCost + bpmPen + keyPen + rnd() * 0.35;
        if (cost < bestCost) {
          bestCost = cost;
          bestSlot = slot;
        }
      }
      const bestIdx = pool[bestSlot];
      pool[bestSlot] = pool.at(-1);
      pool.pop();
      lastArtist.set(artists[bestIdx], pos);
      order.push(bestIdx);
    }
    return order;
  }
  function smartShuffle(tracks, { mode = "artist", Core = null, seed = null } = {}) {
    const rnd = makeRng(seed);
    return mode === "vibe_flow" ? vibeFlowShuffle(tracks, rnd, Core) : artistSpacedShuffle(tracks, rnd);
  }
  function formatCompact(n) {
    if (!num(n)) return "—";
    if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
    return String(Math.round(n));
  }
  function formatDuration(ms) {
    if (!num(ms) || ms <= 0) return "—";
    const s = Math.round(ms / 1e3);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }
  function formatMetricValue(track, metric, Core) {
    switch (metric) {
      case "playcount":
        return num(track.playcount) ? formatCompact(track.playcount) + " plays" : "—";
      case "popularity":
        return num(track.popularity) ? `${track.popularity}/100` : "—";
      case "monthlyListeners":
        return num(track.monthlyListeners) ? formatCompact(track.monthlyListeners) + "/mo" : "—";
      case "releaseDate":
        return track.releaseDate ? String(track.releaseDate).slice(0, 10) : track.year ? String(track.year) : "—";
      case "trueReleaseDate":
        return track.trueReleaseDate ? String(track.trueReleaseDate).slice(0, 10) : track.trueReleaseYear ? String(track.trueReleaseYear) : track.year ? String(track.year) : "—";
      case "bpm":
        return num(track.bpm) ? `${Math.round(track.bpm)} BPM` : "—";
      case "key":
        return track.cam ? Core?.camStr ? Core.camStr(track.cam) : `${track.cam.n}${track.cam.l}` : "—";
      case "energy":
      case "energyWave":
      case "danceability":
      case "valence":
      case "acousticness":
      case "instrumentalness":
      case "speechiness": {
        const key = metric === "energyWave" ? "energy" : metric;
        return num(track[key]) ? `${Math.round(track[key] * 100)}%` : "—";
      }
      case "loudness":
        return num(track.loudness) ? `${track.loudness.toFixed(1)} dB` : "—";
      case "albumColor":
        return track.albumColor?.hex || "—";
      case "duration":
        return formatDuration(track.durationMs);
      case "addedAt":
        return track.addedAt ? String(track.addedAt).slice(0, 10) : "—";
      case "liked":
        return track.isLiked == null ? "—" : track.isLiked ? "Liked" : "Not liked";
      case "artistDate":
        return [track.artists?.[0], track.releaseDate || track.year].filter(Boolean).join(" · ");
      case "artist":
        return track.artists?.[0] || "—";
      default:
        return track.title || "—";
    }
  }
  function needsFor(metric) {
    const need = SORT_METRICS.find((m) => m.id === metric)?.needs;
    return need ? { ["need" + need[0].toUpperCase() + need.slice(1)]: true } : null;
  }
  return { needsFor, SORT_METRICS, sortOrder, smartShuffle, formatMetricValue, formatCompact, formatDuration };
})();
if (typeof module !== "undefined") module.exports = WayfinderSort;
