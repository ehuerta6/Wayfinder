import { test, expect } from "bun:test";
const Crawler = require("../src/crawler.js");
test("catalog pollution filter blocks junk variants/compilations without false positives on real titles", () => {
  expect(Crawler.isCleanTrack({ uri: "spotify:track:1", title: "Live Your Life", artists: ["T.I."], durationMs: 24e4 })).toBe(true);
  expect(Crawler.isCleanTrack({ uri: "spotify:track:2", title: "Slow Dancing in the Dark", artists: ["Joji"], durationMs: 209e3 })).toBe(true);
  expect(Crawler.isCleanTrack({ uri: "spotify:track:3", title: "Hit Song (Sped Up)", artists: ["Pop"], durationMs: 16e4 })).toBe(false);
  expect(Crawler.isCleanTrack({ uri: "spotify:track:4", title: "Hit Song (Slowed + Reverb)", artists: ["Pop"], durationMs: 21e4 })).toBe(false);
  expect(Crawler.isCleanTrack({ uri: "spotify:track:5", title: "Jingle Bells", artists: ["Crooner"], durationMs: 18e4 })).toBe(false);
  expect(Crawler.isCleanTrack({ uri: "spotify:track:6", title: "Track", artists: ["Various Artists"], durationMs: 18e4 })).toBe(false);
  expect(Crawler.isCleanTrack({ uri: "spotify:track:7", title: "Track", artists: ["A"], albumType: "compilation", durationMs: 18e4 })).toBe(false);
  expect(Crawler.isCleanTrack({ uri: "spotify:track:8", title: "Short Skit (Interlude)", artists: ["A"], durationMs: 45e3 })).toBe(false);
});
test("canonical deduplication prefers explicit studio album over clean single", () => {
  const deduped = Crawler.dedupeCandidates([
    { rel: 0.9, track: { uri: "spotify:track:clean", title: "Track X (Clean)", artists: ["Artist A"], explicit: false, albumType: "single", year: 2024 } },
    { rel: 0.8, track: { uri: "spotify:track:exp", title: "Track X", artists: ["Artist A"], explicit: true, albumType: "album", year: 2023 } }
  ]);
  expect(deduped.length).toBe(1);
  expect(deduped[0].track.uri).toBe("spotify:track:exp");
});
test("Vibe DNA gate scores on-vibe tracks high and rejects distant genre outliers", () => {
  const seeds = [
    { bpm: 124, energy: 0.82, danceability: 0.8, valence: 0.45, acousticness: 0.03, instrumentalness: 0.4, speechiness: 0.05, year: 2023 },
    { bpm: 126, energy: 0.85, danceability: 0.78, valence: 0.4, acousticness: 0.02, instrumentalness: 0.5, speechiness: 0.05, year: 2024 }
  ];
  const model = Crawler.fitVibeModel(seeds);
  const onVibe = { bpm: 125, energy: 0.84, danceability: 0.79, valence: 0.42, acousticness: 0.03, instrumentalness: 0.45, speechiness: 0.05, year: 2024 };
  const outlier = { bpm: 74, energy: 0.18, danceability: 0.32, valence: 0.88, acousticness: 0.92, instrumentalness: 0, speechiness: 0.04, year: 1968 };
  expect(Crawler.vibeGate(onVibe, model)).toBeGreaterThan(0.85);
  expect(Crawler.vibeGate(outlier, model)).toBeLessThan(0.45);
  expect(Crawler.vibeGate(onVibe, model) - Crawler.vibeGate(outlier, model)).toBeGreaterThan(0.45);
});
test("multi-round crawl builds clean, anti-drift playlist from pure musical graph (zero user playlists)", async () => {
  const seedTrack = {
    uri: "spotify:track:seed1",
    title: "Seed Anthem",
    artists: ["SeedArt"],
    artistIds: ["spotify:artist:a0"],
    bpm: 124,
    energy: 0.82,
    danceability: 0.8,
    valence: 0.52,
    acousticness: 0.03,
    instrumentalness: 0.35,
    speechiness: 0.05,
    popularity: 60,
    year: 2024,
    durationMs: 24e4
  };
  const makeTrack = (id, aId, aName, overrides = {}) => ({
    uri: `spotify:track:${id}`,
    title: `Song ${id}`,
    artists: [aName],
    artistIds: [aId],
    bpm: 124,
    energy: 0.8,
    danceability: 0.79,
    valence: 0.5,
    acousticness: 0.04,
    instrumentalness: 0.3,
    speechiness: 0.05,
    popularity: 52,
    year: 2023,
    durationMs: 23e4,
    ...overrides
  });
  const artistGraphs = {
    "spotify:artist:a0": {
      name: "SeedArt",
      genres: ["tech house", "deep house"],
      topTracks: [seedTrack, makeTrack("a0_t1", "spotify:artist:a0", "SeedArt"), makeTrack("a0_t2", "spotify:artist:a0", "SeedArt")],
      relatedArtists: [
        { uri: "spotify:artist:a1", name: "RelHouse1" },
        { uri: "spotify:artist:a2", name: "RelHouse2" },
        { uri: "spotify:artist:bad_country", name: "OffGenreCountry" }
      ],
      albums: [{ uri: "spotify:album:alb0", name: "Club EP", type: "album", year: 2024 }]
    },
    "spotify:artist:a1": {
      name: "RelHouse1",
      genres: ["tech house"],
      topTracks: Array.from({ length: 6 }, (_, i) => makeTrack(`a1_t${i}`, "spotify:artist:a1", "RelHouse1")),
      relatedArtists: [{ uri: "spotify:artist:a0", name: "SeedArt" }, { uri: "spotify:artist:a2", name: "RelHouse2" }],
      albums: [{ uri: "spotify:album:alb1", name: "Night Shift", type: "album", year: 2023 }]
    },
    "spotify:artist:a2": {
      name: "RelHouse2",
      genres: ["house", "deep house"],
      topTracks: Array.from({ length: 6 }, (_, i) => makeTrack(`a2_t${i}`, "spotify:artist:a2", "RelHouse2")),
      relatedArtists: [{ uri: "spotify:artist:a0", name: "SeedArt" }, { uri: "spotify:artist:a1", name: "RelHouse1" }],
      albums: []
    },
    "spotify:artist:bad_country": {
      name: "OffGenreCountry",
      genres: ["country", "bluegrass"],
      topTracks: Array.from({ length: 4 }, (_, i) => makeTrack(`cnt_${i}`, "spotify:artist:bad_country", "OffGenreCountry", { bpm: 84, acousticness: 0.85, energy: 0.35 })),
      relatedArtists: [],
      albums: []
    }
  };
  const albums = {
    "spotify:album:alb0": {
      name: "Club EP",
      type: "album",
      year: 2024,
      tracks: Array.from({ length: 5 }, (_, i) => makeTrack(`alb0_${i}`, "spotify:artist:a0", "SeedArt"))
    },
    "spotify:album:alb1": {
      name: "Night Shift",
      type: "album",
      year: 2023,
      tracks: Array.from({ length: 5 }, (_, i) => makeTrack(`alb1_${i}`, "spotify:artist:a1", "RelHouse1"))
    }
  };
  const adapter = {
    getTrack: async () => seedTrack,
    getArtistGraph: async (u) => artistGraphs[u] || null,
    getAlbumTracks: async (u) => albums[u] || null
  };
  const res = await Crawler.crawl([{ type: "track", uri: seedTrack.uri }], adapter, {
    rounds: 2,
    targetSize: 15,
    mode: "tight",
    includeSeeds: true,
    strictDiversity: true
  });
  expect(res.tracks.length).toBe(7);
  expect(res.stats.discoveries).toBe(6);
  for (const artist of ["a0", "a1", "a2"]) {
    expect(res.tracks.slice(1).filter((t) => t.artistIds[0] === "spotify:artist:" + artist)).toHaveLength(2);
  }
  expect(res.stats.playlistsScanned).toBe(0);
  expect(res.tracks.some((t) => (t.artistIds || []).includes("spotify:artist:bad_country"))).toBe(false);
  const evalRes = Crawler.evaluatePlaylist(res.tracks, [seedTrack]);
  expect(evalRes.pollutionRate).toBe(0);
  expect(evalRes.duplicateCount).toBe(0);
  expect(evalRes.seedSimilarity).toBeGreaterThan(0.8);
});
const Adapter = require("../src/crawler-adapter.js");
const Core = require("../src/core.js");
const ref = (id) => ({
  uri: "spotify:track:" + id,
  title: "Song " + id,
  artistIds: ["spotify:artist:A"],
  artists: ["Solo"],
  album: "spotify:album:B",
  durationMs: 2e5,
  bpm: 124,
  danceability: 0.82,
  energy: 0.8,
  acousticness: 0.04,
  speechiness: 0.05,
  valence: 0.4,
  instrumentalness: 0.72,
  year: 2023
});
const discover = (tracks, seeds = [{ type: "track", track: ref("seed") }], options = {}) => Crawler.crawl(seeds, {
  getArtistGraph: async () => ({ albums: [{ uri: "spotify:album:B", type: "album" }] }),
  getAlbumTracks: async () => ({ tracks })
}, { rounds: 2, mode: "tight", targetSize: 30, includeSeeds: false, ...options });
test("Tight never fills missing slots with outliers, unknown audio or unavailable songs", async () => {
  for (const k of [0, 9, 10, 30]) {
    const songs = Array.from({ length: 30 }, (_, i) => i < k ? ref(i) : { ...ref(i), bpm: 83, energy: 0.08, danceability: 0.12, acousticness: 0.99, instrumentalness: 0 });
    songs.push(
      { ...ref("x"), is_playable: false },
      { ...ref("y"), playability: { playable: false } },
      { ...ref("z"), energy: null, danceability: null, acousticness: null, valence: null, speechiness: null, instrumentalness: null }
    );
    const result = await discover(songs);
    expect(result.tracks.length).toBe(k);
    expect(result.stats.diversityRelaxed).toBe(k > 3);
    expect(result.tracks.every((t) => songs.slice(0, k).some((s) => s.uri === t.uri))).toBe(true);
  }
  await expect(discover([], [{ type: "track", track: { uri: "spotify:track:x", bpm: 90, year: 2001 } }])).rejects.toThrow("audio attributes");
});
test("complete seed exclusion covers unsampled entries, ISRC, remasters, overlapping sources", async () => {
  const tracks = Array.from({ length: 130 }, (_, i) => ({ ...ref(i), isrc: "us" + i }));
  const pool = [...tracks, { ...ref("other"), isrc: "US111" }, { ...ref("alias"), title: "Song 112 (Remastered)" }, ref("new")];
  const seeds = [{ type: "playlist", tracks }, { type: "track", track: tracks[0] }];
  expect((await discover(pool, seeds)).tracks.map((t) => t.uri)).toEqual([ref("new").uri]);
  const included = (await discover(pool, seeds, { includeSeeds: true })).tracks;
  expect(new Set(included.map((t) => t.uri)).size).toBe(included.length);
});
test("only distinct recordings establish repeated collaborations", () => {
  const g = new Crawler.MusicGraph();
  g.recordCollab(["a", "b"], ["uri1", "name"]);
  g.recordCollab(["b", "a"], ["uri1", "isrc1"]);
  g.recordCollab(["a", "b"], ["uri2", "isrc1"]);
  expect(g.getCollabInfo("a", "b")).toEqual({ count: 1, mutual: false });
  g.recordCollab(["b", "a"], ["uri3", "isrc3"]);
  expect(g.getCollabInfo("a", "b")).toEqual({ count: 2, mutual: true });
});
test("artist seeds filter availability before sampling", async () => {
  const topTracks = Array.from({ length: 10 }, (_, i) => ({ ...ref(i), is_playable: i >= 5 }));
  const res = await Crawler.crawl(
    [{ type: "artist", uri: "spotify:artist:A" }],
    { getArtistGraph: async () => ({ topTracks }) },
    { rounds: 1, mode: "balanced" }
  );
  expect(res.tracks.length).toBeGreaterThan(0);
  expect(res.tracks.every((t) => t.is_playable)).toBe(true);
});
test("adapter accepts grouped credits, fills reference URIs, and supports legacy credits", async () => {
  let vars;
  const row = {
    credits: { roleCredits: [{ roleTitle: "Produced by", artists: [{ name: "Sam" }] }] },
    creditsTrait: { contributors: { items: [
      { name: "Sam", role: "Producer", reference: { uri: "spotify:artist:Sam" } },
      { name: "Lou", roles: { items: [{ name: "Written by" }] } }
    ] } }
  };
  const a = Adapter.create({ Crawler, Core, Spicetify: { Platform: {}, GraphQL: {
    Definitions: { queryTrackCreditsGroupedModal: {} },
    Request: async (_, v) => {
      vars = v;
      return { data: { trackUnion: row } };
    }
  } } });
  expect(await a.getTrackCredits("ABC")).toEqual([
    { name: "Sam", role: "producer", uri: "spotify:artist:Sam" },
    { name: "Lou", role: "writer", uri: null }
  ]);
  expect(vars).toMatchObject({ contributorsOffset: 0, contributorsLimit: 100 });
  expect(a.getDiagnostics().creditsFound).toBe(1);
});
test("adapter rejects partial playlist and suppresses blocked items", async () => {
  const make = (totalLength) => Adapter.create({ Crawler, Core, Spicetify: { Platform: { PlaylistAPI: {
    getContents: () => ({ totalLength, items: [{ uri: "spotify:track:one", playability: { playable: false } }, { uri: "spotify:track:two" }] })
  } } } });
  await expect(make(3).getPlaylistTracks("p")).rejects.toThrow("Incomplete");
  const source = await make(2).getPlaylistTracks("p");
  expect(source.tracks.map((t) => t.uri)).toEqual(["spotify:track:two"]);
  expect(source.uris).toHaveLength(2);
});
test("unresolved and blocked explicit seeds stay excluded from other albums", async () => {
  const seeds = [
    { type: "track", track: ref("main") },
    { type: "track", uri: ref("missing").uri },
    { type: "track", track: { ...ref("blocked"), is_playable: false } }
  ];
  const out = await discover(["missing", "blocked", "other"].map(ref), seeds);
  expect(out.tracks.map((t) => t.uri)).toEqual([ref("other").uri]);
});
test("first expansion samples both ends of long playlists", async () => {
  const tracks = Array.from({ length: 100 }, (_, i) => ({ ...ref(i), artistIds: ["spotify:artist:" + i] }));
  const seen =  new Set();
  await Crawler.crawl([{ type: "playlist", tracks }], {
    getArtistGraph: async (uri) => {
      seen.add(uri);
      return { albums: [], topTracks: [] };
    }
  }, { rounds: 1, includeSeeds: false, adaptive: false });
  expect(seen.has("spotify:artist:0")).toBe(true);
  expect(seen.has("spotify:artist:99")).toBe(true);
  expect(seen.size).toBeLessThanOrEqual(12);
});
test("playlist seed reads v2 keys and retries on clients without extensions", async () => {
  for (const legacy of [false, true]) {
    const requests = [];
    const api = Adapter.create({ Crawler, Core, Spicetify: { Platform: { PlaylistAPI: {
      getContents: (_, opts) => {
        requests.push(opts.trackExtensions);
        if (legacy && opts.trackExtensions) throw Error("unsupported");
        return { totalLength: 2, items: [
          { uri: ref(1).uri, audioAttributes: { key: { camelotKey: "8B" }, bpm: 120 } },
          { uri: ref(2).uri, playlistAudioAttributes: { key: { camelotKey: { value: "4A" } }, bpm: 90 } }
        ] };
      }
    } } } });
    const source = await api.getPlaylistTracks("p");
    expect(requests).toEqual(legacy ? [[222], void 0] : [[222]]);
    expect(source.tracks.map((t) => [Core.camStr(t.cam), t.bpm])).toEqual([["8B", 120], ["4A", 90]]);
  }
});
test("Balanced and Deep reject measured extremes on both sides of the old ten-song cutoff", async () => {
  for (const mode of ["balanced", "deep"]) for (const n of [0, 9, 10, 11]) {
    const near = Array.from({ length: n }, (_, i) => ref("near" + i));
    const far = Array.from({ length: 10 }, (_, i) => ({
      ...ref("far" + i),
      bpm: 90,
      energy: 0.05,
      danceability: 0.1,
      acousticness: 0.95,
      valence: 0.01,
      instrumentalness: 0,
      speechiness: 0.5
    }));
    const result = await discover([...near, ...far], void 0, { mode, targetSize: 20 });
    expect(result.tracks.every((t) => t.title.includes("near"))).toBe(true);
    if (n) expect(result.tracks.length).toBeGreaterThan(0);
  }
});
test("Tight can follow either of two distant seeds without admitting their midpoint", async () => {
  const start = { ...ref("A"), danceability: 0.9, energy: 0.9, valence: 0.9, acousticness: 0.01, speechiness: 0.02, instrumentalness: 0.99 };
  const end = { ...ref("B"), danceability: 0.1, energy: 0.1, valence: 0.1, acousticness: 0.99, speechiness: 0.9, instrumentalness: 0.01 };
  const middle = { ...ref("middle"), danceability: 0.5, energy: 0.5, valence: 0.5, acousticness: 0.5, speechiness: 0.46, instrumentalness: 0.5 };
  for (const tracks of [[start, end], [end, start, start, end]]) {
    const out = await discover(
      [{ ...start, uri: ref("x").uri, title: "Match A" }, { ...end, uri: ref("y").uri, title: "Match B" }, middle],
      [{ type: "playlist", tracks }]
    );
    expect(out.tracks.map((t) => t.title).sort()).toEqual(["Match A", "Match B"]);
  }
});
test("release scans cover distinct artists and count empty responses against the budget", async () => {
  for (const mode of ["deep", "balanced", "tight"]) {
    const scans = [];
    const tracks = Array.from({ length: 12 }, (_, i) => ({ ...ref(i), artistIds: ["spotify:artist:" + i] }));
    await Crawler.crawl([{ type: "playlist", tracks }], {
      getArtistGraph: async (uri) => ({ albums: Array.from({ length: 6 }, (_, i) => ({ uri: uri + "-" + i })) }),
      getAlbumTracks: async (uri) => {
        scans.push(uri.split("-")[0]);
        return { tracks: [] };
      }
    }, { rounds: 1, mode, adaptive: false });
    expect(scans.length).toBe(10);
    expect(new Set(scans).size).toBe(10);
  }
});
test("audio coverage reports selected tracks separately from candidates", async () => {
  const out = await discover([ref("full"), {
    ...ref("empty"),
    energy: null,
    danceability: null,
    acousticness: null,
    valence: null,
    speechiness: null,
    instrumentalness: null
  }]);
  expect(out.stats.audioCoverage).toBe(1);
  expect(out.stats.candidateAudioCoverage).toBe(0.5);
});
test("Tight retains an exact minority match even when ten references share the other style", async () => {
  const style = (id, x) => ({
    ...ref(id),
    bpm: 125,
    year: 2021,
    energy: x,
    danceability: x,
    valence: x,
    acousticness: 1 - x,
    instrumentalness: 1 - x,
    speechiness: 0.1
  });
  for (const n of [1, 2, 4, 10]) {
    const tracks = [...Array.from({ length: n }, (_, i) => style(i, 0.95)), style("minority", 0.05)];
    const result = await discover(
      [style("first", 0.95), style("second", 0.95), style("other", 0.05)],
      [{ type: "playlist", tracks }],
      { mode: "tight", targetSize: 10 }
    );
    expect(result.tracks.slice(0, 2).map((t) => t.energy).sort()).toEqual([0.05, 0.95]);
    expect(result.stats.avgVibeGate).toBe(1);
  }
});
test("429 degrades to null without blocking new sessions or throwing cooldown errors", async () => {
  let requests = 0, fallback = 0;
  const make = () => Adapter.create({ Crawler: { ...Crawler, createQueue: () => ({ run: (fn) => fn() }) }, Core, Spicetify: {
    Platform: {},
    GraphQL: { Definitions: { getTrack: {} }, Request: async (_, v) => {
      requests++;
      return v.uri === ref(1).uri ? { status: 429, headers: { "Retry-After": "90" } } : { data: { trackUnion: { uri: ref(2).uri, name: "Song 2", artists: [{ uri: "spotify:artist:A", name: "Solo" }] } } };
    } },
    CosmosAsync: { get: async () => {
      fallback++;
      return { status: 429 };
    } }
  } });
  expect(await make().getTrack(ref(1).uri)).toBeNull();
  expect((await make().getTrack(ref(2).uri))?.uri).toBe(ref(2).uri);
  expect([requests, fallback]).toEqual([3, 1]);
});
test("crawl stops immediately with AbortError when signal aborts", async () => {
  const ac = new AbortController();
  let artistCalls = 0;
  const adapter = {
    async getArtistGraph() {
      artistCalls++;
      ac.abort();
      return { name: "A", genres: ["house"], topTracks: [], relatedArtists: [], albums: [] };
    },
    async getAlbumTracks() {
      throw new Error("should not scan albums after abort");
    }
  };
  await expect(
    Crawler.crawl([{ type: "track", track: ref(1) }], adapter, { rounds: 2, targetSize: 10, signal: ac.signal })
  ).rejects.toThrow("Search cancelled");
  expect(artistCalls).toBe(1);
});
test("crawl returns explainable match labels for seeds and discovered tracks", async () => {
  const seed = ref("seed");
  const disc = { ...ref("disc"), artistIds: ["spotify:artist:B"], artists: ["Friend"] };
  const result = await Crawler.crawl([{ type: "track", track: seed }], {
    async getArtistGraph(uri) {
      if (uri === "spotify:artist:A") {
        return { name: "Solo", genres: ["house"], topTracks: [], relatedArtists: [{ uri: "spotify:artist:B", name: "Friend" }], albums: [] };
      }
      return { name: "Friend", genres: ["house"], topTracks: [disc], relatedArtists: [], albums: [] };
    }
  }, { rounds: 2, targetSize: 10, includeSeeds: true });
  expect(result.explanations[seed.uri]?.label).toBe("Seed");
  expect(result.explanations[disc.uri]?.label).toContain("vibe");
  expect(result.explanations[disc.uri]?.isSeed).toBe(false);
});
