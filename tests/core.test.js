import { test, expect } from "bun:test";
const C = require("../src/core.js");
const k = C.parseCamelot;
function rng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = s + 1831565813 >>> 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function shuffle(arr, seed = 7) {
  const r = rng(seed);
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
test("Camelot wheel mapping, directional harmony, and null-key triangle inequality", () => {
  expect(C.camStr(C.camelot(0, 1))).toBe("8B");
  expect(C.camStr(C.camelot(9, 0))).toBe("8A");
  expect(C.camStr(C.camelot(6, 0))).toBe("11A");
  expect(C.camelot(-1, 1)).toBeNull();
  expect(C.camelot(12, 0)).toBeNull();
  expect(C.parseCamelot({ value: "12A" })).toEqual({ n: 12, l: "A" });
  expect(C.parseCamelot({ camelotKey: " 7b " })).toEqual({ n: 7, l: "B" });
  expect(C.parseCamelot("13A")).toBeNull();
  expect(C.keyCost(k("8A"), k("8A"))).toBe(0);
  expect(C.keyCost(k("8A"), k("8B"))).toBe(0.1);
  expect(C.keyCost(k("12A"), k("1A"))).toBe(0.1);
  expect(C.offWheel(k("8A"), k("2B"))).toBe(true);
  expect(C.keyCost(k("8A"), k("9A"), { energyDelta: 0.12 })).toBeLessThan(
    C.keyCost(k("8A"), k("7A"), { energyDelta: 0.12 })
  );
  expect(C.keyCost(k("8A"), k("7A"), { energyDelta: -0.12 })).toBeLessThan(
    C.keyCost(k("8A"), k("9A"), { energyDelta: -0.12 })
  );
  const direct = C.keyCost(k("8A"), k("2B"));
  const viaNull = C.keyCost(k("8A"), null) + C.keyCost(null, k("2B"));
  expect(viaNull).toBeGreaterThanOrEqual(direct);
});
test("tempo physics: octave folding, relative percentage scaling, Ishizaki asymmetry, Reggaeton clamp, and null barrier", () => {
  expect(C.bpmDiffPct(70, 140).pct).toBeCloseTo(0, 6);
  expect(C.bpmDiffPct(87, 174).pct).toBeCloseTo(0, 6);
  expect(C.bpmDiffPct(120, 132).pct).toBeCloseTo(C.bpmDiffPct(132, 120).pct, 10);
  expect(C.bpmCost({ bpm: 75 }, { bpm: 80 })).toBeGreaterThan(C.bpmCost({ bpm: 170 }, { bpm: 175 }) * 3);
  expect(C.bpmCost({ bpm: 120 }, { bpm: 114 })).toBeGreaterThan(C.bpmCost({ bpm: 120 }, { bpm: 126 }));
  const reg = { bpm: 188, energy: 0.78, danceability: 0.84, acousticness: 0.12, instrumentalness: 0, speechiness: 0.12, valence: 0.76 };
  expect(C.effectiveBpm(reg)).toBe(94);
  expect(C.tempoLane(reg)).toBe(0);
  expect(C.bpmCost({ bpm: 120, timeSignature: 3 }, { bpm: 120, timeSignature: 4 })).toBeGreaterThanOrEqual(2.5);
  expect(C.bpmCost({ bpm: 80, timeSignature: 3 }, { bpm: null }) + C.bpmCost({ bpm: null }, { bpm: 160, timeSignature: 4 })).toBeGreaterThanOrEqual(C.bpmCost({ bpm: 80, timeSignature: 3 }, { bpm: 160, timeSignature: 4 }));
});
test("fluidityScore calibration: seamless set hits 97-100, chaotic set <50, and v1 audio-features load never causes a 99->79 cliff", () => {
  const keys = ["8A", "8A", "9A", "9B", "8B", "8A", "7A", "7B", "8B", "9B", "9A", "8A"];
  const seamlessFull = Array.from({ length: 24 }, (_, i) => ({
    uri: `spotify:track:s${i}`,
    title: `Seamless ${i}`,
    artists: [`Artist ${i}`],
    bpm: 122 + i % 2,
    cam: k(keys[i % keys.length]),
    energy: 0.68 + i % 3 * 0.04,
    danceability: 0.76 + i % 3 * 0.03,
    valence: 0.52 + i % 3 * 0.06,
    acousticness: 0.08 + i % 2 * 0.04,
    instrumentalness: 0.02,
    speechiness: 0.08,
    loudness: -5.5,
    liveness: 0.1,
    durationMs: 21e4,
    year: 2021 + i % 4
  }));
  const seamlessBpmKeyOnly = seamlessFull.map(({ uri, title, artists, bpm, cam }) => ({ uri, title, artists, bpm, cam }));
  const repFull = C.check(seamlessFull, seamlessFull.map((_, i) => i));
  const repOnly = C.check(seamlessBpmKeyOnly, seamlessBpmKeyOnly.map((_, i) => i));
  expect(repFull.fluidityScore).toBeGreaterThanOrEqual(97);
  expect(repOnly.fluidityScore).toBeGreaterThanOrEqual(97);
  expect(Math.abs(repOnly.fluidityScore - repFull.fluidityScore)).toBeLessThanOrEqual(3);
  const chaotic = Array.from({ length: 24 }, (_, i) => ({
    uri: `spotify:track:c${i}`,
    title: `Chaos ${i}`,
    artists: [`Artist ${i}`],
    bpm: i % 2 === 0 ? 82 : 138,
    cam: k(i % 2 === 0 ? "8A" : "2B"),
    energy: i % 2 === 0 ? 0.25 : 0.92,
    danceability: i % 2 === 0 ? 0.4 : 0.85,
    valence: i % 2 === 0 ? 0.8 : 0.15,
    acousticness: i % 2 === 0 ? 0.88 : 0.01,
    instrumentalness: 0.05,
    speechiness: 0.06,
    loudness: i % 2 === 0 ? -13 : -4,
    durationMs: 18e4,
    year: i % 2 === 0 ? 1974 : 2025
  }));
  const repChaos = C.check(chaotic, chaotic.map((_, i) => i));
  expect(repChaos.fluidityScore).toBeLessThan(50);
  expect(repChaos.badBpmJumps).toBeGreaterThan(15);
  expect(repChaos.off).toBeGreaterThan(15);
});
test("optimizer recovers near-optimal harmonic & BPM chain from shuffled playlist (n=36 and n=160)", async () => {
  for (const n of [36, 160]) {
    const orderedChain = Array.from({ length: n }, (_, i) => {
      const camNum = Math.floor(i / Math.max(2, Math.floor(n / 12))) % 12 + 1;
      return {
        uri: `spotify:track:chain_${n}_${i}`,
        title: `Chain ${i}`,
        artists: [`DJ ${i % 24}`],
        bpm: 118 + Math.round(i / n * 14),

        cam: k(`${camNum}A`),
        energy: 0.45 + i / n * 0.45,
        danceability: 0.8,
        valence: 0.5,
        acousticness: 0.04,
        instrumentalness: 0.45,
        speechiness: 0.05,
        loudness: -6,
        durationMs: 3e5,
        year: 2023
      };
    });
    const shuffled = shuffle(orderedChain, n);
    const dna = C.analyzePlaylist(shuffled);
    const before = C.check(shuffled, shuffled.map((_, i) => i), { dna });
    const order = await C.order(shuffled, { yieldEvery: 0, dna, preset: "auto" });
    const after = C.check(shuffled, order, { dna });
    expect(after.complete).toBe(true);
    expect(after.fluidityScore).toBeGreaterThanOrEqual(95);
    expect(after.fluidityScore).toBeGreaterThan(before.fluidityScore + 15);
    expect(after.badBpmJumps).toBeLessThanOrEqual(2);
    expect(after.off).toBeLessThanOrEqual(2);
    expect(after.artistPingPongs).toBe(0);
    const reordered = order.map((idx) => shuffled[idx]);
    const recheck = C.check(reordered, reordered.map((_, i) => i), { dna: C.analyzePlaylist(reordered) });
    expect(recheck.fluidityScore).toBe(after.fluidityScore);
  }
});
test("baseTitle normalizes sequel/version/remix/feat variants without false collisions", () => {
  expect(C.baseTitle({ title: "Rover" })).toBe(C.baseTitle({ title: "Rover 2.0 (feat. 21 Savage)" }));
  expect(C.baseTitle({ title: "Midnight City" })).toBe(C.baseTitle({ title: "Midnight City - Slowed + Reverb" }));
  expect(C.baseTitle({ title: "Dreams" })).toBe(C.baseTitle({ title: "Dreams Pt. 2 (VIP Remix)" }));
  expect(C.baseTitle({ title: "Blinding Lights" })).toBe(C.baseTitle({ title: "Blinding Lights (Acoustic)" }));
  expect(C.baseTitle({ title: "Starboy" })).not.toBe(C.baseTitle({ title: "Starlight" }));
  expect(C.baseTitle({ title: "One" })).not.toBe(C.baseTitle({ title: "One More Time" }));
});
test("clubbing-style 95-track playlist with BPM outliers & groupByVibe avoids opening cliffs and scores >=90", async () => {
  const r = rng(101);
  const keys = ["8A", "9A", "10A", "11A", "8B", "9B", "10B", "11B", "7A", "7B"];
  const tracks = [];
  tracks.push(
    { uri: "spotify:track:out1", title: "Latch", artists: ["Disclosure"], bpm: 158, cam: k("4B"), energy: 0.78, danceability: 0.72, valence: 0.55, acousticness: 0.08, instrumentalness: 0, speechiness: 0.08, loudness: -5.5, durationMs: 256e3 },
    { uri: "spotify:track:out2", title: "LADYHOY", artists: ["La Vendicion"], bpm: 164, cam: k("9A"), energy: 0.85, danceability: 0.76, valence: 0.62, acousticness: 0.06, instrumentalness: 0, speechiness: 0.14, loudness: -5, durationMs: 165e3 },
    { uri: "spotify:track:out3", title: "On The Floor - Nightcore", artists: ["neko"], bpm: 156, cam: k("11A"), energy: 0.9, danceability: 0.7, valence: 0.68, acousticness: 0.02, instrumentalness: 0, speechiness: 0.07, loudness: -4.5, durationMs: 238e3 }
  );
  for (let i = 0; i < 92; i++) {
    const isLatin = i < 28;
    tracks.push({
      uri: `spotify:track:club_${i}`,
      title: `Club Track ${i}`,
      artists: [`ClubArtist ${i % 40}`],
      bpm: isLatin ? 93 + Math.floor(r() * 10) : 118 + Math.floor(r() * 12),
      cam: k(keys[Math.floor(r() * keys.length)]),
      energy: 0.62 + r() * 0.28,
      danceability: 0.74 + r() * 0.16,
      valence: isLatin ? 0.65 + r() * 0.25 : 0.45 + r() * 0.35,
      acousticness: 0.04 + r() * 0.12,
      instrumentalness: 0.02,
      speechiness: isLatin ? 0.12 : 0.07,
      loudness: -5.5,
      durationMs: 195e3,
      year: 2016 + i % 10
    });
  }
  const dna = C.analyzePlaylist(tracks);
  const order = await C.order(tracks, { yieldEvery: 0, dna, groupByVibe: true, preset: "auto" });
  const after = C.check(tracks, order, { dna });
  expect(after.complete).toBe(true);
  expect(after.fluidityScore).toBeGreaterThanOrEqual(90);
  expect(after.badBpmJumps).toBeLessThanOrEqual(5);
  expect(after.off).toBeLessThanOrEqual(4);
  expect(after.artistPingPongs).toBeLessThanOrEqual(2);
  for (let i = 1; i <= 3; i++) {
    const { pct } = C.bpmDiffPct(tracks[order[i - 1]].bpm, tracks[order[i]].bpm);
    expect(pct).toBeLessThan(0.15);
  }
});
test("large-scale 800-track Open-Format + groupByVibe: high fluidity, zero twin/artist bloat, and strict Automatic no-regression", async () => {
  const r = rng(2026);
  const keys = ["1A", "2A", "3A", "4A", "5A", "6A", "7A", "8A", "9A", "10A", "11A", "12A", "7B", "8B", "9B", "10B"];
  const tracks = [];
  for (let i = 0; i < 800; i++) {
    const grp = i % 4;
    const bpm = grp === 0 ? 88 + Math.floor(r() * 14) : grp === 1 ? 118 + Math.floor(r() * 12) : grp === 2 ? 136 + Math.floor(r() * 12) : 95 + Math.floor(r() * 10);
    tracks.push({
      uri: `spotify:track:big_${i}`,
      title: i === 20 ? "Rover" : i === 21 ? "Rover 2.0 (feat. 21 Savage)" : `Big Track ${i}`,
      artists: i === 20 ? ["BlocBoy JB"] : i === 21 ? ["BlocBoy JB", "21 Savage"] : [`Act ${i % 120}`],
      bpm: i === 20 || i === 21 ? 140 : bpm,
      cam: i === 20 || i === 21 ? k("7A") : k(keys[Math.floor(r() * keys.length)]),
      energy: 0.45 + r() * 0.45,
      danceability: 0.65 + r() * 0.25,
      valence: 0.25 + r() * 0.6,
      acousticness: 0.04 + r() * 0.2,
      instrumentalness: 0.02,
      speechiness: grp === 0 || grp === 2 ? 0.26 : 0.08,
      loudness: -5.8,
      durationMs: 195e3,
      year: 2015 + i % 11
    });
  }
  const dna = C.analyzePlaylist(tracks);
  const before = C.check(tracks, tracks.map((_, i) => i), { dna });
  const t0 = performance.now();
  const order = await C.order(tracks, { yieldEvery: 0, dna, groupByVibe: true, preset: "auto" });
  const elapsed = performance.now() - t0;
  const after = C.check(tracks, order, { dna });
  expect(after.complete).toBe(true);
  expect(elapsed).toBeLessThan(6e3);
  expect(after.fluidityScore).toBeGreaterThanOrEqual(92);
  expect(after.fluidityScore).toBeGreaterThan(before.fluidityScore + 25);
  expect(after.badBpmJumps).toBeLessThanOrEqual(12);
  expect(after.off).toBeLessThanOrEqual(5);
  expect(after.twins).toBe(0);
  expect(after.artistPingPongs).toBeLessThanOrEqual(4);
  expect(Math.abs(order.indexOf(20) - order.indexOf(21))).toBeGreaterThan(1);
  const alreadyMixed = order.map((idx) => tracks[idx]);
  const dna2 = C.analyzePlaylist(alreadyMixed);
  const before2 = C.check(alreadyMixed, alreadyMixed.map((_, i) => i), { dna: dna2 });
  const order2 = await C.order(alreadyMixed, { yieldEvery: 0, dna: dna2, groupByVibe: true, preset: "auto" });
  const after2 = C.check(alreadyMixed, order2, { dna: dna2 });
  expect(after2.fluidityScore).toBeGreaterThanOrEqual(before2.fluidityScore);
}, 2e4);
test("quarantine, explicit energy arcs, Spotify Mix advisor, and dirty/NaN resilience", async () => {
  const qTracks = Array.from({ length: 14 }, (_, i) => ({
    title: `Song ${i}`,
    artists: [`A${i}`],
    bpm: 124,
    cam: k("8A"),
    energy: 0.6,
    mixable: i !== 4
  }));
  qTracks[2].speechiness = 0.85;
  const qOrder = await C.order(qTracks, { yieldEvery: 0 });
  expect(qOrder.slice(-2)).toEqual([2, 4]);
  const arcTracks = Array.from({ length: 40 }, (_, i) => ({
    title: `E${i}`,
    artists: [`EArt${i}`],
    bpm: 124,
    cam: k("8A"),
    energy: i % 10 / 10
  }));
  const warm = await C.order(arcTracks, { yieldEvery: 0, preset: "warmup" });
  const cool = await C.order(arcTracks, { yieldEvery: 0, preset: "cooldown" });
  const avgE = (ids) => ids.reduce((s, i) => s + arcTracks[i].energy, 0) / ids.length;
  expect(avgE(warm.slice(-8))).toBeGreaterThan(avgE(warm.slice(0, 8)) + 0.25);
  expect(avgE(cool.slice(0, 8))).toBeGreaterThan(avgE(cool.slice(-8)) + 0.25);
  const extA = { title: "A (Extended Mix)", durationMs: 36e4, bpm: 124, cam: k("8A"), energy: 0.72, loudness: -7, danceability: 0.84, acousticness: 0.02, instrumentalness: 0.8, liveness: 0.08, year: 2024 };
  const extB = { title: "B (Club Mix)", durationMs: 365e3, bpm: 125, cam: k("9A"), energy: 0.74, loudness: -7, danceability: 0.84, acousticness: 0.02, instrumentalness: 0.8, liveness: 0.08, year: 2024 };
  const rapA = { title: "Rap A", durationMs: 17e4, bpm: 94, cam: k("8A"), energy: 0.8, danceability: 0.8, speechiness: 0.34, instrumentalness: 0 };
  const rapB = { title: "Rap B", durationMs: 175e3, bpm: 95, cam: k("8A"), energy: 0.8, danceability: 0.8, speechiness: 0.3, instrumentalness: 0 };
  expect(C.suggestSpotifyTransition(extA, extB)).toMatchObject?.({ preset: "Blend", bars: 16, beatmatch: true }) ?? expect(C.suggestSpotifyTransition(extA, extB).preset).toBe("Blend");
  expect(C.suggestSpotifyTransition(extA, extB).bars).toBe(16);
  expect(C.suggestSpotifyTransition(rapA, rapB).preset).toBe("Slam");
  const dirty = {
    title: "Dirty",
    bpm: NaN,
    cam: null,
    durationMs: -1,
    energy: NaN,
    danceability: Infinity,
    valence: -Infinity,
    acousticness: NaN,
    instrumentalness: 2,
    speechiness: -1,
    loudness: NaN,
    liveness: NaN,
    timeSignature: -4,
    year: NaN
  };
  expect(Number.isFinite(C.transitionCost(dirty, extA, NaN))).toBe(true);
  expect(C.check([dirty, extA], [0, 1]).fluidityScore).toBeNull();
});
test("tied energy has equal rank and absent tempo never recommends beatmatching", () => {
  expect(C.energyRank([0.8, 0.2, 0.8, 0.2, 0.5].map((energy) => ({ energy })))).toEqual([0.875, 0.125, 0.875, 0.125, 0.5]);
  expect(C.suggestSpotifyTransition({}, { bpm: 120 })).toMatchObject({ manual: true, beatmatch: false });
  expect(C.check([{}, {}], [0, 1])).toMatchObject({ fluidityScore: null, arcFit: null, coverage: { tempo: 0, key: 0 } });
});
test("Journey keeps a cooldown across the section boundary", async () => {
  for (const n of [450, 451, 600]) {
    const tracks = Array.from({ length: n }, (_, i) => ({
      title: "X" + i,
      artists: ["A" + i],
      bpm: 125,
      cam: { n: 8, l: "A" },
      energy: i * 137 % n / (n - 1),
      acousticness: 0.05,
      danceability: 0.9,
      instrumentalness: 0.9,
      valence: 0.9
    }));
    const order = await C.order(tracks, { preset: "journey", groupByVibe: true });
    expect(new Set(order).size).toBe(n);
    expect(order.slice(-10).reduce((s, i) => s + tracks[i].energy, 0) / 10).toBeLessThan(0.4);
    const report = C.check(tracks, order, { preset: "journey" });
    expect(report.arcFit).toBeGreaterThan(80);
    expect(report.badBpmJumps).toBe(0);
  }
}, 2e4);
test("Auto also checks the original order on short sets", async () => {
  const tracks = [115, 120, 125, 130].map((bpm, i) => ({ bpm, energy: [0.1, 0.8, 0.4, 0][i], cam: k("8A"), artists: ["A" + i] }));
  const auto = await C.order(tracks);
  expect(C.check(tracks, auto).fluidityScore).toBeGreaterThanOrEqual(C.check(tracks, [0, 1, 2, 3]).fluidityScore);
});
test("large Peak and Chill sets keep both ends near their respective target", async () => {
  const n = 600;
  const tracks = Array.from({ length: n }, (_, i) => ({
    title: "X" + i,
    artists: ["A" + i],
    bpm: 125,
    cam: k("8A"),
    energy: i * 137 % n / (n - 1),
    acousticness: 0.05,
    danceability: 0.9,
    instrumentalness: 0.9,
    valence: 0.9
  }));
  for (const preset of ["peak", "chill"]) {
    const o = await C.order(tracks, { preset, groupByVibe: true });
    for (const x of [0, 1]) {
      const end = x ? o.slice(-10) : o.slice(0, 10);
      const mean = end.reduce((s, i) => s + tracks[i].energy, 0) / 10;
      expect(Math.abs(mean - C.target(x, n, preset))).toBeLessThan(0.2);
    }
  }
});
