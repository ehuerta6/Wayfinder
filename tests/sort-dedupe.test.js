import { test, expect } from "bun:test";
const Core = require("../src/core.js");
const Sort = require("../src/sort.js");
const Dedupe = require("../src/dedupe.js");
const mk = (uid, fields = {}) => ({
  uid,
  type: "track",
  uri: "spotify:track:" + uid,
  title: "Track " + uid,
  artists: ["Artist " + uid],
  artistIds: ["spotify:artist:" + uid],
  album: "Album " + uid,
  albumName: "Album " + uid,
  albumType: "album",
  durationMs: 2e5,
  ...fields
});
test("sortOrder handles playcount, popularity, releaseDate, key, albumColor, energyWave, and missing values", () => {
  const tracks = [
    mk("a", { playcount: 500, popularity: 40, releaseDate: "2020-05-01", bpm: 120, cam: { n: 8, l: "A" }, energy: 0.2, albumColor: { h: 0.5, s: 0.8, l: 0.5, hex: "#00ffff" } }),
    mk("b", { playcount: 5e6, popularity: 90, releaseDate: "2024-01-10", bpm: 95, cam: { n: 1, l: "B" }, energy: 0.9, albumColor: { h: 0.1, s: 0.8, l: 0.5, hex: "#ff9900" } }),
    mk("c", { playcount: null, popularity: 65, releaseDate: "2018-09-12", bpm: 130, cam: { n: 1, l: "A" }, energy: 0.55, albumColor: { h: 0.8, s: 0.05, l: 0.4, hex: "#666666" } }),
    mk("d", { playcount: 2e4, popularity: 75, releaseDate: "2022-03-01", bpm: 110, cam: { n: 8, l: "B" }, energy: 0.75, albumColor: { h: 0.25, s: 0.7, l: 0.5, hex: "#88ff00" } })
  ];
  const byPlays = Sort.sortOrder(tracks, { metric: "playcount", direction: "desc" });
  expect(byPlays.order).toEqual([1, 3, 0, 2]);
  expect(byPlays.missingCount).toBe(1);
  const byKey = Sort.sortOrder(tracks, { metric: "key", direction: "asc" });
  expect(byKey.order).toEqual([2, 1, 0, 3]);
  const byColor = Sort.sortOrder(tracks, { metric: "albumColor", direction: "asc" });
  expect(byColor.order).toEqual([1, 3, 0, 2]);
  const wave = Sort.sortOrder(tracks, { metric: "energyWave", direction: "asc" });
  expect(wave.order.slice().sort((x, y) => x - y)).toEqual([0, 1, 2, 3]);
  expect(Sort.formatMetricValue(tracks[1], "playcount", Core)).toBe("5.0M plays");
});
test("smartShuffle avoids back-to-back artists and vibe_flow returns a valid permutation", () => {
  const tracks = [];
  for (let a = 0; a < 4; a++) {
    for (let k = 0; k < 4; k++) {
      tracks.push(mk(`a${a}_${k}`, {
        artists: [`Artist ${a}`],
        artistIds: [`spotify:artist:a${a}`],
        bpm: 100 + a * 8 + k * 2,
        energy: 0.3 + k * 0.2,
        cam: { n: (a + k) % 12 + 1, l: "A" }
      }));
    }
  }
  const spaced = Sort.smartShuffle(tracks, { mode: "artist", seed: 42 });
  expect(spaced.length).toBe(tracks.length);
  expect([...spaced].sort((x, y) => x - y)).toEqual(tracks.map((_, i) => i));
  let b2b = 0;
  for (let i = 1; i < spaced.length; i++) {
    if (tracks[spaced[i - 1]].artistIds[0] === tracks[spaced[i]].artistIds[0]) b2b++;
  }
  expect(b2b).toBe(0);
  const flow = Sort.smartShuffle(tracks, { mode: "vibe_flow", Core, seed: 42 });
  expect(flow.length).toBe(tracks.length);
  expect([...flow].sort((x, y) => x - y)).toEqual(tracks.map((_, i) => i));
});
test("dedupe supports prefer_album, keep_single_album, one_per_artist, and interactive swaps", () => {
  const rows = [
    mk("u1", { title: "Starboy", artists: ["The Weeknd"], artistIds: ["spotify:artist:wk"], albumName: "Starboy (Single)", albumType: "single", playcount: 9e8, year: 2016 }),
    mk("u2", { title: "Starboy - Remastered", artists: ["The Weeknd"], artistIds: ["spotify:artist:wk"], albumName: "Starboy", albumType: "album", playcount: 1e8, year: 2016 }),
    mk("u3", { title: "Blinding Lights", artists: ["The Weeknd"], artistIds: ["spotify:artist:wk"], albumName: "After Hours", albumType: "album", playcount: 4e9, year: 2020 }),
    mk("u4", { title: "One More Time", artists: ["Daft Punk"], artistIds: ["spotify:artist:dp"], albumName: "Discovery", albumType: "album", playcount: 8e8, year: 2001 })
  ];
  const prefAlbum = Dedupe.analyze(rows, { mode: "prefer_album", priority: "playcount" });
  expect(prefAlbum.groups.length).toBe(1);
  expect(prefAlbum.groups[0].entries[0].track.uid).toBe("u2");
  expect(prefAlbum.remove.map((t) => t.uid)).toEqual(["u1"]);
  prefAlbum.groups[0].keepIndex = 1;
  const swapped = Dedupe.applySwaps(rows, prefAlbum.groups);
  expect(swapped.remove.map((t) => t.uid)).toEqual(["u2"]);
  expect(swapped.keep.map((t) => t.uid)).toEqual(["u1", "u3", "u4"]);
  const keepSA = Dedupe.analyze(rows, { mode: "keep_single_album" });
  expect(keepSA.remove.length).toBe(0);
  const oneArtist = Dedupe.analyze(rows, { mode: "one_per_artist", priority: "playcount" });
  expect(oneArtist.keep.map((t) => t.uid)).toEqual(["u3", "u4"]);
  expect(oneArtist.remove.map((t) => t.uid)).toEqual(["u1", "u2"]);
});

test("artist shuffle separates a crowded artist and preserves every occurrence", () => {
  for (const n of [11, 101, 1001]) {
    const tracks = Array.from({ length: n }, (_, i) => ({ artists: [i % 2 ? "guest" + i : "main"] }));
    const order = Sort.smartShuffle(tracks, { seed: 42 });
    expect(new Set(order).size).toBe(n);
    expect(order.filter((idx, i) => i && tracks[idx].artists[0] === tracks[order[i - 1]].artists[0])).toHaveLength(0);
  }
});
test("artist and date sorts chronologically within artist and likes preserve missing status", () => {
  const rows = [mk("a", { artists: ["Z"], isLiked: false }), mk("b", { artists: ["A"], year: 2020, isLiked: true }), mk("c", { artists: ["A"], year: 1990 })];
  expect(Sort.sortOrder(rows, { metric: "artistDate" }).order).toEqual([2, 1, 0]);
  expect(Sort.sortOrder(rows, { metric: "liked" }).order).toEqual([1, 0, 2]);
});
