// Spicetify transport adapter for WayfinderCrawler v2 (Zero User Playlists).
// Uses ONLY musical/editorial Spotify signals:
// - Spicetify.GraphQL Pathfinder (queryArtistOverview, getAlbum, queryTrackCreditsGroupedModal)
// - Spicetify.CosmosAsync + Bearer-token Web API fallback (tracks, artists, albums)
// - Platform.PlaylistAPI ONLY when the user explicitly supplies their own playlist as a seed.
const WayfinderCrawlerAdapter = (() => {
  const VARIOUS_ARTISTS_ID = "spotify:artist:0LyfQWJT6nXafLPZqxe9Of";
  const CREDITS_CACHE_PREFIX = "wayfinder-credits-v3:";
  const CREDITS_TTL_MS = 30 * 24 * 60 * 60 * 1000;

  const PRODUCER_ROLE_RE = /\b(produced by|producer|co-?producer|executive\s+producer|productor|produtor|producteur|produzent|beatmaker)\b/i;
  const WRITER_ROLE_RE = /\b(written by|writer|songwriter|composer|lyricist|compositor|autor|auteur)\b/i;

  const queues = new WeakMap();

  function create({ Spicetify, Core, Crawler, audioFeatures, getToken, creditsCache = null, log = () => {} }) {
    const Platform = Spicetify.Platform;
    // Opening another tray must not reset the request pacing.
    if (!queues.has(Crawler)) queues.set(Crawler, Crawler.createQueue({ concurrency: 3, minIntervalMs: 260 }));
    const spQueue = queues.get(Crawler);
    let overviewSimple = false;
    const mem = new Map();
    const pending = new Map();
    const diag = { calls: 0, ok: 0, failures: 0, creditsRequested: 0, creditsFound: 0, errors: [] };

    const durations = [];

    const recordErr = (tag, detail) => {
      diag.failures++;
      if (diag.errors.length < 15) diag.errors.push(`${tag}: ${detail}`);
    };

    const cached = async (key, fn) => {
      if (mem.has(key)) return mem.get(key);
      const failures = diag.failures;
      if (pending.has(key)) return pending.get(key);
      const task = fn();
      pending.set(key, task);
      try {
        const val = await task;
        if (diag.failures === failures && val && (!Array.isArray(val) || val.length)) {
          // Artist overviews can include a large discography on long playlist scans.
          if (mem.size >= 192) mem.delete(mem.keys().next().value);
          mem.set(key, val);
        }
        return val;
      } finally {
        pending.delete(key);
      }
    };

    let legacySwept = false;
    function sweepLegacyCreditsCache() {
      if (legacySwept || typeof localStorage === "undefined") return;
      legacySwept = true;
      try {
        const now = Date.now();
        const stale = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k || !k.startsWith(CREDITS_CACHE_PREFIX)) continue;
          try {
            const parsed = JSON.parse(localStorage.getItem(k) || "null");
            if (!parsed || !parsed.ts || now - parsed.ts >= CREDITS_TTL_MS) stale.push(k);
          } catch { stale.push(k); }
        }
        for (const k of stale) localStorage.removeItem(k);
      } catch { /* ignore */ }
    }

    async function readCreditsCache(key) {
      sweepLegacyCreditsCache();
      if (creditsCache?.get) {
        try {
          const hit = await creditsCache.get(key);
          if (Array.isArray(hit) && hit.length) return hit;
        } catch { /* fallback */ }
      }
      try {
        const raw = typeof localStorage !== "undefined" ? localStorage.getItem(CREDITS_CACHE_PREFIX + key) : null;
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.ts && Date.now() - parsed.ts < CREDITS_TTL_MS && Array.isArray(parsed.data)) {
          if (creditsCache?.put) {
            creditsCache.put(key, parsed.data).catch(() => {});
            localStorage.removeItem(CREDITS_CACHE_PREFIX + key);
          }
          return parsed.data;
        }
        localStorage.removeItem(CREDITS_CACHE_PREFIX + key);
      } catch { /* ignore */ }
      return null;
    }

    async function writeCreditsCache(key, data) {
      if (creditsCache?.put) {
        try {
          await creditsCache.put(key, data);
          if (typeof localStorage !== "undefined") localStorage.removeItem(CREDITS_CACHE_PREFIX + key);
          return;
        } catch { /* fallback to localStorage */ }
      }
      try {
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(CREDITS_CACHE_PREFIX + key, JSON.stringify({ ts: Date.now(), data }));
        }
      } catch { /* ignore quota */ }
    }

    function isRateLimited(res) {
      if (!res) return false;
      const errs = [res, res?.response, res?.error, ...(Array.isArray(res?.errors) ? res.errors : [])];
      for (const e of errs) {
        if (!e) continue;
        if ([e.status, e.statusCode, e.extensions?.http?.status, e.code].some(n => Number(n) === 429)) return true;
        if (/rate[ _-]*limit|too many requests|quota_exceeded|\b429\b/i.test([e.message, e.reason, e.extensions?.code].join(" "))) return true;
      }
      return false;
    }

    async function cosmosGet(url) {
      return spQueue.run(async () => {
        if (Spicetify.CosmosAsync?.get) {
          for (let attempt = 0; attempt < 2; attempt++) {
            const start = Date.now();
            diag.calls++;
            try {
              const res = await Spicetify.CosmosAsync.get(url);
              durations.push(Date.now() - start);
              if (isRateLimited(res)) {
                recordErr("cosmos-429", url.slice(0, 64));
                return null;
              }
              const status = res?.status || res?.error?.status;
              if (res && !res.error && !(typeof status === "number" && status >= 400)) {
                diag.ok++;
                return res;
              }
              recordErr("cosmos", `${status || "err"} ${url.slice(0, 64)}`);
              break;
            } catch (e) {
              durations.push(Date.now() - start);
              if (isRateLimited(e)) {
                recordErr("cosmos-429", url.slice(0, 64));
                return null;
              }
              recordErr("cosmos-throw", `${e?.message || e} ${url.slice(0, 64)}`);
              if (attempt < 1) await new Promise((r) => setTimeout(r, 350));
            }
          }
        }
        if (getToken && typeof fetch === "function" && url.startsWith("https://api.spotify.com/")) {
          const start = Date.now();
          diag.calls++;
          try {
            const tok = await getToken(false);
            if (tok) {
              const r = await fetch(url, {
                headers: { Authorization: `Bearer ${tok}` },
                signal: globalThis.AbortSignal?.timeout?.(12000),
              });
              durations.push(Date.now() - start);
              if (r.status === 429) {
                recordErr("fetch-429", url.slice(0, 64));
                return null;
              }
              if (r.ok) {
                const json = await r.json();
                diag.ok++;
                return json;
              }
              recordErr("fetch", `${r.status} ${url.slice(0, 64)}`);
            }
          } catch (e) {
            durations.push(Date.now() - start);
            recordErr("fetch-throw", `${e?.message || e} ${url.slice(0, 64)}`);
          }
        }
        return null;
      });
    }

    function findGqlDef(...names) {
      const defs = Spicetify.GraphQL?.Definitions;
      if (!defs) return null;
      for (const n of names) if (defs[n]) return defs[n];
      const lower = names.map((x) => x.toLowerCase());
      for (const k of Object.keys(defs)) if (lower.includes(k.toLowerCase())) return defs[k];
      return null;
    }

    async function gqlCall(defNames, variables, context) {
      const def = findGqlDef(...defNames);
      if (!def || !Spicetify.GraphQL?.Request) {
        recordErr("gql-missing", defNames.join("|"));
        return null;
      }
      return spQueue.run(async () => {
        for (let attempt = 0; attempt < 2; attempt++) {
          const start = Date.now();
          diag.calls++;
          try {
            const res = await (context
              ? Spicetify.GraphQL.Request(def, variables, context)
              : Spicetify.GraphQL.Request(def, variables));
            durations.push(Date.now() - start);
            if (res?.data) {
              diag.ok++;
              return res.data;
            }
            if (isRateLimited(res)) {
              recordErr("gql-429", def.name || defNames[0]);
              if (attempt < 1) {
                await new Promise((r) => setTimeout(r, 500));
                continue;
              }
              return null;
            }
            const errMsg = res?.errors?.[0]?.message || res?.error?.message || "no-data";
            recordErr("gql", `${def.name || defNames[0]}: ${errMsg}`);
            return null;
          } catch (e) {
            durations.push(Date.now() - start);
            recordErr("gql-throw", `${def.name || defNames[0]}: ${e?.message || e}`);
            if (attempt < 1) await new Promise((r) => setTimeout(r, isRateLimited(e) ? 500 : 350));
          }
        }
        return null;
      });
    }

    function normArtistUri(a) {
      if (!a) return null;
      if (a.uri && /^spotify:artist:[a-zA-Z0-9]+$/.test(a.uri)) return a.uri;
      if (a.id && /^[a-zA-Z0-9]{22}$/.test(a.id)) return `spotify:artist:${a.id}`;
      return null;
    }

    const itemsOf = value => Array.isArray(value) ? value : Array.isArray(value?.items) ? value.items : [];

    function parseYearFromRelease(obj) {
      if (!obj) return null;
      if (typeof obj.year === "number" && obj.year > 1900 && obj.year < 2100) return obj.year;
      const iso = obj.isoString || obj.releaseDate?.isoString || obj.release_date || obj.date?.isoString || "";
      if (iso) {
        const y = Number(String(iso).slice(0, 4));
        if (Number.isFinite(y) && y > 1900 && y < 2100) return y;
      }
      if (typeof obj.date?.year === "number" && obj.date.year > 1900 && obj.date.year < 2100) return obj.date.year;
      return null;
    }

    function normTrack(raw, albumCtx = null) {
      if (!raw) return null;
      const t = raw.track || raw.itemV2?.data || raw;
      const uri = t.uri;
      if (!uri || !/^spotify:track:[a-zA-Z0-9]+$/.test(uri)) return null;
      if (!Crawler.available(raw) || !Crawler.available(t)) return null;

      const rawArtists = [
        ...(Array.isArray(t.artists?.items) ? t.artists.items : Array.isArray(t.artists) ? t.artists : []),
        ...(Array.isArray(t.firstArtist?.items) ? t.firstArtist.items : []),
        ...(Array.isArray(t.otherArtists?.items) ? t.otherArtists.items : []),
        ...(Array.isArray(t.artistsWithRoles?.items) ? t.artistsWithRoles.items.map((x) => x.artist || x) : []),
      ];
      const seenA = new Set();
      const artists = [];
      const artistIds = [];
      for (const item of rawArtists) {
        const a = item?.artist || item;
        if (!a) continue;
        const aUri = normArtistUri(a);
        const aName = a.profile?.name || a.name || "";
        const dedupKey = aUri || aName.toLowerCase();
        if (!dedupKey || seenA.has(dedupKey)) continue;
        seenA.add(dedupKey);
        if (aName) artists.push(aName);
        if (aUri) artistIds.push(aUri);
      }

      const durMs = t.duration?.totalMilliseconds ?? t.duration?.milliseconds ?? t.duration_ms ?? null;
      const albObj = t.albumOfTrack || t.album || albumCtx || {};
      const yr = parseYearFromRelease(albObj) ?? parseYearFromRelease(t.release) ?? albumCtx?.year ?? null;
      const albTypeRaw = albObj.album_type || albObj.type || albumCtx?.type || "";
      const albumType = albTypeRaw ? String(albTypeRaw).toLowerCase() : null;
      const albumName = albObj.name || albumCtx?.name || "";
      const albumUri = albObj.uri || albumCtx?.uri || "";
      const label = albObj.label || albumCtx?.label || null;
      const albumArtistIds = itemsOf(albObj.artists ?? albumCtx?.artistIds)
        .map((a) => (typeof a === "string" ? a : normArtistUri(a)))
        .filter(Boolean);

      const playcount = Number(t.playcount);
      const pop = typeof t.popularity === "number" && Number.isFinite(t.popularity)
        ? t.popularity
        : (Number.isFinite(playcount) && playcount > 0 ? Math.max(5, Math.min(100, Math.round(Math.log10(playcount) * 11))) : null);

      const explicit = typeof t.explicit === "boolean"
        ? t.explicit
        : (t.contentRating?.label === "EXPLICIT" ? true : (t.contentRating?.label === "NONE" ? false : null));

      const attr = raw.playlistAudioAttributes || t.playlistAudioAttributes || raw.audioAttributes || t.audioAttributes || null;
      const cam = Core.parseCamelot(attr?.key?.camelotKey) || Core.parseCamelot(t.key?.camelotKey);

      return {
        uri,
        title: t.name || "",
        artists,
        artistIds,
        album: albumUri || albumName,
        albumName,
        albumType,
        albumArtistIds,
        label,
        explicit,
        durationMs: durMs,
        year: yr,
        popularity: pop,
        isrc: t.external_ids?.isrc || t.isrc || null,
        bpm: attr?.bpm || t.bpm || null,
        cam,
        keySource: cam ? "v2" : null,
      };
    }

    function extractReleases(groupItems, fallbackType = null) {
      const out = [];
      for (const item of groupItems || []) {
        const list = item?.releases?.items || (item?.uri ? [item] : []);
        for (const r of list) {
          if (!r?.uri || !/^spotify:album:[a-zA-Z0-9_]+$/.test(r.uri)) continue;
          const rType = String(r.album_type || r.type || fallbackType || "").toLowerCase();
          if (rType === "compilation" || r.album_group === "compilation" || !Crawler.available(r)) continue;
          const rArtists = itemsOf(r.artists).map(normArtistUri).filter(Boolean);
          if (rArtists.includes(VARIOUS_ARTISTS_ID)) continue;
          const rNames = itemsOf(r.artists).map((a) => a?.profile?.name || a?.name || "");
          if (rNames.some((n) => /^various artists$/i.test(n))) continue;
          out.push({
            uri: r.uri,
            name: r.name || "",
            type: rType || "album",
            label: r.label || null,
            year: parseYearFromRelease(r),
            totalTracks: r.tracks?.totalCount ?? r.total_tracks ?? null,
            artistIds: rArtists,
          });
        }
      }
      return out;
    }

    function artistGenres(artist) {
      const raw = artist?.profile?.genres ?? artist?.genres;
      const tags = new Map();
      for (const entry of itemsOf(raw)) {
        const name = typeof entry === "string" ? entry : entry?.name;
        if (typeof name === "string" && name.trim()) tags.set(name.trim().toLowerCase(), name.trim());
      }
      return [...tags.values()];
    }

    const overview = uri => cached(`overview:${uri}`, async () => {
      if (!findGqlDef("queryArtistOverview")) return null;
      if (!overviewSimple) {
        const data = await gqlCall(["queryArtistOverview"], { uri, locale: "", includePrerelease: false, preReleaseV2: false, includeMusicVideoPreviews: false });
        if (data?.artistUnion) return data.artistUnion;
        overviewSimple = true;
      }
      return (await gqlCall(["queryArtistOverview"], { uri, locale: "" }))?.artistUnion;
    });

    const webArtist = id => cached(`webArtist:${id}`, () => cosmosGet(`https://api.spotify.com/v1/artists/${id}`));

    // The full search route is lazy. The navigation bar's suggestions
    // operation is also available before the user visits that route.
    async function searchSeeds(query) {
      const term = query.trim();
      if (!term) return [];
      const data = findGqlDef("searchDesktop") && await gqlCall(["searchDesktop"], {
        searchTerm: term, offset: 0, limit: 10, numberOfTopResults: 5,
        includeAudiobooks: false, includePreReleases: false, includeAuthors: false,
        includeArtistHasConcertsField: false, includeLocalConcertsField: false,
        includeAlbumPreReleases: false, includeEpisodeContentRatingsV2: false,
      });
      let root = data?.searchV2;
      if (!root && findGqlDef("searchSuggestions")) {
        const suggestions = await gqlCall(["searchSuggestions"], {
          query: term, limit: 30, numberOfTopResults: 30, offset: 0,
          includeAuthors: false, includeAlbumPreReleases: false, includeEpisodeContentRatingsV2: false,
        });
        const items = suggestions?.searchV2?.topResultsV2?.itemsV2;
        if (Array.isArray(items)) root = { top: { items } };
      }
      root ||= await cosmosGet(
        "https://api.spotify.com/v1/search?type=artist,track,playlist&limit=10&q=" + encodeURIComponent(term));
      if (!root || !(root.top || root.artists || root.tracksV2 || root.tracks || root.playlists))
        throw Error("Search unavailable. Open Spotify Search, then try again.");
      const seen = new Set();
      const groups = [root.top, root.artists, root.tracksV2 || root.tracks, root.playlists].map(group => {
        const results = [];
        for (const row of group?.items || []) {
          const t = row?.item?.data || row?.data || row;
          const uri = t?.uri;
          const type = /^spotify:(artist|track|playlist):[a-zA-Z0-9]+$/.exec(uri)?.[1];
          const name = t?.profile?.name || t?.name;
          if (!type || !name || seen.has(uri) || !Crawler.available(t)) continue;
          seen.add(uri);
          const credits = t.artists?.items || t.artists;
          const detail = type === "track"
            ? (Array.isArray(credits) ? credits : []).map(a => a?.profile?.name || a?.name).filter(Boolean).join(", ")
            : t.ownerV2?.data?.name || t.owner?.display_name || "";
          const images = t.visuals?.avatarImage?.sources || t.albumOfTrack?.coverArt?.sources ||
            t.images?.items?.[0]?.sources || t.album?.images || t.images;
          const image = Array.isArray(images) ? (images.find(i => i?.width >= 60 && i.width <= 320) || images[0])?.url : "";
          results.push({ uri, type, name, detail, image: /^https:\/\/[^/]+\.scdn\.co\//.test(image) ? image : "" });
        }
        return results;
      });
      // Surface the best of each category before the long tail.
      const hits = [];
      for (let i = 0; i < Math.max(...groups.map(g => g.length)); i++)
        for (const group of groups) if (group[i]) hits.push(group[i]);
      return hits;
    }

    const adapter = {
      searchSeeds: term => cached("search:" + term.trim().toLowerCase(), () => searchSeeds(term)),
      getDiagnostics: () => ({
        ...diag, errors: [...diag.errors],
        p95Ms: durations.slice().sort((a,b)=>a-b)[Math.ceil(durations.length * 0.95) - 1] ?? null,
      }),

      getTrack: (uri) => cached(`tr:${uri}`, async () => {
        const data = await gqlCall(["getTrack", "fetchTrack"], { uri });
        if (!Crawler.available(data?.trackUnion || data?.track)) return null;
        const gqlTr = normTrack(data?.trackUnion || data?.track);
        if (gqlTr && gqlTr.artistIds.length) return gqlTr;
        const id = Crawler.trackIdFromUri(uri);
        if (id) {
          const web = await cosmosGet(`https://api.spotify.com/v1/tracks/${id}`);
          const webTr = normTrack(web);
          if (webTr) {
            return gqlTr
              ? {
                  ...gqlTr,
                  ...webTr,
                  artists: webTr.artists.length ? webTr.artists : gqlTr.artists,
                  artistIds: webTr.artistIds.length ? webTr.artistIds : gqlTr.artistIds,
                }
              : webTr;
          }
        }
        return gqlTr || null;
      }),

      // A missing genre is unknown. Avoid loading discography and top-track fallbacks for filters.
      getArtistGenres: (uri) => cached(`genres:${uri}`, async () => {
        if (!/^spotify:artist:[a-zA-Z0-9]+$/.test(uri)) return null;
        const known = mem.get(`art:${uri}`)?.genres;
        if (known?.length) return known;
        const genres = artistGenres(await overview(uri));
        if (genres.length) return genres;
        const fallback = artistGenres(await webArtist(Crawler.artistIdFromUri(uri)));
        return fallback.length ? fallback : null;
      }),

      getArtistGraph: (artistUri) => cached(`art:${artistUri}`, async () => {
        const id = Crawler.artistIdFromUri(artistUri);
        const u = await overview(artistUri);
        let name = u?.profile?.name || "";
        let genres = mem.get(`genres:${artistUri}`) || artistGenres(u);
        let followers = u?.stats?.followers ?? null;
        let topTracks = (u?.discography?.topTracks?.items || [])
          .map((it) => normTrack(it))
          .filter(Boolean);
        let relatedArtists = (u?.relatedContent?.relatedArtists?.items || [])
          .map((raw) => {
            const a = raw?.artist || raw;
            const uri = normArtistUri(a);
            return uri ? { uri, name: a?.profile?.name || a?.name || "", weight: 0.85 } : null;
          })
          .filter(Boolean);

        // Discography albums + singles ONLY (no compilations, no discoveredOn, no user playlists)
        const albums = [
          ...extractReleases(u?.discography?.albums?.items, "album"),
          ...extractReleases(u?.discography?.singles?.items, "single"),
          ...extractReleases(u?.discography?.popularReleasesAlbums?.items, "album"),
        ];
        const appearsOn = extractReleases(u?.relatedContent?.appearsOn?.items, "album");

        // Supplement with Web API /v1/artists/{id} for genres/followers/fallback metadata
        if (id && (!name || !topTracks.length)) {
          const webArt = await webArtist(id);
          if (webArt) {
            if (!name && webArt.name) name = webArt.name;
            if (!genres.length) genres = artistGenres(webArt);
            if (followers == null && typeof webArt.followers?.total === "number") followers = webArt.followers.total;
          }
          if (!topTracks.length) {
            const webTop = await cosmosGet(`https://api.spotify.com/v1/artists/${id}/top-tracks?market=from_token`)
              || await cosmosGet(`https://api.spotify.com/v1/artists/${id}/top-tracks`);
            topTracks = (webTop?.tracks || []).map((t) => normTrack(t)).filter(Boolean);
          }
        }
        if (id && !albums.length) {
          const webAlb = await cosmosGet(`https://api.spotify.com/v1/artists/${id}/albums?include_groups=album,single&limit=10`);
          albums.push(...extractReleases(webAlb?.items));
        }

        if (!name && !topTracks.length && !relatedArtists.length && !albums.length) return null;
        return {
          uri: artistUri,
          name,
          genres,
          followers,
          topTracks,
          relatedArtists,
          albums,
          appearsOn,
        };
      }),

      getAlbumTracks: (albumUri) => cached(`alb:${albumUri}`, async () => {
        const id = /^spotify:album:([a-zA-Z0-9_]+)$/.exec(albumUri)?.[1];
        const empty = { uri: albumUri, type: "album", tracks: [] };
        if (!id) return empty;
        const url = `https://api.spotify.com/v1/albums/${id}`;
        const data = await gqlCall(["getAlbum", "queryAlbumTracks"], { uri: albumUri, locale: "", offset: 0, limit: 50 }, { persistCache: true });
        let album = data?.albumUnion;
        if (album && !Crawler.available(album)) return empty;
        if (String(album?.type).toLowerCase() === "compilation") return { ...empty, type: "compilation" };
        let page = album?.tracksV2 || album?.tracks;
        // Some clients expose album metadata without its track connection.
        if (!page?.items?.length) {
          album = await cosmosGet(url);
          page = album?.tracks;
        }
        if (!album || !Crawler.available(album)) return empty;
        const artists = itemsOf(album.artists);
        const artistIds = artists.map(normArtistUri).filter(Boolean);
        const type = String(album.album_type || album.type || "album").toLowerCase();
        if (type === "compilation" || artistIds.includes(VARIOUS_ARTISTS_ID))
          return { ...empty, type: "compilation" };
        const ctx = { uri: albumUri, name: album.name || "", type, label: album.label || null,
          year: parseYearFromRelease(album), artistIds };
        const tracks = new Map();
        // Count raw rows for offsets, including unavailable and repeated tracks.
        // Bound very long releases and never follow URLs from catalog payloads.
        let offset = 0;
        const total = page?.totalCount ?? page?.total ?? album.total_tracks;
        for (let i = 0; i < 3; i++) {
          if (i) page = await cosmosGet(`${url}/tracks?offset=${offset}&limit=50`);
          if (!Array.isArray(page?.items) || !page.items.length || (page.offset ?? offset) !== offset) break;
          for (const item of page.items) {
            const track = normTrack(item, ctx);
            if (track && !tracks.has(track.uri)) tracks.set(track.uri, track);
          }
          offset += page.items.length;
          if (Number.isInteger(total) ? offset >= total : !page.next) break;
        }
        return { ...ctx, tracks: [...tracks.values()] };
      }),

      getTrackCredits: (trackUriOrId) => cached(`cr:${trackUriOrId}`, async () => {
        const id = Crawler.trackIdFromUri(trackUriOrId) || trackUriOrId;
        if (!id) return [];
        diag.creditsRequested++;
        const hit = await readCreditsCache(id);
        if (hit?.length) { diag.creditsFound++; return hit; }

        const uri = `spotify:track:${id}`;
        const data = await gqlCall(
          ["queryTrackCreditsGroupedModal", "queryTrackCredits", "getTrackCredits"],
          { trackUri: uri, uri, contributorsLimit: 100, contributorsOffset: 0 }
        );
        const credits = [];
        const groups = data?.trackUnion?.credits?.roleCredits
          || data?.track?.credits?.roleCredits
          || data?.trackCredits?.roleCredits
          || data?.credits?.roleCredits
          || [];
        const seen = new Map();
        const list = x => Array.isArray(x) ? x : x?.items || [];
        function add(entry, label) {
          const person = entry?.artist || entry?.contributor || entry;
          const name = person?.profile?.name || person?.name || entry?.name;
          const roleName = String(label?.name || label?.title || label?.role || label || "").replace(/_/g, " ");
          const role = PRODUCER_ROLE_RE.test(roleName) ? "producer" : WRITER_ROLE_RE.test(roleName) ? "writer" : null;
          const key = role + ":" + name;
          if (!role || !name) return;
          const uri = normArtistUri(person) || normArtistUri(person?.reference) || normArtistUri(entry) || normArtistUri(entry?.reference);
          if (seen.has(key)) {
            seen.get(key).uri ??= uri;
            return;
          }
          const credit = { role, name, uri };
          seen.set(key, credit);
          credits.push(credit);
        }
        for (const grp of list(groups)) {
          for (const entry of list(grp.artists || grp.contributors || grp.items)) add(entry, grp.roleTitle || grp.role);
        }
        for (const entry of list(data?.trackUnion?.creditsTrait?.contributors)) {
          add(entry, entry.role || entry.roleTitle);
          for (const role of list(entry.roles)) add(entry, role);
        }
        if (credits.length) { diag.creditsFound++; await writeCreditsCache(id, credits); }
        return credits;
      }),

      // Only used when the user explicitly picks one of their own playlists as a seed
      getPlaylistTracks: async playlistUri => {
        let contents;
        try {
          const read = extra => spQueue.run(() =>
            Platform.PlaylistAPI.getContents(playlistUri, { offset: 0, limit: 10000, filter: "", ...extra }));
          try {
            contents = await read({ trackExtensions: [222] });
          } catch {
            contents = await read({});
          }
          if (contents?.items) diag.ok++;
        } catch (e) {
          recordErr("pl-api", e.message);
        }
        let items = contents?.items, totalTracks = contents?.totalLength;
        if (!Array.isArray(items) || items.length !== totalTracks || (contents.offset ?? 0) !== 0) {
          // Never combine pages from potentially different revisions.
          const data = await gqlCall(["fetchPlaylist"], { uri: playlistUri, offset: 0, limit: 10000 });
          items = data?.playlistV2?.content?.items;
          totalTracks = data?.playlistV2?.content?.totalCount;
        }
        if (!Array.isArray(items) || items.length !== totalTracks) throw Error("Incomplete seed playlist. Reload and try again.");
        const uris = items.map(i => (i?.track || i?.itemV2?.data || i)?.uri);
        if (uris.some(uri => !uri)) throw Error("Some seed entries could not be identified.");
        return { totalTracks, readCount: items.length, uris, tracks: items.map(it => normTrack(it)).filter(Boolean) };
      },

      enrichAudioFeatures: async (trackIds, signal) => {
        const unique = [...new Set((trackIds || []).filter(Boolean))];
        if (!unique.length || !audioFeatures) return {};
        const out = {};
        try {
          // Audio-features uses spclient's own 4-worker queue & local backoff so a
          // transient 429 on audio-attributes never freezes or aborts the whole crawl.
          const { features } = await audioFeatures(unique, null, signal);
          for (const id of unique) {
            const a = features?.[id];
            if (!a) continue;
            out[id] = {
              bpm: a.tempo ?? null, cam: Core.camelot(a.key, a.mode), keySource: "v1",
              energy: a.energy ?? null, danceability: a.danceability ?? null, valence: a.valence ?? null,
              acousticness: a.acousticness ?? null, instrumentalness: a.instrumentalness ?? null,
              speechiness: a.speechiness ?? null, loudness: a.loudness ?? null, liveness: a.liveness ?? null,
              timeSignature: a.time_signature ?? null,
            };
          }
        } catch (e) {
          if (e?.name === "AbortError") throw e;
          recordErr("audio", e?.message || String(e));
        }
        return out;
      },
    };
    return adapter;
  }

  return { create, VARIOUS_ARTISTS_ID };
})();

if (typeof module !== "undefined") module.exports = WayfinderCrawlerAdapter;
