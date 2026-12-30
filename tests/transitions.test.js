import { test, expect } from "bun:test";
const T = require("../src/transitions.js");
const C = require("../src/core.js");
const track = (uid) => ({ uid, type: "track", uri: "spotify:track:" + uid, duration: { milliseconds: 18e4 } });
const a = track("one"), b = track("two");
const overlap = {
  trackAUri: a.uri,
  trackBUri: b.uri,
  startAMs: 164e3,
  startBMs: 0,
  durationMs: 16e3,
  durationBars: 8,
  speedB: 1,
  isBeatmatched: true
};
const current = { overlap, preset: { id: 1 } };
const lines = T.intervals({ syncType: "LINE_SYNCED", lines: [
  { startTimeMs: "0", endTimeMs: "10000", words: "intro" },
  { startTimeMs: "165000", endTimeMs: "172000", words: "outro" }
] }, 18e4);
const suggestion = T.plan(a, b, current, [], lines, lines);
const row = { index: 0, a, b, current, transition: suggestion.transition };
test("unknown lyric timing never counts as silence", () => {
  expect(T.intervals({ syncType: "UNSYNCED", lines: [] }, 18e4)).toBeNull();
  expect(T.intervals({ syncType: "LINE_SYNCED", lines: [{ startTimeMs: null, words: "hey" }] }, 18e4)).toBeNull();
  expect(T.plan(a, b, current, [], null, lines)).toBeNull();
  expect(T.clashMs(overlap, lines, null)).toBeNull();
  expect(T.clashMs({ ...overlap, speedB: 2 }, [[164e3, 18e4]], [[0, 1e4]])).toBe(5e3);
});
test("bar search removes the simulated clash without negative entry or clipping the ending", () => {
  expect(suggestion.initial).toBe(7500);
  expect(suggestion.conflict).toBe(0);
  expect(suggestion.transition.overlap).toMatchObject({ durationMs: 4e3, durationBars: 2, startAMs: 176e3, startBMs: 0 });
  expect(T.plan(a, b, suggestion.transition, [], lines, lines)).toBeNull();
});
test("free timing can also avoid simultaneous vocals", () => {
  const free = { ...current, overlap: { ...overlap, isBeatmatched: false, durationBars: 0 } };
  expect(T.plan(a, b, free, [], lines, lines).conflict).toBe(0);
  for (const invalid of [{ startBMs: -1 }, { startAMs: 165e3 }, { speedB: 0 }, { startBMs: 17e4 }, { trackARowId: "other" }])
    expect(T.recipe(current, a, b, { ...overlap, ...invalid })).toBeNull();
});
test("the final pair of 302 tracks is repaired even in a pinned energy section", async () => {
  const tracks = Array.from({ length: 302 }, (_, i) => ({
    bpm: 120,
    cam: C.parseCamelot("8A"),
    durationMs: 18e4,
    cueFadeIn: 1,
    cueFadeOut: 179,
    energy: 0.7,
    vocalActivity: i >= 300 ? 1 : 0,
    artistIds: [String(i)],
    title: "song" + String.fromCharCode(19968 + i)
  }));
  const order = tracks.map((_, i) => i);
  const out = await C.repairVocalRuns(tracks, order, void 0, 48);
  expect(C.vocalClashCost(tracks[300], tracks[301])).toBeGreaterThan(1.8);
  expect(out.slice(0, -48)).toEqual(order.slice(0, -48));
  expect([...out].sort((x, y) => x - y)).toEqual(order);
  expect(out.slice(1).every((id, i) => C.vocalClashCost(tracks[out[i]], tracks[id]) === 0)).toBe(true);
});
function setup() {
  const state = { writes: 0, items: [a, b] };
  const api = {
    invalidateTransitionCache() {
    },
    getCustomTransitionForTrackPair: async () => state.saved,
    setTransitionForTrack: async (_, uid, t) => {
      state.writes++;
      state.uid = uid;
      state.saved = t;
    }
  };
  return { api, state, save: (rows = [row]) => T.save(api, "playlist", rows, async () => state.items) };
}
test("saves by occurrence, checks custom readback and preserves previous edits", async () => {
  const { save, state } = setup();
  expect(await save()).toBe(1);
  expect(state.uid).toBe(a.uid);
  await expect(save()).rejects.toThrow("custom transition appeared");
  expect(state.writes).toBe(1);
});
test("stale row and conflicting adjacent edits stop before writing", async () => {
  const { save, state } = setup();
  state.items = [{ ...a, uid: "duplicate" }, b];
  await expect(save()).rejects.toThrow("Track pair changed");
  await expect(save([row, { index: 1, transition: { overlap: { startAMs: 3e3 } } }])).rejects.toThrow("Adjacent");
  expect(state.writes).toBe(0);
});
test("ambiguous write, changed order or incorrect confirmation never triggers another write", async () => {
  for (const mode of ["error", "order", "wrong"]) {
    const { api, state, save } = setup();
    const write = api.setTransitionForTrack;
    api.setTransitionForTrack = async (...args) => {
      await write(...args);
      if (mode === "error") throw Error("timeout");
      if (mode === "order") state.items = [b, a];
      if (mode === "wrong") state.saved = current;
    };
    await expect(save()).rejects.toThrow("0 verified");
    expect(state.writes).toBe(1);
  }
});
test("recommendStyle and presetsFor match DJ transition rules within available Spotify styles", () => {
  const styles = [{ id: 1, name: "Fade" }, { id: 2, name: "EQ swap" }, { id: 3, name: "Bass swap" }, { id: 5, name: "Bass swap + filter out" }, { id: 6, name: "Bass swap + echo" }, { id: 8, name: "Filter out" }, { id: 11, name: "Cut" }];
  expect(T.recommendStyle(a, b, { ...overlap, durationBars: 8, durationMs: 16e3 }, 0, styles).id).toBe(3);
  expect(T.recommendStyle(a, b, { ...overlap, durationBars: 4, durationMs: 8e3 }, 0, styles).id).toBe(2);
  expect(T.recommendStyle(a, b, { ...overlap, durationBars: 8, durationMs: 16e3 }, 500, styles).id).toBe(5);
  expect(T.recommendStyle(a, b, { ...overlap, isBeatmatched: false, durationBars: 0, durationMs: 4e3 }, 0, styles).id).toBe(8);
  expect(T.recommendStyle(a, b, { ...overlap, durationBars: 0, durationMs: 1e3 }, 0, styles).id).toBe(11);
  const presets = T.presetsFor({ a, b, base: current }, { max: 2e4, styles });
  expect(presets.length).toBe(4);
  expect(presets[0].label).toBe("8-bar Bass Swap");
  expect(presets[0].transition.preset.id).toBe(3);
  expect(presets[0].transition.overlap.durationBars).toBe(8);
  expect(presets[1].transition.overlap.durationBars).toBe(4);
});
test("plan shortens key clashes, heavy tempo stretches, and odd bar counts even without lyrics", () => {
  const styles = [{ id: 1, name: "Fade" }, { id: 2, name: "EQ swap" }, { id: 3, name: "Bass swap" }, { id: 5, name: "Bass swap + filter out" }, { id: 6, name: "Bass swap + echo" }, { id: 8, name: "Filter out" }, { id: 11, name: "Cut" }];
  const keyA = { ...a, bpm: 124, cam: { n: 8, l: "A" } };
  const keyClashB = { ...b, bpm: 124, cam: { n: 2, l: "A" } };
  const clashPlan = T.plan(keyA, keyClashB, current, [], null, null, { styles });
  expect(clashPlan).not.toBeNull();
  expect(clashPlan.transition.overlap.durationBars).toBe(2);
  expect(clashPlan.transition.preset.id).toBe(6);
  const energyB = { ...b, bpm: 124, cam: { n: 10, l: "A" } };
  const energyPlan = T.plan(keyA, energyB, current, [], null, null, { styles });
  expect(energyPlan).not.toBeNull();
  expect(energyPlan.transition.overlap.durationBars).toBe(4);
  expect(energyPlan.transition.preset.id).toBe(5);
  const fastB = { ...b, bpm: 138, cam: { n: 8, l: "A" } };
  const stretchCur = { overlap: { ...overlap, speedB: 124 / 138 }, preset: { id: 1 } };
  const stretchPlan = T.plan(keyA, fastB, stretchCur, [], null, null, { styles });
  expect(stretchPlan).not.toBeNull();
  expect(stretchPlan.transition.overlap.durationBars).toBe(2);
  expect(stretchPlan.transition.preset.id).toBe(8);
  const inKeyB = { ...b, bpm: 125, cam: { n: 9, l: "A" } };
  const oddCur = { overlap: { ...overlap, durationBars: 7, durationMs: 14e3, startAMs: 166e3 }, preset: { id: 1 } };
  const oddPlan = T.plan(keyA, inKeyB, oddCur, [], null, null, { styles });
  expect(oddPlan).not.toBeNull();
  expect(oddPlan.transition.overlap.durationBars).toBe(4);
  expect(T.plan(keyA, inKeyB, current, [], null, null, { styles })).toBeNull();
});
test("plan rescues mid-song transitions, caps short vocal tracks, and never cuts mid-song to dodge vocals", () => {
  const styles = [{ id: 1, name: "Fade" }, { id: 2, name: "EQ swap" }, { id: 3, name: "Bass swap" }, { id: 5, name: "Bass swap + filter out" }, { id: 6, name: "Bass swap + echo" }, { id: 8, name: "Filter out" }, { id: 11, name: "Cut" }];
  const shortA = { uid: "s1", type: "track", uri: "spotify:track:s1", duration: { milliseconds: 84e3 }, bpm: 85, cam: { n: 4, l: "A" }, instrumentalness: 0.01 };
  const shortB = { uid: "s2", type: "track", uri: "spotify:track:s2", duration: { milliseconds: 88e3 }, bpm: 85, cam: { n: 4, l: "B" }, instrumentalness: 0.01 };
  const midSongCur = {
    overlap: {
      trackAUri: shortA.uri,
      trackBUri: shortB.uri,
      startAMs: 36e3,
      startBMs: 32e3,
      durationMs: 16e3,
      durationBars: 8,
      speedB: 1,
      isBeatmatched: true
    },
    preset: { id: 1 }
  };
  expect(T.needsAttention(shortA, shortB, midSongCur.overlap, null, null)).toBe(true);
  const rescued = T.plan(shortA, shortB, midSongCur, [], null, null, { styles });
  expect(rescued).not.toBeNull();
  expect(rescued.transition.overlap.durationBars).toBe(2);
  expect(rescued.transition.overlap.startAMs).toBeGreaterThanOrEqual(76e3);
  expect(rescued.transition.overlap.startBMs).toBeLessThanOrEqual(14e3);
  expect(rescued.transition.preset.id).toBe(6);
  const fullVocalA = T.intervals({ syncType: "LINE_SYNCED", lines: [
    { startTimeMs: "5000", endTimeMs: "80000", words: "continuous vocals" }
  ] }, 84e3);
  const fullVocalB = T.intervals({ syncType: "LINE_SYNCED", lines: [
    { startTimeMs: "0", endTimeMs: "80000", words: "immediate vocals" }
  ] }, 88e3);
  const shortOutroCur = {
    overlap: {
      trackAUri: shortA.uri,
      trackBUri: shortB.uri,
      startAMs: 68e3,
      startBMs: 0,
      durationMs: 16e3,
      durationBars: 8,
      speedB: 1,
      isBeatmatched: true
    },
    preset: { id: 1 }
  };
  const guarded = T.plan(shortA, shortB, shortOutroCur, [], fullVocalA, fullVocalB, { styles });
  expect(guarded).not.toBeNull();
  expect(guarded.transition.overlap.startAMs).toBeGreaterThanOrEqual(60480);
  expect(guarded.transition.overlap.startBMs).toBeLessThanOrEqual(14080);
  expect(guarded.transition.overlap.durationBars).toBe(2);
  const lateBCur = {
    overlap: {
      trackAUri: a.uri,
      trackBUri: b.uri,
      startAMs: 172e3,
      startBMs: 15e3,
      durationMs: 8e3,
      durationBars: 4,
      speedB: 1,
      isBeatmatched: true
    },
    preset: { id: 1 }
  };
  expect(T.needsAttention(a, b, lateBCur.overlap, null, null)).toBe(true);
  const fixedB = T.plan(a, b, lateBCur, [], null, null, { styles });
  expect(fixedB).not.toBeNull();
  expect(fixedB.transition.overlap.startBMs).toBeLessThanOrEqual(4e3);
});
test("fast save runs non-adjacent workers, skips hung calls at timeout, and retries 429 once", async () => {
  const items = Array.from({ length: 5 }, (_, i) => track("t" + i));
  const makeRow = (i) => {
    const x = items[i], y = items[i + 1];
    const o = { trackAUri: x.uri, trackBUri: y.uri, startAMs: 176e3, startBMs: 0, durationMs: 4e3, durationBars: 2, speedB: 1, isBeatmatched: true };
    const cur = { overlap: o, preset: { id: 1 } };
    return { index: i, a: x, b: y, current: cur, transition: T.recipe(cur, x, y, o) };
  };
  const batch = [0, 1, 2, 3].map(makeRow);
  const calls = new Map();
  const api = {
    invalidateTransitionCache() {
    },
    setTransitionForTrack: async (_, uid) => {
      const n = (calls.get(uid) || 0) + 1;
      calls.set(uid, n);
      if (uid === "t1") return new Promise(() => {});
      if (uid === "t2" && n === 1) throw Object.assign(Error("rate limited"), { status: 429 });
    }
  };
  const updates = [];
  const saved = await T.save(api, "playlist", batch, async () => items, (n, total, info) => updates.push({ n, total, ...info }), {
    fast: true,
    concurrency: 4,
    timeoutMs: 60,
    retryDelayMs: 20
  });
  expect(saved).toBe(3);
  expect(calls.get("t1")).toBe(1);
  expect(calls.get("t2")).toBe(2);
  expect(updates.at(-1)).toEqual({ n: 4, total: 4, saved: 3, skipped: 1 });
});
