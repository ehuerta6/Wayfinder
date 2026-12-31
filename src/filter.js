const WayfinderFilter = (() => {
  const PRESETS_KEY = "wayfinder-filter-presets-v1";
  const labels = (values) => [...new Set((values || []).filter((x) => typeof x === "string").map((x) => x.trim().toLowerCase()).filter(Boolean))];
  const supported = (t) => (t.type == null || t.type === "track") && /^spotify:track:[a-zA-Z0-9]+$/.test(t.uri) && !t.isLocal && !t.is_local;
  const unit = (x) => Number.isFinite(x) && x >= 0 && x <= 1;
  const positive = (x) => Number.isFinite(x) && x > 0;
  const nonNeg = (x) => Number.isFinite(x) && x >= 0;
  const year = (x) => Number.isInteger(x) && x >= 1e3 && x <= 9999;
  const pop = (x) => Number.isFinite(x) && x >= 0 && x <= 100;
  const LANGUAGE_LABELS = {
    en: "English",
    es: "Spanish",
    pt: "Portuguese",
    fr: "French",
    de: "German",
    it: "Italian",
    ja: "Japanese",
    ko: "Korean",
    zh: "Chinese",
    ru: "Russian",
    ar: "Arabic",
    instrumental: "Instrumental"
  };
  const LANG_STOP = {
    es: /\b(el|la|los|las|de|del|que|por|para|con|sin|como|pero|más|cuando|donde|todo|nada|noche|vida|amor|corazón|siempre|nunca|quiero|eres|estoy|contigo|mi|tu|te|me|nos|muy|aquí|ya)\b/i,
    pt: /\b(não|você|vocês|para|com|sem|mais|tudo|nada|noite|vida|coração|sempre|nunca|quero|saudade|meu|minha|seu|sua|também|então|agora|aqui|ainda|onde|quem)\b/i,
    fr: /\b(le|la|les|des|du|une|pour|avec|sans|mais|plus|toujours|jamais|nuit|vie|amour|coeur|je|tu|nous|vous|mon|ton|dans|sur|est|suis|tout|rien|comme)\b/i,
    de: /\b(der|die|das|und|ich|du|wir|nicht|mit|für|auf|ein|eine|mein|dein|liebe|nacht|leben|immer|alles|nichts|aber|auch|noch|schon)\b/i,
    it: /\b(il|lo|la|gli|del|della|che|per|con|senza|più|tutto|niente|notte|vita|amore|cuore|sempre|mai|sono|sei|mio|tuo|nel|nella|quando|dove)\b/i,
    en: /\b(the|and|you|your|me|my|love|night|life|heart|never|always|want|need|don't|can't|won't|with|without|from|this|that|what|when|where|all|out|down|back|just|like|know|feel|time)\b/i
  };
  const NOISE_GENRE_RX = /^(seen live|favorites?|favourite|my |awesome|good|great|best|loved|spotify|albums? i own|under 2000 listeners|\d{2,4}s?)$|^(male|female) vocalists?$/i;
  const GENRE_GROUPS = [
    [/\b(hip hop|hip-hop|rap|trap|drill|boom bap|grime|phonk)\b/, "hip hop / rap"],
    [/\b(electro house|deep house|tech house|progressive house|future house|tropical house|slap house|acid house|house)\b/, "house"],
    [/\b(techno|minimal techno|melodic techno|hard techno|acid techno)\b/, "techno"],
    [/\b(dubstep|brostep|riddim|drum and bass|dnb|jungle|breakbeat|uk garage|garage|bass)\b/, "bass / dnb"],
    [/\b(edm|electronic|electropop|electro|dance|club|big room|trance|psytrance|hardstyle|synthwave)\b/, "electronic / dance"],
    [/\b(reggaeton|latin|urbano|bachata|salsa|cumbia|corrido|banda|norteño|merengue|dembow)\b/, "latin"],
    [/\b(r&b|rnb|neo soul|soul|funk|motown|urban contemporary)\b/, "r&b / soul"],
    [/\b(indie rock|alt rock|alternative rock|classic rock|hard rock|punk|pop punk|grunge|post-punk|garage rock|rock)\b/, "rock / alt"],
    [/\b(metal|heavy metal|death metal|black metal|metalcore|nu metal|thrash)\b/, "metal"],
    [/\b(indie pop|synthpop|dream pop|art pop|dance pop|k-pop|j-pop|teen pop|pop)\b/, "pop"],
    [/\b(indie folk|folk|americana|singer-songwriter|acoustic|country)\b/, "folk / country"],
    [/\b(jazz|bossa nova|swing|bebop|blues)\b/, "jazz / blues"],
    [/\b(classical|orchestral|piano|soundtrack|score|ambient|lo-fi|lofi)\b/, "ambient / classical"],
    [/\b(reggae|dancehall|dub|ska|afrobeat|afrobeats|amapiano)\b/, "reggae / afrobeats"],
    [/\b(disco|nu-disco|boogie)\b/, "disco"]
  ];
  function isNoiseGenre(tag) {
    const s = String(tag || "").trim().toLowerCase();
    return !s || s.length < 2 || NOISE_GENRE_RX.test(s);
  }
  function groupGenre(tag) {
    const s = String(tag || "").trim().toLowerCase();
    for (const [rx, family] of GENRE_GROUPS) if (rx instanceof RegExp && rx.test(s)) return family;
    return s;
  }
  function detectTrackVersions(track) {
    const hay = [track?.title, track?.albumName].filter(Boolean).join(" ").toLowerCase();
    return {
      live: /\b(live|en vivo|unplugged|concert|session|mtv unplugged)\b/.test(hay),
      remix: /\b(remix|rmx|club mix|extended mix|vip mix|edit|bootleg|rework|dub mix|sped up|slowed)\b/.test(hay),
      acoustic: /\b(acoustic|acústic[oa]|stripped|unplugged)\b/.test(hay),
      instrumental: /\b(instrumental|karaoke|beat version)\b/.test(hay) || Number.isFinite(track?.instrumentalness) && track.instrumentalness >= 0.8
    };
  }
  function releaseCategory(track) {
    const t = String(track?.albumType || "").toLowerCase();
    if (t === "compilation") return "compilation";
    if (t === "ep") return "ep";
    if (t === "single") {
      if ((track.albumTrackCount >= 4 && track.albumTrackCount <= 6) || /\bep\b/i.test(track?.albumName || "")) return "ep";
      return "single";
    }
    if (/\b(greatest hits|best of|anthology|collection|compilation|soundtrack)\b/i.test(track?.albumName || "")) return "compilation";
    return "album";
  }
  function harmonicNeighbors(camStr) {
    const m = /^(\d{1,2})([AB])$/i.exec(String(camStr || "").trim());
    if (!m) return [];
    const n = Number(m[1]);
    const l = m[2].toUpperCase();
    if (n < 1 || n > 12) return [];
    const prev = n === 1 ? 12 : n - 1;
    const next = n === 12 ? 1 : n + 1;
    const opp = l === "A" ? "B" : "A";
    return [`${n}${l}`, `${prev}${l}`, `${next}${l}`, `${n}${opp}`];
  }
  function camCode(track) {
    if (!track?.cam || !track.cam.n || !track.cam.l) return null;
    return `${track.cam.n}${String(track.cam.l).toUpperCase()}`;
  }
  function detectLanguage(track) {
    if (Number.isFinite(track?.instrumentalness) && track.instrumentalness >= 0.8) return "instrumental";
    const text = [track?.title, track?.albumName].filter(Boolean).join(" ").trim();
    if (!text) return null;
    if (/[\u3040-\u30ff]/.test(text)) return "ja";
    if (/[\uac00-\ud7af]/.test(text)) return "ko";
    if (/[\u4e00-\u9fff]/.test(text)) return "zh";
    if (/[\u0400-\u04ff]/.test(text)) return "ru";
    if (/[\u0600-\u06ff]/.test(text)) return "ar";
    if (/[ñ¿¡áéíóú]/i.test(text) && !/[ãõç]/i.test(text)) return "es";
    if (/[ãõç]/i.test(text)) return "pt";
    if (/[äöüß]/i.test(text)) return "de";
    if (/[àâçéèêëîïôùûüÿœ]/i.test(text) && LANG_STOP.fr.test(text)) return "fr";
    let best = null, bestHits = 0;
    for (const [lang, rx] of Object.entries(LANG_STOP)) {
      const m = text.match(new RegExp(rx.source, "gi"));
      const hits = m ? m.length : 0;
      if (hits > bestHits) {
        bestHits = hits;
        best = lang;
      }
    }
    return best;
  }
  function classify(tracks, Core) {
    return tracks.map((t) => {
      const features = {};
      for (const key of ["energy", "danceability", "acousticness", "instrumentalness", "speechiness", "valence"])
        if (unit(t[key])) features[key] = t[key];
      if (positive(t.bpm)) features.bpm = t.bpm;
      if (positive(t.durationMs)) features.durationMs = t.durationMs;
      const v = supported(t) ? Core.classifyTrackVibe(features) : null;
      return {
        ...t,
        genres: labels(t.genres),
        vibe: v?.top ?? null,
        vibeScores: v?.scores ?? null,
        language: t.language ?? detectLanguage(t),
        versions: t.versions ?? detectTrackVersions(t),
        releaseCategory: t.releaseCategory ?? releaseCategory(t)
      };
    });
  }
  function matchesVibe(track, vibes, strictness = "balanced") {
    if (!vibes.size) return true;
    if (track.filterScores !== undefined) {
      if (!track.filterScores) return null;
      const threshold = strictness === "strict" ? 0.8 : strictness === "broad" ? 0.4 : 0.6;
      return [...vibes].some((id) => track.filterScores[id] >= threshold);
    }
    if (!track.vibe) return null;
    if (strictness === "strict") {
      if (!vibes.has(track.vibe)) return false;
      const s = track.vibeScores?.[track.vibe];
      return s == null ? true : s >= 0.42;
    }
    if (strictness === "broad") {
      if (vibes.has(track.vibe)) return true;
      if (track.vibeScores) {
        for (const id of vibes) {
          if ((track.vibeScores[id] || 0) >= 0.18) return true;
        }
      }
      return false;
    }
    return vibes.has(track.vibe);
  }
  function applyVibeMixer(matches, vibeMixer, mixerLimit) {
    const entries = Object.entries(vibeMixer || {}).filter(([, pct]) => Number.isFinite(pct) && pct > 0);
    if (!entries.length) return matches;
    const totalPct = entries.reduce((sum, [, p]) => sum + p, 0);
    const byVibe = new Map(entries.map(([id]) => [id, []]));
    for (const t of matches) {
      let bestId = null, bestScore = -1;
      for (const [id] of entries) {
        const s = t.filterScores ? t.filterScores[id] || 0 : t.vibeScores?.[id] ?? (t.vibe === id ? 1 : 0);
        if (s > bestScore) {
          bestScore = s;
          bestId = id;
        }
      }
      if (bestId && bestScore >= 0.12) byVibe.get(bestId).push({ track: t, score: bestScore });
    }
    for (const list of byVibe.values()) list.sort((a, b) => b.score - a.score);
    const maxFeasible = Math.min(
      mixerLimit > 0 ? mixerLimit : matches.length,
      Math.floor(Math.min(...entries.map(([id, pct]) => {
        const share = pct / totalPct;
        const avail = byVibe.get(id).length;
        return share > 0 ? avail / share : Infinity;
      })) || matches.length)
    );
    const targetTotal = Math.max(1, Math.min(matches.length, mixerLimit > 0 ? mixerLimit : maxFeasible || matches.length));
    const out = [];
    const counts = new Map(entries.map(([id]) => [id, 0]));
    while (out.length < targetTotal) {
      let next = null, deficit = -Infinity;
      for (const [id, pct] of entries) {
        const used = counts.get(id);
        if (used >= byVibe.get(id).length) continue;
        const gap = (out.length + 1) * pct / totalPct - used;
        if (gap > deficit) {
          deficit = gap;
          next = id;
        }
      }
      if (!next) break;
      const index = counts.get(next);
      out.push(byVibe.get(next)[index].track);
      counts.set(next, index + 1);
    }
    return out;
  }
  function escapeRx(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function kwMatches(hay, kw, wholeWord) {
    if (!hay || !kw) return false;
    if (!wholeWord) return hay.includes(kw);
    return new RegExp(`\\b${escapeRx(kw)}\\b`, "i").test(hay);
  }
  function parseIsoMs(s) {
    if (!s || typeof s !== "string") return null;
    const ms = Date.parse(s.length === 4 ? `${s}-01-01` : s.length === 7 ? `${s}-01` : s);
    return Number.isFinite(ms) ? ms : null;
  }
  function evaluate(tracks, filters = {}) {
    const vibes = new Set(labels(filters.vibes ?? Object.keys(filters.vibeMixer || {})));
    const groupSimilar = Boolean(filters.groupSimilarGenres);
    const filterNoise = Boolean(filters.filterNoiseTags);
    const normGenreList = (list) => {
      let arr = labels(list);
      if (filterNoise) arr = arr.filter((g) => !isNoiseGenre(g));
      if (groupSimilar) arr = [...new Set(arr.map(groupGenre))];
      return arr;
    };
    const genres = new Set(groupSimilar ? labels(filters.genres).map(groupGenre) : labels(filters.genres));
    const excludeGenres = new Set(groupSimilar ? labels(filters.excludeGenres).map(groupGenre) : labels(filters.excludeGenres));
    const languages = new Set(labels(filters.languages));
    const excludeLanguages = new Set(labels(filters.excludeLanguages));
    const keywords = labels(filters.keywords);
    const excludeKeywords = labels(filters.excludeKeywords);
    const artistKeywords = labels(filters.artistKeywords);
    const kwMode = filters.keywordMode || null;
    const kwWholeWord = Boolean(filters.keywordWholeWord);
    const kwTitle = filters.keywordMatchTitle !== false;
    const kwAlbum = filters.keywordMatchAlbum !== false;
    const strictness = filters.vibeStrictness || "balanced";
    const genreMatchAll = Boolean(filters.genreMatchAll);
    const explicitMode = filters.explicit || "any";
    const likedMode = filters.liked || "any";
    const versions = filters.versions || null;
    const releaseTypes = Array.isArray(filters.releaseTypes) && filters.releaseTypes.length ? new Set(labels(filters.releaseTypes)) : null;
    const camelotRaw = (filters.camelotKeys || []).map((k) => String(k).toUpperCase()).filter(Boolean);
    const camelotSet = new Set(
      filters.harmonicKeys ? camelotRaw.flatMap(harmonicNeighbors) : camelotRaw
    );
    const minRelMs = parseIsoMs(filters.minReleaseDate);
    const maxRelMs = parseIsoMs(filters.maxReleaseDate);
    const minAddMs = parseIsoMs(filters.minAddedAt);
    const maxAddMs = parseIsoMs(filters.maxAddedAt);
    const bounds = [
      ["bpm", filters.minBpm, filters.maxBpm, positive],
      ["year", filters.minYear, filters.maxYear, year],
      ["energy", filters.minEnergy, filters.maxEnergy, unit],
      ["danceability", filters.minDanceability, filters.maxDanceability, unit],
      ["valence", filters.minValence, filters.maxValence, unit],
      ["acousticness", filters.minAcousticness, filters.maxAcousticness, unit],
      ["instrumentalness", filters.minInstrumentalness, filters.maxInstrumentalness, unit],
      ["speechiness", filters.minSpeechiness, filters.maxSpeechiness, unit],
      ["popularity", filters.minPopularity, filters.maxPopularity, pop],
      ["playcount", filters.minPlaycount, filters.maxPlaycount, nonNeg],
      ["durationSec", filters.minDurationSec, filters.maxDurationSec, positive]
    ].filter(([, min, max]) => min != null || max != null);
    for (const [field, min, max, valid] of bounds) {
      if (min != null && !valid(min) || max != null && !valid(max) || min != null && max != null && min > max) throw Error("Invalid " + field + " range");
    }
    const excluded = new Set(filters.excludedUids || []);
    const keep = [], remove = [], unknown = [];
    for (const t of tracks) {
      let missing = !supported(t), matches = true;
      const vm = matchesVibe(t, vibes, strictness);
      if (vm === null) missing = true;
      else if (vm === false) matches = false;
      if (genres.size || excludeGenres.size) {
        const gList = normGenreList(t.genres || []);
        if (genres.size) {
          const ok = genreMatchAll ? [...genres].every((g) => gList.includes(g)) : gList.some((g) => genres.has(g));
          if (!ok) {
            if (!gList.length || t.genresIncomplete) missing = true;
            else matches = false;
          }
        }
        if (excludeGenres.size && gList.some((g) => excludeGenres.has(g))) {
          matches = false;
        }
      }
      if (languages.size) {
        if (!t.language) missing = true;
        else if (!languages.has(t.language)) matches = false;
      }
      if (excludeLanguages.size && t.language && excludeLanguages.has(t.language)) {
        matches = false;
      }
      if (explicitMode !== "any" && typeof t.explicit !== "boolean") missing = true;
      if (explicitMode === "only" && !t.explicit) matches = false;
      if ((explicitMode === "clean" || explicitMode === "exclude") && t.explicit) matches = false;
      if (filters.removeUnavailable && t.unavailable) matches = false;
      if (filters.followed && filters.followed !== "any") {
        const flags = t.followed || [];
        const main = filters.followed === "main";
        const known = main ? typeof flags[0] === "boolean" : flags.includes(true) || (flags.length > 0 && flags.every((flag) => flag === false));
        if (!known) missing = true;
        else if (main ? !flags[0] : flags.includes(true) === (filters.followed === "exclude")) matches = false;
      }
      if (likedMode !== "any") {
        if (typeof t.isLiked !== "boolean") missing = true;
        else if (likedMode === "only" && !t.isLiked) matches = false;
        else if (likedMode === "exclude" && t.isLiked) matches = false;
      }
      if (versions) {
        const v = t.versions || detectTrackVersions(t);
        for (const k of ["live", "remix", "acoustic", "instrumental"]) {
          const rule = versions[k];
          if (rule === "only" && !v[k]) matches = false;
          if (rule === "exclude" && v[k]) matches = false;
        }
      }
      if (releaseTypes) {
        const cat = t.releaseCategory || releaseCategory(t);
        if (!releaseTypes.has(cat)) matches = false;
      }
      if (camelotSet.size) {
        const c = camCode(t);
        if (!c) missing = true;
        else if (!camelotSet.has(c)) matches = false;
      }
      if (keywords.length || excludeKeywords.length) {
        const parts = [];
        if (kwTitle) parts.push(t.title);
        if (kwAlbum) parts.push(t.albumName || t.album);
        if (!kwMode) parts.push(...(t.artists || []));
        const hay = parts.filter(Boolean).join(" ").toLowerCase();
        if (kwMode === "exclude") {
          if (keywords.length && keywords.some((kw) => kwMatches(hay, kw, kwWholeWord))) matches = false;
        } else if (kwMode === "keep") {
          if (keywords.length && !keywords.some((kw) => kwMatches(hay, kw, kwWholeWord))) matches = false;
        } else {
          if (keywords.length && !keywords.some((kw) => kwMatches(hay, kw, kwWholeWord))) matches = false;
          if (excludeKeywords.length && excludeKeywords.some((kw) => kwMatches(hay, kw, kwWholeWord))) matches = false;
        }
      }
      if (artistKeywords.length) {
        const artHay = (t.artists || []).join(" ").toLowerCase();
        const hit = artistKeywords.some((kw) => kwMatches(artHay, kw, kwWholeWord));
        if (kwMode === "exclude" && hit) matches = false;
        if (kwMode !== "exclude" && !hit) matches = false;
      }
      if (minRelMs != null || maxRelMs != null) {
        const rMs = parseIsoMs(t.releaseDate || (t.year ? `${t.year}-01-01` : ""));
        if (rMs == null) missing = true;
        else if (minRelMs != null && rMs < minRelMs || maxRelMs != null && rMs > maxRelMs) matches = false;
      }
      if (minAddMs != null || maxAddMs != null) {
        const aMs = parseIsoMs(t.addedAt || "");
        if (aMs == null) missing = true;
        else if (minAddMs != null && aMs < minAddMs || maxAddMs != null && aMs > maxAddMs) matches = false;
      }
      for (const [field, min, max, valid] of bounds) {
        const x = field === "durationSec" ? Number.isFinite(t.durationMs) ? t.durationMs / 1e3 : null : t[field];
        if (!valid(x)) missing = true;
        else if (min != null && x < min || max != null && x > max) matches = false;
      }
      if (missing) unknown.push(t);
      (missing || (matches && !excluded.has(t.uid)) ? keep : remove).push(t);
    }
    let finalKeep = keep;
    let finalRemove = remove;
    const unknownSet = new Set(unknown.map((t) => t.uid));
    if (filters.quickRemoveDuplicates) {
      const seen = new Set();
      const nextKeep = [];
      const nextRemove = finalRemove.slice();
      for (const t of finalKeep) {
        if (unknownSet.has(t.uid)) {
          nextKeep.push(t);
          continue;
        }
        const key = t.uri;
        if (seen.has(key)) nextRemove.push(t);
        else {
          seen.add(key);
          nextKeep.push(t);
        }
      }
      finalKeep = nextKeep;
      finalRemove = nextRemove;
    }
    if (filters.quickOnePerArtist) {
      const best = new Map();
      const artist = (t) => t.artistIds?.[0] || t.artists?.[0]?.toLowerCase();
      for (const t of finalKeep) {
        const id = artist(t);
        if (!id || unknownSet.has(t.uid)) continue;
        const prev = best.get(id);
        if (!prev || (t.playcount ?? -1) > (prev.playcount ?? -1) ||
          (t.playcount === prev.playcount && (t.popularity ?? -1) > (prev.popularity ?? -1))) best.set(id, t);
      }
      const nextKeep = [];
      const nextRemove = finalRemove.slice();
      for (const t of finalKeep) {
        const winner = best.get(artist(t));
        if (winner && t !== winner && !unknownSet.has(t.uid)) nextRemove.push(t);
        else nextKeep.push(t);
      }
      finalKeep = nextKeep;
      finalRemove = nextRemove;
    }
    const mixerEntries = Object.entries(filters.vibeMixer || {}).filter(([, pct]) => Number.isFinite(pct) && pct > 0);
    if (mixerEntries.length) {
      const matched = finalKeep.filter((t) => !unknownSet.has(t.uid));
      const blended = applyVibeMixer(matched, filters.vibeMixer, filters.mixerLimit);
      const blendedUids = new Set(blended.map((t) => t.uid));
      const mixedKeep = [];
      const mixedRemove = finalRemove.slice();
      for (const t of finalKeep) {
        if (unknownSet.has(t.uid) || blendedUids.has(t.uid)) mixedKeep.push(t);
        else mixedRemove.push(t);
      }
      return { keep: mixedKeep, remove: mixedRemove, unknown };
    }
    return { keep: finalKeep, remove: finalRemove, unknown };
  }
  function loadPresets() {
    try {
      const raw = JSON.parse(localStorage.getItem(PRESETS_KEY) || "[]");
      return Array.isArray(raw) ? raw.filter((p) => p && typeof p.name === "string" && p.rules) : [];
    } catch {
      return [];
    }
  }
  function savePreset(name, rules) {
    const clean = String(name || "").trim();
    if (!clean) return loadPresets();
    const list = loadPresets().filter((p) => p.name.toLowerCase() !== clean.toLowerCase());
    list.unshift({ name: clean, rules });
    try {
      localStorage.setItem(PRESETS_KEY, JSON.stringify(list.slice(0, 25)));
    } catch {
    }
    return list.slice(0, 25);
  }
  function deletePreset(name) {
    const list = loadPresets().filter((p) => p.name !== name);
    try {
      localStorage.setItem(PRESETS_KEY, JSON.stringify(list));
    } catch {
    }
    return list;
  }
  const same = (a, b) => a.length === b.length && a.every((e, i) => e.uid === b[i].uid && e.uri === b[i].uri);
  async function removeVerified(uri, snapshot, remove, playlists, api) {
    const before = snapshot.items.map(({ uid, uri: uri2 }) => ({ uid, uri: uri2 }));
    const rows = snapshot.items.filter(supported);
    const byUid = new Map(rows.map((t) => [t.uid, t.uri]));
    const targets = remove.map(({ uid, uri: uri2 }) => ({ uid, uri: uri2 }));
    if (before.some((t) => typeof t.uid !== "string" || !t.uid.trim() || !t.uri) || new Set(before.map((t) => t.uid)).size !== before.length || targets.some((t) => !t.uri || byUid.get(t.uid) !== t.uri || !byUid.delete(t.uid)))
      throw Error("Cannot verify playlist entries for removal");
    if (!targets.length) return snapshot;
    const removed = new Set(targets.map((t) => t.uid));
    const expected = before.filter((t) => !removed.has(t.uid));
    if (!expected.length) throw Error("Cannot remove the entire playlist");
    const current = await playlists.read(uri);
    if (!same(before, current.items)) throw Error("Playlist changed since preview. No removals sent.");
    try {
      await api.remove(uri, targets);
      for (const delay of [0, 150, 350, 750, 1250]) {
        if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
        const after = await playlists.read(uri);
        if (same(expected, after.items)) return after;
        if (!same(before, after.items)) throw Error("Unexpected playlist changes.");
      }
      throw Error("Spotify still shows the old playlist.");
    } catch (e) {
      throw Error("Removal unconfirmed. Check Custom order before retrying. " + e.message);
    }
  }
  return {
    LANGUAGE_LABELS,
    isNoiseGenre,
    groupGenre,
    detectTrackVersions,
    releaseCategory,
    harmonicNeighbors,
    detectLanguage,
    classify,
    evaluate,
    loadPresets,
    savePreset,
    deletePreset,
    removeVerified
  };
})();
if (typeof module !== "undefined") module.exports = WayfinderFilter;
