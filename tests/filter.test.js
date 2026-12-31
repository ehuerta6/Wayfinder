import { test, expect } from "bun:test";
const Core = require("../src/core.js");
const { classify, evaluate, removeVerified } = require("../src/filter.js");
const track = (uid, fields = {}) => ({ uid, uri: "spotify:track:duplicate", type: "track", ...fields });
const episode = { uid: "ep", type: "episode", uri: "spotify:episode:episode" };
test("classify uses the core vibe ID, normalizes genres and leaves sparse data unknown", () => {
  const house = track("1", { ...Core.VIBE_ARCHETYPES[0].mu, genres: [" Deep House ", "deep house", "Dance"] });
  const [first, second] = classify([house, track("2", { bpm: 123, durationMs: 2e5, energy: NaN })], Core);
  expect(first.vibe).toBe("house");
  expect(first.genres).toEqual(["deep house", "dance"]);
  expect(second.vibe).toBe(null);
  expect(house.vibe).toBe(void 0);
  expect(evaluate([first, second], { vibes: ["pop", "rock"] })).toEqual({
    keep: [second],
    unknown: [second],
    remove: [first]
  });
});
test("inclusive ranges combine with genre choices and protect missing data", () => {
  const base = { genres: ["rock"], bpm: 100, year: 2e3, energy: 0 };
  const rows = [
    track("1", base),
    track("2", { ...base, bpm: 130, year: 2020, energy: 1, genres: ["pop", "folk"] }),
    track("3", { ...base, bpm: 99 }),
    track("4", { ...base, year: 2021 }),
    track("5", { ...base, genres: ["folk"] }),
    track("6", { ...base, genres: ["folk"], genresIncomplete: true }),
    track("7", { ...base, genresIncomplete: true }),
    track("8", { ...base, bpm: 80, energy: null }),
    track("9", { ...base, year: 0 }),
    episode
  ];
  const result = evaluate(rows, {
    genres: ["Rock", "pop"],
    minBpm: 100,
    maxBpm: 130,
    minYear: 2e3,
    maxYear: 2020,
    minEnergy: 0,
    maxEnergy: 1
  });
  expect(result.remove).toEqual(rows.slice(2, 5));
  expect(result.keep).toEqual([...rows.slice(0, 2), ...rows.slice(5)]);
  expect(result.unknown).toEqual([rows[5], ...rows.slice(7)]);
  expect(evaluate(rows, { maxEnergy: 0 }).remove).toEqual([rows[1]]);
  expect(evaluate(rows).keep).toEqual(rows);
  expect(() => evaluate(rows, { minBpm: 120, maxBpm: 90 })).toThrow(/Invalid/);
  expect(() => evaluate(rows, { minEnergy: NaN })).toThrow(/Invalid/);
});
const uri = "spotify:playlist:demo";
const a = track("a"), b = track("b");
const snapshot = { items: [a, episode, b] };
test("only removes the selected duplicate UID, retries a stale read and preserves unsupported rows", async () => {
  const final = { items: [episode, b] };
  const reads = [snapshot, snapshot, final];
  const calls = [];
  const result = await removeVerified(
    uri,
    snapshot,
    [a],
    { read: async () => reads.shift() },
    { remove: async (...args) => calls.push(args) }
  );
  expect(calls).toEqual([[uri, [{ uid: a.uid, uri: a.uri }]]]);
  expect(result).toEqual(final);
});
test("unsafe inputs and stale previews never send a removal", async () => {
  let calls = 0;
  const api = { remove: async () => calls++ };
  for (const [preview, targets] of [
    [snapshot, [episode]],
    [snapshot, [a, a]],
    [snapshot, [track("unknown")]],
    [snapshot, [{ ...a, uri: b.uri + "other" }]],
    [{ items: [a, a] }, [a]],
    [{ items: [a] }, [a]],
    [{ items: [a, track("")] }, [a]]
  ]) {
    await expect(removeVerified(uri, preview, targets, { read: async () => preview }, api)).rejects.toThrow(/Cannot/);
  }
  await expect(removeVerified(uri, snapshot, [a], { read: async () => ({ items: [b, episode, a] }) }, api)).rejects.toThrow(/changed since preview/);
  expect(calls).toBe(0);
});
test("unexpected post-write changes and ambiguous network errors never trigger a second write", async () => {
  for (const fail of [false, true]) {
    let calls = 0;
    const playlists = { read: async () => calls ? { items: [episode, a] } : snapshot };
    const api = { remove: async () => {
      calls++;
      if (fail) throw Error("offline");
    } };
    await expect(removeVerified(uri, snapshot, [a], playlists, api)).rejects.toThrow(/unconfirmed/);
    expect(calls).toBe(1);
  }
});
test("extended filters support excludeGenres, genreMatchAll, language, keywords, explicit, and vibeMixer", () => {
  const rows = classify([
    track("1", { title: "Noche de Amor", artists: ["Bad Bunny"], genres: ["latin", "pop"], explicit: true, popularity: 85, playcount: 5e6, durationMs: 2e5, ...Core.VIBE_ARCHETYPES[3].mu }),
    track("2", { title: "Midnight House", artists: ["Daft Punk"], genres: ["house", "dance"], explicit: false, popularity: 70, playcount: 2e6, durationMs: 27e4, ...Core.VIBE_ARCHETYPES[0].mu }),
    track("3", { title: "Quiet Acoustic Night", artists: ["Bon Iver"], genres: ["folk", "indie"], explicit: false, popularity: 55, playcount: 5e5, durationMs: 23e4, ...Core.VIBE_ARCHETYPES[9].mu })
  ], Core);
  expect(rows[0].language).toBe("es");
  const exc = evaluate(rows, { excludeGenres: ["folk"], explicit: "clean" });
  expect(exc.keep.map((t) => t.uid)).toEqual(["2"]);
  const allG = evaluate(rows, { genres: ["latin", "pop"], genreMatchAll: true });
  expect(allG.keep.map((t) => t.uid)).toEqual(["1"]);
  const kw = evaluate(rows, { keywords: ["midnight"], excludeKeywords: ["remix"] });
  expect(kw.keep.map((t) => t.uid)).toEqual(["2"]);
  const popRange = evaluate(rows, { minPopularity: 60, maxPopularity: 80 });
  expect(popRange.keep.map((t) => t.uid)).toEqual(["2"]);
  const mixed = evaluate(rows, { vibeMixer: { house: 50, latin: 50 }, mixerLimit: 2 });
  expect(mixed.keep.map((t) => t.uid)).toEqual(["1", "2"]);
});
test("genre grouping, noise filtering, versions, liked, release types, camelot harmonic and quick filters work", () => {
  const { groupGenre, isNoiseGenre, detectTrackVersions, releaseCategory, harmonicNeighbors } = require("../src/filter.js");
  expect(groupGenre("deep house")).toBe("house");
  expect(groupGenre("uk drill")).toBe("hip hop / rap");
  expect(isNoiseGenre("seen live")).toBe(true);
  expect(isNoiseGenre("electropop")).toBe(false);
  expect(detectTrackVersions({ title: "Song (Live Acoustic Remix)" })).toEqual({
    live: true,
    remix: true,
    acoustic: true,
    instrumental: false
  });
  expect(releaseCategory({ albumType: "single", albumTrackCount: 5 })).toBe("ep");
  expect(releaseCategory({ albumType: "single", albumTrackCount: 2 })).toBe("single");
  expect([...harmonicNeighbors("8A")].sort()).toEqual(["7A", "8A", "8B", "9A"]);
  const rows = classify([
    track("1", { title: "Track One (Live)", artists: ["Artist A"], isLiked: true, albumType: "album", cam: { n: 8, l: "A" }, releaseDate: "2020-05-01", addedAt: "2026-01-10T00:00:00Z", genres: ["deep house", "seen live"] }),
    track("2", { title: "Track One", artists: ["Artist A"], isLiked: false, albumType: "single", albumTrackCount: 1, cam: { n: 9, l: "A" }, releaseDate: "2022-05-01", addedAt: "2026-02-10T00:00:00Z", genres: ["synth pop"] }),
    track("3", { title: "Track Two (Remix)", artists: ["Artist B"], isLiked: true, albumType: "compilation", cam: { n: 2, l: "B" }, releaseDate: "2024-05-01", addedAt: "2026-03-10T00:00:00Z", genres: ["techno"] })
  ], Core);
  expect(evaluate(rows, { versions: { live: "only" } }).keep.map((t) => t.uid)).toEqual(["1"]);
  expect(evaluate(rows, { versions: { remix: "exclude" } }).keep.map((t) => t.uid)).toEqual(["1", "2"]);
  expect(evaluate(rows, { liked: "only" }).keep.map((t) => t.uid)).toEqual(["1", "3"]);
  expect(evaluate(rows, { releaseTypes: ["single"] }).keep.map((t) => t.uid)).toEqual(["2"]);
  expect(evaluate(rows, { camelotKeys: ["8A"], harmonicKeys: true }).keep.map((t) => t.uid)).toEqual(["1", "2"]);
  expect(evaluate(rows, { genres: ["house"], groupSimilarGenres: true, filterNoiseTags: true }).keep.map((t) => t.uid)).toEqual(["1"]);
  expect(evaluate(rows, { quickOnePerArtist: true }).keep.map((t) => t.uid)).toEqual(["1", "3"]);
  expect(evaluate([rows[1], { ...rows[1], uid: "2b" }], { quickRemoveDuplicates: true }).keep.map((t) => t.uid)).toEqual(["2"]);
});
