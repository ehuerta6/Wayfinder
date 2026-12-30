import { test, expect } from "bun:test";
const Adapter = require("../src/crawler-adapter.js");
const Core = require("../src/core.js");
const Crawler = require("../src/crawler.js");
const artist = "spotify:artist:abc";
const album = "spotify:album:record";
const track = (id) => ({ uri: "spotify:track:" + id, name: id, artists: [{ uri: artist }] });
function setup(data, web = () => null) {
  const calls = [];
  const adapter = Adapter.create({
    Core,
    Crawler: { ...Crawler, createQueue: () => ({ run: (fn) => fn() }) },
    Spicetify: {
      GraphQL: {
        Definitions: { queryArtistOverview: { name: "overview" }, getAlbum: { name: "album" } },
        Request: async (def) => {
          calls.push(def.name);
          return { data };
        }
      },
      CosmosAsync: { get: async (url) => {
        calls.push(url);
        return web(url);
      } }
    }
  });
  return { adapter, calls };
}
test("genre filter coalesces artist lookups and reads only the artist profile", async () => {
  const { adapter, calls } = setup({ artistUnion: { profile: {
    genres: { items: [{ name: " Tech House " }, "Tech House", "", null, "UK garage"] }
  } } });
  const read = () => adapter.getArtistGenres(artist);
  const results = await Promise.all([read(), read()]);
  expect(results).toEqual([["Tech House", "UK garage"], ["Tech House", "UK garage"]]);
  expect(await read()).toEqual(results[0]);
  expect(await adapter.getArtistGenres(album)).toBeNull();
  expect(calls).toEqual(["overview"]);
});
test("genres may be absent from both responses, and failed lookups can be retried", async () => {
  let tries = 0;
  const { adapter, calls } = setup(
    { artistUnion: { profile: { name: "Artist" } } },
    () => ++tries === 1 ? { error: { status: 503 } } : { genres: ["deep house"] }
  );
  expect(await adapter.getArtistGenres(artist)).toBeNull();
  expect(await adapter.getArtistGenres(artist)).toEqual(["deep house"]);
  expect(calls.slice(1)).toEqual(Array(2).fill("https://api.spotify.com/v1/artists/abc"));
  const missing = setup({ artistUnion: { profile: {} } }, () => ({ genres: [] }));
  expect(await missing.adapter.getArtistGenres(artist)).toBeNull();
});
test("a populated overview without releases still gets studio albums and singles", async () => {
  const { adapter, calls } = setup({ artistUnion: {
    profile: { name: "Artist", genres: ["house"] },
    discography: { topTracks: { items: [{ track: track("song") }, { track: track("blocked"), isPlayable: false }] } }
  } }, () => ({ items: [
    { uri: album, type: "album", album_type: "single" },
    { uri: "spotify:album:bad", type: "album", album_type: "compilation" },
    { uri: "spotify:album:unavailable", type: "album", restrictions: { reason: "market" } }
  ] }));
  const graph = await adapter.getArtistGraph(artist);
  expect(graph.topTracks.map((t) => t.title)).toEqual(["song"]);
  expect(graph.albums.map((a) => a.type)).toEqual(["single"]);
  expect(await adapter.getArtistGenres(artist)).toEqual(["house"]);
  expect(calls).toEqual(["overview", "https://api.spotify.com/v1/artists/abc/albums?include_groups=album,single&limit=10"]);
});
test("partial albums advance over blocked entries and deduplicate tracks within a bounded request budget", async () => {
  const { adapter, calls } = setup({ albumUnion: {
    type: "ALBUM",
    name: "Record",
    tracksV2: { totalCount: 1e3, items: [
      { track: track("one") },
      { track: track("blocked"), isPlayable: false }
    ] }
  } }, (url) => ({ items: [track("one"), track(url.includes("offset=2") ? "two" : "three")] }));
  const result = await adapter.getAlbumTracks(album);
  expect(result.tracks.map((t) => t.title)).toEqual(["one", "two", "three"]);
  expect(result.tracks.every((t) => t.albumName === "Record")).toBe(true);
  expect(calls).toEqual(["album", ...[2, 4].map((i) => "https://api.spotify.com/v1/albums/record/tracks?offset=" + i + "&limit=50")]);
});
test("metadata-only album responses fall back to the Web API and preserve studio context", async () => {
  const { adapter } = setup({ albumUnion: { name: "Record" } }, () => ({
    type: "album",
    album_type: "single",
    label: "Independent",
    tracks: { items: [track("bonus")] }
  }));
  const result = await adapter.getAlbumTracks(album);
  expect(result.tracks[0]).toMatchObject({ album, label: "Independent", albumType: "single" });
});
test("tray search supports the navigation suggestions before visiting Spotify Search", async () => {
  const api = Adapter.create({
    Core,
    Crawler,
    Spicetify: { GraphQL: {
      Definitions: { searchSuggestions: {} },
      Request: async (_, vars) => {
        expect(vars.query).toBe("Travis Scott");
        return { data: { searchV2: { topResultsV2: { itemsV2: [
          { data: { uri: artist, profile: { name: "Travis Scott" } } },
          { data: { uri: album, name: "Album" } },
          { data: { uri: "spotify:track:one", name: "Sicko Mode", artists: { items: [{ profile: { name: "Travis Scott" } }] } } },
          { data: { uri: artist, profile: { name: "Repeated" } } }
        ] } } } };
      }
    } }
  });
  const hits = await api.searchSeeds(" Travis Scott ");
  expect(hits.map((h) => h.name)).toEqual(["Travis Scott", "Sicko Mode"]);
  expect(hits[1].detail).toBe("Travis Scott");
});
test("desktop search unwraps playable tracks, artists and playlist owners", async () => {
  const api = Adapter.create({ Core, Crawler, Spicetify: { GraphQL: {
    Definitions: { searchDesktop: {} },
    Request: async (_, vars) => ({ data: { searchV2: {
      artists: { items: [{ data: { uri: artist, profile: { name: vars.searchTerm } } }] },
      tracksV2: { items: [{ item: { data: track("ok") } }, { item: { data: { ...track("blocked"), isPlayable: false } } }] },
      playlists: { items: [null, { data: { uri: "spotify:playlist:abc", name: "Radio", ownerV2: { data: { name: "DJ" } } } }] }
    } } })
  } } });
  const hits = await api.searchSeeds("Artist");
  expect(hits.map((h) => h.name)).toEqual(["Artist", "ok", "Radio"]);
  expect(hits[2].detail).toBe("DJ");
});
test("fallback search encodes terms, ignores empty queries and unavailable results", async () => {
  const { adapter, calls } = setup({}, () => ({ tracks: { items: [track("one"), null] }, artists: { items: [] } }));
  expect(await adapter.searchSeeds("  ")).toEqual([]);
  expect((await adapter.searchSeeds("R&B #1")).length).toBe(1);
  expect(calls).toHaveLength(1);
  expect(calls[0]).toContain("q=R%26B%20%231");
});
test("GraphQL 429 retries briefly and degrades to null without freezing or aborting", async () => {
  let calls = 0;
  const adapter = Adapter.create({
    Core,
    Crawler: { ...Crawler, createQueue: () => ({ run: (fn) => fn() }) },
    Spicetify: {
      GraphQL: {
        Definitions: { getTrack: { name: "getTrack" } },
        Request: async () => {
          calls++;
          if (calls === 1) return { status: 429, headers: { "Retry-After": "90" } };
          return { data: { trackUnion: track("recovered") } };
        }
      }
    }
  });
  const tr = await adapter.getTrack("spotify:track:recovered");
  expect(tr?.uri).toBe("spotify:track:recovered");
  expect(calls).toBe(2);
});
test("repeated 429s on GraphQL or Cosmos return null cleanly without throwing or blocking subsequent calls", async () => {
  let gqlCalls = 0;
  const adapter = Adapter.create({
    Core,
    Crawler: { ...Crawler, createQueue: () => ({ run: (fn) => fn() }) },
    Spicetify: {
      GraphQL: {
        Definitions: { getTrack: { name: "getTrack" } },
        Request: async (_, vars) => {
          gqlCalls++;
          if (vars.uri.endsWith("limited")) return { status: 429 };
          return { data: { trackUnion: track("ok") } };
        }
      },
      CosmosAsync: {
        get: async () => ({ status: 429 })
      }
    }
  });
  expect(await adapter.getTrack("spotify:track:limited")).toBeNull();
  expect((await adapter.getTrack("spotify:track:ok"))?.uri).toBe("spotify:track:ok");
  expect(gqlCalls).toBe(3);
});
test("audio enrichment delegates to audioFeatures without throwing", async () => {
  const adapter = Adapter.create({
    Core,
    Crawler: { ...Crawler, createQueue: () => ({ run: (fn) => fn() }) },
    Spicetify: {},
    audioFeatures: async () => ({ features: { one: { energy: 0.7, tempo: 124 } } })
  });
  const enriched = await adapter.enrichAudioFeatures(["one"]);
  expect(enriched.one.energy).toBe(0.7);
  expect(enriched.one.bpm).toBe(124);
});
test("audio enrichment forwards AbortSignal and rethrows AbortError", async () => {
  const ac = new AbortController();
  let seenSignal = null;
  const adapter = Adapter.create({
    Core,
    Crawler: { ...Crawler, createQueue: () => ({ run: (fn) => fn() }) },
    Spicetify: {},
    audioFeatures: async (_ids, _prog, signal) => {
      seenSignal = signal;
      const err = new Error("Cancelled");
      err.name = "AbortError";
      throw err;
    }
  });
  ac.abort();
  await expect(adapter.enrichAudioFeatures(["one"], ac.signal)).rejects.toThrow("Cancelled");
  expect(seenSignal).toBe(ac.signal);
});
test("credits cache reads from creditsCache first and migrates legacy localStorage entries", async () => {
  const store =  new Map();
  const legacy =  new Map();
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => legacy.has(k) ? legacy.get(k) : null,
    setItem: (k, v) => {
      legacy.set(k, String(v));
    },
    removeItem: (k) => {
      legacy.delete(k);
    },
    get length() {
      return legacy.size;
    },
    key: (i) => [...legacy.keys()][i] ?? null
  };
  try {
    legacy.set("wayfinder-credits-v3:legacy1", JSON.stringify({
      ts: Date.now(),
      data: [{ name: "Metro Boomin", role: "Producer", uri: null }]
    }));
    legacy.set("wayfinder-credits-v3:expired1", JSON.stringify({
      ts: Date.now() - 40 * 24 * 60 * 60 * 1e3,
      data: [{ name: "Old", role: "Producer", uri: null }]
    }));
    const creditsCache = {
      async get(id) {
        return store.has(id) ? store.get(id) : null;
      },
      async put(id, credits) {
        store.set(id, credits);
      }
    };
    const adapter = Adapter.create({
      Core,
      Crawler: { ...Crawler, createQueue: () => ({ run: (fn) => fn() }) },
      Spicetify: {},
      creditsCache
    });
    const migrated = await adapter.getTrackCredits("legacy1");
    expect(legacy.has("wayfinder-credits-v3:expired1")).toBe(false);
    expect(migrated).toEqual([{ name: "Metro Boomin", role: "Producer", uri: null }]);
    expect(store.get("legacy1")).toEqual([{ name: "Metro Boomin", role: "Producer", uri: null }]);
    expect(legacy.has("wayfinder-credits-v3:legacy1")).toBe(false);
  } finally {
    globalThis.localStorage = prevLS;
  }
});
