const WayfinderDedupe = (() => {
  const num = (x) => typeof x === "number" && Number.isFinite(x);
  const DEDUPE_MODES = [
    { id: "exact", label: "Exact Duplicates", desc: "Identical Spotify tracks. Extra copies are pre-selected." },
    { id: "possible", label: "Possible Duplicates", desc: "Similar titles and the same artist. Select the versions to remove." },
    { id: "prefer_album", label: "Prioritize Original Album", desc: "Keep original album version over single, EP, or compilation" },
    { id: "keep_single_album", label: "Keep Single & Album", desc: "Keep both one single/EP version and one album version" },
    { id: "one_per_release", label: "One Per Release", desc: "Keep one copy per uniquely named release" },
    { id: "one_per_artist", label: "One Track per Artist", desc: "Keep only one top track for each unique artist" }
  ];
  const DEDUPE_PRIORITIES = [
    { id: "playcount", label: "Most played / popular" },
    { id: "oldest", label: "Earliest release / added" },
    { id: "newest", label: "Newest release / added" },
    { id: "first", label: "First in playlist" }
  ];
  function cleanTitle(raw) {
    let s = String(raw || "").toLowerCase();
    s = s.replace(/\s*[(\[][^)\]]*(?:remaster|deluxe|anniversary|bonus|explicit|clean|version|edit|single|album|mono|stereo|radio|feat\.?|ft\.?)[^)\]]*[)\]]/gi, "");
    s = s.replace(/\s+[-–—]\s+(?:remaster(?:ed)?|single|album|radio\s*edit|bonus\s*track|explicit|clean|mono|stereo|\d{4}).*$/i, "");
    s = s.replace(/\s+(?:feat\.?|ft\.?|featuring)\s+.*$/i, "");
    return s.replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
  }
  function cleanText(raw) {
    return String(raw || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
  }
  function artistKey(t) {
    const id = t.artistIds?.[0] || t.artists?.[0] || "";
    return cleanText(id);
  }
  function releaseBucket(t) {
    const raw = String(t.albumType || "").toLowerCase();
    if (raw === "album") return "album";
    if (raw === "single" || raw === "ep") return "single";
    if (raw === "compilation") return "compilation";
    const name = String(t.albumName || "").toLowerCase();
    if (/\b(?:greatest\s+hits|best\s+of|anthology|collection|compilation|hits)\b/.test(name)) return "compilation";
    if (cleanTitle(name) && cleanTitle(name) === cleanTitle(t.title)) return "single";
    return "album";
  }
  function dateScore(t) {
    const raw = t.releaseDate || t.addedAt || null;
    if (raw) {
      const ms = Date.parse(raw);
      if (Number.isFinite(ms)) return ms;
    }
    return Number.isInteger(t.year) ? Date.UTC(t.year, 0, 1) : null;
  }
  function compareCandidates(a, b, mode, priority) {
    if (mode === "prefer_album") {
      const rank = { album: 3, single: 2, compilation: 1 };
      const ra = rank[releaseBucket(a.track)] || 0;
      const rb = rank[releaseBucket(b.track)] || 0;
      if (ra !== rb) return rb - ra;
    }
    if (priority === "first") return a.index - b.index;
    if (priority === "oldest" || priority === "newest") {
      const da = dateScore(a.track), db = dateScore(b.track);
      if (da != null && db != null && da !== db) return priority === "oldest" ? da - db : db - da;
      if (da != null && db == null) return -1;
      if (da == null && db != null) return 1;
    }
    const pa = num(a.track.playcount) ? a.track.playcount : -1;
    const pb = num(b.track.playcount) ? b.track.playcount : -1;
    if (pa !== pb) return pb - pa;
    const popA = num(a.track.popularity) ? a.track.popularity : -1;
    const popB = num(b.track.popularity) ? b.track.popularity : -1;
    if (popA !== popB) return popB - popA;
    return a.index - b.index;
  }
  function groupKey(track, mode) {
    const aKey = artistKey(track);
    const tKey = cleanTitle(track.title);
    if (mode === "exact") return track.uri ? "uri:" + track.uri : null;
    if (mode === "possible") {
      const base = cleanTitle(String(track.title || "").replace(/\s*(?:[-–—]|[(\[])\s*[^)]*\b(?:acoustic|live|remix|slowed|reverb|instrumental|remastered)\b.*$/i, ""));
      return base && aKey ? base + "|" + aKey : null;
    }
    if (mode === "one_per_artist") {
      return aKey ? `artist:${aKey}` : null;
    }
    if (mode === "one_per_release") {
      const rel = cleanText(track.albumName || track.album);
      if (!tKey && !track.uri) return null;
      return `rel:${tKey || track.uri}|${aKey}|${rel}`;
    }
    if (mode === "keep_single_album") {
      const bucket = releaseBucket(track) === "single" ? "single" : "album";
      return tKey ? `sa:${tKey}|${aKey}|${bucket}` : `uri:${track.uri}|${bucket}`;
    }
    if (mode === "prefer_album") {
      return tKey ? `song:${tKey}|${aKey}` : `uri:${track.uri}`;
    }
    return `uri:${track.uri}`;
  }
  function analyze(tracks, { mode = "exact", priority = "playcount" } = {}) {
    const buckets = new Map();
    for (let i = 0; i < tracks.length; i++) {
      const track = tracks[i];
      const key = groupKey(track, mode);
      if (!key) continue;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push({ track, index: i, bucket: releaseBucket(track) });
    }
    const groups = [];
    for (const [id, entries] of buckets) {
      if (entries.length < 2 || (mode === "possible" && entries.every((e) => e.track.uri === entries[0].track.uri))) continue;
      const sorted = entries.slice().sort((a, b) => compareCandidates(a, b, mode, priority));
      const label = mode === "one_per_artist"
        ? sorted[0].track.artists?.[0] || "Unknown artist"
        : `${sorted[0].track.title || sorted[0].track.uri}${sorted[0].track.artists?.[0] ? " — " + sorted[0].track.artists[0] : ""}`;
      groups.push({ id, label, entries: sorted, keepIndex: 0 });
    }
    const { keep, remove } = applySwaps(tracks, groups);
    return { groups, keep, remove };
  }
  function applySwaps(tracks, groups) {
    const removeUids = new Set();
    for (const g of groups) {
      g.entries.forEach((entry, idx) => {
        if (idx !== g.keepIndex && entry.track.uid) removeUids.add(entry.track.uid);
      });
    }
    const keep = [], remove = [];
    for (const t of tracks) {
      if (removeUids.has(t.uid)) remove.push(t);
      else keep.push(t);
    }
    return { keep, remove };
  }
  return { DEDUPE_MODES, DEDUPE_PRIORITIES, cleanTitle, releaseBucket, analyze, applySwaps };
})();
if (typeof module !== "undefined") module.exports = WayfinderDedupe;
