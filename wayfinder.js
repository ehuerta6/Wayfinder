// Wayfinder v1.2.0 for Spicetify — https://github.com/ehuerta6/Wayfinder
// Discover music from songs, artists and playlists, filter tracks, build harmonic mixes and tune transitions in Spotify with Spicetify.
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // src/core.js
  var require_core = __commonJS({
    "src/core.js"(exports, module) {
      function buildWayfinderCore() {
        const num = (x) => typeof x === "number" && Number.isFinite(x);
        const clip = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
        const ramp = (x, lo, hi) => clip((x - lo) / (hi - lo), 0, 1);
        const sigmoid = (z) => 1 / (1 + Math.exp(-z));
        function camelot(key, mode) {
          if (!Number.isInteger(key) || key < 0 || key > 11 || mode !== 0 && mode !== 1) return null;
          const root = mode === 1 ? key : (key + 3) % 12;
          return { n: (7 * root % 12 + 7) % 12 + 1, l: mode === 1 ? "B" : "A" };
        }
        const parseCamelot = (s) => {
          const raw = typeof s === "string" ? s : s && typeof s === "object" ? s.value ?? s.camelotKey ?? s.key ?? "" : "";
          const m = /^(\d{1,2})([AB])$/.exec(String(raw).trim().toUpperCase());
          return m && +m[1] >= 1 && +m[1] <= 12 ? { n: +m[1], l: m[2] } : null;
        };
        const camStr = (c) => c ? `${c.n}${c.l}` : "?";
        function keyCost(a, b, ctx) {
          if (!a && !b) return 1.6;
          if (!a || !b) return 1.15;
          const dn = (b.n - a.n + 12) % 12;
          const sameLetter = a.l === b.l;
          const eDelta = num(ctx?.energyDelta) ? ctx.energyDelta : 0;
          let base;
          if (dn === 0 && sameLetter) {
            base = 0;
          } else if (dn === 0 && !sameLetter) {
            base = 0.1;
          } else if (dn === 1 && sameLetter) {
            base = eDelta > 0.03 ? 0.07 : eDelta < -0.03 ? 0.14 : 0.1;
          } else if (dn === 11 && sameLetter) {
            base = eDelta < -0.03 ? 0.07 : eDelta > 0.03 ? 0.14 : 0.1;
          } else if (a.l === "A" && b.l === "B" && dn === 1 || a.l === "B" && b.l === "A" && dn === 11) {
            base = 0.28;
          } else if (dn === 2 && sameLetter) {
            base = eDelta >= 0 ? 0.35 : 0.75;
          } else if (a.l === "A" && b.l === "B" && dn === 3 || a.l === "B" && b.l === "A" && dn === 9) {
            base = 0.46;
          } else if ((dn === 1 || dn === 11) && !sameLetter) {
            base = 0.65;
          } else if (dn === 10 && sameLetter) {
            base = 0.7;
          } else if (dn === 7 && sameLetter) {
            base = eDelta > 0.05 ? 0.56 : 1.25;
          } else {
            base = 2.2;
          }
          if (!ctx) return base;
          let scale = 1;
          const spA = num(ctx.a?.speechiness) ? clip(ctx.a.speechiness, 0, 1) : 0;
          const spB = num(ctx.b?.speechiness) ? clip(ctx.b.speechiness, 0, 1) : 0;
          const sp = Math.max(spA, spB);
          if (sp > 0.25) {
            scale *= 0.72 + 0.28 * (1 - sp);
          }
          const instA = num(ctx.a?.instrumentalness) ? clip(ctx.a.instrumentalness, 0, 1) : null;
          const instB = num(ctx.b?.instrumentalness) ? clip(ctx.b.instrumentalness, 0, 1) : null;
          if (base >= 0.45 && instA != null && instB != null && instA < 0.25 && instB < 0.25) {
            scale *= 1.18;
          }
          if (ctx.a?.keySource && ctx.b?.keySource && ctx.a.keySource !== ctx.b.keySource) {
            scale *= 0.75;
          }
          return base * scale;
        }
        const offWheel = (a, b) => !!a && !!b && keyCost(a, b) >= 2;
        function classifyStructure(t) {
          const title = (t.title || "").toLowerCase();
          if (/\((?:mixed|continuous\s+mix)\)|\bmixed\b\s*$/.test(title)) {
            return "mixed_comp";
          }
          if (/\b(?:extended|club\s*mix|dub\s*mix|original\s*mix|vip\s*mix|instrumental)\b|\b12["”'](?=\s|$|\))/.test(title)) {
            return "extended";
          }
          if (/\b(radio\s*edit|single\s*version|short\s*edit|sped\s*up|tiktok)\b/.test(title)) {
            return "radio";
          }
          const mins = num(t.durationMs) && t.durationMs > 0 ? t.durationMs / 6e4 : null;
          if (mins != null) {
            if (mins >= 4.75 && validBpm(t.bpm) && t.bpm >= 112 && t.bpm <= 150) return "likely_extended";
            if (mins <= 3.15) return "likely_radio";
          }
          return "standard";
        }
        function heuristicRunway(t) {
          const kind = classifyStructure(t);
          const durS = num(t.durationMs) && t.durationMs > 0 ? t.durationMs / 1e3 : 225;
          const durScore = sigmoid((durS - 190) / 40);
          const inst = num(t.instrumentalness) ? clip(t.instrumentalness, 0, 1) : 0.15;
          const sp = num(t.speechiness) ? clip(t.speechiness, 0, 1) : 0.06;
          let base = 0.66 * durScore + 0.24 * inst + 0.1 * (1 - sp);
          if (kind === "extended") base = Math.max(base, 0.85);
          else if (kind === "likely_extended") base = Math.max(base, 0.72);
          else if (kind === "mixed_comp") base = Math.min(base, 0.2);
          else if (kind === "radio") base = Math.min(base, 0.22);
          else if (kind === "likely_radio") base = Math.min(base, 0.42);
          return clip(base, 0.05, 1);
        }
        function introRunway(t) {
          if (num(t.cueFadeIn) && t.cueFadeIn >= 0) return clip(t.cueFadeIn / 16, 0.05, 1);
          return heuristicRunway(t);
        }
        function outroRunway(t) {
          if (num(t.cueFadeOut) && t.cueFadeOut >= 0 && num(t.durationMs) && t.durationMs > 0) {
            const tail = Math.max(0, t.durationMs / 1e3 - t.cueFadeOut);
            return clip(tail / 16, 0.05, 1);
          }
          return heuristicRunway(t);
        }
        function runwayPrior(t) {
          const hasIn = num(t.cueFadeIn) && t.cueFadeIn >= 0;
          const hasOut = num(t.cueFadeOut) && t.cueFadeOut >= 0 && num(t.durationMs) && t.durationMs > 0;
          if (hasIn || hasOut) {
            const iR = introRunway(t), oR = outroRunway(t);
            return clip(0.65 * Math.min(iR, oR) + 0.35 * Math.max(iR, oR), 0.05, 1);
          }
          return heuristicRunway(t);
        }
        function gridStability(t) {
          if (!num(t.danceability) && !num(t.acousticness) && !num(t.liveness)) return 0.7;
          const dance = num(t.danceability) ? clip(t.danceability, 0, 1) : 0.6;
          const ac = num(t.acousticness) ? clip(t.acousticness, 0, 1) : 0.15;
          const live = num(t.liveness) ? clip(t.liveness, 0, 1) : 0.12;
          const modern = num(t.year) && t.year > 1900 ? t.year >= 1992 ? 1 : t.year >= 1982 ? 0.65 : 0.25 : 0.8;
          return clip(0.48 * dance + 0.27 * (1 - ac) + 0.15 * (1 - live) + 0.1 * modern, 0.05, 1);
        }
        function effectiveBpm(t) {
          if (!validBpm(t.bpm)) return null;
          if (t.bpm >= 176 && t.bpm <= 204) {
            const dance = num(t.danceability) ? clip(t.danceability, 0, 1) : 0;
            const val = num(t.valence) ? clip(t.valence, 0, 1) : 0;
            const ac = num(t.acousticness) ? clip(t.acousticness, 0, 1) : 0.2;
            const inst = num(t.instrumentalness) ? clip(t.instrumentalness, 0, 1) : 0.2;
            const sp = num(t.speechiness) ? clip(t.speechiness, 0, 1) : 0.1;
            if (dance >= 0.7 && val >= 0.5 && ac < 0.35 && inst < 0.12 && sp < 0.26) {
              return t.bpm * 0.5;
            }
          }
          return t.bpm;
        }
        function tempoLane(t) {
          const bpm = effectiveBpm(t);
          if (bpm == null) return -1;
          if (bpm < 112) return 0;
          if (bpm <= 136) return 1;
          return 2;
        }
        function grooveFamily(t) {
          const bpm = effectiveBpm(t);
          const ac = num(t.acousticness) ? clip(t.acousticness, 0, 1) : 0.15;
          const dance = num(t.danceability) ? clip(t.danceability, 0, 1) : 0.6;
          const sp = num(t.speechiness) ? clip(t.speechiness, 0, 1) : 0.06;
          const inst = num(t.instrumentalness) ? clip(t.instrumentalness, 0, 1) : 0.1;
          const energy = num(t.energy) ? clip(t.energy, 0, 1) : 0.6;
          const q = gridStability(t);
          if (energy < 0.3 && dance < 0.42 || inst > 0.65 && dance < 0.35) return "beatless";
          if (ac > 0.55 || q < 0.46) return "live_organic";
          if (bpm && bpm >= 152 && (inst >= 0.15 || energy >= 0.8)) return "bass_fast";
          if (bpm && bpm < 114 && (sp >= 0.12 || dance >= 0.66)) return "urban_rhythmic";
          if (bpm && bpm >= 114 && bpm <= 152 && ac < 0.25 && dance >= 0.55) {
            if (sp >= 0.18 && inst < 0.1) return "urban_rhythmic";
            return inst >= 0.25 || classifyStructure(t) === "extended" ? "club_quantized" : "pop_club";
          }
          return "pop_club";
        }
        function rhythmCost(a, b) {
          const fa = grooveFamily(a), fb = grooveFamily(b);
          const qa = gridStability(a), qb = gridStability(b);
          let familyPenalty = 0;
          if (fa !== fb) {
            if (fa === "beatless" || fb === "beatless") {
              familyPenalty = 0.15;
            } else if (fa === "club_quantized" && fb === "pop_club" || fa === "pop_club" && fb === "club_quantized") {
              familyPenalty = 0.18;
            } else if (fa === "urban_rhythmic" && fb === "bass_fast" || fa === "bass_fast" && fb === "urban_rhythmic") {
              familyPenalty = 0.45;
            } else if (fa === "urban_rhythmic" && fb === "pop_club" || fa === "pop_club" && fb === "urban_rhythmic") {
              const spA = num(a.speechiness) ? clip(a.speechiness, 0, 1) : 0.08;
              const spB = num(b.speechiness) ? clip(b.speechiness, 0, 1) : 0.08;
              const spDiff = Math.abs(spA - spB);
              const eA = effectiveBpm(a), eB = effectiveBpm(b);
              const bpmGap = eA != null && eB != null ? Math.abs(eA - eB) : 0;
              familyPenalty = 0.12 + 0.43 * Math.max(ramp(spDiff, 0.08, 0.16), ramp(bpmGap, 6, 14));
            } else if (fa === "live_organic" || fb === "live_organic") {
              familyPenalty = 1.45;
            } else {
              familyPenalty = 0.85;
            }
          }
          let driftPenalty = 0;
          if (fa !== "beatless" && fb !== "beatless") {
            const minQ = Math.min(qa, qb);
            const maxQ = Math.max(qa, qb);
            const gap = maxQ - minQ;
            const mismatch = ramp(maxQ, 0.66, 0.78) * ramp(0.58 - minQ, 0, 0.12) * ramp(gap, 0.18, 0.28);
            driftPenalty = 1.15 * gap * mismatch;
          }
          return familyPenalty + driftPenalty;
        }
        const validBpm = (x) => num(x) && x > 0;
        function bpmDiffPct(a, b) {
          if (!validBpm(a) || !validBpm(b)) return { pct: null, mult: 1 };
          let bestPct = Infinity;
          let bestMult = 1;
          for (const mult of [1, 2, 0.5]) {
            const bm = b * mult;
            const pct = Math.abs(bm - a) / Math.sqrt(a * bm);
            if (pct < bestPct) {
              bestPct = pct;
              bestMult = mult;
            }
          }
          return { pct: bestPct, mult: bestMult };
        }
        function foldBpm(bpm) {
          if (!validBpm(bpm)) return null;
          let x = bpm;
          while (x < 70) x *= 2;
          while (x >= 140) x /= 2;
          return x;
        }
        function bpmCost(a, b) {
          let meter = 0;
          if (num(a.timeSignature) && a.timeSignature > 0 && num(b.timeSignature) && b.timeSignature > 0 && a.timeSignature !== b.timeSignature) {
            meter = 2.5;
          }
          if (!validBpm(a.bpm) || !validBpm(b.bpm)) return 6.3 + meter;
          const { pct, mult } = bpmDiffPct(a.bpm, b.bpm);
          const fa = grooveFamily(a), fb = grooveFamily(b);
          const minQ = Math.min(gridStability(a), gridStability(b));
          let halfPenalty = 0;
          if (mult !== 1) {
            const compatHalf = fa === fb || fa === "urban_rhythmic" && fb === "bass_fast" || fa === "bass_fast" && fb === "urban_rhythmic" || fa === "club_quantized" && fb === "bass_fast" || fa === "bass_fast" && fb === "club_quantized" || (fa === "pop_club" && fb === "bass_fast" || fa === "bass_fast" && fb === "pop_club") && minQ >= 0.6 || (fa === "urban_rhythmic" && fb === "pop_club" || fa === "pop_club" && fb === "urban_rhythmic") && minQ >= 0.55;
            halfPenalty = compatHalf ? 0.25 + 2.15 * ramp(pct, 3e-3, 0.025) : 3.6;
          }
          const signed = mult === 1 ? Math.log(b.bpm / a.bpm) : 0;
          const deadband = minQ < 0.48 ? 7e-3 : 0.015;
          let curve;
          if (pct <= deadband) {
            curve = 0.05 * (pct / deadband);
          } else if (pct <= 0.04) {
            const u = (pct - deadband) / (0.04 - deadband);
            curve = 0.05 + 0.16 * u + 0.35 * u * u;
          } else if (pct <= 0.06) {
            const u = (pct - 0.04) / 0.02;
            curve = 0.56 + 0.72 * (0.4 * u + 0.6 * u * u);
          } else if (pct <= 0.1) {
            const u = (pct - 0.06) / 0.04;
            curve = 1.28 + 2.57 * (0.35 * u + 0.65 * u * u);
          } else {
            curve = Math.min(6, 3.85 + 16 * (pct - 0.1));
          }
          const dragPenalty = signed < -6e-3 ? Math.min(0.45, (0.08 + curve * 0.28) * ramp(-signed, 6e-3, 0.05)) : 0;
          if (fa === "beatless" || fb === "beatless") {
            return 0.25 * curve + meter;
          }
          return curve + halfPenalty + dragPenalty + meter;
        }
        function boundaryVocal(t, side) {
          let raw;
          if (num(t.vocalActivity)) {
            raw = clip(t.vocalActivity, 0, 1);
          } else if (!num(t.instrumentalness) && !(num(t.speechiness) && t.speechiness >= 0.15)) {
            return null;
          } else {
            const sp = num(t.speechiness) ? clip(t.speechiness, 0, 1) : 0.05;
            const inst = num(t.instrumentalness) ? clip(t.instrumentalness, 0, 1) : 0.1;
            raw = clip(Math.pow(1 - inst, 0.7) * (0.78 + 0.22 * Math.min(1, 2.5 * sp)), 0, 1);
          }
          const rw = side === "outro" ? outroRunway(t) : side === "intro" ? introRunway(t) : runwayPrior(t);
          const boundaryScale = 1 - 0.85 * ramp(rw, 0.26, 0.92);
          return clip(raw * boundaryScale, 0, 1);
        }
        function vocalClashCost(a, b, kCost = 0) {
          const va = boundaryVocal(a, "outro"), vb = boundaryVocal(b, "intro");
          if (va == null || vb == null) return 0;
          const pA = ramp(va, 0.28, 0.76);
          const pB = ramp(vb, 0.28, 0.76);
          if (pA <= 0 || pB <= 0) return 0;
          const safeK = num(kCost) && kCost > 0 ? kCost : 0;
          const keyMult = 1 + 0.8 * Math.min(1, safeK / 2.2);
          return 3 * (pA * pB) * keyMult;
        }
        function phrasingCost(a, b) {
          const hasDurA = num(a.durationMs) && a.durationMs > 0;
          const hasDurB = num(b.durationMs) && b.durationMs > 0;
          const hasStructA = hasDurA || classifyStructure(a) !== "standard";
          const hasStructB = num(b.cueFadeIn) && b.cueFadeIn >= 0 || hasDurB || classifyStructure(b) !== "standard";
          if (!hasStructA || !hasStructB) return 0;
          const oA = outroRunway(a), iB = introRunway(b);
          const deficitA = ramp(0.48 - oA, 0, 0.43);
          const deficitB = ramp(0.48 - iB, 0, 0.43);
          let cost = 1.35 * deficitA * deficitB;
          if (hasDurA && num(a.cueFadeOut) && a.cueFadeOut >= 0 && num(b.cueFadeIn) && b.cueFadeIn >= 0) {
            const tailA = Math.max(0, a.durationMs / 1e3 - a.cueFadeOut);
            const inB = b.cueFadeIn;
            const minRun = Math.min(tailA, inB);
            if (validBpm(a.bpm) && validBpm(b.bpm)) {
              const room = Math.min(estimatedBars(a, tailA), estimatedBars(b, inB));
              cost += 0.35 * ramp(4 - room, 0, 4);
            }
            if (tailA < 5 && inB < 5) {
              cost += 0.45 * ramp(5 - tailA, 0, 4) * ramp(5 - inB, 0, 4);
            } else if (minRun < 3.5 && Math.abs(tailA - inB) > 10) {
              cost += 0.28 * ramp(Math.abs(tailA - inB), 10, 20);
            }
          }
          return cost;
        }
        function boundaryDensity(t, side) {
          let sum = 0, w = 0;
          if (num(t.loudness)) {
            sum += 0.42 * clip((t.loudness + 14) / 10, 0, 1);
            w += 0.42;
          }
          if (num(t.energy)) {
            sum += 0.33 * clip(t.energy, 0, 1);
            w += 0.33;
          }
          if (num(t.instrumentalness)) {
            sum += 0.25 * (1 - clip(t.instrumentalness, 0, 1));
            w += 0.25;
          }
          if (w === 0) return null;
          const raw = sum / w;
          const rw = side === "outro" ? outroRunway(t) : side === "intro" ? introRunway(t) : runwayPrior(t);
          const boundaryScale = 1 - 0.45 * Math.max(0, rw - 0.4) / 0.6;
          return clip(raw * boundaryScale, 0, 1);
        }
        function densityMudCost(a, b) {
          const da = boundaryDensity(a, "outro"), db = boundaryDensity(b, "intro");
          if (da == null || db == null) return 0;
          const joint = da + db;
          const excess = Math.max(0, joint - 1.28);
          const contrastRelief = 0.18 * Math.abs(da - db);
          return Math.max(0, 4 * excess * excess - contrastRelief);
        }
        function vibeCost(a, b) {
          let cost = 0;
          if (num(a.acousticness) && num(b.acousticness)) {
            cost += 1.2 * Math.abs(a.acousticness - b.acousticness);
          } else if (num(a.acousticness) !== num(b.acousticness)) {
            cost += 0.12;
          }
          if (num(a.danceability) && num(b.danceability)) {
            cost += 1 * Math.abs(a.danceability - b.danceability);
          } else if (num(a.danceability) !== num(b.danceability)) {
            cost += 0.12;
          }
          if (num(a.valence) && num(b.valence)) {
            cost += 0.85 * Math.abs(a.valence - b.valence);
          } else if (num(a.valence) !== num(b.valence)) {
            cost += 0.1;
          }
          if (num(a.instrumentalness) && num(b.instrumentalness)) {
            cost += 0.25 * Math.abs(a.instrumentalness - b.instrumentalness);
          }
          if (num(a.liveness) && num(b.liveness)) {
            cost += 0.5 * Math.abs(a.liveness - b.liveness);
          }
          if (num(a.loudness) && num(b.loudness)) {
            const dl = Math.abs(a.loudness - b.loudness);
            if (dl > 2.8) cost += 0.2 * (dl - 2.8);
          }
          if (num(a.year) && a.year > 1900 && num(b.year) && b.year > 1900) {
            cost += 0.25 * Math.min(1, Math.abs(a.year - b.year) / 25);
          }
          return cost;
        }
        const PROFILE_WEIGHTS = {
          club_blend: { bpm: 2.35, key: 2.05, vocal: 0.4, phrase: 0.3, mud: 0.35, rhythm: 0.6, vibe: 0.32 },
          groove_cut: { bpm: 2.4, key: 1.75, vocal: 0.48, phrase: 0.35, mud: 0.38, rhythm: 0.55, vibe: 0.35 },
          chill_acoustic: { bpm: 1.75, key: 1.8, vocal: 0.35, phrase: 0.25, mud: 0.3, rhythm: 0.55, vibe: 0.6 },
          open_format: { bpm: 2.45, key: 1.85, vocal: 0.42, phrase: 0.3, mud: 0.32, rhythm: 0.55, vibe: 0.38 },
          pop_vocal: { bpm: 2.3, key: 1.95, vocal: 0.48, phrase: 0.35, mud: 0.35, rhythm: 0.55, vibe: 0.35 },
          balanced: { bpm: 2.35, key: 1.9, vocal: 0.42, phrase: 0.3, mud: 0.35, rhythm: 0.55, vibe: 0.38 }
        };
        function vibeClusterCost(va, vb) {
          if (!va?.probs || !vb?.probs) return 0;
          let l1 = 0;
          let maxA = 0, maxB = 0;
          for (let c = 0; c < va.probs.length; c++) {
            const pa = va.probs[c], pb = vb.probs[c];
            l1 += Math.abs(pa - pb);
            if (pa > maxA) maxA = pa;
            if (pb > maxB) maxB = pb;
          }
          const tv = 0.5 * l1;
          const switchStep = va.top !== vb.top && maxA >= 0.42 && maxB >= 0.42 ? 0.25 : 0;
          return tv + switchStep;
        }
        function transitionCost(a, b, eDelta = 0, w = PROFILE_WEIGHTS.balanced) {
          const safeDelta = num(eDelta) ? eDelta : 0;
          const cBpm = bpmCost(a, b);
          const cKey = keyCost(a.cam, b.cam, { a, b, energyDelta: safeDelta });
          const cVibe = vibeCost(a, b);
          const cRhythm = rhythmCost(a, b);
          const knownKeyCost = a.cam && b.cam ? cKey : 0;
          const cVocal = vocalClashCost(a, b, knownKeyCost);
          const cPhrase = phrasingCost(a, b);
          const cMud = densityMudCost(a, b);
          const cStep = Math.abs(safeDelta) > 0.14 ? 1.8 * (Math.abs(safeDelta) - 0.14) : 0;
          const wPhrase = w.phrase ?? 1;
          let cFlow = 0;
          if (validBpm(a.bpm) && validBpm(b.bpm)) {
            const { pct, mult } = bpmDiffPct(a.bpm, b.bpm);
            if (mult === 1) {
              const signed = Math.log(b.bpm / a.bpm);
              if (signed > 0.035 && safeDelta < -0.12) {
                cFlow += 1.1 * ramp(signed, 0.035, 0.09) * ramp(-safeDelta, 0.12, 0.3);
              }
              if (w === PROFILE_WEIGHTS.open_format && pct > 0.06) {
                const la = tempoLane(a), lb = tempoLane(b);
                if (la >= 0 && lb >= 0 && la !== lb) cFlow += 0.22;
              }
            }
          }
          return w.bpm * cBpm + w.key * cKey + w.vocal * cVocal + wPhrase * cPhrase + w.mud * cMud + w.rhythm * cRhythm + w.vibe * cVibe + cStep + cFlow;
        }
        function dancefloorEnergy(t) {
          let sum = 0, w = 0;
          if (num(t.energy)) {
            sum += 0.45 * clip(t.energy, 0, 1);
            w += 0.45;
          }
          if (num(t.danceability)) {
            sum += 0.25 * clip(t.danceability, 0, 1);
            w += 0.25;
          }
          if (num(t.loudness)) {
            sum += 0.15 * clip((t.loudness + 16) / 14, 0, 1);
            w += 0.15;
          }
          if (validBpm(t.bpm) && w > 0) {
            const fb = foldBpm(t.bpm);
            sum += 0.15 * clip((fb - 70) / 70, 0, 1);
            w += 0.15;
          }
          return w > 0 ? sum / w : null;
        }
        function energyRank(tracks) {
          const scored = tracks.map((t, i) => [dancefloorEnergy(t), i]);
          const valid = scored.filter(([v]) => v != null).sort((p, q) => p[0] - q[0]);
          const r = new Array(tracks.length).fill(null);
          for (let lo = 0; lo < valid.length; ) {
            let hi = lo + 1;
            while (hi < valid.length && valid[hi][0] === valid[lo][0]) hi++;
            const rank = valid.length > 1 ? (lo + hi - 1) / (2 * (valid.length - 1)) : 0.5;
            for (let k = lo; k < hi; k++) r[valid[k][1]] = rank;
            lo = hi;
          }
          return r;
        }
        const ARC_PRESETS = ["auto", "journey", "warmup", "peak", "cooldown", "chill"];
        function target(x, n = 40, preset = "auto") {
          const u = clip(x, 0, 1);
          const mode = preset === "auto" ? n <= 12 ? "short" : n > 60 ? "periodic" : "journey" : preset;
          if (mode === "chill") return 0.5 + 0.05 * Math.sin(u * 2 * Math.PI);
          if (mode === "warmup") return clip(0.15 + 0.72 * u + 0.06 * Math.sin(u * 4 * Math.PI), 0.05, 0.95);
          if (mode === "cooldown") return clip(0.85 - 0.65 * u + 0.05 * Math.sin(u * 3 * Math.PI), 0.1, 0.95);
          if (mode === "peak") return clip(0.65 + 0.25 * Math.sin(u * Math.PI) + 0.06 * Math.sin(u * 4 * Math.PI), 0.4, 0.98);
          if (mode === "short") {
            const peak = Math.exp(-Math.pow((u - 0.72) / 0.34, 2));
            return clip(0.2 + 0.72 * peak, 0.15, 0.95);
          }
          if (mode === "periodic") {
            const cycles = Math.max(2, Math.round(n / 32));
            const phase = u * cycles % 1;
            const wave = 0.5 - 0.5 * Math.cos(phase * 2 * Math.PI);
            const envelope = 0.85 + 0.15 * Math.sin(u * Math.PI);
            return clip(0.22 + 0.68 * wave * envelope, 0.15, 0.95);
          }
          const w1 = 0.42 * Math.exp(-Math.pow((u - 0.26) / 0.16, 2));
          const w2 = 0.76 * Math.exp(-Math.pow((u - 0.76) / 0.18, 2));
          return clip(0.18 + w1 + w2, 0.15, 0.96);
        }
        function baseTitle(t) {
          let s = (t.title || "").toLowerCase();
          s = s.replace(/\s*[(\[].*$/, "").replace(/\s+[-–—]\s+.*$/, "");
          s = s.replace(/\s+(?:feat\.?|ft\.?|featuring|with)\s+.*$/, "");
          s = s.replace(/\s+(?:v?\d+\.\d+|(?:pt\.?|part)\s*(?:\d+|[ivx]+)|remix|vip|edit|rework|bootleg|dub|mix|version|nightcore|slowed|sped\s*up|acoustic|live|instrumental|unplugged|remaster(?:ed)?)\b.*$/, "");
          return s.replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
        }
        function trackArtistKeys(t) {
          if (Array.isArray(t.artistIds) && t.artistIds.length) {
            return t.artistIds.map((x) => String(x).toLowerCase());
          }
          return (t.artists || []).filter(Boolean).map((x) => String(x).toLowerCase());
        }
        function hasArtistOverlap(aKeys, bKeys) {
          if (!aKeys.length || !bKeys.length) return false;
          for (let i = 0; i < aKeys.length; i++) {
            for (let j = 0; j < bKeys.length; j++) {
              if (aKeys[i] === bKeys[j]) return true;
            }
          }
          return false;
        }
        function mulberry32(seed) {
          let a = seed >>> 0;
          return () => {
            a = a + 1831565813 >>> 0;
            let t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
          };
        }
        function percentile(arr, p) {
          if (!arr.length) return 0;
          const s = arr.slice().sort((a, b) => a - b);
          const idx = Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))));
          return s[idx];
        }
        function stdDev(vals) {
          if (vals.length < 2) return 0;
          const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
          const v = vals.reduce((a, b) => a + (b - mean) * (b - mean), 0) / vals.length;
          return Math.sqrt(v);
        }
        function clusterPockets(tracks, rnd, opts = {}) {
          const n = tracks.length;
          const groupByVibe = !!opts.groupByVibe;
          if (n < (groupByVibe ? 9 : 16)) return [tracks.map((_, i) => i)];
          if (groupByVibe && n >= 40) {
            const vibes = opts.trackVibes || tracks.map(classifyTrackVibe);
            const weights = opts.weights || PROFILE_WEIGHTS.balanced;
            const byTop = /* @__PURE__ */ new Map();
            const unclassified = [];
            for (let i = 0; i < n; i++) {
              const v = vibes[i];
              if (!v) {
                unclassified.push(i);
                continue;
              }
              if (!byTop.has(v.top)) byTop.set(v.top, []);
              byTop.get(v.top).push(i);
            }
            const minChapter = Math.max(10, Math.min(18, Math.round(n * 0.12)));
            const major = [...byTop.entries()].filter(([, arr]) => arr.length >= minChapter);
            if (major.length >= 2) {
              const minor = [...byTop.entries()].filter(([, arr]) => arr.length < minChapter).flatMap(([, arr]) => arr).concat(unclassified);
              const centroids = major.map(([, arr]) => {
                const avg = new Float64Array(VIBE_ARCHETYPES.length);
                const bpms2 = [];
                for (const idx of arr) {
                  const p = vibes[idx].probs;
                  for (let c = 0; c < avg.length; c++) avg[c] += p[c] / arr.length;
                  const fb = effectiveBpm(tracks[idx]);
                  if (fb != null) bpms2.push(fb);
                }
                return { top: vibes[arr[0]].top, probs: avg, medBpm: bpms2.length ? percentile(bpms2, 0.5) : 110 };
              });
              const chapters = major.map(([, arr]) => arr.slice());
              for (const idx of minor) {
                const fb = effectiveBpm(tracks[idx]);
                let bestC = 0, bestD = Infinity;
                for (let c = 0; c < centroids.length; c++) {
                  const bpmD = fb != null ? Math.abs(Math.log2(fb / centroids[c].medBpm)) * 3.2 : 0;
                  const vibeD = vibes[idx] ? vibeClusterCost(vibes[idx], centroids[c]) : Math.abs((dancefloorEnergy(tracks[idx]) ?? 0.5) - 0.5);
                  const d = bpmD + 0.85 * vibeD;
                  if (d < bestD) {
                    bestD = d;
                    bestC = c;
                  }
                }
                chapters[bestC].push(idx);
              }
              const chapterE = chapters.map((arr) => percentile(arr.map((i) => dancefloorEnergy(tracks[i]) ?? 0.5), 0.5));
              let startC = 0;
              for (let c = 1; c < chapters.length; c++) if (chapterE[c] < chapterE[startC]) startC = c;
              const bridgeCost = (arrA, arrB) => {
                const stepA = Math.max(1, Math.floor(arrA.length / 10));
                const stepB = Math.max(1, Math.floor(arrB.length / 10));
                let best = Infinity;
                for (let ia = 0; ia < arrA.length; ia += stepA) {
                  const ta = tracks[arrA[ia]], ea = dancefloorEnergy(ta);
                  for (let ib = 0; ib < arrB.length; ib += stepB) {
                    const tb = tracks[arrB[ib]], eb = dancefloorEnergy(tb);
                    const c = transitionCost(ta, tb, ea != null && eb != null ? eb - ea : 0, weights);
                    if (c < best) best = c;
                  }
                }
                return best;
              };
              const used = new Uint8Array(chapters.length);
              const ordered = [chapters[startC]];
              used[startC] = 1;
              let prevC = startC;
              while (ordered.length < chapters.length) {
                let nextC = -1, bestD = Infinity;
                for (let c = 0; c < chapters.length; c++) {
                  if (used[c]) continue;
                  const d = bridgeCost(chapters[prevC], chapters[c]) + 0.45 * vibeClusterCost(centroids[prevC], centroids[c]) + 0.3 * Math.abs(chapterE[c] - chapterE[prevC]);
                  if (d < bestD) {
                    bestD = d;
                    nextC = c;
                  }
                }
                used[nextC] = 1;
                ordered.push(chapters[nextC]);
                prevC = nextC;
              }
              return ordered;
            }
          }
          const bpms = tracks.map((t) => t.bpm).filter((x) => x != null && x > 0);
          if (bpms.length < 8) return [tracks.map((_, i) => i)];
          const p25 = percentile(bpms, 0.25);
          const p75 = percentile(bpms, 0.75);
          const bpmIqrPct = p25 > 0 ? (p75 - p25) / p25 : 0;
          const acs = tracks.map((t) => t.acousticness).filter((x) => x != null);
          const acSpread = acs.length >= 8 ? stdDev(acs) : 0;
          if (bpmIqrPct < 0.14 && acSpread < 0.26) {
            return [tracks.map((_, i) => i)];
          }
          const k = Math.max(2, Math.min(5, Math.floor(n / 12)));
          const medBpm = percentile(bpms, 0.5) || 120;
          const feats = tracks.map((t) => {
            const bpm = t.bpm && t.bpm > 0 ? t.bpm : medBpm;
            return [
              Math.log2(bpm / 100) * 1.9,
              gridStability(t) * 1.5,
              (t.acousticness ?? 0.2) * 1.4,
              (t.speechiness ?? 0.06) * 1.3,
              (t.danceability ?? 0.6) * 1,
              (t.valence ?? 0.5) * 1.1,
              (t.energy ?? 0.6) * 1,
              (t.instrumentalness ?? 0.1) * 0.9
            ];
          });
          const dist2 = (u, v) => {
            let s = 0;
            for (let d = 0; d < u.length; d++) {
              const df = u[d] - v[d];
              s += df * df;
            }
            return s;
          };
          const centers = [feats[Math.floor(rnd() * n)].slice()];
          while (centers.length < k) {
            const d2 = feats.map((f) => Math.min(...centers.map((c) => dist2(f, c))));
            const total = d2.reduce((a, b) => a + b, 0);
            if (total <= 1e-9) break;
            let r = rnd() * total;
            let chosen = n - 1;
            for (let i = 0; i < n; i++) {
              r -= d2[i];
              if (r <= 0) {
                chosen = i;
                break;
              }
            }
            centers.push(feats[chosen].slice());
          }
          const assign = new Int32Array(n);
          const dim = feats[0].length;
          for (let iter = 0; iter < 12; iter++) {
            let changed = false;
            for (let i = 0; i < n; i++) {
              let best = 0, bestD = Infinity;
              for (let c = 0; c < centers.length; c++) {
                const d = dist2(feats[i], centers[c]);
                if (d < bestD) {
                  bestD = d;
                  best = c;
                }
              }
              if (assign[i] !== best) {
                assign[i] = best;
                changed = true;
              }
            }
            if (!changed) break;
            const sums = centers.map(() => new Array(dim).fill(0));
            const counts = new Int32Array(centers.length);
            for (let i = 0; i < n; i++) {
              const c = assign[i];
              counts[c]++;
              for (let d = 0; d < dim; d++) sums[c][d] += feats[i][d];
            }
            for (let c = 0; c < centers.length; c++) {
              if (counts[c] > 0) {
                for (let d = 0; d < dim; d++) centers[c][d] = sums[c][d] / counts[c];
              }
            }
          }
          const buckets = Array.from({ length: centers.length }, () => []);
          for (let i = 0; i < n; i++) buckets[assign[i]].push(i);
          const kept = buckets.filter((b) => b.length >= 3);
          if (kept.length <= 1) return [tracks.map((_, i) => i)];
          const small = buckets.filter((b) => b.length > 0 && b.length < 3).flat();
          for (const idx of small) {
            let best = 0, bestD = Infinity;
            for (let b = 0; b < kept.length; b++) {
              const d = dist2(feats[idx], feats[kept[b][0]]);
              if (d < bestD) {
                bestD = d;
                best = b;
              }
            }
            kept[best].push(idx);
          }
          kept.sort((a, b) => {
            const ea = percentile(a.map((i) => dancefloorEnergy(tracks[i]) ?? 0.5), 0.5);
            const eb = percentile(b.map((i) => dancefloorEnergy(tracks[i]) ?? 0.5), 0.5);
            return ea - eb;
          });
          return kept;
        }
        function ham2(indices, W, n, startNode = null) {
          if (indices.length <= 2) return indices.slice();
          const unvisited = new Set(indices);
          let head;
          if (startNode != null && unvisited.has(startNode)) {
            head = startNode;
          } else {
            let best = indices[0], bestW = Infinity;
            for (const u of indices) {
              let minOut = Infinity;
              for (const v of indices) {
                if (u !== v && W[u * n + v] < minOut) minOut = W[u * n + v];
              }
              if (minOut < bestW) {
                bestW = minOut;
                best = u;
              }
            }
            head = best;
          }
          unvisited.delete(head);
          const path = [head];
          while (unvisited.size > 0) {
            const left = path[0];
            const right = path[path.length - 1];
            let bestNode = -1, bestCost = Infinity, atLeft = false;
            for (const u of unvisited) {
              const cRight = W[right * n + u];
              if (cRight < bestCost) {
                bestCost = cRight;
                bestNode = u;
                atLeft = false;
              }
              if (startNode == null) {
                const cLeft = W[u * n + left];
                if (cLeft < bestCost) {
                  bestCost = cLeft;
                  bestNode = u;
                  atLeft = true;
                }
              }
            }
            unvisited.delete(bestNode);
            if (atLeft) path.unshift(bestNode);
            else path.push(bestNode);
          }
          return path;
        }
        const VIBE_ARCHETYPES = [
          { id: "house", label: "House", oct: false, mu: { bpm: 123, energy: 0.82, danceability: 0.77, acousticness: 0.04, instrumentalness: 0.35, speechiness: 0.05, valence: 0.52, durMin: 4.5 }, sd: { bpm: 6, energy: 0.1, danceability: 0.09, acousticness: 0.08, instrumentalness: 0.32, speechiness: 0.05, valence: 0.18, durMin: 1.5 } },
          { id: "techno", label: "Techno", oct: false, mu: { bpm: 134, energy: 0.87, danceability: 0.66, acousticness: 0.02, instrumentalness: 0.72, speechiness: 0.05, valence: 0.22, durMin: 5.8 }, sd: { bpm: 9, energy: 0.09, danceability: 0.11, acousticness: 0.06, instrumentalness: 0.24, speechiness: 0.05, valence: 0.14, durMin: 1.6 } },
          { id: "dnb", label: "DnB / Hard", oct: true, mu: { bpm: 168, energy: 0.92, danceability: 0.55, acousticness: 0.02, instrumentalness: 0.45, speechiness: 0.08, valence: 0.32, durMin: 4.3 }, sd: { bpm: 12, energy: 0.08, danceability: 0.11, acousticness: 0.06, instrumentalness: 0.32, speechiness: 0.07, valence: 0.18, durMin: 1.2 } },
          { id: "latin", label: "Latin / Afro", oct: true, mu: { bpm: 98, energy: 0.77, danceability: 0.81, acousticness: 0.16, instrumentalness: 0.01, speechiness: 0.12, valence: 0.74, durMin: 3.3 }, sd: { bpm: 10, energy: 0.11, danceability: 0.09, acousticness: 0.15, instrumentalness: 0.06, speechiness: 0.08, valence: 0.15, durMin: 0.8 } },
          { id: "hiphop", label: "Hip-Hop", oct: true, mu: { bpm: 93, energy: 0.65, danceability: 0.79, acousticness: 0.12, instrumentalness: 0.01, speechiness: 0.28, valence: 0.46, durMin: 3.2 }, sd: { bpm: 14, energy: 0.14, danceability: 0.1, acousticness: 0.14, instrumentalness: 0.06, speechiness: 0.12, valence: 0.18, durMin: 0.9 } },
          { id: "pop", label: "Pop", oct: false, mu: { bpm: 115, energy: 0.71, danceability: 0.69, acousticness: 0.18, instrumentalness: 0.01, speechiness: 0.06, valence: 0.62, durMin: 3.3 }, sd: { bpm: 14, energy: 0.12, danceability: 0.1, acousticness: 0.16, instrumentalness: 0.06, speechiness: 0.05, valence: 0.17, durMin: 0.8 } },
          { id: "rnb", label: "R&B / Soul", oct: false, mu: { bpm: 88, energy: 0.53, danceability: 0.68, acousticness: 0.34, instrumentalness: 0.02, speechiness: 0.09, valence: 0.45, durMin: 4 }, sd: { bpm: 16, energy: 0.13, danceability: 0.11, acousticness: 0.2, instrumentalness: 0.08, speechiness: 0.07, valence: 0.17, durMin: 1 } },
          { id: "rock", label: "Indie / Rock", oct: false, mu: { bpm: 125, energy: 0.8, danceability: 0.46, acousticness: 0.12, instrumentalness: 0.1, speechiness: 0.06, valence: 0.45, durMin: 3.9 }, sd: { bpm: 22, energy: 0.15, danceability: 0.11, acousticness: 0.16, instrumentalness: 0.18, speechiness: 0.05, valence: 0.2, durMin: 1.1 } },
          { id: "chill", label: "Lo-Fi / Chill", oct: false, mu: { bpm: 80, energy: 0.27, danceability: 0.48, acousticness: 0.65, instrumentalness: 0.72, speechiness: 0.04, valence: 0.26, durMin: 3 }, sd: { bpm: 16, energy: 0.16, danceability: 0.2, acousticness: 0.26, instrumentalness: 0.24, speechiness: 0.04, valence: 0.18, durMin: 1.2 } },
          { id: "acoustic", label: "Acoustic", oct: false, mu: { bpm: 102, energy: 0.34, danceability: 0.51, acousticness: 0.82, instrumentalness: 0.25, speechiness: 0.04, valence: 0.48, durMin: 3.8 }, sd: { bpm: 22, energy: 0.17, danceability: 0.14, acousticness: 0.16, instrumentalness: 0.32, speechiness: 0.04, valence: 0.22, durMin: 1.2 } }
        ];
        const VIBE_FEAT_WEIGHTS = {
          speechiness: 1.35,
          danceability: 1.25,
          bpm: 1.2,
          acousticness: 1.2,
          energy: 1.15,
          instrumentalness: 1.1,
          valence: 0.75,
          durMin: 0.45
        };
        const PROFILE_LABELS = {
          club_blend: "Club Blend",
          groove_cut: "Groove Cut",
          chill_acoustic: "Chill / Acoustic",
          open_format: "Open-Format",
          pop_vocal: "Pop / Vocal",
          balanced: "Balanced"
        };
        function filterVibeScores(f) {
          if (!Number.isFinite(f.energy) || !Number.isFinite(f.valence)) return null;
          const getMatch = (val, ideal, weight) => Math.max(0, 1 - Math.abs(val - ideal)) * weight;
          const nE = f.energy;
          const nD = f.danceability || 0;
          const nA = f.acousticness || 0;
          const nI = f.instrumentalness || 0;
          const nV = f.valence || 0;
          const nS = f.speechiness || 0;
          const tRaw = f.bpm || 120;
          const nT = Math.max(0, Math.min(1, (tRaw - 60) / 120));
          const scores = {
            workout: (getMatch(nE, 0.9, 0.45) + getMatch(nT, 0.8, 0.25) + getMatch(nD, 0.7, 0.2) + getMatch(nA, 0, 0.1)) * (nE > 0.65 && nD > 0.4 && nA < 0.25 ? 1 : 0.1),
            party: (getMatch(nV, 0.8, 0.3) + getMatch(nE, 0.8, 0.3) + getMatch(nD, 0.8, 0.3) + getMatch(nA, 0, 0.1)) * (nE > 0.55 && nD > 0.6 && nA < 0.3 ? 1 : 0.1),
            focus: (getMatch(nI, 0.8, 0.5) + getMatch(nA, 0.7, 0.3) + getMatch(nE, 0.2, 0.2)) * (nE < 0.55 && nS < 0.15 && (nI > 0.3 || nA > 0.8 && nE < 0.25) ? 1 : 0.1),
            chill: (getMatch(nA, 0.7, 0.4) + getMatch(nE, 0.3, 0.3) + getMatch(nV, 0.5, 0.2) + getMatch(nD, 0.4, 0.1)) * (nE < 0.65 && nD < 0.85 && tRaw < 160 ? 1 : 0.1),
            drive: (getMatch(nE, 0.55, 0.3) + getMatch(nD, 0.6, 0.3) + getMatch(nV, 0.4, 0.2) + getMatch(nA, 0.1, 0.2)) * (nE >= 0.3 && nE < 0.8 && nD <= 0.75 && nV <= 0.55 ? 1 : 0.1),
            morning: (getMatch(nA, 0.6, 0.3) + getMatch(nV, 0.7, 0.3) + getMatch(nE, 0.4, 0.3) + getMatch(nD, 0.5, 0.1)) * (nE < 0.65 && nV > 0.45 && nS < 0.15 ? 1 : 0.1),
            gaming: (getMatch(nE, 0.85, 0.35) + getMatch(nI, 0.5, 0.25) + getMatch(nT, 0.7, 0.2) + getMatch(nV, 0.3, 0.2)) * (nE > 0.65 && nA < 0.25 && nV < 0.75 ? 1 : 0.1),
            rainy: (getMatch(nV, 0.2, 0.4) + getMatch(nA, 0.8, 0.3) + getMatch(nE, 0.2, 0.3)) * (nE < 0.55 && nV < 0.55 && nD < 0.65 ? 1 : 0.1),
            pregame: (getMatch(nE, 0.85, 0.35) + getMatch(nV, 0.65, 0.25) + getMatch(nD, 0.7, 0.2) + getMatch(nT, 0.7, 0.15) + getMatch(nA, 0, 0.05)) * (nE > 0.65 && nD > 0.45 && nA < 0.25 ? 1 : 0.1)
          };
          const validScores = {};
          for (const [vibe, score] of Object.entries(scores)) {
            if (score >= 0.4) {
              validScores[vibe] = score;
            }
          }
          return validScores;
        }
        function classifyTrackVibe(t) {
          const x = {
            bpm: validBpm(t.bpm) ? t.bpm : null,
            energy: t.energy ?? null,
            danceability: t.danceability ?? null,
            acousticness: t.acousticness ?? null,
            instrumentalness: t.instrumentalness ?? null,
            speechiness: t.speechiness ?? null,
            valence: t.valence ?? null,
            durMin: t.durationMs ? Math.min(8.6, t.durationMs / 6e4) : null
          };
          let available = 0;
          for (const k in VIBE_FEAT_WEIGHTS) if (x[k] != null) available++;
          if (available < 3) return null;
          const logits = new Float64Array(VIBE_ARCHETYPES.length);
          let maxLogit = -Infinity;
          for (let c = 0; c < VIBE_ARCHETYPES.length; c++) {
            const arch = VIBE_ARCHETYPES[c];
            let d2 = 0, wSum = 0;
            for (const f in VIBE_FEAT_WEIGHTS) {
              if (x[f] == null) continue;
              const w = VIBE_FEAT_WEIGHTS[f];
              let diff;
              if (f === "bpm" && arch.oct) {
                diff = Math.min(Math.abs(x.bpm - arch.mu.bpm), Math.abs(x.bpm * 2 - arch.mu.bpm), Math.abs(x.bpm * 0.5 - arch.mu.bpm));
              } else {
                diff = Math.abs(x[f] - arch.mu[f]);
              }
              const z = diff / arch.sd[f];
              d2 += w * z * z;
              wSum += w;
            }
            let bias = 0;
            if (arch.id === "hiphop" && x.speechiness != null && x.speechiness >= 0.22) bias += 0.65;
            if (arch.id === "latin" && x.bpm != null && x.bpm >= 88 && x.bpm <= 104 && (x.valence ?? 0) >= 0.58 && (x.speechiness ?? 0) < 0.18) bias += 0.65;
            if (arch.id === "house" && x.bpm != null && x.bpm >= 118 && x.bpm <= 129 && (x.acousticness ?? 1) < 0.08 && (x.instrumentalness ?? 0) >= 0.03) bias += 0.4;
            if (arch.id === "techno" && x.bpm != null && x.bpm >= 127 && x.bpm <= 146 && (x.instrumentalness ?? 0) >= 0.45 && (x.valence ?? 1) < 0.38) bias += 0.5;
            if (arch.id === "rock" && (x.danceability ?? 1) < 0.54 && (x.energy ?? 0) >= 0.62 && (x.acousticness ?? 1) < 0.35) bias += 0.45;
            if (arch.id === "chill" && (x.instrumentalness ?? 0) >= 0.5 && (x.energy ?? 1) < 0.45) bias += 0.55;
            if ((arch.id === "house" || arch.id === "techno" || arch.id === "latin") && t.timeSignature && t.timeSignature !== 4) bias -= 1;
            if ((arch.id === "rock" || arch.id === "acoustic") && (t.liveness ?? 0) >= 0.8) bias += 0.35;
            const logit = -0.5 * (d2 / wSum) + bias;
            logits[c] = logit;
            if (logit > maxLogit) maxLogit = logit;
          }
          let sumExp = 0;
          const probs = new Float64Array(VIBE_ARCHETYPES.length);
          for (let c = 0; c < VIBE_ARCHETYPES.length; c++) {
            probs[c] = Math.exp(logits[c] - maxLogit);
            sumExp += probs[c];
          }
          const scores = {};
          let bestIdx = 0;
          for (let c = 0; c < VIBE_ARCHETYPES.length; c++) {
            probs[c] /= sumExp;
            scores[VIBE_ARCHETYPES[c].id] = probs[c];
            if (probs[c] > probs[bestIdx]) bestIdx = c;
          }
          return { top: VIBE_ARCHETYPES[bestIdx].id, label: VIBE_ARCHETYPES[bestIdx].label, scores, probs };
        }
        function analyzePlaylist(tracks) {
          const n = tracks.length;
          const K = VIBE_ARCHETYPES.length;
          const agg = new Float64Array(K);
          let weightTotal = 0, classifiedCount = 0, trackEntropySum = 0;
          const bpms = [], energies = [], valences = [], louds = [], years = [];
          let vocalCnt = 0, vocalMeas = 0, rapCnt = 0, rapMeas = 0;
          let acoustCnt = 0, acoustMeas = 0, driftCnt = 0, driftMeas = 0;
          for (let i = 0; i < n; i++) {
            const t = tracks[i];
            if (validBpm(t.bpm)) bpms.push(t.bpm);
            const e = dancefloorEnergy(t);
            if (e != null) energies.push(e);
            if (t.valence != null) valences.push(t.valence);
            if (t.loudness != null) louds.push(t.loudness);
            if (t.year) years.push(t.year);
            if (t.instrumentalness != null) {
              vocalMeas++;
              if (t.instrumentalness < 0.5) vocalCnt++;
            }
            if (t.speechiness != null) {
              rapMeas++;
              if (t.speechiness >= 0.22) rapCnt++;
            }
            if (t.acousticness != null) {
              acoustMeas++;
              if (t.acousticness >= 0.5) acoustCnt++;
            }
            if (t.danceability != null || t.acousticness != null || t.liveness != null) {
              driftMeas++;
              if (gridStability(t) < 0.5) driftCnt++;
            }
            const v = classifyTrackVibe(t);
            if (v) {
              const w = t.durationMs ? clip(t.durationMs / 21e4, 0.5, 2) : 1;
              weightTotal += w;
              classifiedCount++;
              let h = 0;
              for (let c = 0; c < K; c++) {
                agg[c] += w * v.probs[c];
                if (v.probs[c] > 1e-9) h -= v.probs[c] * Math.log(v.probs[c]);
              }
              trackEntropySum += h;
            }
          }
          const vibeDistribution = [];
          let entropyRaw = 0;
          if (weightTotal > 0) {
            for (let c = 0; c < K; c++) {
              const share = agg[c] / weightTotal;
              if (share > 1e-9) entropyRaw -= share * Math.log(share);
              vibeDistribution.push({ id: VIBE_ARCHETYPES[c].id, label: VIBE_ARCHETYPES[c].label, share });
            }
            vibeDistribution.sort((a, b) => b.share - a.share);
          }
          const entropy = weightTotal > 0 ? entropyRaw / Math.log(K) : 0;
          const effectiveVibes = weightTotal > 0 ? Math.exp(entropyRaw) : 0;
          const openFormatDivergence = classifiedCount > 0 ? Math.max(0, entropyRaw - trackEntropySum / classifiedCount) : 0;
          const medianBpm = bpms.length ? percentile(bpms, 0.5) : null;
          const bpmIqr = bpms.length >= 4 ? percentile(bpms, 0.75) - percentile(bpms, 0.25) : 0;
          const loudnessIqr = louds.length >= 4 ? percentile(louds, 0.75) - percentile(louds, 0.25) : 0;
          const eraIqr = years.length >= 4 ? percentile(years, 0.75) - percentile(years, 0.25) : 0;
          const energyMean = energies.length ? energies.reduce((a, b) => a + b, 0) / energies.length : null;
          const energyStd = stdDev(energies);
          const energyP10 = energies.length >= 4 ? percentile(energies, 0.1) : null;
          const energyP25 = energies.length >= 4 ? percentile(energies, 0.25) : null;
          const energyP90 = energies.length >= 4 ? percentile(energies, 0.9) : null;
          let energySkew = 0;
          if (energies.length >= 6 && energyStd > 1e-4) {
            let m3 = 0;
            for (let i = 0; i < energies.length; i++) m3 += Math.pow((energies[i] - energyMean) / energyStd, 3);
            energySkew = m3 / energies.length;
          }
          const valenceMean = valences.length ? valences.reduce((a, b) => a + b, 0) / valences.length : null;
          let mood = "Balanced";
          if (valenceMean != null && energyMean != null) {
            if (valenceMean >= 0.55 && energyMean >= 0.55) mood = "Euphoric";
            else if (valenceMean < 0.45 && energyMean >= 0.55) mood = "Dark / Tense";
            else if (valenceMean >= 0.55 && energyMean < 0.45) mood = "Chill / Peaceful";
            else if (valenceMean < 0.45 && energyMean < 0.45) mood = "Melancholic";
          }
          const vocalRatio = vocalMeas ? vocalCnt / vocalMeas : null;
          const rapRatio = rapMeas ? rapCnt / rapMeas : null;
          const acousticRatio = acoustMeas ? acoustCnt / acoustMeas : null;
          const liveDriftRatio = driftMeas ? driftCnt / driftMeas : null;
          const topId = vibeDistribution[0]?.id || null;
          let mixProfile = "balanced";
          if (bpmIqr > 14 || eraIqr >= 15 || entropy > 0.65 && openFormatDivergence > 0.16) {
            mixProfile = "open_format";
          } else if (energyMean != null && energyMean < 0.48 || acousticRatio != null && acousticRatio >= 0.45 || liveDriftRatio != null && liveDriftRatio >= 0.35) {
            mixProfile = "chill_acoustic";
          } else if (medianBpm != null && medianBpm >= 116 && medianBpm <= 148 && bpmIqr <= 10 && (acousticRatio == null || acousticRatio < 0.25) && (liveDriftRatio == null || liveDriftRatio < 0.2) && (topId === "house" || topId === "techno" || topId === "dnb" || vocalRatio != null && vocalRatio < 0.72)) {
            mixProfile = "club_blend";
          } else if (rapRatio != null && rapRatio >= 0.28 || topId === "hiphop" || topId === "latin") {
            mixProfile = "groove_cut";
          } else if (vocalRatio != null && vocalRatio >= 0.72 || topId === "pop" || topId === "rnb") {
            mixProfile = "pop_vocal";
          }
          let recommendedPreset = "journey";
          if (energies.length >= 6) {
            if (energyMean >= 0.72 && (energyP25 ?? 0) >= 0.62 && (energyStd < 0.16 || energySkew <= -0.45)) {
              recommendedPreset = "peak";
            } else if (energyMean < 0.48 && energyStd < 0.14 || (acousticRatio ?? 0) >= 0.55 && energyMean < 0.55 || energyStd < 0.06 && energyMean < 0.6) {
              recommendedPreset = "chill";
            } else if (energyMean >= 0.45 && energyMean < 0.68 && (energyP90 ?? 1) < 0.78 && energyStd >= 0.12) {
              recommendedPreset = "warmup";
            } else if (energySkew >= 0.45 && (energyP10 ?? 1) < 0.35 && (energyP90 ?? 0) >= 0.75) {
              recommendedPreset = "cooldown";
            }
          }
          const flags = [];
          if (vocalRatio != null && vocalRatio >= 0.75) flags.push(`${Math.round(vocalRatio * 100)}% Vocal`);
          if (liveDriftRatio != null && liveDriftRatio >= 0.25) flags.push(`${Math.round(liveDriftRatio * 100)}% Live Drums`);
          if (acousticRatio != null && acousticRatio >= 0.45) flags.push(`${Math.round(acousticRatio * 100)}% Acoustic`);
          if (loudnessIqr > 3.5) flags.push(`Loudness \u0394 ${loudnessIqr.toFixed(1)} dB`);
          return {
            hasData: classifiedCount >= 3 || energies.length >= 3,
            topVibes: vibeDistribution.filter((v) => v.share >= 0.12).slice(0, 3),
            vibeDistribution,
            entropy,
            effectiveVibes,
            openFormatDivergence,
            medianBpm,
            bpmIqr,
            energyMean,
            energyStd,
            energySkew,
            mood,
            vocalRatio,
            rapRatio,
            acousticRatio,
            liveDriftRatio,
            loudnessIqr,
            eraIqr,
            mixProfile,
            mixProfileLabel: PROFILE_LABELS[mixProfile],
            recommendedPreset,
            flags
          };
        }
        function computeRawBpmDensity(tracks, indices = null) {
          const m = indices ? indices.length : tracks.length;
          const density = new Int32Array(m);
          const valid = [];
          for (let i = 0; i < m; i++) {
            const b = tracks[indices ? indices[i] : i].bpm;
            if (validBpm(b)) valid.push([b, i]);
          }
          valid.sort((a, b) => a[0] - b[0]);
          let l = 0, r = 0;
          for (let i = 0; i < valid.length; i++) {
            const b = valid[i][0];
            while (l < valid.length && valid[l][0] < b * 0.94) l++;
            while (r < valid.length && valid[r][0] <= b * 1.06) r++;
            density[valid[i][1]] = Math.max(0, r - l - 1);
          }
          return density;
        }
        async function buildSparseNeighbors(tracks, indices, dna, weights, k = 28, opts = {}) {
          const m = indices.length;
          const rawE = indices.map((idx) => dancefloorEnergy(tracks[idx]));
          const vibeW = opts.groupByVibe ? 0.32 : 0;
          const vibes = vibeW > 0 ? opts.trackVibes || indices.map((idx) => classifyTrackVibe(tracks[idx])) : null;
          const rawDens = computeRawBpmDensity(tracks, indices);
          const bpmList = indices.map((idx, li) => [validBpm(tracks[idx].bpm) ? tracks[idx].bpm : 110, li]).sort((a, b) => a[0] - b[0]);
          const bpmPos = new Int32Array(m);
          for (let p = 0; p < m; p++) bpmPos[bpmList[p][1]] = p;
          const camBuckets = Array.from({ length: 24 }, () => []);
          for (let li = 0; li < m; li++) {
            const c = tracks[indices[li]].cam;
            if (c) camBuckets[(c.n - 1) * 2 + (c.l === "B" ? 1 : 0)].push(li);
          }
          const adj = new Array(m);
          const seen = new Int32Array(m).fill(-1);
          for (let li = 0; li < m; li++) {
            if (li && li % 256 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
            const cands = [];
            const addCand = (v) => {
              if (v !== li && seen[v] !== li) {
                seen[v] = li;
                cands.push(v);
              }
            };
            const bp = bpmPos[li];
            const rad = Math.min(34, m - 1);
            for (let d = 1; d <= rad; d++) {
              if (bp - d >= 0) addCand(bpmList[bp - d][1]);
              if (bp + d < m) addCand(bpmList[bp + d][1]);
            }
            const tu = tracks[indices[li]];
            const c = tu.cam;
            if (c) {
              const compatIds = [
                (c.n - 1) * 2 + (c.l === "B" ? 1 : 0),
                (c.n - 1) * 2 + (c.l === "B" ? 0 : 1),
                c.n % 12 * 2 + (c.l === "B" ? 1 : 0),
                (c.n + 10) % 12 * 2 + (c.l === "B" ? 1 : 0)
              ];
              for (const bid of compatIds) {
                const bkt = camBuckets[bid];
                if (!bkt.length) continue;
                const step = Math.max(1, Math.floor(bkt.length / 8));
                for (let j = 0; j < bkt.length && cands.length < 110; j += step) {
                  const v = bkt[j];
                  const tv = tracks[indices[v]];
                  if (rawDens[li] >= 4 && validBpm(tu.bpm) && validBpm(tv.bpm) && Math.abs(tv.bpm - tu.bpm) / Math.sqrt(tu.bpm * tv.bpm) > 0.08) {
                    continue;
                  }
                  addCand(v);
                }
              }
            }
            const eu = rawE[li];
            const vu = vibes ? vibes[li] : null;
            const scored = cands.map((v) => {
              const tv = tracks[indices[v]];
              const eDelta = rawE[v] != null && eu != null ? rawE[v] - eu : 0;
              const vc = vibeW > 0 ? vibeW * vibeClusterCost(vu, vibes[v]) : 0;
              const { mult } = bpmDiffPct(tu.bpm, tv.bpm);
              const halfExtra = mult !== 1 && Math.min(rawDens[li], rawDens[v]) >= 6 ? 1.85 : 0;
              return [transitionCost(tu, tv, eDelta, weights) + vc + halfExtra, v];
            });
            scored.sort((a, b) => a[0] - b[0]);
            adj[li] = scored.slice(0, k);
          }
          return adj;
        }
        async function orderSection(tracks, opts = {}) {
          const n = tracks.length;
          if (n < 3) return tracks.map((_, i) => i);
          const {
            steps = Math.max(55e3, Math.min(22e4, n * 850)),
            yieldEvery = 15e3,
            preset = "auto",
            seed = 1,
            pinEnds = false,
            startNode = null,
            skipArc = false,
            groupByVibe = false,
            initOrder: customInit = null
          } = opts;
          if (pinEnds && n <= 3) return tracks.map((_, i) => i);
          const rnd = mulberry32(seed);
          const dna = opts.dna || analyzePlaylist(tracks);
          const weights = PROFILE_WEIGHTS[dna.mixProfile] || PROFILE_WEIGHTS.balanced;
          const trackVibes = tracks.map(classifyTrackVibe);
          const vibeChapterW = groupByVibe ? 0.32 : 0.1;
          const rawEnergy = tracks.map(dancefloorEnergy);
          const E = opts.sectionArc?.ranks ?? energyRank(tracks);
          const validRaw = rawEnergy.filter((v) => v != null);
          const energyStd = stdDev(validRaw);
          const autoResolved = dna.recommendedPreset === "journey" ? "auto" : dna.recommendedPreset;
          const effectivePreset = preset === "auto" ? autoResolved : preset;
          const arcScale = skipArc ? 0 : opts.sectionArc ? 1 : effectivePreset === "chill" ? 0.2 : validRaw.length < 3 ? 0 : clip(energyStd / 0.14, 0.15, 1);
          const T = new Float32Array(n);
          for (let i = 0; i < n; i++) T[i] = opts.sectionArc?.targets[i] ?? target(i / (n - 1), n, effectivePreset);
          const DEADBAND = 0.12;
          const ARC_CAP = 0.95;
          const arcW = (groupByVibe ? 0.85 : dna.mixProfile === "open_format" ? 0.95 : 1.5) * arcScale;
          const arcMat = new Float32Array(n * n);
          if (arcW > 0) {
            for (let u = 0; u < n; u++) {
              const eu = E[u];
              if (eu == null) continue;
              const base = u * n;
              for (let pos = 0; pos < n; pos++) {
                const diff = Math.abs(eu - T[pos]);
                if (diff > DEADBAND) {
                  const excess = diff - DEADBAND;
                  arcMat[base + pos] = Math.min(ARC_CAP, arcW * (excess * excess * 3.5 + 0.45 * excess));
                }
              }
            }
          }
          const titles = tracks.map(baseTitle);
          const artists = tracks.map(trackArtistKeys);
          const albums = tracks.map((t) => (t.album || "").toLowerCase());
          const rawDens = computeRawBpmDensity(tracks);
          const bpms = new Float64Array(n);
          for (let i = 0; i < n; i++) bpms[i] = validBpm(tracks[i].bpm) ? tracks[i].bpm : 0;
          function sawTriple(u, v, w) {
            const bu = bpms[u], bv = bpms[v], bw = bpms[w];
            if (bu > 0 && bv > 0 && bw > 0) {
              const d1 = bv - bu, d2 = bw - bv;
              if (d1 * d2 < 0) {
                const minStep = Math.min(Math.abs(d1), Math.abs(d2)) / bv;
                if (minStep > 65e-4) return Math.min(0.45, 11 * (minStep - 65e-4));
              }
            }
            return 0;
          }
          const W = new Float32Array(n * n);
          for (let u = 0; u < n; u++) {
            const tu = tracks[u];
            const vu = trackVibes[u];
            const base = u * n;
            for (let v = 0; v < n; v++) {
              if (u === v) continue;
              const tv = tracks[v];
              const eDelta = rawEnergy[v] != null && rawEnergy[u] != null ? rawEnergy[v] - rawEnergy[u] : 0;
              const { pct, mult } = bpmDiffPct(tu.bpm, tv.bpm);
              const minDens = Math.min(rawDens[u], rawDens[v]);
              const halfRisk = mult !== 1 ? minDens >= 6 ? 1.85 : minDens >= 3 ? 1.05 : 0.45 : 0;
              const tempoRisk = pct == null ? 0.55 : halfRisk + 0.95 * ramp(pct, 0.045, 0.075);
              const keyRisk = !tu.cam || !tv.cam ? 0.225 : offWheel(tu.cam, tv.cam) ? 0.85 : keyCost(tu.cam, tv.cam) > 0.14 ? 0.45 : 0;
              W[base + v] = transitionCost(tu, tv, eDelta, weights) + vibeChapterW * vibeClusterCost(vu, trackVibes[v]) + tempoRisk + keyRisk;
            }
          }
          const R = new Float32Array(n * n);
          for (let u = 0; u < n; u++) {
            const base = u * n;
            for (let v = u + 1; v < n; v++) {
              let rep = 0;
              if (titles[u] && titles[u] === titles[v]) rep += 5.6;
              else if (hasArtistOverlap(artists[u], artists[v])) rep += 3.6;
              if (albums[u] && albums[u] === albums[v]) rep += 0.55;
              if (rep >= 2.1) {
                W[base + v] += 0.55;
                W[v * n + u] += 0.55;
              }
              R[base + v] = rep;
              R[v * n + u] = rep;
            }
          }
          const K = Math.min(5, Math.max(1, Math.floor(n / 4)));
          const repDecay = [0, 1, 0.65, 0.25, 0.1, 0.04];
          function fullCost(arr) {
            let c = 0;
            for (let i = 0; i < n; i++) {
              const u = arr[i];
              if (arcW > 0) c += arcMat[u * n + i];
              if (i > 0) c += W[arr[i - 1] * n + u];
              if (i >= 2) c += sawTriple(arr[i - 2], arr[i - 1], u);
              const lim = Math.min(K, i);
              for (let d = 1; d <= lim; d++) {
                const r = R[arr[i - d] * n + u];
                if (r) c += r * repDecay[d];
              }
            }
            return c;
          }
          let initOrder;
          if (Array.isArray(customInit) && customInit.length === n) {
            initOrder = customInit.slice();
          } else if (pinEnds) {
            initOrder = Array.from({ length: n }, (_, i) => i);
          } else {
            const localPockets = clusterPockets(tracks, rnd, { groupByVibe, trackVibes, weights });
            if (startNode != null && localPockets.length > 1) {
              const pIdx = localPockets.findIndex((p) => p.includes(startNode));
              if (pIdx > 0) {
                const [firstP] = localPockets.splice(pIdx, 1);
                localPockets.unshift(firstP);
              }
            }
            initOrder = [];
            for (let p = 0; p < localPockets.length; p++) {
              let sNode = p === 0 ? startNode : null;
              if (initOrder.length > 0) {
                const prev = initOrder[initOrder.length - 1];
                let best2 = localPockets[p][0], bestC = Infinity;
                for (const cand of localPockets[p]) {
                  if (W[prev * n + cand] < bestC) {
                    bestC = W[prev * n + cand];
                    best2 = cand;
                  }
                }
                sNode = best2;
              }
              initOrder.push(...ham2(localPockets[p], W, n, sNode));
            }
            if (n <= 40 && startNode == null) {
              const allIdx = Array.from({ length: n }, (_, i) => i);
              let bestInit = initOrder;
              let bestInitC = fullCost(initOrder);
              const altStarts = [null];
              let minE = Infinity, minEi = 0, maxE = -Infinity, maxEi = 0;
              for (let i = 0; i < n; i++) {
                const e = rawEnergy[i];
                if (e != null) {
                  if (e < minE) {
                    minE = e;
                    minEi = i;
                  }
                  if (e > maxE) {
                    maxE = e;
                    maxEi = i;
                  }
                }
              }
              altStarts.push(minEi, maxEi);
              for (const sNode of altStarts) {
                const cand = ham2(allIdx, W, n, sNode);
                const cc = fullCost(cand);
                if (cc < bestInitC) {
                  bestInitC = cc;
                  bestInit = cand;
                }
              }
              initOrder = bestInit;
            }
          }
          const o = Int32Array.from(initOrder);
          const minPos = pinEnds ? 1 : 0;
          const maxPos = pinEnds ? n - 2 : n - 1;
          const span = maxPos - minPos + 1;
          const fwd = new Float64Array(n);
          const rev = new Float64Array(n);
          function rebuildPrefix(from = 1) {
            const start = Math.max(1, from);
            if (start === 1) {
              fwd[0] = 0;
              rev[0] = 0;
            }
            for (let p = start; p < n; p++) {
              const a = o[p - 1], b = o[p];
              fwd[p] = fwd[p - 1] + W[a * n + b];
              rev[p] = rev[p - 1] + W[b * n + a];
            }
          }
          rebuildPrefix(1);
          function repeatRange(arr, lo, hi) {
            const start = Math.max(0, lo - K);
            const end = Math.min(n - 1, hi + K);
            let c = 0;
            for (let i = start; i <= end; i++) {
              const u = arr[i];
              const maxJ = Math.min(end, i + K);
              for (let j = i + 1; j <= maxJ; j++) {
                if (j < lo || i > hi || i < lo && j > hi) continue;
                const r = R[u * n + arr[j]];
                if (r) c += r * repDecay[j - i];
              }
            }
            return c;
          }
          function rangeCost(arr, lo, hi) {
            let c = repeatRange(arr, lo, hi);
            if (lo > 0) c += W[arr[lo - 1] * n + arr[lo]];
            for (let i = lo; i <= hi; i++) {
              if (arcW > 0) c += arcMat[arr[i] * n + i];
              if (i < hi) c += W[arr[i] * n + arr[i + 1]];
            }
            if (hi < n - 1) c += W[arr[hi] * n + arr[hi + 1]];
            const sLo = Math.max(1, lo - 1), sHi = Math.min(n - 2, hi + 1);
            for (let p = sLo; p <= sHi; p++) c += sawTriple(arr[p - 1], arr[p], arr[p + 1]);
            return c;
          }
          function evalSwap(arr, i, j) {
            if (i === j) return 0;
            if (i > j) {
              const t = i;
              i = j;
              j = t;
            }
            if (j - i <= K + 1) {
              const before2 = rangeCost(arr, i, j);
              const tmp2 = arr[i];
              arr[i] = arr[j];
              arr[j] = tmp2;
              const after2 = rangeCost(arr, i, j);
              arr[j] = arr[i];
              arr[i] = tmp2;
              return after2 - before2;
            }
            const before = rangeCost(arr, i, i) + rangeCost(arr, j, j);
            const tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
            const after = rangeCost(arr, i, i) + rangeCost(arr, j, j);
            arr[j] = arr[i];
            arr[i] = tmp;
            return after - before;
          }
          function applyReverse(arr, i, j) {
            for (let l = i, r = j; l < r; l++, r--) {
              const tmp = arr[l];
              arr[l] = arr[r];
              arr[r] = tmp;
            }
          }
          function evalReverse(arr, i, j) {
            let d = rev[j] - rev[i] - (fwd[j] - fwd[i]);
            if (i > 0) d += W[arr[i - 1] * n + arr[j]] - W[arr[i - 1] * n + arr[i]];
            if (j < n - 1) d += W[arr[i] * n + arr[j + 1]] - W[arr[j] * n + arr[j + 1]];
            if (arcW > 0) {
              for (let p = i; p <= j; p++) {
                d += arcMat[arr[i + j - p] * n + p] - arcMat[arr[p] * n + p];
              }
            }
            const leftStart = Math.max(0, i - K);
            for (let p = leftStart; p < i; p++) {
              const u = arr[p];
              const qMax = Math.min(j, p + K);
              for (let q = i; q <= qMax; q++) {
                const dec = repDecay[q - p];
                const rB = R[u * n + arr[q]];
                const rA = R[u * n + arr[i + j - q]];
                if (rA !== rB) d += (rA - rB) * dec;
              }
            }
            const rightEnd = Math.min(n - 1, j + K);
            for (let q = j + 1; q <= rightEnd; q++) {
              const v = arr[q];
              const pMin = Math.max(i, q - K);
              for (let p = pMin; p <= j; p++) {
                const dec = repDecay[q - p];
                const rB = R[arr[p] * n + v];
                const rA = R[arr[i + j - p] * n + v];
                if (rA !== rB) d += (rA - rB) * dec;
              }
            }
            const atRev = (pos) => pos >= i && pos <= j ? arr[i + j - pos] : arr[pos];
            const c0 = i - 1, c1 = i, c2 = j, c3 = j + 1;
            if (c0 >= 1 && c0 <= n - 2) d += sawTriple(atRev(c0 - 1), atRev(c0), atRev(c0 + 1)) - sawTriple(arr[c0 - 1], arr[c0], arr[c0 + 1]);
            if (c1 >= 1 && c1 <= n - 2 && c1 !== c0) d += sawTriple(atRev(c1 - 1), atRev(c1), atRev(c1 + 1)) - sawTriple(arr[c1 - 1], arr[c1], arr[c1 + 1]);
            if (c2 >= 1 && c2 <= n - 2 && c2 !== c0 && c2 !== c1) d += sawTriple(atRev(c2 - 1), atRev(c2), atRev(c2 + 1)) - sawTriple(arr[c2 - 1], arr[c2], arr[c2 + 1]);
            if (c3 >= 1 && c3 <= n - 2 && c3 !== c0 && c3 !== c1 && c3 !== c2) d += sawTriple(atRev(c3 - 1), atRev(c3), atRev(c3 + 1)) - sawTriple(arr[c3 - 1], arr[c3], arr[c3 + 1]);
            return d;
          }
          const tmpBlock = new Int32Array(4);
          function applyOrOpt(arr, i, len, newPos) {
            for (let t = 0; t < len; t++) tmpBlock[t] = arr[i + t];
            if (newPos < i) {
              for (let k = i - 1; k >= newPos; k--) arr[k + len] = arr[k];
            } else {
              for (let k = i + len; k < newPos + len; k++) arr[k - len] = arr[k];
            }
            for (let t = 0; t < len; t++) arr[newPos + t] = tmpBlock[t];
          }
          const swapBuf = new Int32Array(n);
          function applyBlockSwap(arr, a, b, c) {
            let w = 0;
            for (let k = b + 1; k <= c; k++) swapBuf[w++] = arr[k];
            for (let k = a; k <= b; k++) swapBuf[w++] = arr[k];
            for (let k = 0; k < w; k++) arr[a + k] = swapBuf[k];
          }
          function crossCutRepeats(atFn, cut1, cut2, cut3) {
            let s = 0;
            const b0 = 0, b1 = cut1, b2 = cut2, b3 = cut3, b4 = n;
            const segs = [b0, b1, b2, b3, b4];
            for (let s1 = 0; s1 < 4; s1++) {
              const lo1 = segs[s1], hi1 = segs[s1 + 1] - 1;
              if (lo1 > hi1) continue;
              for (let s2 = s1 + 1; s2 < 4; s2++) {
                const lo2 = segs[s2], hi2 = segs[s2 + 1] - 1;
                if (lo2 > hi2 || lo2 - hi1 > K) continue;
                const pStart = Math.max(lo1, lo2 - K);
                for (let p = pStart; p <= hi1; p++) {
                  const u = atFn(p);
                  const qEnd = Math.min(hi2, p + K);
                  for (let q = lo2; q <= qEnd; q++) {
                    const r = R[u * n + atFn(q)];
                    if (r) s += r * repDecay[q - p];
                  }
                }
              }
            }
            return s;
          }
          function evalBlockSwap(arr, a, b, c, earlyCutoff = Infinity) {
            const lenA = b - a + 1;
            const lenB = c - b;
            const mid = a + lenB;
            let d = W[arr[c] * n + arr[a]] - W[arr[b] * n + arr[b + 1]];
            if (a > 0) d += W[arr[a - 1] * n + arr[b + 1]] - W[arr[a - 1] * n + arr[a]];
            if (c < n - 1) d += W[arr[b] * n + arr[c + 1]] - W[arr[c] * n + arr[c + 1]];
            const atBefore = (pos) => arr[pos];
            const atAfter = (pos) => {
              if (pos < a || pos > c) return arr[pos];
              return pos < mid ? arr[pos + lenA] : arr[pos - lenB];
            };
            if (arcW > 0) {
              for (let p = a; p <= c; p++) {
                d += arcMat[atAfter(p) * n + p] - arcMat[arr[p] * n + p];
              }
            }
            const addSaw = (atFn, p0, p1, p2, p3, p4, p5) => {
              let s = 0;
              if (p0 >= 1 && p0 <= n - 2) s += sawTriple(atFn(p0 - 1), atFn(p0), atFn(p0 + 1));
              if (p1 >= 1 && p1 <= n - 2 && p1 !== p0) s += sawTriple(atFn(p1 - 1), atFn(p1), atFn(p1 + 1));
              if (p2 >= 1 && p2 <= n - 2 && p2 !== p0 && p2 !== p1) s += sawTriple(atFn(p2 - 1), atFn(p2), atFn(p2 + 1));
              if (p3 >= 1 && p3 <= n - 2 && p3 !== p0 && p3 !== p1 && p3 !== p2) s += sawTriple(atFn(p3 - 1), atFn(p3), atFn(p3 + 1));
              if (p4 >= 1 && p4 <= n - 2 && p4 !== p0 && p4 !== p1 && p4 !== p2 && p4 !== p3) s += sawTriple(atFn(p4 - 1), atFn(p4), atFn(p4 + 1));
              if (p5 >= 1 && p5 <= n - 2 && p5 !== p0 && p5 !== p1 && p5 !== p2 && p5 !== p3 && p5 !== p4) s += sawTriple(atFn(p5 - 1), atFn(p5), atFn(p5 + 1));
              return s;
            };
            d += addSaw(atAfter, a - 1, a, mid - 1, mid, c, c + 1) - addSaw(atBefore, a - 1, a, b, b + 1, c, c + 1);
            const repBefore = crossCutRepeats(atBefore, a, b + 1, c + 1);
            if (d - repBefore >= earlyCutoff) return d - repBefore;
            const repAfter = crossCutRepeats(atAfter, a, mid, c + 1);
            return d + (repAfter - repBefore);
          }
          function evalOrOpt(arr, i, len, newPos) {
            if (newPos === i) return 0;
            if (newPos < i) return evalBlockSwap(arr, newPos, i - 1, i + len - 1);
            return evalBlockSwap(arr, i, i + len - 1, newPos + len - 1);
          }
          let bestCost = fullCost(o);
          const best = Int32Array.from(o);
          const numStarts = !pinEnds && n <= 48 && steps >= 2e3 && !customInit ? 3 : 1;
          const startSeeds = [initOrder];
          if (numStarts > 1) {
            const allIdx = Array.from({ length: n }, (_, i) => i);
            let minB = Infinity, minBi = 0, maxB = -Infinity, maxBi = 0;
            for (let i = 0; i < n; i++) {
              const b = bpms[i] || 110;
              if (b < minB) {
                minB = b;
                minBi = i;
              }
              if (b > maxB) {
                maxB = b;
                maxBi = i;
              }
            }
            startSeeds.push(ham2(allIdx, W, n, minBi), ham2(allIdx, W, n, maxBi));
          }
          const L = Math.min(180, Math.max(40, Math.floor(n * 0.6)));
          const hist = new Float64Array(L);
          const maxRevLen = Math.min(22, Math.max(2, span - 1));
          const maxOrLen = Math.min(3, Math.max(1, span - 2));
          const stepsPerStart = Math.floor(steps / numStarts);
          for (let st = 0; st < numStarts; st++) {
            o.set(startSeeds[st]);
            rebuildPrefix(1);
            let curCost = fullCost(o);
            if (curCost < bestCost) {
              bestCost = curCost;
              best.set(o);
            }
            hist.fill(curCost);
            for (let s = 0; s < stepsPerStart; s++) {
              if (yieldEvery && s > 0 && s % yieldEvery === 0) {
                await new Promise((r) => setTimeout(r, 0));
              }
              const vIdx = s % L;
              const refCost = hist[vIdx];
              const mv = rnd();
              if (mv < 0.45 && span >= 4) {
                const len = 1 + Math.floor(rnd() * maxOrLen);
                const i = minPos + Math.floor(rnd() * (span - len + 1));
                const dist = s > stepsPerStart * 0.65 ? Math.min(20, span - len) : span - len;
                const lo = Math.max(minPos, i - dist);
                const hi = Math.min(maxPos - len + 1, i + dist);
                const p = lo + Math.floor(rnd() * (hi - lo + 1));
                if (p === i) continue;
                const d = evalOrOpt(o, i, len, p);
                const candCost = curCost + d;
                if (d <= 0 || candCost <= refCost) {
                  applyOrOpt(o, i, len, p);
                  curCost = candCost;
                  rebuildPrefix(Math.min(i, p));
                  if (curCost < bestCost) {
                    bestCost = curCost;
                    best.set(o);
                  }
                }
              } else if (mv < 0.8 && span >= 3) {
                const len = 2 + Math.floor(rnd() * Math.max(1, maxRevLen - 1));
                const i = minPos + Math.floor(rnd() * (span - len + 1));
                const j = i + len - 1;
                const d = evalReverse(o, i, j);
                const candCost = curCost + d;
                if (d <= 0 || candCost <= refCost) {
                  applyReverse(o, i, j);
                  curCost = candCost;
                  rebuildPrefix(i);
                  if (curCost < bestCost) {
                    bestCost = curCost;
                    best.set(o);
                  }
                }
              } else if (mv < 0.95 && span >= 2) {
                let i = minPos + Math.floor(rnd() * span);
                let j = minPos + Math.floor(rnd() * span);
                if (i === j) continue;
                if (i > j) {
                  const t = i;
                  i = j;
                  j = t;
                }
                const d = evalSwap(o, i, j);
                const candCost = curCost + d;
                if (d <= 0 || candCost <= refCost) {
                  const t = o[i];
                  o[i] = o[j];
                  o[j] = t;
                  curCost = candCost;
                  rebuildPrefix(i);
                  if (curCost < bestCost) {
                    bestCost = curCost;
                    best.set(o);
                  }
                }
              } else if (span >= 2) {
                const i = minPos + Math.floor(rnd() * (span - 1));
                const d = evalSwap(o, i, i + 1);
                const candCost = curCost + d;
                if (d <= 0 || candCost <= refCost) {
                  const t = o[i];
                  o[i] = o[i + 1];
                  o[i + 1] = t;
                  curCost = candCost;
                  rebuildPrefix(i);
                  if (curCost < bestCost) {
                    bestCost = curCost;
                    best.set(o);
                  }
                }
              }
              hist[vIdx] = curCost;
            }
          }
          o.set(best);
          rebuildPrefix(1);
          const candK = Math.min(26, n - 1);
          const posOf = new Int32Array(n);
          const rebuildPos = () => {
            for (let i = 0; i < n; i++) posOf[o[i]] = i;
          };
          const neighbors = Array.from({ length: n }, (_, u) => {
            const idx = [];
            for (let v = 0; v < n; v++) if (v !== u) idx.push(v);
            idx.sort((a, b) => W[u * n + a] - W[u * n + b]);
            return idx.slice(0, candK);
          });
          function runDlbPolish(maxPasses) {
            const dlb = new Uint8Array(n);
            const wake = (p) => {
              for (let k = Math.max(0, p - 2); k <= Math.min(n - 1, p + 2); k++) dlb[o[k]] = 0;
            };
            for (let pass = 0; pass < maxPasses; pass++) {
              let improved = false;
              rebuildPos();
              for (let i = minPos; i < maxPos; i++) {
                if (evalSwap(o, i, i + 1) < -1e-6) {
                  const t = o[i];
                  o[i] = o[i + 1];
                  o[i + 1] = t;
                  posOf[o[i]] = i;
                  posOf[o[i + 1]] = i + 1;
                  rebuildPrefix(i);
                  wake(i);
                  improved = true;
                }
              }
              for (let i = minPos; i < maxPos; i++) {
                const u = o[i];
                if (dlb[u]) continue;
                let nodeImproved = false;
                const cands = neighbors[u];
                for (let c = 0; c < cands.length; c++) {
                  const j = posOf[cands[c]];
                  if (j < minPos || j > maxPos || j === i + 1 || j === i) continue;
                  if (j > i + 1 && j - (i + 1) <= 32) {
                    if (evalReverse(o, i + 1, j) < -1e-6) {
                      applyReverse(o, i + 1, j);
                      rebuildPrefix(i + 1);
                      rebuildPos();
                      wake(i + 1);
                      wake(j);
                      improved = true;
                      nodeImproved = true;
                      break;
                    }
                  }
                  if (j > i + 1 && evalSwap(o, i + 1, j) < -1e-6) {
                    const t = o[i + 1];
                    o[i + 1] = o[j];
                    o[j] = t;
                    posOf[o[i + 1]] = i + 1;
                    posOf[o[j]] = j;
                    rebuildPrefix(i + 1);
                    wake(i + 1);
                    wake(j);
                    improved = true;
                    nodeImproved = true;
                    break;
                  }
                  const newPos = j > i ? i + 1 : i;
                  if (newPos >= minPos && newPos <= maxPos && newPos !== j && evalOrOpt(o, j, 1, newPos) < -1e-6) {
                    applyOrOpt(o, j, 1, newPos);
                    rebuildPrefix(Math.min(j, newPos));
                    rebuildPos();
                    wake(j);
                    wake(newPos);
                    improved = true;
                    nodeImproved = true;
                    break;
                  }
                  if (j + 1 <= maxPos && newPos >= minPos && newPos + 1 <= maxPos && newPos !== j && newPos !== j + 1) {
                    if (evalOrOpt(o, j, 2, newPos) < -1e-6) {
                      applyOrOpt(o, j, 2, newPos);
                      rebuildPrefix(Math.min(j, newPos));
                      rebuildPos();
                      wake(j);
                      wake(newPos);
                      improved = true;
                      nodeImproved = true;
                      break;
                    }
                  }
                  if (j + 2 <= maxPos && newPos >= minPos && newPos + 2 <= maxPos && (newPos < j || newPos > j + 2)) {
                    if (evalOrOpt(o, j, 3, newPos) < -1e-6) {
                      applyOrOpt(o, j, 3, newPos);
                      rebuildPrefix(Math.min(j, newPos));
                      rebuildPos();
                      wake(j);
                      wake(newPos);
                      improved = true;
                      nodeImproved = true;
                      break;
                    }
                  }
                  if (j > i + 2 && j - i <= 28) {
                    const endLim = Math.min(maxPos, j + 10);
                    const edgeBase = W[o[i] * n + o[j]] - W[o[i] * n + o[i + 1]] - W[o[j - 1] * n + o[j]];
                    const fastThresh = arcW > 0 ? 0.35 : 0.08;
                    let did3Opt = false;
                    for (let end = j + 1; end <= endLim; end++) {
                      let fastD = edgeBase + W[o[end] * n + o[i + 1]];
                      if (end < n - 1) fastD += W[o[j - 1] * n + o[end + 1]] - W[o[end] * n + o[end + 1]];
                      if (fastD < fastThresh && evalBlockSwap(o, i + 1, j - 1, end, -1e-6) < -1e-6) {
                        applyBlockSwap(o, i + 1, j - 1, end);
                        rebuildPrefix(i + 1);
                        rebuildPos();
                        wake(i + 1);
                        wake(j);
                        wake(end);
                        improved = true;
                        nodeImproved = true;
                        did3Opt = true;
                        break;
                      }
                    }
                    if (did3Opt) break;
                  }
                }
                if (!nodeImproved) dlb[u] = 1;
              }
              if (!improved) break;
            }
          }
          runDlbPolish(pinEnds ? 2 : 5);
          bestCost = fullCost(o);
          best.set(o);
          if (!pinEnds && n >= 16 && steps >= 2e3 && span >= 12) {
            const ilsRounds = n <= 120 ? 5 : n <= 260 ? 3 : 2;
            const buf = new Int32Array(n);
            for (let r = 0; r < ilsRounds; r++) {
              const badEdges = [];
              for (let i = minPos; i < maxPos; i++) badEdges.push([W[o[i] * n + o[i + 1]], i]);
              badEdges.sort((a, b) => b[0] - a[0]);
              const cuts = /* @__PURE__ */ new Set();
              const topPool = Math.min(badEdges.length, 8);
              if (topPool >= 2) {
                cuts.add(badEdges[r % topPool][1]);
                cuts.add(badEdges[(r + 1 + Math.floor(rnd() * (topPool - 1))) % topPool][1]);
              }
              let tries = 0;
              while (cuts.size < 3 && tries++ < 40) {
                const c = minPos + 1 + Math.floor(rnd() * (span - 3));
                let tooClose = false;
                for (const prev of cuts) if (Math.abs(prev - c) < 2) {
                  tooClose = true;
                  break;
                }
                if (!tooClose) cuts.add(c);
              }
              if (cuts.size < 3) break;
              const [c1, c2, c3] = [...cuts].sort((a, b) => a - b);
              let wIdx = 0;
              for (let k = 0; k <= c1; k++) buf[wIdx++] = o[k];
              for (let k = c2 + 1; k <= c3; k++) buf[wIdx++] = o[k];
              for (let k = c1 + 1; k <= c2; k++) buf[wIdx++] = o[k];
              for (let k = c3 + 1; k < n; k++) buf[wIdx++] = o[k];
              o.set(buf);
              rebuildPrefix(1);
              runDlbPolish(3);
              const tc = fullCost(o);
              if (tc < bestCost - 1e-6) {
                bestCost = tc;
                best.set(o);
              } else {
                o.set(best);
                rebuildPrefix(1);
              }
            }
          }
          if (!pinEnds && n >= 16 && steps >= 2e3 && span >= 10) {
            const glsRounds = n <= 260 ? 2 : 1;
            for (let g = 0; g < glsRounds; g++) {
              const edges = [];
              for (let i = minPos; i < maxPos; i++) {
                const idx = o[i] * n + o[i + 1];
                edges.push([W[idx], idx]);
              }
              edges.sort((a, b) => b[0] - a[0]);
              const bumped = edges.slice(0, Math.min(4, edges.length));
              if (!bumped.length || bumped[0][0] < 1.5) break;
              const orig = bumped.map(([, idx]) => [idx, W[idx]]);
              for (const [idx, val] of orig) W[idx] = val + 2;
              rebuildPrefix(1);
              runDlbPolish(2);
              for (const [idx, val] of orig) W[idx] = val;
              rebuildPrefix(1);
              runDlbPolish(2);
              const tc = fullCost(o);
              if (tc < bestCost - 1e-6) {
                bestCost = tc;
                best.set(o);
              } else {
                o.set(best);
                rebuildPrefix(1);
              }
            }
          }
          const hasWindowDefect = (arr) => {
            for (let i = 0; i < n - 1; i++) {
              const u = arr[i], v = arr[i + 1];
              const { pct, mult } = bpmDiffPct(tracks[u].bpm, tracks[v].bpm);
              if (pct != null && pct > 0.06 || mult !== 1) return true;
              if (tracks[u].cam && tracks[v].cam && offWheel(tracks[u].cam, tracks[v].cam)) return true;
              if (R[u * n + v] >= 2.1) return true;
              if (i + 2 < n && R[u * n + arr[i + 2]] >= 2.1) return true;
            }
            return false;
          };
          if (n >= 14 && steps >= 2e3 && span >= 10 && (!pinEnds || hasWindowDefect(o))) {
            const sisrRounds = pinEnds ? 1 : n <= 120 ? 4 : n <= 260 ? 3 : 2;
            for (let sr = 0; sr < sisrRounds; sr++) {
              const edgeScores = [];
              for (let i = minPos; i < maxPos; i++) {
                const u = o[i], v = o[i + 1];
                let sc = W[u * n + v] + R[u * n + v];
                if (i + 2 <= maxPos) sc += 0.5 * R[u * n + o[i + 2]];
                edgeScores.push([sc, i]);
              }
              edgeScores.sort((a, b) => b[0] - a[0]);
              if (!edgeScores.length || edgeScores[0][0] < 1.2) break;
              const removedSet = new Uint8Array(n);
              const removed = [];
              const targetRuin = Math.min(Math.max(4, Math.floor(span * 0.14)), 14);
              const seedIdx = edgeScores[sr % Math.min(4, edgeScores.length)][1];
              const seedPos = Math.max(minPos, Math.min(maxPos, seedIdx));
              const strLen = Math.min(targetRuin, Math.max(3, Math.floor(targetRuin * 0.6)));
              const sStart = Math.max(minPos, Math.min(maxPos - strLen + 1, seedPos - Math.floor(strLen / 2)));
              for (let p = sStart; p < sStart + strLen; p++) {
                removedSet[o[p]] = 1;
                removed.push(o[p]);
              }
              for (let e = 0; e < edgeScores.length && removed.length < targetRuin; e++) {
                const p = edgeScores[e][1] + (rnd() < 0.5 ? 0 : 1);
                if (p >= minPos && p <= maxPos && !removedSet[o[p]]) {
                  removedSet[o[p]] = 1;
                  removed.push(o[p]);
                }
              }
              if (removed.length < 2) break;
              const partial = [];
              for (let i = 0; i < n; i++) if (!removedSet[o[i]]) partial.push(o[i]);
              const insDelta = (seq, pos, u) => {
                const mLen = seq.length;
                let d = 0;
                if (pos > 0 && pos < mLen) d -= W[seq[pos - 1] * n + seq[pos]];
                if (pos > 0) d += W[seq[pos - 1] * n + u];
                if (pos < mLen) d += W[u * n + seq[pos]];
                if (arcW > 0) d += arcMat[u * n + Math.min(n - 1, pos)];
                for (let dist = 1; dist <= K; dist++) {
                  if (pos - dist >= 0) {
                    const r = R[seq[pos - dist] * n + u];
                    if (r) d += r * repDecay[dist];
                  }
                  if (pos + dist - 1 < mLen) {
                    const r = R[u * n + seq[pos + dist - 1]];
                    if (r) d += r * repDecay[dist];
                  }
                }
                return d;
              };
              const pool = removed.slice();
              while (pool.length > 0) {
                const insLo = pinEnds ? 1 : 0;
                const insHi = pinEnds ? partial.length - 1 : partial.length;
                let pickIdx = 0, pickPos = insLo, bestRegret = -Infinity, pickBestC = Infinity;
                for (let pi = 0; pi < pool.length; pi++) {
                  const u = pool[pi];
                  let b1 = Infinity, b2 = Infinity, p1 = insLo;
                  for (let pos = insLo; pos <= insHi; pos++) {
                    const c = insDelta(partial, pos, u);
                    if (c < b1) {
                      b2 = b1;
                      b1 = c;
                      p1 = pos;
                    } else if (c < b2) {
                      b2 = c;
                    }
                  }
                  const regret = b2 < Infinity ? b2 - b1 : 0;
                  if (regret > bestRegret + 1e-9 || Math.abs(regret - bestRegret) <= 1e-9 && b1 < pickBestC) {
                    bestRegret = regret;
                    pickIdx = pi;
                    pickPos = p1;
                    pickBestC = b1;
                  }
                }
                partial.splice(pickPos, 0, pool[pickIdx]);
                pool.splice(pickIdx, 1);
              }
              for (let i = 0; i < n; i++) o[i] = partial[i];
              rebuildPrefix(1);
              runDlbPolish(pinEnds ? 2 : 3);
              const tc = fullCost(o);
              if (tc < bestCost - 1e-6) {
                bestCost = tc;
                best.set(o);
              } else {
                o.set(best);
                rebuildPrefix(1);
              }
            }
          }
          if (!pinEnds && startNode == null && n >= 12 && effectivePreset !== "warmup" && effectivePreset !== "cooldown") {
            const hasCliff = (arr, lo, hi) => {
              for (let i = Math.max(1, lo); i <= Math.min(n - 1, hi); i++) {
                const { pct } = bpmDiffPct(tracks[arr[i - 1]].bpm, tracks[arr[i]].bpm);
                if (pct != null && pct > 0.12) return true;
              }
              return false;
            };
            if (hasCliff(best, 1, 4) && !hasCliff(best, n - 4, n - 1)) {
              const revCand = Int32Array.from(best).reverse();
              o.set(revCand);
              rebuildPrefix(1);
              runDlbPolish(3);
              const revCost = fullCost(o);
              if (!hasCliff(o, 1, 4) && revCost <= bestCost * 1.03 + 1.5) {
                best.set(o);
                bestCost = revCost;
              }
            }
          }
          return Array.from(best);
        }
        async function repairArtistCollisions(tracks, arr, dna, weights, opts = {}) {
          const len = arr.length;
          if (len < 6) return arr;
          const pinEdgeCount = opts.pinEdgeCount || 0;
          const loBound = pinEdgeCount;
          const hiBound = len - 1 - pinEdgeCount;
          if (hiBound - loBound < 4) return arr;
          const titles = tracks.map(baseTitle);
          const artists = tracks.map(trackArtistKeys);
          const energies = tracks.map(dancefloorEnergy);
          const out = arr.slice();
          const sameArtist = artists[arr[0]].some((id) => arr.every((i) => artists[i].includes(id)));
          const titleSet = new Set(arr.map((i) => titles[i]).filter(Boolean));
          if (sameArtist && (titleSet.size === len || titleSet.size <= 1)) return arr;
          const posOf = /* @__PURE__ */ new Map();
          for (let i = 0; i < len; i++) posOf.set(out[i], i);
          const bpmSorted = out.slice().sort((a, b) => (validBpm(tracks[a].bpm) ? tracks[a].bpm : 110) - (validBpm(tracks[b].bpm) ? tracks[b].bpm : 110));
          const bpmRankOf = /* @__PURE__ */ new Map();
          for (let i = 0; i < bpmSorted.length; i++) bpmRankOf.set(bpmSorted[i], i);
          const pairRepVal = (u, v, dist) => {
            const w = dist === 1 ? 1 : 0.72;
            if (titles[u] && titles[u] === titles[v]) return 5.8 * w;
            if (hasArtistOverlap(artists[u], artists[v])) return 4.2 * w;
            return 0;
          };
          const repScore = (pos) => {
            const u = out[pos];
            let s = 0;
            for (const d of [-2, -1, 1, 2]) {
              const q = pos + d;
              if (q < 0 || q >= len) continue;
              s += pairRepVal(u, out[q], Math.abs(d));
            }
            return s;
          };
          const edgeInfo = (u, v) => {
            const a = tracks[u], b = tracks[v];
            const ea = energies[u], eb = energies[v];
            const eDelta = ea != null && eb != null ? eb - ea : 0;
            const { pct, mult } = bpmDiffPct(a.bpm, b.bpm);
            return {
              cost: transitionCost(a, b, eDelta, weights),
              badBpm: pct != null && pct > 0.06 ? 1 : 0,
              offKey: a.cam && b.cam && offWheel(a.cam, b.cam) ? 1 : 0,
              half: mult !== 1 ? 1 : 0
            };
          };
          const localStats = (p1, p2) => {
            const touched = /* @__PURE__ */ new Set();
            for (const p of [p1, p2]) {
              if (p > 0) touched.add(p - 1);
              if (p < len - 1) touched.add(p);
            }
            let cost = 0, badBpm = 0, offKey = 0, half = 0;
            for (const e of touched) {
              const info = edgeInfo(out[e], out[e + 1]);
              cost += info.cost;
              badBpm += info.badBpm;
              offKey += info.offKey;
              half += info.half;
            }
            let rep = 0;
            const seenPair = /* @__PURE__ */ new Set();
            for (const p of [p1, p2]) {
              for (const d of [-2, -1, 1, 2]) {
                const q = p + d;
                if (q < 0 || q >= len) continue;
                const a = p < q ? p : q, b = p < q ? q : p;
                const key = a * len + b;
                if (seenPair.has(key)) continue;
                seenPair.add(key);
                rep += pairRepVal(out[a], out[b], b - a);
              }
            }
            return { cost, badBpm, offKey, half, rep };
          };
          const gatherCandidates = (p) => {
            const cands = [];
            if (len <= 160) {
              for (let j = loBound; j <= hiBound; j++) {
                if (Math.abs(j - p) > 1) cands.push(j);
              }
              return cands;
            }
            const seen = /* @__PURE__ */ new Set();
            const addJ = (j) => {
              if (j >= loBound && j <= hiBound && Math.abs(j - p) > 1 && !seen.has(j)) {
                seen.add(j);
                cands.push(j);
              }
            };
            const lo = Math.max(loBound, p - 40);
            const hi = Math.min(hiBound, p + 40);
            for (let j = lo; j <= hi; j++) addJ(j);
            const rk = bpmRankOf.get(out[p]);
            if (rk != null) {
              const bLo = Math.max(0, rk - 52);
              const bHi = Math.min(bpmSorted.length - 1, rk + 52);
              for (let r = bLo; r <= bHi; r++) {
                const j = posOf.get(bpmSorted[r]);
                if (j != null) addJ(j);
              }
            }
            return cands;
          };
          for (let pass = 0; pass < 4; pass++) {
            let changed = false;
            for (let i = Math.max(1, loBound); i <= hiBound; i++) {
              if (i % 64 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
              const u = out[i], prev = out[i - 1];
              const isTwin = !!(titles[u] && titles[u] === titles[prev]);
              const isArtAdj = hasArtistOverlap(artists[u], artists[prev]);
              const isArt2 = i >= 2 && hasArtistOverlap(artists[u], artists[out[i - 2]]);
              if (!isTwin && (sameArtist || !isArtAdj && !isArt2)) continue;
              const maxCostSlip = isTwin ? 2.4 : isArtAdj ? 2.1 : 1.75;
              const movePositions = [];
              if (i >= loBound && i <= hiBound) movePositions.push(i);
              if (i - 1 >= loBound && i - 1 <= hiBound) movePositions.push(i - 1);
              if (isArt2 && i - 2 >= loBound && i - 2 <= hiBound) movePositions.push(i - 2);
              let bestP = -1, bestJ = -1, bestGain = 0;
              for (const p of movePositions) {
                const cands = gatherCandidates(p);
                for (let ci = 0; ci < cands.length; ci++) {
                  const j = cands[ci];
                  const before = localStats(p, j);
                  const tmp = out[p];
                  out[p] = out[j];
                  out[j] = tmp;
                  const after = localStats(p, j);
                  out[j] = out[p];
                  out[p] = tmp;
                  if (after.badBpm > before.badBpm || after.offKey > before.offKey || after.half > before.half) continue;
                  const repDrop = before.rep - after.rep;
                  const costDelta = after.cost - before.cost;
                  if (repDrop > 0.4 && costDelta <= maxCostSlip) {
                    const gain = repDrop - costDelta;
                    if (gain > bestGain) {
                      bestGain = gain;
                      bestP = p;
                      bestJ = j;
                    }
                  }
                }
              }
              if (bestJ !== -1) {
                const u1 = out[bestP], u2 = out[bestJ];
                out[bestP] = u2;
                out[bestJ] = u1;
                posOf.set(u2, bestP);
                posOf.set(u1, bestJ);
                changed = true;
                continue;
              }
              let bestMoveP = -1, bestMoveTo = -1, bestMoveGain = 0;
              for (const p of movePositions) {
                const trackU = out[p];
                const oldRep = repScore(p);
                if (oldRep <= 0) continue;
                const prevRem = p > 0 ? edgeInfo(out[p - 1], trackU) : { cost: 0, badBpm: 0, offKey: 0, half: 0 };
                const nextRem = p < len - 1 ? edgeInfo(trackU, out[p + 1]) : { cost: 0, badBpm: 0, offKey: 0, half: 0 };
                const bridgeAdd = p > 0 && p < len - 1 ? edgeInfo(out[p - 1], out[p + 1]) : { cost: 0, badBpm: 0, offKey: 0, half: 0 };
                const cands = gatherCandidates(p);
                for (let ci = 0; ci < cands.length; ci++) {
                  const ins = cands[ci];
                  if (Math.abs(ins - p) <= 2) continue;
                  const leftIdx = ins > 0 ? ins - 1 === p ? p - 1 : ins - 1 : -1;
                  const rightIdx = ins === p ? p + 1 : ins;
                  if (leftIdx === p || rightIdx === p || rightIdx >= len) continue;
                  let newRep = 0;
                  for (const q of [leftIdx - 1, leftIdx, rightIdx, rightIdx + 1]) {
                    if (q < 0 || q >= len || q === p) continue;
                    const dist = q === leftIdx || q === rightIdx ? 1 : 2;
                    newRep += pairRepVal(trackU, out[q], dist);
                  }
                  if (newRep >= oldRep - 0.4) continue;
                  const splitRem = leftIdx >= 0 ? edgeInfo(out[leftIdx], out[rightIdx]) : { cost: 0, badBpm: 0, offKey: 0, half: 0 };
                  const insLeft = leftIdx >= 0 ? edgeInfo(out[leftIdx], trackU) : { cost: 0, badBpm: 0, offKey: 0, half: 0 };
                  const insRight = edgeInfo(trackU, out[rightIdx]);
                  const badBpmDelta = bridgeAdd.badBpm + insLeft.badBpm + insRight.badBpm - (prevRem.badBpm + nextRem.badBpm + splitRem.badBpm);
                  const offKeyDelta = bridgeAdd.offKey + insLeft.offKey + insRight.offKey - (prevRem.offKey + nextRem.offKey + splitRem.offKey);
                  const halfDelta = bridgeAdd.half + insLeft.half + insRight.half - (prevRem.half + nextRem.half + splitRem.half);
                  if (badBpmDelta > 0 || offKeyDelta > 0 || halfDelta > 0) continue;
                  const costDelta = bridgeAdd.cost + insLeft.cost + insRight.cost - (prevRem.cost + nextRem.cost + splitRem.cost);
                  if (costDelta <= maxCostSlip) {
                    const gain = oldRep - newRep - costDelta;
                    if (gain > bestMoveGain) {
                      bestMoveGain = gain;
                      bestMoveP = p;
                      bestMoveTo = ins;
                    }
                  }
                }
              }
              if (bestMoveP !== -1) {
                const [moved] = out.splice(bestMoveP, 1);
                const targetIdx = bestMoveTo > bestMoveP ? bestMoveTo - 1 : bestMoveTo;
                out.splice(targetIdx, 0, moved);
                const loUp = Math.min(bestMoveP, targetIdx), hiUp = Math.max(bestMoveP, targetIdx);
                for (let k = loUp; k <= hiUp; k++) posOf.set(out[k], k);
                changed = true;
              }
            }
            if (!changed) break;
          }
          return out;
        }
        async function globalSparsePolish(tracks, arr, dna, weights, opts = {}) {
          const len = arr.length;
          if (len < 16) return arr;
          const pinEdgeCount = opts.pinEdgeCount || 0;
          const loBound = pinEdgeCount;
          const hiBound = len - 1 - pinEdgeCount;
          if (hiBound - loBound < 6) return arr;
          const out = arr.slice();
          const energies = tracks.map(dancefloorEnergy);
          const titles = tracks.map(baseTitle);
          const artists = tracks.map(trackArtistKeys);
          const vibeW = opts.groupByVibe ? 0.32 : 0;
          const vibes = vibeW > 0 ? tracks.map(classifyTrackVibe) : null;
          const rankById = opts.rankById || null;
          const targets = opts.targets || null;
          const arcW = rankById && targets && opts.arcW > 0 ? opts.arcW : 0;
          const adj = await buildSparseNeighbors(tracks, out, dna, weights, 24, { groupByVibe: !!opts.groupByVibe });
          const posOf = /* @__PURE__ */ new Map();
          for (let i = 0; i < len; i++) posOf.set(out[i], i);
          const globalAdj = /* @__PURE__ */ new Map();
          for (let li = 0; li < len; li++) {
            globalAdj.set(out[li], adj[li].map(([, v]) => out[v]));
          }
          const pairRep = (u, v, dist) => {
            const w = dist === 1 ? 1 : 0.72;
            if (titles[u] && titles[u] === titles[v]) return 5.8 * w;
            if (hasArtistOverlap(artists[u], artists[v])) return 4.2 * w;
            return 0;
          };
          const arcCostAt = (u, pos) => {
            if (arcW <= 0) return 0;
            const r = rankById.get(u);
            if (r == null) return 0;
            const diff = Math.abs(r - targets[pos]);
            if (diff <= 0.12) return 0;
            const ex = diff - 0.12;
            return Math.min(0.95, arcW * (ex * ex * 3.5 + 0.45 * ex));
          };
          const edgeInfo = (u, v) => {
            const a = tracks[u], b = tracks[v];
            const ea = energies[u], eb = energies[v];
            const eDelta = ea != null && eb != null ? eb - ea : 0;
            const { pct, mult } = bpmDiffPct(a.bpm, b.bpm);
            const vc = vibeW > 0 ? vibeW * vibeClusterCost(vibes[u], vibes[v]) : 0;
            return {
              cost: transitionCost(a, b, eDelta, weights) + vc + pairRep(u, v, 1),
              badBpm: pct != null && pct > 0.06 ? 1 : 0,
              offKey: a.cam && b.cam && offWheel(a.cam, b.cam) ? 1 : 0,
              half: mult !== 1 ? 1 : 0
            };
          };
          const d2RepAt = (p1, p2) => {
            let s = 0;
            const seen = /* @__PURE__ */ new Set();
            for (const p of [p1, p2]) {
              for (const d of [-2, 2]) {
                const q = p + d;
                if (q < 0 || q >= len) continue;
                const a = p < q ? p : q, b = p < q ? q : p;
                const key = a * len + b;
                if (seen.has(key)) continue;
                seen.add(key);
                s += pairRep(out[a], out[b], 2);
              }
            }
            return s;
          };
          const swapEval = (p1, p2) => {
            const touched = /* @__PURE__ */ new Set();
            for (const p of [p1, p2]) {
              if (p > 0) touched.add(p - 1);
              if (p < len - 1) touched.add(p);
            }
            let bC = d2RepAt(p1, p2) + arcCostAt(out[p1], p1) + arcCostAt(out[p2], p2);
            let bBpm = 0, bKey = 0, bHalf = 0;
            for (const e of touched) {
              const inf = edgeInfo(out[e], out[e + 1]);
              bC += inf.cost;
              bBpm += inf.badBpm;
              bKey += inf.offKey;
              bHalf += inf.half;
            }
            const tmp = out[p1];
            out[p1] = out[p2];
            out[p2] = tmp;
            let aC = d2RepAt(p1, p2) + arcCostAt(out[p1], p1) + arcCostAt(out[p2], p2);
            let aBpm = 0, aKey = 0, aHalf = 0;
            for (const e of touched) {
              const inf = edgeInfo(out[e], out[e + 1]);
              aC += inf.cost;
              aBpm += inf.badBpm;
              aKey += inf.offKey;
              aHalf += inf.half;
            }
            out[p2] = out[p1];
            out[p1] = tmp;
            if (aBpm > bBpm || aKey > bKey || aHalf > bHalf) return 0;
            return aC - bC;
          };
          const relocateEval = (from, afterPos) => {
            if (from < loBound || from > hiBound || afterPos < loBound - 1 || afterPos >= hiBound) return 0;
            if (from === afterPos || from === afterPos + 1) return 0;
            const u = out[from];
            const prevRem = from > 0 ? edgeInfo(out[from - 1], u) : { cost: 0, badBpm: 0, offKey: 0, half: 0 };
            const nextRem = from < len - 1 ? edgeInfo(u, out[from + 1]) : { cost: 0, badBpm: 0, offKey: 0, half: 0 };
            const bridgeAdd = from > 0 && from < len - 1 ? edgeInfo(out[from - 1], out[from + 1]) : { cost: 0, badBpm: 0, offKey: 0, half: 0 };
            const splitRem = edgeInfo(out[afterPos], out[afterPos + 1]);
            const insLeft = edgeInfo(out[afterPos], u);
            const insRight = edgeInfo(u, out[afterPos + 1]);
            const badBpmD = bridgeAdd.badBpm + insLeft.badBpm + insRight.badBpm - (prevRem.badBpm + nextRem.badBpm + splitRem.badBpm);
            const offKeyD = bridgeAdd.offKey + insLeft.offKey + insRight.offKey - (prevRem.offKey + nextRem.offKey + splitRem.offKey);
            const halfD = bridgeAdd.half + insLeft.half + insRight.half - (prevRem.half + nextRem.half + splitRem.half);
            if (badBpmD > 0 || offKeyD > 0 || halfD > 0) return 0;
            let d = bridgeAdd.cost + insLeft.cost + insRight.cost - (prevRem.cost + nextRem.cost + splitRem.cost);
            if (from >= 2) d -= pairRep(out[from - 2], u, 2);
            if (from + 2 < len) d -= pairRep(u, out[from + 2], 2);
            if (from > 0 && from + 2 < len) d += pairRep(out[from - 1], out[from + 2], 2);
            if (from >= 2 && from + 1 < len) d += pairRep(out[from - 2], out[from + 1], 2);
            if (afterPos >= 1) d += pairRep(out[afterPos - 1], u, 2) - pairRep(out[afterPos - 1], out[afterPos + 1], 2);
            if (afterPos + 2 < len) d += pairRep(u, out[afterPos + 2], 2) - pairRep(out[afterPos], out[afterPos + 2], 2);
            if (arcW > 0) {
              const newPos = from < afterPos ? afterPos : afterPos + 1;
              d += arcCostAt(u, newPos) - arcCostAt(u, from);
            }
            return d;
          };
          for (let pass = 0; pass < 2; pass++) {
            let improved = false;
            for (let i = Math.max(0, loBound - 1); i < hiBound; i++) {
              if (i && i % 128 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
              const curEdge = edgeInfo(out[i], out[i + 1]);
              if (curEdge.cost < 0.45 && curEdge.badBpm === 0 && curEdge.offKey === 0 && curEdge.half === 0) continue;
              const cands = globalAdj.get(out[i]);
              if (!cands) continue;
              let bestType = 0, bestJ = -1, bestDelta = -1e-4;
              for (let c = 0; c < cands.length; c++) {
                const j = posOf.get(cands[c]);
                if (j == null || j < loBound || j > hiBound || j === i || j === i + 1) continue;
                if (i + 1 >= loBound && i + 1 <= hiBound) {
                  const ds = swapEval(i + 1, j);
                  if (ds < bestDelta) {
                    bestDelta = ds;
                    bestJ = j;
                    bestType = 1;
                  }
                }
                const dr = relocateEval(j, i);
                if (dr < bestDelta) {
                  bestDelta = dr;
                  bestJ = j;
                  bestType = 2;
                }
              }
              if (bestType === 1) {
                const u1 = out[i + 1], u2 = out[bestJ];
                out[i + 1] = u2;
                out[bestJ] = u1;
                posOf.set(u2, i + 1);
                posOf.set(u1, bestJ);
                improved = true;
              } else if (bestType === 2) {
                const [moved] = out.splice(bestJ, 1);
                const targetIdx = bestJ < i ? i : i + 1;
                out.splice(targetIdx, 0, moved);
                const loUp = Math.min(bestJ, targetIdx), hiUp = Math.max(bestJ, targetIdx);
                for (let k = loUp; k <= hiUp; k++) posOf.set(out[k], k);
                improved = true;
              }
            }
            if (!improved) break;
          }
          return out;
        }
        function isBetterMixReport(a, b) {
          if (a.fluidityScore !== b.fluidityScore) return a.fluidityScore > b.fluidityScore;
          const aHard = (a.badBpmJumps || 0) + (a.off || 0);
          const bHard = (b.badBpmJumps || 0) + (b.off || 0);
          if (aHard !== bHard) return aHard < bHard;
          if (a.badBpmJumps !== b.badBpmJumps) return a.badBpmJumps < b.badBpmJumps;
          if ((a.off || 0) !== (b.off || 0)) return (a.off || 0) < (b.off || 0);
          if (a.twins !== b.twins) return a.twins < b.twins;
          if (a.artistPingPongs !== b.artistPingPongs) return a.artistPingPongs < b.artistPingPongs;
          if (a.arcFit != null && b.arcFit != null && a.arcFit !== b.arcFit) return a.arcFit > b.arcFit;
          return a.totalTransitionCost < b.totalTransitionCost;
        }
        async function repairVocalRuns(tracks, order2, weights, pin = 0) {
          const out = order2.slice();
          const artists = tracks.map(trackArtistKeys), energies = tracks.map(dancefloorEnergy);
          const clash = (u, v) => {
            const a = tracks[u], b = tracks[v];
            if (boundaryVocal(a, "outro") == null || boundaryVocal(b, "intro") == null) return false;
            const delta = energies[u] != null && energies[v] != null ? energies[v] - energies[u] : 0;
            return vocalClashCost(a, b, a.cam && b.cam ? keyCost(a.cam, b.cam, { a, b, energyDelta: delta }) : 0) >= 1.8;
          };
          const cost = (u, v) => transitionCost(
            tracks[u],
            tracks[v],
            energies[u] != null && energies[v] != null ? energies[v] - energies[u] : 0,
            weights
          );
          const last = out.length - 1;
          for (let i = last; i >= 1; i--) {
            if (i % 128 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
            if (!clash(out[i - 1], out[i])) continue;
            let best = null, bestGain = 0;
            for (const p of [i, i - 1]) {
              const lo = p < pin ? 0 : p > last - pin ? last - pin + 1 : pin;
              const hi = p < pin ? pin - 1 : p > last - pin ? last : last - pin;
              for (let j = Math.max(lo, p - 16); j <= Math.min(hi, p + 16); j++) {
                if (j === p || energies[out[p]] != null && energies[out[j]] != null && Math.abs(energies[out[p]] - energies[out[j]]) > 0.15) continue;
                const at = (k) => out[k === p ? j : k === j ? p : k];
                if (clash(at(i - 1), at(i))) continue;
                let gain = 0, valid = true;
                for (const k of /* @__PURE__ */ new Set([p - 1, p, j - 1, j])) {
                  if (k < 0 || k >= last) continue;
                  const u = at(k), v = at(k + 1), a = tracks[u], b = tracks[v];
                  if (clash(u, v) && !clash(out[k], out[k + 1]) || offWheel(a.cam, b.cam) || !validBpm(a.bpm) || !validBpm(b.bpm) || bpmDiffPct(a.bpm, b.bpm).pct > 0.06 || baseTitle(a) && baseTitle(a) === baseTitle(b)) {
                    valid = false;
                    break;
                  }
                  gain += cost(out[k], out[k + 1]) - cost(u, v);
                }
                if (!valid || gain <= bestGain) continue;
                for (const k of [p, j]) for (const d of [-2, -1, 1, 2]) {
                  if (k + d >= 0 && k + d <= last && hasArtistOverlap(artists[at(k)], artists[at(k + d)]) && !hasArtistOverlap(artists[out[k]], artists[out[k + d]])) valid = false;
                }
                if (valid) {
                  best = [p, j];
                  bestGain = gain;
                }
              }
            }
            if (best) {
              const [p, j] = best;
              [out[p], out[j]] = [out[j], out[p]];
            }
          }
          return out;
        }
        async function order(tracks, opts = {}) {
          const n = tracks.length;
          const mixIndices = [];
          const unmixIndices = [];
          for (let i = 0; i < n; i++) {
            const t = tracks[i];
            const isMixable = t.mixable !== false && (t.speechiness == null || t.speechiness <= 0.66);
            (isMixable ? mixIndices : unmixIndices).push(i);
          }
          const m = mixIndices.length;
          if (m < 3) return mixIndices.concat(unmixIndices);
          const { preset = "auto", seed = 1 } = opts;
          const mixTracks = mixIndices.map((i) => tracks[i]);
          const dna = opts.dna || analyzePlaylist(mixTracks);
          const weights = PROFILE_WEIGHTS[dna.mixProfile] || PROFILE_WEIGHTS.balanced;
          const refine = async (ids, pin = 0) => {
            const spaced = await repairArtistCollisions(tracks, ids, dna, weights, { pinEdgeCount: pin });
            return repairVocalRuns(tracks, spaced, weights, pin);
          };
          const MAX_SECTION = 450;
          if (m <= MAX_SECTION) {
            const local = await orderSection(mixTracks, { ...opts, dna });
            let out2 = await refine(local.map((li) => mixIndices[li]));
            if (preset === "auto") {
              const candFull = out2.concat(unmixIndices);
              const inputFull = mixIndices.concat(unmixIndices);
              const candRep = check(tracks, candFull, { dna });
              const inputRep = check(tracks, inputFull, { dna });
              if (!isBetterMixReport(candRep, inputRep)) {
                const polishSteps = opts.steps != null ? Math.min(12e3, opts.steps) : Math.min(25e3, m * 250);
                const polishedLocal = await orderSection(mixTracks, {
                  ...opts,
                  dna,
                  steps: polishSteps,
                  initOrder: Array.from({ length: m }, (_, i) => i),
                  seed: seed + 997
                });
                const polishedOut = await refine(polishedLocal.map((li) => mixIndices[li]));
                const polishedFull = polishedOut.concat(unmixIndices);
                const polishedRep = check(tracks, polishedFull, { dna });
                let bestFull = isBetterMixReport(candRep, inputRep) ? candFull : inputFull;
                let bestRep = isBetterMixReport(candRep, inputRep) ? candRep : inputRep;
                if (isBetterMixReport(polishedRep, bestRep)) bestFull = polishedFull;
                return bestFull;
              }
            }
            return out2.concat(unmixIndices);
          }
          const autoResolved = dna.recommendedPreset === "journey" ? "auto" : dna.recommendedPreset;
          const effectivePreset = preset === "auto" ? autoResolved : preset;
          const anchorEnds = (preset === "peak" || preset === "chill") && mixTracks.filter((t) => dancefloorEnergy(t) != null).length >= 3;
          const numSec = Math.ceil(m / 220) + (anchorEnds ? 2 : 0);
          const secTargets = Array.from({ length: numSec }, (_, s) => target((s + 0.5) / numSec, m, effectivePreset));
          const buckets = Array.from({ length: numSec }, () => []);
          const ranks = energyRank(mixTracks);
          const rankById = new Map(mixIndices.map((id, i) => [id, ranks[i]]));
          const globalArc = preset !== "auto" && ranks.filter(num).length >= 3;
          const targets = mixIndices.map((_, i) => target(i / (m - 1), m, effectivePreset));
          const hasRanks = ranks.filter(num).length >= 3;
          let anchorPin = 0;
          if (globalArc) {
            const slots = targets.map((_, i) => i);
            if (preset === "chill") slots.sort((a, b) => a % 12 - b % 12 || a - b);
            else slots.sort((a, b) => targets[a] - targets[b]);
            const sorted = mixIndices.filter((id) => rankById.get(id) != null).sort((a, b) => rankById.get(a) - rankById.get(b));
            const unknown = mixIndices.filter((id) => rankById.get(id) == null);
            const cap = anchorEnds ? Math.min(48, Math.floor(sorted.length / 6)) : 0;
            anchorPin = cap;
            if (cap) {
              const ends = [{ bucket: buckets[0], aim: targets[0] }, { bucket: buckets[numSec - 1], aim: targets[m - 1] }];
              for (const { bucket, aim } of ends) {
                const start = clip(Math.round(aim * sorted.length - cap / 2), 0, sorted.length - cap);
                bucket.push(...sorted.splice(start, cap));
              }
            }
            const middle = slots.filter((pos) => pos >= cap && pos < m - cap);
            let k = 0, u = 0;
            for (let i = 0; i < middle.length; i++) {
              const id = Math.floor((i + 1) * unknown.length / middle.length) > u ? unknown[u++] : sorted[k++];
              const section = Math.floor((middle[i] - cap) * (numSec - (cap ? 2 : 0)) / middle.length);
              buckets[section + (cap ? 1 : 0)].push(id);
            }
          } else if (effectivePreset === "warmup" || effectivePreset === "cooldown") {
            const secOrderByEnergy = Array.from({ length: numSec }, (_, s) => s).sort((a, b) => secTargets[a] - secTargets[b]);
            const measured = [];
            const unmeasured = [];
            for (const idx of mixIndices) {
              const e = dancefloorEnergy(tracks[idx]);
              if (e != null) measured.push([e, idx]);
              else unmeasured.push(idx);
            }
            measured.sort((a, b) => a[0] - b[0]);
            const baseSize = Math.floor(measured.length / numSec);
            const rem = measured.length % numSec;
            let cursor = 0;
            for (let k = 0; k < numSec; k++) {
              const s = secOrderByEnergy[k];
              const take = baseSize + (k < rem ? 1 : 0);
              for (let j = 0; j < take; j++) buckets[s].push(measured[cursor++][1]);
            }
            for (let i = 0; i < unmeasured.length; i++) buckets[i % numSec].push(unmeasured[i]);
          } else {
            const localToGlobal = mixIndices;
            const localVibeObjs = opts.groupByVibe ? localToGlobal.map((gi) => classifyTrackVibe(tracks[gi])) : null;
            const laneRank = { beatless: 0, live_organic: 1, urban_rhythmic: 2, pop_club: 3, club_quantized: 4, bass_fast: 5 };
            const vibeOrder = { chill: 0, acoustic: 1, rnb: 2, hiphop: 3, latin: 4, pop: 5, rock: 6, house: 7, techno: 8, dnb: 9 };
            const sortedLocal = Array.from({ length: m }, (_, li) => li).sort((a, b) => {
              const ta = tracks[localToGlobal[a]], tb = tracks[localToGlobal[b]];
              const fa = validBpm(ta.bpm) ? ta.bpm : 110;
              const fb = validBpm(tb.bpm) ? tb.bpm : 110;
              if (Math.abs(fa - fb) > 2.5) return fa - fb;
              if (localVibeObjs) {
                const va = vibeOrder[localVibeObjs[a]?.top || "pop"] ?? 5;
                const vb = vibeOrder[localVibeObjs[b]?.top || "pop"] ?? 5;
                if (va !== vb) return va - vb;
              }
              const ga = laneRank[grooveFamily(ta)] ?? 3, gb = laneRank[grooveFamily(tb)] ?? 3;
              if (ga !== gb) return ga - gb;
              return fa - fb;
            });
            const rawBuckets = [];
            const baseSz = Math.floor(m / numSec);
            const remSz = m % numSec;
            let cursor = 0;
            for (let s = 0; s < numSec; s++) {
              const take = baseSz + (s < remSz ? 1 : 0);
              const bkt = [];
              for (let j = 0; j < take && cursor < m; j++) bkt.push(localToGlobal[sortedLocal[cursor++]]);
              if (bkt.length) rawBuckets.push(bkt);
            }
            const bktE = rawBuckets.map((arr) => percentile(arr.map((i) => dancefloorEnergy(tracks[i]) ?? 0.5), 0.5));
            let startB = 0;
            for (let b = 1; b < rawBuckets.length; b++) if (bktE[b] < bktE[startB]) startB = b;
            const bridgeCost = (arrA, arrB) => {
              const stepA = Math.max(1, Math.floor(arrA.length / 14));
              const stepB = Math.max(1, Math.floor(arrB.length / 14));
              let best = Infinity;
              for (let ia = 0; ia < arrA.length; ia += stepA) {
                const ta = tracks[arrA[ia]], ea = dancefloorEnergy(ta);
                for (let ib = 0; ib < arrB.length; ib += stepB) {
                  const tb = tracks[arrB[ib]], eb = dancefloorEnergy(tb);
                  const c = transitionCost(ta, tb, ea != null && eb != null ? eb - ea : 0, weights);
                  if (c < best) best = c;
                }
              }
              return best;
            };
            const usedB = new Uint8Array(rawBuckets.length);
            const chained = [rawBuckets[startB]];
            usedB[startB] = 1;
            let prevB = startB;
            while (chained.length < rawBuckets.length) {
              let nextB = -1, bestD = Infinity;
              for (let b = 0; b < rawBuckets.length; b++) {
                if (usedB[b]) continue;
                const d = bridgeCost(rawBuckets[prevB], rawBuckets[b]) + 0.25 * Math.abs(bktE[b] - bktE[prevB]);
                if (d < bestD) {
                  bestD = d;
                  nextB = b;
                }
              }
              usedB[nextB] = 1;
              chained.push(rawBuckets[nextB]);
              prevB = nextB;
            }
            for (let s = 0; s < chained.length; s++) buckets[s] = chained[s];
          }
          let out = [];
          const seamPositions = [];
          for (let s = 0; s < numSec; s++) {
            const ids = buckets[s];
            if (!ids || ids.length === 0) continue;
            if (out.length > 0) seamPositions.push(out.length);
            if (ids.length < 3) {
              out.push(...ids);
            } else {
              let startLocal = null;
              if (out.length > 0) {
                const prevTrack = tracks[out[out.length - 1]];
                const prevE = dancefloorEnergy(prevTrack);
                let bestLi = 0, bestC = Infinity;
                for (let li = 0; li < ids.length; li++) {
                  const cand = tracks[ids[li]];
                  const ce = dancefloorEnergy(cand);
                  const eDelta = prevE != null && ce != null ? ce - prevE : 0;
                  const c = transitionCost(prevTrack, cand, eDelta, weights);
                  if (c < bestC) {
                    bestC = c;
                    bestLi = li;
                  }
                }
                startLocal = bestLi;
              }
              const sub = ids.map((i) => tracks[i]);
              const perSecSteps = opts.steps != null ? Math.max(50, Math.floor(opts.steps / numSec)) : Math.max(35e3, Math.min(95e3, ids.length * 480));
              let secPreset = "chill";
              if (effectivePreset === "warmup" || effectivePreset === "cooldown") {
                secPreset = effectivePreset;
              } else {
                const prevT = s > 0 ? secTargets[s - 1] : secTargets[s];
                const nextT = s < numSec - 1 ? secTargets[s + 1] : secTargets[s];
                const slope = nextT - prevT;
                if (slope > 0.08) secPreset = "warmup";
                else if (slope < -0.08) secPreset = "cooldown";
              }
              const local = await orderSection(sub, {
                ...opts,
                dna,
                steps: perSecSteps,
                preset: globalArc ? preset : secPreset,
                sectionArc: hasRanks ? {
                  ranks: ids.map((id) => rankById.get(id)),
                  targets: targets.slice(out.length, out.length + ids.length)
                } : null,
                seed: seed + s * 31,
                startNode: startLocal
              });
              out.push(...local.map((li) => ids[li]));
            }
          }
          const popSteps = opts.steps != null ? Math.min(3e3, Math.max(50, Math.floor(opts.steps / 4))) : 7500;
          const halfWin = 28;
          for (let k = 0; k < seamPositions.length; k++) {
            const seam = seamPositions[k];
            const lo = Math.max(0, seam - halfWin);
            const hi = Math.min(out.length - 1, seam + halfWin);
            if (hi - lo + 1 < 6) continue;
            const winIds = out.slice(lo, hi + 1);
            const winTracks = winIds.map((i) => tracks[i]);
            const local = await orderSection(winTracks, {
              ...opts,
              dna,
              steps: popSteps,
              pinEnds: true,
              skipArc: !hasRanks,
              sectionArc: hasRanks ? {
                ranks: winIds.map((id) => rankById.get(id)),
                targets: targets.slice(lo, hi + 1)
              } : null,
              seed: seed + 701 + k * 17
            });
            for (let p = 0; p < local.length; p++) out[lo + p] = winIds[local[p]];
          }
          async function polishWorstWindows(seq, maxWins, stepBudget, seedBase) {
            const copy = seq.slice();
            const winSize = 48;
            const stride = 32;
            const winScores = [];
            const minLo = anchorPin;
            const maxLo = copy.length - anchorPin - winSize;
            for (let lo = minLo; lo <= maxLo; lo = Math.min(maxLo, lo + stride)) {
              let sum = 0;
              for (let p = lo; p < lo + winSize - 1; p++) {
                const a = tracks[copy[p]], b = tracks[copy[p + 1]];
                const ea = dancefloorEnergy(a), eb = dancefloorEnergy(b);
                sum += transitionCost(a, b, ea != null && eb != null ? eb - ea : 0, weights);
              }
              winScores.push([sum, lo]);
              if (lo === maxLo) break;
            }
            winScores.sort((a, b) => b[0] - a[0]);
            const count = Math.min(maxWins, winScores.length);
            for (let wIdx = 0; wIdx < count; wIdx++) {
              const lo = winScores[wIdx][1];
              const winIds = copy.slice(lo, lo + winSize);
              const winTracks = winIds.map((i) => tracks[i]);
              const local = await orderSection(winTracks, {
                ...opts,
                dna,
                steps: stepBudget,
                pinEnds: true,
                skipArc: !hasRanks,
                sectionArc: hasRanks ? {
                  ranks: winIds.map((id) => rankById.get(id)),
                  targets: targets.slice(lo, lo + winSize)
                } : null,
                seed: seedBase + wIdx * 29
              });
              for (let p = 0; p < local.length; p++) copy[lo + p] = winIds[local[p]];
            }
            return copy;
          }
          if (out.length >= 60 && popSteps >= 500) {
            out = await polishWorstWindows(out, 10, Math.floor(popSteps * 0.8), seed + 1301);
          }
          const polishedOrder = await globalSparsePolish(tracks, out, dna, weights, {
            ...opts,
            pinEdgeCount: anchorPin,
            rankById: hasRanks ? rankById : null,
            targets: hasRanks ? targets : null,
            arcW: globalArc ? 0.85 : hasRanks ? 0.45 : 0
          });
          const arcError = (list) => list.reduce((sum, id, pos) => {
            const r = rankById.get(id);
            if (r == null) return sum;
            const diff = r - targets[pos];
            return sum + diff * diff;
          }, 0);
          const endMean = (list, start, count) => {
            let s = 0, c = 0;
            for (let i = start; i < start + count && i < list.length; i++) {
              const r = rankById.get(list[i]);
              if (r != null) {
                s += r;
                c++;
              }
            }
            return c ? s / c : 0.5;
          };
          const endGuardOk = !anchorEnds || anchorPin <= 0 || Math.abs(endMean(polishedOrder, 0, anchorPin) - targets[0]) <= Math.abs(endMean(out, 0, anchorPin) - targets[0]) + 0.02 && Math.abs(endMean(polishedOrder, m - anchorPin, anchorPin) - targets[m - 1]) <= Math.abs(endMean(out, m - anchorPin, anchorPin) - targets[m - 1]) + 0.02;
          if ((!globalArc || arcError(polishedOrder) <= arcError(out) + 5e-3 * m) && endGuardOk) out = polishedOrder;
          out = await refine(out, anchorPin);
          if (preset === "auto") {
            const candFull = out.concat(unmixIndices);
            const inputFull = mixIndices.concat(unmixIndices);
            const candRep = check(tracks, candFull, { dna });
            const inputRep = check(tracks, inputFull, { dna });
            if (!isBetterMixReport(candRep, inputRep)) {
              let polished = mixIndices.slice();
              if (polished.length >= 60 && popSteps >= 500) {
                polished = await polishWorstWindows(polished, 8, Math.floor(popSteps * 0.7), seed + 2111);
              }
              polished = await refine(polished);
              const polishedFull = polished.concat(unmixIndices);
              const polishedRep = check(tracks, polishedFull, { dna });
              let bestFull = isBetterMixReport(candRep, inputRep) ? candFull : inputFull;
              let bestRep = isBetterMixReport(candRep, inputRep) ? candRep : inputRep;
              if (isBetterMixReport(polishedRep, bestRep)) bestFull = polishedFull;
              return bestFull;
            }
          }
          return out.concat(unmixIndices);
        }
        function estimatedBars(t, seconds) {
          if (!validBpm(t.bpm) || !num(seconds)) return Infinity;
          const beats = Number.isInteger(t.timeSignature) && t.timeSignature > 0 ? t.timeSignature : 4;
          return Math.max(0, seconds) * t.bpm / (60 * beats);
        }
        function suggestSpotifyTransition(a, b) {
          const cut = (reason) => ({ preset: "Cut", bars: 0, beatmatch: false, manual: true, reason });
          if (a.mixable === false || b.mixable === false || a.speechiness > 0.66 || b.speechiness > 0.66)
            return cut("speech or unmixable track");
          const advice = transitionStyle(a, b);
          const tail = num(a.cueFadeOut) && a.cueFadeOut >= 0 && a.durationMs > 0 ? a.durationMs / 1e3 - a.cueFadeOut : null;
          const intro = num(b.cueFadeIn) && b.cueFadeIn >= 0 ? b.cueFadeIn : null;
          const room = Math.min(estimatedBars(a, tail), estimatedBars(b, intro));
          if (room < 2) return cut("short cue window");
          if (advice.bars >= 8 && (tail == null || intro == null)) {
            advice.manual = true;
            advice.reason = "verify intro and outro by ear";
          }
          if (room < advice.bars) {
            advice.bars = [8, 4, 2].find((n) => n <= room);
            advice.manual = true;
            advice.reason = "short cue window";
          }
          return advice;
        }
        function transitionStyle(a, b) {
          if (!validBpm(a.bpm) || !validBpm(b.bpm))
            return { preset: "Fade", bars: 2, beatmatch: false, manual: true, reason: "tempo unavailable" };
          const fa = grooveFamily(a), fb = grooveFamily(b);
          const { pct } = bpmDiffPct(a.bpm, b.bpm);
          const ea = dancefloorEnergy(a), eb = dancefloorEnergy(b);
          const eDelta = ea != null && eb != null ? eb - ea : 0;
          const kC = keyCost(a.cam, b.cam, { a, b, energyDelta: eDelta });
          const vClash = vocalClashCost(a, b, a.cam && b.cam ? kC : 0);
          const mud = densityMudCost(a, b);
          const rC = rhythmCost(a, b);
          const maxBpm = Math.max(validBpm(a.bpm) ? a.bpm : 0, validBpm(b.bpm) ? b.bpm : 0);
          const can16 = maxBpm > 110;
          const meterClash = !!(num(a.timeSignature) && a.timeSignature > 0 && num(b.timeSignature) && b.timeSignature > 0 && a.timeSignature !== b.timeSignature);
          if (fa === "beatless" || fb === "beatless") {
            return { preset: "Melt", bars: 4, beatmatch: false, manual: false, reason: "ambient melt" };
          }
          if (meterClash || pct != null && pct > 0.1) {
            return { preset: "Smooth Crossfade", bars: 2, beatmatch: false, manual: true, reason: meterClash ? "meter change" : "tempo >10%" };
          }
          if (bpmDiffPct(a.bpm, b.bpm).mult !== 1)
            return { preset: "Fade", bars: 2, beatmatch: false, manual: true, reason: "check half/double-time pulse" };
          if (fa === "live_organic" || fb === "live_organic" || rC >= 1.2) {
            return { preset: "Smooth Crossfade", bars: 2, beatmatch: false, manual: true, reason: "live drums / grid drift" };
          }
          const maxSp = Math.max(num(a.speechiness) ? a.speechiness : 0, num(b.speechiness) ? b.speechiness : 0);
          const rapCut = (fa === "urban_rhythmic" || fb === "urban_rhythmic") && maxSp >= 0.26;
          if (rapCut || vClash >= 1.8 || offWheel(a.cam, b.cam) && vClash >= 0.8) {
            return { preset: "Slam", bars: 2, beatmatch: pct == null || pct <= 0.08, manual: true, reason: "avoid vocal clash" };
          }
          if (!a.cam || !b.cam || keyCost(a.cam, b.cam) > 0.14)
            return {
              preset: "Fade",
              bars: 2,
              beatmatch: pct <= 0.04,
              manual: true,
              reason: !a.cam || !b.cam ? "key unavailable" : "check harmony by ear"
            };
          const minRunway = Math.min(outroRunway(a), introRunway(b));
          if ((pct == null || pct <= 0.04) && !offWheel(a.cam, b.cam) && vClash < 0.6 && mud < 0.45 && minRunway >= 0.62) {
            return {
              preset: "Blend",
              bars: can16 && minRunway >= 0.72 ? 16 : 8,
              beatmatch: true,
              manual: false,
              reason: "clean extended blend"
            };
          }
          if (eDelta > 0.06 && (pct == null || pct <= 0.06)) {
            return { preset: "Rise", bars: can16 && minRunway >= 0.5 ? 8 : 4, beatmatch: true, manual: false, reason: "energy lift" };
          }
          if (eDelta < -0.06 && (pct == null || pct <= 0.06)) {
            return { preset: "Wave", bars: can16 && minRunway >= 0.5 ? 8 : 4, beatmatch: true, manual: false, reason: "cooldown sweep" };
          }
          if (vClash >= 0.85 || mud >= 0.75) {
            return { preset: "Fade", bars: 4, beatmatch: pct == null || pct <= 0.06, manual: offWheel(a.cam, b.cam) || mud >= 1.1, reason: "dense vocal/mix boundary" };
          }
          return {
            preset: "Fade",
            bars: can16 && minRunway >= 0.5 ? 8 : 4,
            beatmatch: pct == null || pct <= 0.08,
            manual: false,
            reason: "balanced crossfade"
          };
        }
        function overlapAlpha(advice) {
          if (!advice) return 0.65;
          if (advice.bars === 0) return 0;
          if (advice.preset === "Slam") return 0.18;
          if (advice.preset === "Smooth Crossfade") return 0.22;
          if (advice.preset === "Melt") return 0.35;
          if (advice.preset === "Fade") return advice.bars <= 4 ? 0.5 : 0.7;
          if (advice.preset === "Rise" || advice.preset === "Wave") return 0.78;
          return advice.bars <= 4 ? 0.5 : 1;
        }
        function analyzeTransitions(tracks, o) {
          const plan = [];
          for (let i = 1; i < o.length; i++) {
            const a = tracks[o[i - 1]], b = tracks[o[i]];
            plan.push({
              index: i,
              from: a.title || "Untitled",
              to: b.title || "Untitled",
              ...suggestSpotifyTransition(a, b)
            });
          }
          return plan;
        }
        function perceptualEdgeCost(a, b, eDelta, dna) {
          const kC = keyCost(a.cam, b.cam, { a, b, energyDelta: eDelta });
          const knownKeyC = a.cam && b.cam ? kC : 0;
          const vClash = vocalClashCost(a, b, knownKeyC);
          const mud = densityMudCost(a, b);
          const rC = rhythmCost(a, b);
          const cPhrase = phrasingCost(a, b);
          const cVibe = vibeCost(a, b);
          const cStep = Math.abs(eDelta) > 0.22 ? 1.2 * (Math.abs(eDelta) - 0.22) : 0;
          const advice = suggestSpotifyTransition(a, b);
          const alpha = Math.max(0.5, overlapAlpha(advice));
          let fBpm = 0.15;
          if (validBpm(a.bpm) && validBpm(b.bpm)) {
            const { pct, mult } = bpmDiffPct(a.bpm, b.bpm);
            const fa = grooveFamily(a), fb = grooveFamily(b);
            const minQ = Math.min(gridStability(a), gridStability(b));
            let pCurve = 0;
            if (pct <= 0.025) {
              pCurve = 0;
            } else if (pct <= 0.04) {
              const u = (pct - 0.025) / 0.015;
              pCurve = 0.16 * u * u;
            } else if (pct <= 0.06) {
              const u = (pct - 0.04) / 0.02;
              pCurve = 0.16 + 0.49 * (0.45 * u + 0.55 * u * u);
            } else if (pct <= 0.1) {
              const u = (pct - 0.06) / 0.04;
              pCurve = 0.65 + 1.5 * (0.35 * u + 0.65 * u * u);
            } else {
              pCurve = Math.min(3.6, 2.15 + 12 * (pct - 0.1));
            }
            let pHalf = 0;
            if (mult !== 1) {
              const compatHalf = fa === fb || fa === "urban_rhythmic" && fb === "bass_fast" || fa === "bass_fast" && fb === "urban_rhythmic" || fa === "club_quantized" && fb === "bass_fast" || fa === "bass_fast" && fb === "club_quantized" || (fa === "pop_club" && fb === "bass_fast" || fa === "bass_fast" && fb === "pop_club") && minQ >= 0.6 || (fa === "urban_rhythmic" && fb === "pop_club" || fa === "pop_club" && fb === "urban_rhythmic") && minQ >= 0.55;
              pHalf = compatHalf ? 0.55 : 1.45;
            }
            const pMeter = num(a.timeSignature) && a.timeSignature > 0 && num(b.timeSignature) && b.timeSignature > 0 && a.timeSignature !== b.timeSignature ? 1.6 : 0;
            fBpm = fa === "beatless" || fb === "beatless" ? 0.25 * pCurve + pMeter : Math.min(3.6, pCurve + pHalf + pMeter);
          }
          const keyAtten = alpha <= 0.25 ? 0.5 : 0.6 + 0.4 * alpha;
          let fKey = 0.1;
          if (a.cam && b.cam) {
            if (kC <= 0.14) fKey = 0;
            else if (kC <= 0.46) fKey = 0.35 * (kC - 0.14) * keyAtten;
            else fKey = (0.112 + (kC - 0.46)) * keyAtten;
          }
          const fRhythm = 0.35 * Math.max(0, rC - 0.45);
          const vibeScale = dna.mixProfile === "open_format" ? 0.16 : dna.mixProfile === "groove_cut" || dna.mixProfile === "pop_vocal" ? 0.2 : 0.25;
          const fVibe = vibeScale * Math.max(0, cVibe - 0.85);
          const fVocal = knownKeyC >= 1 ? alpha * 0.35 * vClash : alpha * (num(a.vocalActivity) && num(b.vocalActivity) ? 0.32 * Math.max(0, vClash - 1.4) : 0.08 * Math.max(0, vClash - 1.8));
          const fBoundary = knownKeyC >= 1 ? alpha * 0.22 * Math.max(0, mud + cPhrase - 0.7) : alpha * 0.06 * Math.max(0, mud + cPhrase - 1.4);
          return {
            kC,
            vClash,
            mud,
            rC,
            cVibe,
            edgeCost: fBpm + fKey + fRhythm + fVibe + 0.55 * cStep + fVocal + fBoundary
          };
        }
        function check(tracks, o, opts = {}) {
          let basicPairs = 0, measuredPairs = 0, cuePairs = 0;
          let off = 0, keyPairs = 0, twins = 0, badBpmJumps = 0, artistPingPongs = 0, artistPairs = 0;
          let vocalClashes = 0, muddyTransitions = 0, driftClashes = 0;
          let bpmPctSum = 0, bpmPctCount = 0, maxBpmDiffPct = 0;
          let energyStepSum = 0, energyStepCount = 0;
          let vibeSum = 0, totalTransitionCost = 0, fluidityCostSum = 0, clunkers = 0;
          const dna = opts.dna || analyzePlaylist(tracks);
          const weights = PROFILE_WEIGHTS[dna.mixProfile] || PROFILE_WEIGHTS.balanced;
          const artistLists = tracks.map(trackArtistKeys);
          const energies = tracks.map(dancefloorEnergy);
          const edgeQualities = [];
          for (let i = 1; i < o.length; i++) {
            const a = tracks[o[i - 1]], b = tracks[o[i]];
            const ea = energies[o[i - 1]], eb = energies[o[i]];
            const eDelta = ea != null && eb != null ? eb - ea : 0;
            if (a.cam && b.cam) {
              keyPairs++;
              if (offWheel(a.cam, b.cam)) off++;
              if (keyCost(a.cam, b.cam) <= 0.14) basicPairs++;
              if (validBpm(a.bpm) && validBpm(b.bpm)) measuredPairs++;
            }
            if (num(a.cueFadeOut) && a.durationMs > 0 && num(b.cueFadeIn)) cuePairs++;
            if (baseTitle(a) && baseTitle(a) === baseTitle(b)) twins++;
            const { pct } = bpmDiffPct(a.bpm, b.bpm);
            if (pct != null) {
              bpmPctSum += pct;
              bpmPctCount++;
              if (pct > maxBpmDiffPct) maxBpmDiffPct = pct;
              if (pct > 0.06) badBpmJumps++;
            }
            if (ea != null && eb != null) {
              energyStepSum += Math.abs(eDelta);
              energyStepCount++;
            }
            const pe = perceptualEdgeCost(a, b, eDelta, dna);
            if (pe.vClash >= 1.8) vocalClashes++;
            if (pe.mud >= 0.75) muddyTransitions++;
            if (pe.rC >= 1.2) driftClashes++;
            if (pe.edgeCost > 1.6) clunkers++;
            vibeSum += pe.cVibe;
            totalTransitionCost += transitionCost(a, b, eDelta, weights);
            fluidityCostSum += pe.edgeCost;
            edgeQualities.push(Math.exp(-pe.edgeCost / 2.2));
            const hasA = artistLists[o[i - 1]].length > 0;
            const hasB = artistLists[o[i]].length > 0;
            if (hasA && hasB) artistPairs++;
            if (hasArtistOverlap(artistLists[o[i - 1]], artistLists[o[i]])) artistPingPongs++;
            else if (i >= 2 && hasArtistOverlap(artistLists[o[i - 2]], artistLists[o[i]])) artistPingPongs++;
          }
          const edges = Math.max(1, o.length - 1);
          const avgFluidityCost = fluidityCostSum / edges;
          const meanQ = edgeQualities.length ? edgeQualities.reduce((s, v) => s + v, 0) / edgeQualities.length : 1;
          const clunkerRate = clunkers / edges;
          const qAbs = meanQ * (1 - 0.22 * clunkerRate);
          let fluidityNorm = qAbs;
          if (o.length >= 6) {
            const m = o.length;
            const sigs = o.map((idx) => {
              const t = tracks[idx];
              return t.uri || `${t.title || ""}|${(t.artists || []).join(",")}|${t.bpm ?? ""}|${t.energy ?? ""}|${t.cam ? camStr(t.cam) : ""}`;
            });
            const canon = Array.from({ length: m }, (_, k) => k).sort((a, b) => sigs[a] < sigs[b] ? -1 : sigs[a] > sigs[b] ? 1 : 0).map((k) => o[k]);
            const sampleCount = Math.min(m - 1, 18);
            let randSum = 0, randSqSum = 0, randN = 0, lbSum = 0;
            const stride = m > 1 ? Math.max(1, Math.floor(m / sampleCount)) : 1;
            for (let u = 0; u < m; u++) {
              const tu = tracks[canon[u]];
              const eu = energies[canon[u]];
              let bestU = Infinity;
              for (let s = 1; s <= sampleCount; s++) {
                const v = (u + s * stride + (u * 7 + s * 13) % Math.max(1, stride)) % m;
                if (v === u) continue;
                const tv = tracks[canon[v]];
                const ev = energies[canon[v]];
                const c = perceptualEdgeCost(tu, tv, eu != null && ev != null ? ev - eu : 0, dna).edgeCost;
                randSum += c;
                randSqSum += c * c;
                randN++;
                if (c < bestU) bestU = c;
              }
              if (bestU < Infinity) lbSum += bestU;
            }
            if (randN > 0) {
              const muRand = randSum / randN;
              const varPl = Math.max(0, randSqSum / randN - muRand * muRand);
              const cLB = lbSum / m;
              const gamma = varPl / (varPl + 0.35);
              const denom = muRand - cLB;
              const eOrder = denom > 1e-4 ? clip((muRand - avgFluidityCost) / denom, 0, 1) : qAbs;
              const beta = 0.18;
              fluidityNorm = (1 - beta * gamma) * qAbs + beta * gamma * eOrder;
              if (avgFluidityCost <= cLB + 0.03) fluidityNorm = Math.max(fluidityNorm, qAbs);
            }
          }
          const fluidityScore = Math.round(clip(100 * fluidityNorm, 0, 100));
          const complete = o.length === tracks.length && new Set(o).size === tracks.length;
          const arcTracks = o.map((i) => tracks[i]).filter((t) => t.mixable !== false && !(t.speechiness > 0.66));
          const ranks = energyRank(arcTracks);
          const preset = !opts.preset || opts.preset === "auto" ? dna.recommendedPreset === "journey" ? "auto" : dna.recommendedPreset : opts.preset;
          const errors = ranks.map((r, i) => r == null ? null : Math.abs(r - target(i / Math.max(1, ranks.length - 1), ranks.length, preset))).filter(num);
          const arcFit = errors.length >= 3 && new Set(ranks.filter(num)).size > 1 ? Math.round(100 * (1 - errors.reduce((a, b) => a + b, 0) / errors.length)) : null;
          const coverage = {
            pairs: Math.max(0, o.length - 1),
            measuredPairs,
            cuePairs,
            total: tracks.length,
            tempo: tracks.filter((t) => validBpm(t.bpm)).length,
            key: tracks.filter((t) => t.cam).length,
            cues: tracks.filter((t) => num(t.cueFadeIn) || num(t.cueFadeOut)).length,
            vocal: tracks.filter((t) => t.vocalActivity != null).length,
            mixability: tracks.filter((t) => typeof t.mixable === "boolean").length
          };
          return {
            off,
            basicPairs,
            keyPairs,
            twins,
            complete,
            bpmPairs: bpmPctCount,
            badBpmJumps,
            artistPairs,
            artistPingPongs,
            vocalClashes,
            muddyTransitions,
            driftClashes,
            fluidityScore: bpmPctCount || keyPairs || energyStepCount ? fluidityScore : null,
            arcFit,
            coverage,
            meanEnergyStep: energyStepCount ? energyStepSum / energyStepCount : null,
            avgBpmDiffPct: bpmPctCount ? bpmPctSum / bpmPctCount : 0,
            maxBpmDiffPct,
            avgVibeDiff: o.length > 1 ? vibeSum / edges : 0,
            totalTransitionCost
          };
        }
        return {
          camelot,
          parseCamelot,
          camStr,
          keyCost,
          offWheel,
          classifyStructure,
          introRunway,
          outroRunway,
          runwayPrior,
          gridStability,
          effectiveBpm,
          tempoLane,
          grooveFamily,
          rhythmCost,
          bpmDiffPct,
          foldBpm,
          bpmCost,
          boundaryVocal,
          vocalClashCost,
          repairVocalRuns,
          phrasingCost,
          boundaryDensity,
          densityMudCost,
          vibeCost,
          PROFILE_WEIGHTS,
          transitionCost,
          dancefloorEnergy,
          energyRank,
          target,
          ARC_PRESETS,
          VIBE_ARCHETYPES,
          classifyTrackVibe,
          filterVibeScores,
          analyzePlaylist,
          baseTitle,
          clusterPockets,
          order,
          suggestSpotifyTransition,
          overlapAlpha,
          analyzeTransitions,
          check
        };
      }
      var _builtCore = buildWayfinderCore();
      var WayfinderCore3 = Object.assign(_builtCore, { _factory: buildWayfinderCore, _defaultOrder: _builtCore.order });
      if (typeof module !== "undefined") module.exports = WayfinderCore3;
    }
  });

  // src/crawler.js
  var require_crawler = __commonJS({
    "src/crawler.js"(exports, module) {
      var WayfinderCrawler2 = (() => {
        const VARIOUS_ARTISTS_ID = "spotify:artist:0LyfQWJT6nXafLPZqxe9Of";
        const MODES = {
          tight: {
            label: "Tight (On-Vibe)",
            alpha: 0.38,
            betaShift: -0.06,
            sigmaVibe: 1.85,
            omega: 0.44,
            vibeMin: 0.8,
            mmrLambda: 0.8,
            quotas: [0.65, 0.25, 0.1, 0],
            maxAlbumsPerArtist: 2,
            maxRelatedExpand: 8
          },
          balanced: {
            label: "Balanced Discovery",
            alpha: 0.28,
            betaShift: 0.02,
            sigmaVibe: 2.25,
            omega: 0.34,
            vibeMin: 0.62,
            mmrLambda: 0.7,
            quotas: [0.45, 0.35, 0.15, 0.05],
            maxAlbumsPerArtist: 3,
            maxRelatedExpand: 12
          },
          deep: {
            label: "Deep Cuts (Underground)",
            alpha: 0.2,
            betaShift: 0.18,
            sigmaVibe: 2.5,
            omega: 0.28,
            vibeMin: 0.6,
            mmrLambda: 0.58,
            quotas: [0.3, 0.35, 0.25, 0.1],
            maxAlbumsPerArtist: 4,
            maxRelatedExpand: 14
          }
        };
        const EDGE_TAU = {
          producer: 0.95,
          primary_artist: 0.9,
          related_artist: 0.85,
          imprint_label: 0.75,
          writer: 0.65,
          album_sibling: 0.62,
          micro_genre: 0.6,
          featured_artist: 0.5,
          track_sim: 0.82
        };
        const MAJOR_LABEL_RE = /\b(universal|sony\s+music|warner|atlantic|republic|interscope|columbia|rca\s+records|capitol|def\s+jam|epic\s+records|virgin|emi|umg|sme|wmg|polydor|island\s+records|geffen|arista|elektra|parlophone)\b/i;
        const ETI_EXTRACT_RE = /\(([^)]+)\)|\[([^\]]+)\]|\s+-\s+(.+)$/g;
        const VARIANT_ETI_RE = new RegExp(
          "\\b(?:" + [
            "sped\\s*up",
            "speed\\s*up",
            "slowed(?:\\s*(?:\\+|&|and|n|')\\s*reverb)?",
            "nightcore",
            "8d\\s*audio",
            "432\\s*hz",
            "pitched\\s*(?:up|down)",
            "chopped\\s*(?:&|and|n|'n'?)\\s*screwed",
            "tiktok\\s*(?:version|edit|remix)",
            "karaoke",
            "instrumental(?:\\s*version)?",
            "a\\s*cappella",
            "acapella",
            "clean(?:\\s*(?:version|edit|radio))?",
            "radio\\s*edit",
            "edited",
            "censored",
            "commentary",
            "track\\s*by\\s*track",
            "interview",
            "voice\\s*memo",
            "demo(?:\\s*version)?",
            "rehearsal",
            "outtake",
            "alternate\\s*take",
            "live(?:\\s+(?:at|in|from|on|version|session|recording))?",
            "unplugged",
            "tiny\\s*desk",
            "bbc\\s*radio\\s*1",
            "spotify\\s*singles?"
          ].join("|") + ")\\b",
          "i"
        );
        const HOLIDAY_HARD_RE = /\b(christmas|x-?mas|jingle\s*bells?|santa\s*claus|mistletoe|silent\s*night|feliz\s*navidad|navidad|winter\s*wonderland|sleigh\s*ride|reindeer|yuletide|hanukkah|chanukah|kwanzaa|holly\s*jolly|deck\s*the\s*halls|o\s*holy\s*night|frosty\s*the\s*snowman|rudolph|merry\s*little|no[eë]l)\b/i;
        const HOLIDAY_SOFT_RE = /\b(holiday|winter|festive|carol|snowfall)\b/i;
        const HOLIDAY_ALBUM_RE = /\b(christmas|x-?mas|holiday\s*(?:hits|classics|album|ep|special)|merry|festive|winter\s*wonderland|navidad)\b/i;
        const SOUNDTRACK_RE = /\b((?:original\s+(?:motion\s+picture|television|series|game|broadway|cast)\s+)?(?:soundtrack|score|o\.?s\.?t\.?)|from\s+the\s+(?:motion\s+picture|netflix|hbo|disney|film|movie|series|video\s+game)|music\s+(?:from|inspired\s+by)\s+the|main\s+title\s+theme|end\s+credits|score\s+suite)\b/i;
        const NON_MUSIC_RE = /\b(white\s*noise|brown\s*noise|pink\s*noise|rain\s*sounds?|ocean\s*waves|binaural\s*beats?|sleep\s*(?:sounds?|music)|guided\s*meditation|asmr|audiobook|podcast|stand-?up\s*comedy|chapter\s*\d+)\b/i;
        const SKIT_ETI_RE = /\b(skit|interlude)\b/i;
        const SUPER_GENRE_RULES = [
          ["hip-hop-trap", /\b(trap|hip\s*hop|rap|drill|plugg|rage|grime|boom\s*bap|gangsta|southern|atl|memphis|phonk|cloud\s*rap)\b/i],
          ["rnb-soul", /\b(r&b|rnb|soul|neo\s*soul|funk|motown|quiet\s*storm|contemporary\s*r&b)\b/i],
          ["latin-urban", /\b(reggaeton|urbano|latin|dembow|corrido|banda|bachata|salsa|cumbia|perreo|trap\s*latino)\b/i],
          ["electronic-club", /\b(house|techno|trance|edm|electro|dubstep|drum\s*and\s*bass|dnb|jungle|garage|ukg|hardstyle|industrial|ambient|idm|synthwave|breakbeat|disco|nu-?disco)\b/i],
          ["rock-alt", /\b(rock|metal|punk|grunge|shoegaze|post-?punk|emo|britpop|indie\s*rock|garage\s*rock|psychedelic|prog|hardcore)\b/i],
          ["pop", /\b(pop|dance\s*pop|synth-?pop|electropop|k-?pop|j-?pop|teen\s*pop|hyperpop|dream\s*pop|art\s*pop)\b/i],
          ["indie-folk", /\b(indie|folk|singer-?songwriter|americana|bedroom|lo-?fi|acoustic)\b/i],
          ["country", /\b(country|bluegrass|honky\s*tonk|outlaw\s*country|nashville)\b/i],
          ["jazz-classical", /\b(jazz|blues|bossa|classical|orchestra|opera|piano|chamber|soundtrack)\b/i],
          ["afro-caribbean", /\b(afrobeats?|afropop|amapiano|dancehall|reggae|dub|soca|calypso)\b/i]
        ];
        const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
        const fin = (x) => typeof x === "number" && Number.isFinite(x);
        function normalizeTitle(title) {
          return String(title || "").toLowerCase().replace(/\s*[\(\[]([^)\]]*(remaster|radio\s*edit|single\s*version|album\s*version|explicit|clean|deluxe|bonus|feat\.?|ft\.?|with\s+|mono|stereo|\d{4})[^)\]]*)[\)\]]/gi, "").replace(/\s*-\s*(remaster(ed)?|radio\s*edit|single\s*version|\d{4}\s*remaster).*$/i, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
        }
        function primaryArtistKey(track) {
          const first = track?.artists && track.artists[0] || "";
          return String(first).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
        }
        function trackDedupKey(track) {
          if (track?.isrc) return `isrc:${String(track.isrc).toUpperCase()}`;
          const a = primaryArtistKey(track);
          const t = normalizeTitle(track?.title || track?.name || "");
          if (a && t) return `at:${a}::${t}`;
          return track?.uri || track?.id || "";
        }
        function trackIdFromUri(uri) {
          if (!uri) return "";
          const s = String(uri);
          const m = s.match(/spotify:track:([a-zA-Z0-9]+)/) || s.match(/track\/([a-zA-Z0-9]+)/);
          return m ? m[1] : /^[a-zA-Z0-9]{22}$/.test(s) ? s : "";
        }
        function artistIdFromUri(uri) {
          if (!uri) return "";
          const s = String(uri);
          const m = s.match(/spotify:artist:([a-zA-Z0-9]+)/) || s.match(/artist\/([a-zA-Z0-9]+)/);
          return m ? m[1] : "";
        }
        function extractETI(title) {
          const parts = [];
          const s = String(title || "");
          let m;
          ETI_EXTRACT_RE.lastIndex = 0;
          while ((m = ETI_EXTRACT_RE.exec(s)) !== null) {
            const seg = (m[1] || m[2] || m[3] || "").trim();
            if (seg) parts.push(seg);
          }
          return parts;
        }
        function toSuperGenres(genres) {
          const set = /* @__PURE__ */ new Set();
          for (const raw of genres || []) {
            const g = String(raw || "").trim();
            if (!g) continue;
            for (const [sg, re] of SUPER_GENRE_RULES) {
              if (re instanceof RegExp && re.test(g)) set.add(sg);
            }
          }
          return set;
        }
        function jaccardSets(a, b) {
          if (!a?.size || !b?.size) return 0;
          let inter = 0;
          for (const x of a) if (b.has(x)) inter++;
          const union = a.size + b.size - inter;
          return union > 0 ? inter / union : 0;
        }
        function available(t) {
          return t?.isPlayable !== false && t?.is_playable !== false && t?.playability?.playable !== false && t?.isLocal !== true && t?.is_local !== true && !t?.restrictions?.reason;
        }
        function isCleanTrack(track, opts = {}) {
          if (!track?.uri || !/^spotify:track:[a-zA-Z0-9_]+$/.test(track.uri)) return false;
          if (!available(track)) return false;
          const albType = String(track.albumType || track.album_type || "").toLowerCase();
          if (albType === "compilation") return false;
          const aIds = track.artistIds || [];
          const albArtists = track.albumArtistIds || [];
          if (aIds.includes(VARIOUS_ARTISTS_ID) || albArtists.includes(VARIOUS_ARTISTS_ID)) return false;
          if ((track.artists || []).some((n) => /^various artists$/i.test(String(n || "")))) return false;
          const maxDur = opts.allowLong ? 9e5 : 54e4;
          if (fin(track.durationMs) && (track.durationMs < 75e3 || track.durationMs > maxDur)) return false;
          const title = String(track.title || track.name || "");
          const albumName = String(track.albumName || "");
          const combined = `${title} ${albumName}`;
          if (NON_MUSIC_RE.test(combined)) return false;
          if (!opts.seedIsHoliday) {
            if (HOLIDAY_HARD_RE.test(combined)) return false;
            if (HOLIDAY_SOFT_RE.test(title) && HOLIDAY_ALBUM_RE.test(albumName)) return false;
            if (HOLIDAY_ALBUM_RE.test(albumName)) return false;
          }
          const etis = extractETI(title);
          for (const seg of etis) {
            if (VARIANT_ETI_RE.test(seg)) return false;
            if (SKIT_ETI_RE.test(seg) && (!fin(track.durationMs) || track.durationMs < 11e4)) return false;
          }
          if (/\b(sped\s*up|slowed\s*(?:\+|&|and)\s*reverb|karaoke|nightcore|8d\s*audio)\b/i.test(combined)) return false;
          if (SOUNDTRACK_RE.test(combined)) {
            const seedScene = opts.seedSceneArtists;
            const primaryAlbArt = albArtists[0] || aIds[0];
            if (!seedScene || !primaryAlbArt || !seedScene.has(primaryAlbArt)) return false;
          }
          return true;
        }
        function dedupeCandidates(candidates) {
          const byIsrc = /* @__PURE__ */ new Map();
          const byKey = /* @__PURE__ */ new Map();
          const better = (a, b) => {
            const expA = a.track?.explicit === true ? 1 : 0;
            const expB = b.track?.explicit === true ? 1 : 0;
            if (expA !== expB) return expA > expB;
            const albA = String(a.track?.albumType || "").toLowerCase() === "album" ? 1 : 0;
            const albB = String(b.track?.albumType || "").toLowerCase() === "album" ? 1 : 0;
            if (albA !== albB) return albA > albB;
            const yA = fin(a.track?.year) ? a.track.year : 9999;
            const yB = fin(b.track?.year) ? b.track.year : 9999;
            if (yA !== yB && Math.abs(yA - yB) >= 1 && yA < 9999 && yB < 9999) return yA < yB;
            return (a.rel ?? a.debiased ?? 0) > (b.rel ?? b.debiased ?? 0);
          };
          for (const c of candidates) {
            const isrc = c.track?.isrc ? String(c.track.isrc).toUpperCase() : null;
            if (isrc) {
              const prev = byIsrc.get(isrc);
              if (!prev || better(c, prev)) byIsrc.set(isrc, c);
            } else {
              const key = trackDedupKey(c.track);
              const prev = byKey.get(key);
              if (!prev || better(c, prev)) byKey.set(key, c);
            }
          }
          const merged = /* @__PURE__ */ new Map();
          for (const c of [...byIsrc.values(), ...byKey.values()]) {
            const a = primaryArtistKey(c.track);
            const t = normalizeTitle(c.track?.title || c.track?.name || "");
            const normKey = a && t ? `at:${a}::${t}` : trackDedupKey(c.track);
            const prev = merged.get(normKey);
            if (!prev || better(c, prev)) merged.set(normKey, c);
          }
          return [...merged.values()];
        }
        const PRIOR_WEIGHTS = [1.45, 1.5, 1.2, 1, 1.25, 1.05, 0.85, 0.8];
        const PRIOR_STD = [0.22, 0.2, 0.16, 0.24, 0.28, 0.26, 0.14, 0.8];
        function bpmOctaveDiff(logA, logB) {
          const d0 = Math.abs(logA - logB);
          const d1 = Math.abs(logA - logB - 1);
          const dm1 = Math.abs(logA - logB + 1);
          return Math.min(d0, d1, dm1);
        }
        function extractVibeVector(track) {
          const bpm = fin(track?.bpm) && track.bpm > 30 && track.bpm < 260 ? Math.log2(track.bpm) : null;
          const vals = [
            bpm,
            fin(track?.energy) ? clamp(track.energy, 0, 1) : null,
            fin(track?.danceability) ? clamp(track.danceability, 0, 1) : null,
            fin(track?.valence) ? clamp(track.valence, 0, 1) : null,
            fin(track?.acousticness) ? clamp(track.acousticness, 0, 1) : null,
            fin(track?.instrumentalness) ? clamp(track.instrumentalness, 0, 1) : null,
            fin(track?.speechiness) ? clamp(track.speechiness, 0, 1) : null,
            fin(track?.year) && track.year > 1920 && track.year < 2100 ? (track.year - 2e3) / 15 : null
          ];
          let present = 0;
          for (let i = 0; i < vals.length; i++) if (vals[i] != null) present++;
          return { vals, present };
        }
        function weightedDistSq(vA, vB, varArr) {
          let sum = 0, usedW = 0, totalW = 0;
          for (let i = 0; i < PRIOR_WEIGHTS.length; i++) {
            totalW += PRIOR_WEIGHTS[i];
            if (vA.vals[i] == null || vB.vals[i] == null) continue;
            const diff = i === 0 ? bpmOctaveDiff(vA.vals[i], vB.vals[i]) : vA.vals[i] - vB.vals[i];
            const v = varArr ? varArr[i] : PRIOR_STD[i] * PRIOR_STD[i];
            sum += PRIOR_WEIGHTS[i] * (diff * diff / Math.max(1e-4, v));
            usedW += PRIOR_WEIGHTS[i];
          }
          if (usedW < 1e-6) return null;
          return sum * (totalW / usedW);
        }
        function fitCluster(vecs) {
          const d = PRIOR_WEIGHTS.length;
          const n = vecs.length;
          const mean = new Array(d).fill(null);
          const variance = new Array(d).fill(0);
          const lambda = d / (n + d);
          for (let i = 0; i < d; i++) {
            const xs = [];
            for (const v of vecs) if (v.vals[i] != null) xs.push(v.vals[i]);
            if (!xs.length) {
              variance[i] = PRIOR_STD[i] * PRIOR_STD[i];
              continue;
            }
            if (i === 0) {
              const ref = xs[0];
              let s = 0;
              for (const x of xs) {
                let folded = x;
                if (Math.abs(x - 1 - ref) < Math.abs(folded - ref)) folded = x - 1;
                if (Math.abs(x + 1 - ref) < Math.abs(folded - ref)) folded = x + 1;
                s += folded;
              }
              mean[i] = s / xs.length;
            } else {
              mean[i] = xs.reduce((a, b) => a + b, 0) / xs.length;
            }
            let ss = 0;
            for (const x of xs) {
              const diff = i === 0 ? bpmOctaveDiff(x, mean[i]) : x - mean[i];
              ss += diff * diff;
            }
            const empVar = xs.length > 1 ? ss / (xs.length - 1) : PRIOR_STD[i] * PRIOR_STD[i];
            const priorVar = PRIOR_STD[i] * PRIOR_STD[i];
            variance[i] = Math.max(priorVar * 0.28, (1 - lambda) * empVar + lambda * priorVar);
          }
          return { mean: { vals: mean, present: mean.filter((x) => x != null).length }, variance };
        }
        function fitVibeModel(seedTracks) {
          const vecs = (seedTracks || []).map(extractVibeVector).filter((v) => v.present >= 2);
          if (!vecs.length) return { clusters: [], hasFeatures: false };
          if (vecs.length >= 4) {
            let maxD = -1, p1 = 0, p2 = 1, sumD = 0, pairs = 0;
            for (let i = 0; i < vecs.length; i++) {
              for (let j = i + 1; j < vecs.length; j++) {
                const d2 = weightedDistSq(vecs[i], vecs[j], null);
                if (d2 == null) continue;
                const dist = Math.sqrt(d2);
                sumD += dist;
                pairs++;
                if (dist > maxD) {
                  maxD = dist;
                  p1 = i;
                  p2 = j;
                }
              }
            }
            const meanDist = pairs ? sumD / pairs : 0;
            if (meanDist > 2.55 && maxD > 3.6) {
              let cA = vecs[p1], cB = vecs[p2];
              let gA = [], gB = [];
              for (let iter = 0; iter < 4; iter++) {
                gA = [];
                gB = [];
                for (const v of vecs) {
                  const dA = weightedDistSq(v, cA, null) ?? 0;
                  const dB = weightedDistSq(v, cB, null) ?? 0;
                  if (dA <= dB) gA.push(v);
                  else gB.push(v);
                }
                if (!gA.length || !gB.length) break;
                cA = fitCluster(gA).mean;
                cB = fitCluster(gB).mean;
              }
              if (gA.length >= 2 && gB.length >= 2) {
                return { clusters: [fitCluster(gA), fitCluster(gB)], hasFeatures: true, multimodal: true };
              }
            }
          }
          return { clusters: [fitCluster(vecs)], hasFeatures: true, multimodal: false };
        }
        function vibeGate(track, model, sigma = 2.25) {
          if (!model?.hasFeatures || !model.clusters?.length) return 0.72;
          const vec = extractVibeVector(track);
          if (vec.present < 2) return 0.62;
          let bestGate = 0;
          const denom = 2 * sigma * sigma;
          for (const c of model.clusters) {
            const d2 = weightedDistSq(vec, c.mean, c.variance);
            if (d2 == null) continue;
            const normD2 = d2 / PRIOR_WEIGHTS.length;
            const g = Math.exp(-normD2 / denom);
            if (g > bestGate) bestGate = g;
          }
          return clamp(bestGate, 0.02, 1);
        }
        function cosineSimVibe(trackA, trackB) {
          const vA = extractVibeVector(trackA);
          const vB = extractVibeVector(trackB);
          let dot = 0, nA = 0, nB = 0, dims = 0;
          for (let i = 0; i < PRIOR_WEIGHTS.length; i++) {
            if (vA.vals[i] == null || vB.vals[i] == null) continue;
            const a = i === 0 ? (vA.vals[i] - 6.9) / PRIOR_STD[0] : (vA.vals[i] - 0.5) / PRIOR_STD[i];
            const b = i === 0 ? (vB.vals[i] - 6.9) / PRIOR_STD[0] : (vB.vals[i] - 0.5) / PRIOR_STD[i];
            const w = PRIOR_WEIGHTS[i];
            dot += w * a * b;
            nA += w * a * a;
            nB += w * b * b;
            dims++;
          }
          if (dims < 2 || nA < 1e-6 || nB < 1e-6) return 0.5;
          return clamp((dot / Math.sqrt(nA * nB) + 1) / 2, 0, 1);
        }
        class MusicGraph {
          constructor() {
            this.nodes = /* @__PURE__ */ new Map();
            this.adj = /* @__PURE__ */ new Map();
            this.collabPairs = /* @__PURE__ */ new Map();
            this.relatedMap = /* @__PURE__ */ new Map();
            this.artistNeighbors = /* @__PURE__ */ new Map();
            this.artistGenres = /* @__PURE__ */ new Map();
          }
          ensureNode(id, type, data = null, round = 0) {
            if (!id) return null;
            let node = this.nodes.get(id);
            if (!node) {
              node = { id, type, data: data || {}, round, inDeg: 0 };
              this.nodes.set(id, node);
              this.adj.set(id, /* @__PURE__ */ new Map());
            } else {
              if (data) {
                const present = Object.entries(data).filter(([, value]) => value != null && value !== "");
                node.data = { ...node.data, ...Object.fromEntries(present) };
              }
              if (round < node.round) node.round = round;
            }
            return node;
          }
          addEdge(u, v, rawWeight, edgeType, bidirectional = true) {
            if (!u || !v || u === v || !(rawWeight > 0)) return;
            const tau = EDGE_TAU[edgeType] ?? 0.6;
            const w = rawWeight * tau;
            const addDir = (from, to) => {
              const nbrs = this.adj.get(from);
              if (!nbrs) return;
              const prev = nbrs.get(to);
              if (!prev) {
                nbrs.set(to, { weight: w, types: /* @__PURE__ */ new Set([edgeType]) });
                const target = this.nodes.get(to);
                if (target) target.inDeg++;
              } else {
                prev.weight += w;
                prev.types.add(edgeType);
              }
            };
            addDir(u, v);
            if (bidirectional) addDir(v, u);
          }
          recordCollab(artistIds, recording) {
            const unique = [...new Set((artistIds || []).filter(Boolean))];
            if (unique.length < 2) return;
            const primary = unique[0];
            for (let i = 0; i < unique.length; i++) {
              for (let j = i + 1; j < unique.length; j++) {
                const a = unique[i], b = unique[j];
                const [lo, hi] = a < b ? [a, b] : [b, a];
                const key = `${lo}|${hi}`;
                let rec = this.collabPairs.get(key);
                if (!rec) {
                  rec = { recordings: /* @__PURE__ */ new Set(), count: 0, loOnHi: false, hiOnLo: false };
                  this.collabPairs.set(key, rec);
                }
                const keys = Array.isArray(recording) ? recording : [recording].filter(Boolean);
                const repeated = keys.some((k) => rec.recordings.has(k));
                keys.forEach((k) => rec.recordings.add(k));
                if (repeated) continue;
                rec.count++;
                if (primary === lo) rec.hiOnLo = true;
                if (primary === hi) rec.loOnHi = true;
                if (!this.artistNeighbors.has(a)) this.artistNeighbors.set(a, /* @__PURE__ */ new Set());
                if (!this.artistNeighbors.has(b)) this.artistNeighbors.set(b, /* @__PURE__ */ new Set());
                this.artistNeighbors.get(a).add(b);
                this.artistNeighbors.get(b).add(a);
              }
            }
          }
          getCollabInfo(a, b) {
            if (!a || !b || a === b) return { count: 0, mutual: false };
            const [lo, hi] = a < b ? [a, b] : [b, a];
            const rec = this.collabPairs.get(`${lo}|${hi}`);
            if (!rec) return { count: 0, mutual: false };
            return { count: rec.count, mutual: rec.loOnHi && rec.hiOnLo };
          }
          recordRelated(fromArtist, toArtist) {
            if (!fromArtist || !toArtist || fromArtist === toArtist) return false;
            if (!this.relatedMap.has(fromArtist)) this.relatedMap.set(fromArtist, /* @__PURE__ */ new Set());
            this.relatedMap.get(fromArtist).add(toArtist);
            if (!this.artistNeighbors.has(fromArtist)) this.artistNeighbors.set(fromArtist, /* @__PURE__ */ new Set());
            if (!this.artistNeighbors.has(toArtist)) this.artistNeighbors.set(toArtist, /* @__PURE__ */ new Set());
            this.artistNeighbors.get(fromArtist).add(toArtist);
            this.artistNeighbors.get(toArtist).add(fromArtist);
            return Boolean(this.relatedMap.get(toArtist)?.has(fromArtist));
          }
          isMutualRelated(a, b) {
            return Boolean(this.relatedMap.get(a)?.has(b) && this.relatedMap.get(b)?.has(a));
          }
          seedTriangleCount(artistUri, seedNeighborhood) {
            const nbrs = this.artistNeighbors.get(artistUri);
            if (!nbrs || !seedNeighborhood?.size) return 0;
            let count = 0;
            for (const n of nbrs) {
              if (seedNeighborhood.has(n) && n !== artistUri) count++;
            }
            return count;
          }
          runApproxPPR(seedDist, { alpha = 0.28, eps = 1e-4, gamma = 0.8, seedArtistIds = /* @__PURE__ */ new Set(), seedTrackUris = /* @__PURE__ */ new Set() } = {}) {
            const p = /* @__PURE__ */ new Map();
            const r = /* @__PURE__ */ new Map();
            const pathTypes = /* @__PURE__ */ new Map();
            const queue = [];
            const inQueue = /* @__PURE__ */ new Set();
            for (const [id, mass] of seedDist.entries()) {
              if (!(mass > 0)) continue;
              r.set(id, mass);
              pathTypes.set(id, /* @__PURE__ */ new Set(["seed"]));
              queue.push(id);
              inQueue.add(id);
            }
            let head = 0;
            const maxPushes = 12e3;
            let pushes = 0;
            while (head < queue.length && pushes < maxPushes) {
              const uId = queue[head++];
              inQueue.delete(uId);
              const uNode = this.nodes.get(uId);
              const nbrs = this.adj.get(uId);
              if (!uNode || !nbrs?.size) continue;
              const ru = r.get(uId) || 0;
              const uDeg = Math.max(1, uNode.inDeg || nbrs.size);
              if (ru / uDeg < eps) continue;
              pushes++;
              p.set(uId, (p.get(uId) || 0) + alpha * ru);
              r.set(uId, 0);
              const isSeedOrigin = seedTrackUris.has(uId) || seedArtistIds.has(uId);
              const entries = [];
              let totalW = 0;
              for (const [vId, info] of nbrs.entries()) {
                const vNode = this.nodes.get(vId);
                if (!vNode) continue;
                const onlyFeatured = info.types.size === 1 && info.types.has("featured_artist");
                if (onlyFeatured && !isSeedOrigin) continue;
                const vDeg = Math.max(1, vNode.inDeg || 1);
                const exp = vNode.type === "label" || onlyFeatured ? Math.max(gamma, 1) : gamma * 0.65;
                const w = info.weight / Math.pow(vDeg, exp);
                if (w > 0) {
                  entries.push([vId, w, info.types]);
                  totalW += w;
                }
              }
              if (totalW <= 0) continue;
              const pushMass = (1 - alpha) * ru;
              for (let i = 0; i < entries.length; i++) {
                const [vId, w, types] = entries[i];
                const delta = pushMass * (w / totalW);
                const nextR = (r.get(vId) || 0) + delta;
                r.set(vId, nextR);
                let pt = pathTypes.get(vId);
                if (!pt) {
                  pt = /* @__PURE__ */ new Set();
                  pathTypes.set(vId, pt);
                }
                for (const t of types) pt.add(t);
                const vNode = this.nodes.get(vId);
                const vDeg = Math.max(1, vNode?.inDeg || 1);
                if (nextR / vDeg >= eps && !inQueue.has(vId)) {
                  queue.push(vId);
                  inQueue.add(vId);
                }
              }
            }
            for (const [id, rem] of r.entries()) {
              if (rem > 1e-7) p.set(id, (p.get(id) || 0) + rem * alpha);
            }
            return { p, pathTypes };
          }
        }
        function computeBetaAdapt(seedMeanPop, modeCfg) {
          const base = 0.28 + 0.45 * (1 - clamp(seedMeanPop, 0, 100) / 100) + (modeCfg.betaShift || 0);
          return clamp(base, 0.22, 0.85);
        }
        function debiasFactor(track, crawlInDeg, betaAdapt) {
          const pop = fin(track?.popularity) ? clamp(track.popularity, 0, 100) : 48;
          return 1 / (Math.pow(50 + pop, betaAdapt) * Math.pow(Math.log(2 + Math.max(0, crawlInDeg)), 0.22));
        }
        const artistKey = (tr) => tr.artistIds?.[0] || primaryArtistKey(tr) || tr.uri;
        function selectMMR(rankedCandidates, targetSize, opts = {}) {
          if (targetSize <= 0) return [];
          const K = Math.max(1, targetSize);
          const modeCfg = MODES[opts.mode] || MODES.balanced;
          const lambda = fin(opts.mmrLambda) ? opts.mmrLambda : modeCfg.mmrLambda;
          const maxPerArtist = Math.max(2, opts.maxPerArtist || Math.floor(0.1 * K));
          const seedArtistIds = new Set(opts.seedArtistIds || []);
          const seedArtistCap = opts.singleArtistSeed ? Math.min(3, maxPerArtist) : maxPerArtist;
          const pool = dedupeCandidates(rankedCandidates);
          if (!pool.length) return [];
          const quotas = (opts.quotas || modeCfg.quotas).map((q) => Math.ceil(q * K));
          const roundCounts = [0, 0, 0, 0, 0];
          const artistCounts = /* @__PURE__ */ new Map();
          const albumCounts = /* @__PURE__ */ new Map();
          const selected = [];
          const usedKeys = /* @__PURE__ */ new Set();
          const maxSimilarity = new Float64Array(pool.length);
          let extraSlots = 0;
          const canTake = (tr) => {
            const ak = artistKey(tr);
            const baseCap = seedArtistIds.has(ak) ? seedArtistCap : maxPerArtist;
            if ((artistCounts.get(ak) || 0) >= baseCap + extraSlots) return false;
            const albCap = Math.max(2, Math.ceil(baseCap * 0.75));
            if (tr.album && (albumCounts.get(tr.album) || 0) >= albCap + extraSlots) return false;
            return true;
          };
          const pickOne = (respectQuotas) => {
            let bestIdx = -1;
            let bestScore = -Infinity;
            const lastSelected = selected.length ? selected[selected.length - 1].track : null;
            const lastArtist = lastSelected ? artistKey(lastSelected) : null;
            for (let i = 0; i < pool.length; i++) {
              const c = pool[i];
              const key = trackDedupKey(c.track);
              if (usedKeys.has(key)) continue;
              if (!canTake(c.track)) continue;
              const rBucket = clamp((c.round || 1) - 1, 0, 3);
              if (respectQuotas && roundCounts[rBucket] >= quotas[rBucket]) continue;
              const cArtist = artistKey(c.track);
              const maxSim = maxSimilarity[i];
              const isFeatBridge = lastSelected && (lastSelected.artistIds || []).slice(1).includes(cArtist);
              const backToBackPen = cArtist === lastArtist && !isFeatBridge ? 0.35 : 0;
              const mmr = lambda * c.rel - (1 - lambda) * maxSim - backToBackPen;
              if (mmr > bestScore) {
                bestScore = mmr;
                bestIdx = i;
              }
            }
            if (bestIdx < 0) return false;
            const chosen = pool[bestIdx];
            usedKeys.add(trackDedupKey(chosen.track));
            const ak = artistKey(chosen.track);
            artistCounts.set(ak, (artistCounts.get(ak) || 0) + 1);
            if (chosen.track.album) albumCounts.set(chosen.track.album, (albumCounts.get(chosen.track.album) || 0) + 1);
            roundCounts[clamp((chosen.round || 1) - 1, 0, 3)]++;
            for (let i = 0; i < pool.length; i++) {
              const t = pool[i].track;
              const sim = 0.55 * cosineSimVibe(t, chosen.track) + (artistKey(t) === ak ? 0.3 : 0) + (t.album && t.album === chosen.track.album ? 0.15 : 0);
              maxSimilarity[i] = Math.max(maxSimilarity[i], sim);
            }
            selected.push(chosen);
            return true;
          };
          while (selected.length < Math.min(K, pool.length)) {
            if (pickOne(true) || pickOne(false)) continue;
            if (opts.strictDiversity || extraSlots >= K) break;
            extraSlots++;
          }
          return selected;
        }
        async function crawl(seeds, adapter, opts = {}) {
          if (!Array.isArray(seeds) || !seeds.length) throw new Error("At least 1 seed is required");
          const mode = MODES[opts.mode] ? opts.mode : "balanced";
          const modeCfg = MODES[mode];
          const requestedRounds = clamp(Math.trunc(Number(opts.rounds)) || 3, 1, 6);
          const adaptive = opts.adaptive !== false;
          const limit = requestedRounds + (adaptive ? 2 : 0);
          let rounds = requestedRounds;
          const targetSize = clamp(Number(opts.targetSize) || 50, 10, 200);
          const includeSeeds = opts.includeSeeds !== false;
          const onProgress = opts.onProgress || (() => {
          });
          const signal = opts.signal || null;
          const checkAborted = () => {
            if (!signal?.aborted) return;
            const err = new Error("Search cancelled");
            err.name = "AbortError";
            throw err;
          };
          checkAborted();
          const beamWidths = opts.beamWidths || [20, 14, 10, 8];
          const kappas = [0.55, 1, 1.25, 1.4];
          const graph = new MusicGraph();
          const seedTrackUris = /* @__PURE__ */ new Set();
          const seedArtistIds = /* @__PURE__ */ new Set();
          const seedTracks = [];
          const sourceKeys = /* @__PURE__ */ new Set();
          const identities = (t) => [t.uri, trackDedupKey(t), trackDedupKey({ ...t, isrc: null })].filter(Boolean);
          const remember = (t) => identities(t).forEach((k) => sourceKeys.add(k));
          const fromSource = (t) => identities(t).some((k) => sourceKeys.has(k));
          function sampleEvenly(list, limit2) {
            if (list.length <= limit2) return list.slice();
            if (limit2 <= 1) return list.slice(0, limit2);
            return Array.from({ length: limit2 }, (_, i) => list[Math.round(i * (list.length - 1) / (limit2 - 1))]);
          }
          const sampledKeys = /* @__PURE__ */ new Set();
          function registerSeed(t) {
            remember(t);
            seedTrackUris.add(t.uri);
            const keys = identities(t);
            if (!keys.some((k) => sampledKeys.has(k))) seedTracks.push(t);
            keys.forEach((k) => sampledKeys.add(k));
          }
          function enrich(track, features) {
            for (const [key, value] of Object.entries(features || {})) {
              if (value != null && track[key] == null) track[key] = value;
            }
          }
          const seedGroups = [];
          const seedSuperGenres = /* @__PURE__ */ new Set();
          const seedProducers = /* @__PURE__ */ new Set();
          const seedIndieLabels = /* @__PURE__ */ new Set();
          onProgress({ round: 0, totalRounds: rounds, phase: "Resolving seeds\u2026", candidates: 0, artistsExpanded: 0 });
          for (const s of seeds) {
            checkAborted();
            const groupDist = /* @__PURE__ */ new Map();
            if (s.type === "track") {
              if (s.uri) sourceKeys.add(s.uri);
              const tr = s.track || (adapter.getTrack ? await adapter.getTrack(s.uri) : null);
              if (tr?.uri && !available(tr)) remember(tr);
              if (tr?.uri && available(tr)) {
                graph.ensureNode(tr.uri, "track", tr, 0);
                registerSeed(tr);
                groupDist.set(tr.uri, 1);
                graph.recordCollab(tr.artistIds, identities(tr));
                (tr.artistIds || []).forEach((aId, idx) => {
                  if (idx === 0) seedArtistIds.add(aId);
                  graph.ensureNode(aId, "artist", { uri: aId }, 0);
                  graph.addEdge(tr.uri, aId, idx === 0 ? 1 : 0.75, idx === 0 ? "primary_artist" : "featured_artist", true);
                });
                if (tr.label && !MAJOR_LABEL_RE.test(tr.label)) {
                  const lblId = `label:${tr.label.toLowerCase().trim()}`;
                  seedIndieLabels.add(lblId);
                  graph.ensureNode(lblId, "label", { name: tr.label }, 0);
                  graph.addEdge(tr.uri, lblId, 0.9, "imprint_label", true);
                }
              }
            } else if (s.type === "artist") {
              seedArtistIds.add(s.uri);
              graph.ensureNode(s.uri, "artist", { uri: s.uri, name: s.name || "" }, 0);
              const ag = adapter.getArtistGraph ? await adapter.getArtistGraph(s.uri) : null;
              if (ag?.genres?.length) {
                const sg = toSuperGenres(ag.genres);
                graph.artistGenres.set(s.uri, sg);
                for (const g of sg) seedSuperGenres.add(g);
              }
              const top = (ag?.topTracks || []).filter((t) => t?.uri && available(t)).slice(0, 10);
              const chosen = [];
              if (top.length) {
                chosen.push(...top.slice(0, 2));
                const rest = top.slice(2).sort((a, b) => (a.popularity ?? 50) - (b.popularity ?? 50));
                chosen.push(...rest.slice(0, 3));
              }
              const totalMass = chosen.length || 1;
              for (const tr of chosen) {
                if (!tr?.uri || !available(tr)) continue;
                graph.ensureNode(tr.uri, "track", tr, 0);
                registerSeed(tr);
                graph.recordCollab(tr.artistIds, identities(tr));
                graph.addEdge(s.uri, tr.uri, 1, "primary_artist", true);
                groupDist.set(tr.uri, 1 / totalMass);
              }
              if (!chosen.length) groupDist.set(s.uri, 1);
            } else if (s.type === "playlist") {
              const source = s.tracks ? { tracks: s.tracks } : await adapter.getPlaylistTracks?.(s.uri, 1e4);
              if (!source?.tracks || source.totalTracks != null && (source.readCount ?? source.tracks.length) !== source.totalTracks)
                throw Error("Incomplete seed playlist. Please reload it and try again.");
              for (const uri of source.uris || []) sourceKeys.add(uri);
              const plTracks = source.tracks.filter((t) => t?.uri);
              plTracks.forEach(remember);
              const usable = plTracks.filter(available);
              const sampled = sampleEvenly(usable, 50);
              const mass = 1 / Math.max(1, sampled.length);
              for (const tr of sampled) {
                graph.ensureNode(tr.uri, "track", tr, 0);
                registerSeed(tr);
                graph.recordCollab(tr.artistIds, identities(tr));
                groupDist.set(tr.uri, (groupDist.get(tr.uri) || 0) + mass);
                (tr.artistIds || []).forEach((aId, idx) => {
                  if (idx === 0) seedArtistIds.add(aId);
                  graph.ensureNode(aId, "artist", { uri: aId }, 0);
                  graph.addEdge(tr.uri, aId, idx === 0 ? 0.9 : 0.5, idx === 0 ? "primary_artist" : "featured_artist", true);
                });
              }
            }
            if (groupDist.size) seedGroups.push(groupDist);
          }
          if (!seedTracks.length && !seedGroups.length) {
            throw new Error("Could not resolve any tracks from the provided seeds");
          }
          if (adapter.enrichAudioFeatures && seedTracks.length) {
            checkAborted();
            const seedIds = seedTracks.map((t) => trackIdFromUri(t.uri)).filter(Boolean);
            const featMap = await adapter.enrichAudioFeatures(seedIds, signal);
            checkAborted();
            for (const tr of seedTracks) {
              const f = featMap?.[trackIdFromUri(tr.uri)];
              if (f) {
                enrich(tr, f);
                graph.ensureNode(tr.uri, "track", tr, 0);
              }
            }
          }
          const seedIsHoliday = seedTracks.some((t) => HOLIDAY_HARD_RE.test(t.title || "") || HOLIDAY_ALBUM_RE.test(t.albumName || ""));
          const allowLong = seedTracks.some((t) => fin(t.durationMs) && t.durationMs > 54e4);
          const seedYears = seedTracks.map((t) => t.year).filter((y) => fin(y) && y > 1920 && y < 2100);
          const seedMeanYear = seedYears.length ? seedYears.reduce((a, b) => a + b, 0) / seedYears.length : null;
          const seedAlbums = new Set(seedTracks.map((t) => t.album).filter((a) => a?.startsWith("spotify:album:")));
          const yearSpread = seedYears.length >= 3 ? Math.sqrt(seedYears.reduce((sum, y) => sum + (y - seedMeanYear) ** 2, 0) / seedYears.length) : null;
          const audioDimensions = (t) => extractVibeVector(t).vals.slice(0, -1).filter(fin).length;
          const vibeModel = fitVibeModel(mode === "tight" ? seedTracks.filter((t) => audioDimensions(t) >= 3) : seedTracks);
          if (mode === "tight" && !vibeModel.hasFeatures)
            throw Error("Tight needs at least three audio attributes per reference. Try Balanced or different seeds.");
          const pops = seedTracks.map((t) => t.popularity).filter(fin);
          const seedMeanPop = pops.length ? pops.reduce((a, b) => a + b, 0) / pops.length : 52;
          const betaAdapt = computeBetaAdapt(seedMeanPop, modeCfg);
          const alpha = seedGroups.length === 1 && seeds[0].type === "track" ? Math.min(0.42, modeCfg.alpha + 0.04) : modeCfg.alpha;
          const globalSeedDist = /* @__PURE__ */ new Map();
          const gWeight = 1 / Math.max(1, seedGroups.length);
          for (const grp of seedGroups) {
            for (const [id, m] of grp.entries()) {
              globalSeedDist.set(id, (globalSeedDist.get(id) || 0) + m * gWeight);
            }
          }
          const expandedArtists = /* @__PURE__ */ new Set();
          const expandedAlbums = /* @__PURE__ */ new Set();
          const expandedTracks = /* @__PURE__ */ new Set();
          const seedNeighborhood = new Set(seedArtistIds);
          const artistProducerHits = /* @__PURE__ */ new Map();
          const artistLabelHits = /* @__PURE__ */ new Map();
          const cleanOpts = () => ({ seedIsHoliday, allowLong, seedSceneArtists: seedNeighborhood });
          function ingestTrack(tr, round, sourceWeight = 1, extraEdge = null) {
            if (!tr?.uri) return false;
            if (!seedTrackUris.has(tr.uri) && !isCleanTrack(tr, cleanOpts())) return false;
            graph.ensureNode(tr.uri, "track", tr, round);
            graph.recordCollab(tr.artistIds, identities(tr));
            (tr.artistIds || []).forEach((aId, idx) => {
              graph.ensureNode(aId, "artist", { uri: aId }, round);
              graph.addEdge(tr.uri, aId, (idx === 0 ? 1 : 0.55) * sourceWeight, idx === 0 ? "primary_artist" : "featured_artist", true);
            });
            if (tr.label) {
              const isMajor = MAJOR_LABEL_RE.test(tr.label);
              const lblId = `label:${tr.label.toLowerCase().trim()}`;
              graph.ensureNode(lblId, "label", { name: tr.label, isMajor }, round);
              graph.addEdge(tr.uri, lblId, isMajor ? 0.12 : 0.85, "imprint_label", true);
              if (!isMajor) {
                for (const aId of tr.artistIds || []) {
                  if (!artistLabelHits.has(aId)) artistLabelHits.set(aId, /* @__PURE__ */ new Set());
                  artistLabelHits.get(aId).add(lblId);
                }
              }
            }
            if (extraEdge) {
              graph.addEdge(extraEdge.from, tr.uri, extraEdge.weight, extraEdge.type, true);
            }
            return true;
          }
          function canExpandArtist(artistUri, round) {
            if (seedArtistIds.has(artistUri)) return true;
            if (round <= 1) return true;
            const candSG = graph.artistGenres.get(artistUri);
            const hasGenreData = seedSuperGenres.size > 0 && candSG && candSG.size > 0;
            const genreOverlap = hasGenreData ? jaccardSets(candSG, seedSuperGenres) : null;
            if (hasGenreData && genreOverlap === 0) return false;
            const sharesSeedProd = [...artistProducerHits.get(artistUri) || []].some((p) => seedProducers.has(p));
            const sharesSeedLabel = [...artistLabelHits.get(artistUri) || []].some((l) => seedIndieLabels.has(l));
            if (sharesSeedProd || sharesSeedLabel) return true;
            if (seedNeighborhood.has(artistUri)) return true;
            for (const sa of seedArtistIds) {
              if (graph.isMutualRelated(sa, artistUri)) return true;
              const ci = graph.getCollabInfo(sa, artistUri);
              if (ci.count >= 2 || ci.mutual) return true;
            }
            const triangles = graph.seedTriangleCount(artistUri, seedNeighborhood);
            if (mode === "tight") return triangles >= 2;
            return triangles >= 2 || triangles >= 1 && genreOverlap !== null && genreOverlap >= 0.35;
          }
          function scoreGraph() {
            const { p: piGlobal, pathTypes } = graph.runApproxPPR(globalSeedDist, {
              alpha,
              eps: 1e-4,
              gamma: mode === "deep" ? 0.95 : 0.78,
              seedArtistIds,
              seedTrackUris
            });
            const perSeedPi = seedGroups.length > 1 ? seedGroups.map((grp) => graph.runApproxPPR(grp, { alpha, eps: 2e-4, gamma: 0.8, seedArtistIds, seedTrackUris }).p) : [piGlobal];
            const scores = /* @__PURE__ */ new Map();
            for (const [id, node] of graph.nodes.entries()) {
              if (node.type !== "track") continue;
              if (!seedTrackUris.has(id) && !isCleanTrack(node.data, cleanOpts())) continue;
              let graphScore = 0;
              let hitSeeds = 0;
              if (perSeedPi.length > 1) {
                let rootSum = 0;
                for (let sIdx = 0; sIdx < perSeedPi.length; sIdx++) {
                  const pv = perSeedPi[sIdx].get(id) || 0;
                  if (pv > 1e-5) {
                    rootSum += Math.sqrt(pv);
                    hitSeeds++;
                  }
                }
                graphScore = rootSum * rootSum * (1 + 0.6 * Math.log(1 + Math.max(0, hitSeeds - 1)));
              } else {
                graphScore = piGlobal.get(id) || 0;
                hitSeeds = graphScore > 1e-5 ? 1 : 0;
              }
              if (graphScore <= 0 && !seedTrackUris.has(id)) continue;
              const pTypes = pathTypes.get(id);
              const distinctTypes = pTypes ? Math.max(1, pTypes.size) : 1;
              graphScore *= 1 + 0.35 * (distinctTypes - 1);
              const aIds = node.data?.artistIds || [];
              const primaryA = aIds[0];
              const isSeedArt = aIds.some((a) => seedArtistIds.has(a));
              const inSeedHood = aIds.some((a) => seedNeighborhood.has(a));
              const triangles = primaryA ? graph.seedTriangleCount(primaryA, seedNeighborhood) : 0;
              let genreMult = 1;
              if (seedSuperGenres.size > 0 && primaryA) {
                const candSG = graph.artistGenres.get(primaryA);
                if (candSG && candSG.size > 0) {
                  const j = jaccardSets(candSG, seedSuperGenres);
                  if (j === 0 && !isSeedArt) continue;
                  genreMult = 0.7 + 0.6 * j;
                }
              }
              if (isSeedArt) graphScore *= mode === "tight" ? 1.45 : 1.15;
              else if (inSeedHood || triangles >= 2) graphScore *= mode === "tight" ? 1.3 : 1.15;
              else if (expandedArtists.size >= 3) {
                graphScore *= mode === "tight" ? 0.08 : 0.35;
              }
              let eraMult = 1;
              if (seedMeanYear != null && fin(node.data?.year)) {
                const dy = Math.abs(node.data.year - seedMeanYear);
                const defaultWidth = mode === "tight" ? 10 : 16;
                const sigmaY = yearSpread == null ? defaultWidth : clamp(2 * yearSpread, 2, defaultWidth);
                eraMult = 0.55 + 0.45 * Math.exp(-(dy * dy) / (2 * sigmaY * sigmaY));
              }
              if (seedAlbums.has(node.data.album)) graphScore *= 1.25;
              const debiased = graphScore * genreMult * eraMult * debiasFactor(node.data, node.inDeg, betaAdapt);
              scores.set(id, {
                id,
                track: node.data,
                round: node.round,
                graphScore,
                debiased,
                hitSeeds,
                triangles,
                inSeedHood: isSeedArt || inSeedHood,
                distinctTypes,
                pathTypes: pTypes ? [...pTypes] : [],
                inDeg: node.inDeg
              });
            }
            return { piGlobal, scores };
          }
          const pendingAlbums = [];
          const featureRequests = /* @__PURE__ */ new Set();
          async function hydrate(candidates) {
            checkAborted();
            if (!adapter.enrichAudioFeatures) return;
            const pending = /* @__PURE__ */ new Map();
            for (const c of candidates) {
              if (audioDimensions(c.track) >= 3) continue;
              const id = trackIdFromUri(c.track.uri);
              if (!id || featureRequests.has(id)) continue;
              pending.set(id, c.track);
              featureRequests.add(id);
            }
            if (!pending.size) return;
            const features = await adapter.enrichAudioFeatures([...pending.keys()], signal);
            checkAborted();
            for (const [id, track] of pending) enrich(track, features?.[id]);
          }
          let selection;
          for (let r = 1; r <= limit; r++) {
            checkAborted();
            const kappa = kappas[Math.min(r - 1, kappas.length - 1)];
            const beam = beamWidths[Math.min(r - 1, beamWidths.length - 1)];
            let frontierTracks = [];
            let frontierArtists = [];
            if (r === 1) {
              const select = seeds.every((s) => s.type === "playlist") ? sampleEvenly : (list, limit2) => list.slice(0, limit2);
              frontierTracks = select(seedTracks, beam);
              const aSet = new Set(seedArtistIds);
              for (const tr of frontierTracks) {
                for (const aId of tr.artistIds || []) aSet.add(aId);
              }
              frontierArtists = select([...aSet], Math.max(8, Math.ceil(beam * 0.6)));
            } else {
              const { scores } = scoreGraph();
              if (adapter.getTrackCredits && r <= 2 || adapter.getExternalSimilar) {
                const shortlist = [...scores.values()].filter((c) => !expandedTracks.has(c.id) && !fromSource(c.track)).sort((a, b) => b.debiased - a.debiased).slice(0, beam * 2);
                await hydrate(shortlist);
              }
              const ranked = [...scores.values()].filter((c) => !expandedTracks.has(c.id)).map((c) => ({
                ...c,
                frontier: c.debiased * Math.pow(vibeGate(c.track, vibeModel, modeCfg.sigmaVibe), kappa)
              })).sort((a, b) => b.frontier - a.frontier);
              frontierTracks = ranked.slice(0, Math.ceil(beam * 0.5)).map((c) => c.track);
              const aCands = /* @__PURE__ */ new Map();
              for (const c of ranked.slice(0, beam * 2)) {
                const aId = c.track.artistIds?.[0];
                if (aId && !expandedArtists.has(aId)) {
                  aCands.set(aId, Math.max(aCands.get(aId) || 0, c.frontier));
                }
              }
              for (const sa of seedNeighborhood) {
                if (!expandedArtists.has(sa)) {
                  aCands.set(sa, Math.max(aCands.get(sa) || 0, 0.01));
                }
              }
              for (const expA of expandedArtists) {
                for (const relA of graph.relatedMap.get(expA) || []) {
                  if (!expandedArtists.has(relA)) {
                    aCands.set(relA, Math.max(aCands.get(relA) || 0, 5e-3));
                  }
                }
              }
              const sortedArtists = [...aCands.entries()].filter(([aId]) => canExpandArtist(aId, r)).sort((a, b) => {
                const triDiff = graph.seedTriangleCount(b[0], seedNeighborhood) - graph.seedTriangleCount(a[0], seedNeighborhood);
                if (triDiff !== 0 && r === 2) return triDiff;
                return b[1] - a[1];
              });
              const baseWidth = Math.min(modeCfg.maxRelatedExpand, Math.ceil(beam * 0.6));
              const width = r > requestedRounds ? Math.max(baseWidth, Math.min(18, Math.ceil(targetSize / 8))) : baseWidth;
              frontierArtists = sortedArtists.slice(0, width).map(([aId]) => aId);
            }
            if (r > requestedRounds) {
              const canScan = adapter.getAlbumTracks && pendingAlbums.some((item) => !expandedAlbums.has(item.alb.uri));
              if (!(adapter.getArtistGraph && frontierArtists.length) && !canScan && !(frontierTracks.length && (adapter.getExternalSimilar || adapter.getTrackCredits && r <= 2))) break;
              rounds = r;
            }
            onProgress({
              round: r,
              totalRounds: rounds,
              phase: `Round ${r}/${rounds}: crawling ${frontierArtists.length} artists & ${frontierTracks.length} tracks\u2026`,
              candidates: [...graph.nodes.values()].filter((n) => n.type === "track").length,
              artistsExpanded: expandedArtists.size
            });
            const albumsToScan = pendingAlbums;
            if (adapter.getArtistGraph) {
              for (const aUri of frontierArtists) {
                checkAborted();
                if (expandedArtists.has(aUri)) continue;
                expandedArtists.add(aUri);
                const ag = await adapter.getArtistGraph(aUri);
                if (!ag) continue;
                graph.ensureNode(aUri, "artist", { uri: aUri, name: ag.name || "", followers: ag.followers ?? null }, r);
                if (Array.isArray(ag.genres) && ag.genres.length) {
                  const sg = toSuperGenres(ag.genres);
                  graph.artistGenres.set(aUri, sg);
                  if (seedArtistIds.has(aUri)) {
                    for (const g of sg) seedSuperGenres.add(g);
                  } else if (seedSuperGenres.size > 0 && sg.size > 0 && jaccardSets(sg, seedSuperGenres) === 0) {
                    seedNeighborhood.delete(aUri);
                    continue;
                  }
                  for (const rawG of ag.genres.slice(0, 6)) {
                    const gId = `genre:${String(rawG).toLowerCase().trim()}`;
                    graph.ensureNode(gId, "genre", { name: rawG }, r);
                    graph.addEdge(aUri, gId, 0.75, "micro_genre", true);
                  }
                }
                const topList = (ag.topTracks || []).slice(0, mode === "deep" ? 10 : 8);
                for (const tr of topList) {
                  ingestTrack(tr, r, 0.9);
                }
                for (const rel of (ag.relatedArtists || []).slice(0, 12)) {
                  if (!rel?.uri || rel.uri === aUri) continue;
                  const mutual = graph.recordRelated(aUri, rel.uri);
                  if (r === 1 && seedArtistIds.has(aUri)) seedNeighborhood.add(rel.uri);
                  graph.ensureNode(rel.uri, "artist", rel, r);
                  graph.addEdge(aUri, rel.uri, (rel.weight || 0.85) * (mutual ? 1.5 : 1), "related_artist", true);
                }
                const ownAlbums = (ag.albums || []).filter((alb) => alb?.uri && !expandedAlbums.has(alb.uri) && String(alb.type || "").toLowerCase() !== "compilation").filter((alb) => seedIsHoliday || !HOLIDAY_ALBUM_RE.test(alb.name || "")).sort((a, b) => {
                  const typeScore = (x) => String(x.type || "").toLowerCase() === "album" ? 1 : 0;
                  if (typeScore(b) !== typeScore(a)) return typeScore(b) - typeScore(a);
                  if (seedMeanYear != null) {
                    const da = fin(a.year) ? Math.abs(a.year - seedMeanYear) : 20;
                    const db = fin(b.year) ? Math.abs(b.year - seedMeanYear) : 20;
                    return da - db;
                  }
                  return (b.year || 0) - (a.year || 0);
                });
                const maxAlb = seedArtistIds.has(aUri) ? modeCfg.maxAlbumsPerArtist + 1 : modeCfg.maxAlbumsPerArtist;
                const uniqueAlbums = [...new Map(ownAlbums.map((album) => [album.uri, album])).values()];
                for (const [rank, alb] of uniqueAlbums.slice(0, maxAlb + (adaptive ? 4 : 0)).entries()) {
                  albumsToScan.push({ alb, rank, priority: rank >= maxAlb ? 0 : seedArtistIds.has(aUri) ? 2 : 1 });
                }
                if (r === 1 && seedArtistIds.has(aUri)) {
                  const appears = (ag.appearsOn || []).filter((alb) => alb?.uri && !expandedAlbums.has(alb.uri)).filter((alb) => !(alb.artistIds || []).includes(VARIOUS_ARTISTS_ID)).filter((alb) => seedIsHoliday || !HOLIDAY_ALBUM_RE.test(alb.name || "")).slice(0, 3);
                  for (const [rank, alb] of appears.entries()) {
                    albumsToScan.push({ alb, rank, priority: 1.5, isAppearsOn: true });
                  }
                }
              }
            }
            if (adapter.getAlbumTracks && albumsToScan.length) {
              albumsToScan.sort((a, b) => Number(a.priority === 0) - Number(b.priority === 0) || a.rank - b.rank || b.priority - a.priority);
              const budget = r === 1 ? 10 : r === 2 ? 8 : 5;
              const bonus = r > requestedRounds ? Math.min(8, Math.floor(targetSize / 15)) : 0;
              let maxAlbumsThisRound = budget + bonus;
              if (adaptive && r > 1 && albumsToScan.slice(0, maxAlbumsThisRound).some((x) => x.priority === 1)) {
                const backlog = albumsToScan.slice(maxAlbumsThisRound).filter((x) => x.priority === 2 && x.rank > 0).slice(0, 3);
                for (const entry of backlog) albumsToScan.splice(albumsToScan.indexOf(entry), 1);
                albumsToScan.splice(maxAlbumsThisRound, 0, ...backlog);
                maxAlbumsThisRound += backlog.length;
              }
              let scannedAlb = 0;
              while (albumsToScan.length && scannedAlb < maxAlbumsThisRound) {
                checkAborted();
                const item = albumsToScan.shift();
                const albUri = item.alb.uri;
                if (expandedAlbums.has(albUri)) continue;
                expandedAlbums.add(albUri);
                scannedAlb++;
                const res = await adapter.getAlbumTracks(albUri);
                if (!res?.tracks?.length || String(res.type || "").toLowerCase() === "compilation") continue;
                graph.ensureNode(albUri, "album", { uri: albUri, name: res.name || item.alb.name || "", label: res.label || item.alb.label || null }, r);
                for (const tr of res.tracks) {
                  if (item.isAppearsOn) {
                    const hasScene = (tr.artistIds || []).some((a) => seedNeighborhood.has(a) || seedArtistIds.has(a));
                    if (!hasScene) continue;
                  }
                  const enriched = {
                    ...tr,
                    album: tr.album || albUri,
                    albumName: tr.albumName || res.name || item.alb.name || "",
                    albumType: tr.albumType || res.type || item.alb.type || "album",
                    label: tr.label || res.label || item.alb.label || null,
                    year: tr.year ?? res.year ?? item.alb.year ?? null
                  };
                  ingestTrack(enriched, r, item.isAppearsOn ? 0.8 : 0.88, { from: albUri, weight: 0.7, type: "album_sibling" });
                }
              }
            }
            const tracksToExpand = frontierTracks.filter((t) => t?.uri && !expandedTracks.has(t.uri)).slice(0, Math.max(5, Math.ceil(beam * 0.45)));
            for (const tr of tracksToExpand) {
              checkAborted();
              expandedTracks.add(tr.uri);
              if (adapter.getTrackCredits && r <= 2) {
                const credits = await adapter.getTrackCredits(trackIdFromUri(tr.uri));
                for (const cr of (credits || []).slice(0, 6)) {
                  const role = String(cr.role || "producer").toLowerCase();
                  const isProd = /prod/i.test(role);
                  const cId = `credit:${isProd ? "producer" : "writer"}:${String(cr.name || "").toLowerCase().trim()}`;
                  if (cId.endsWith(":")) continue;
                  graph.ensureNode(cId, "credit", cr, r);
                  graph.addEdge(tr.uri, cId, isProd ? 1 : 0.65, isProd ? "producer" : "writer", true);
                  if (isProd) {
                    if (seedTrackUris.has(tr.uri)) seedProducers.add(cId);
                    for (const aId of tr.artistIds || []) {
                      if (!artistProducerHits.has(aId)) artistProducerHits.set(aId, /* @__PURE__ */ new Set());
                      artistProducerHits.get(aId).add(cId);
                    }
                    if (cr.uri && /^spotify:artist:/.test(cr.uri)) {
                      if (seedTrackUris.has(tr.uri)) seedNeighborhood.add(cr.uri);
                      graph.ensureNode(cr.uri, "artist", { uri: cr.uri, name: cr.name }, r);
                      graph.addEdge(tr.uri, cr.uri, 0.95, "producer", true);
                    }
                  }
                }
              }
              if (adapter.getExternalSimilar) {
                checkAborted();
                const sims = await adapter.getExternalSimilar(tr, { round: r, mode });
                for (const hit of sims || []) {
                  ingestTrack(hit, r, hit.weight || 0.85, { from: tr.uri, weight: hit.weight || 0.85, type: "track_sim" });
                }
              }
            }
            if (r === 1) {
              for (const sa of seedArtistIds) {
                for (const nbr of graph.artistNeighbors.get(sa) || []) {
                  const ci = graph.getCollabInfo(sa, nbr);
                  if (ci.count >= 2 || ci.mutual || graph.isMutualRelated(sa, nbr)) {
                    seedNeighborhood.add(nbr);
                  }
                }
              }
            }
            if (r >= requestedRounds) {
              selection = await curate();
              if (selection.picked.length >= selection.needed) break;
            }
          }
          if (!selection) selection = await curate();
          async function curate() {
            checkAborted();
            onProgress({
              round: rounds,
              totalRounds: rounds,
              phase: "Scoring Vibe DNA & curating final tracks\u2026",
              candidates: [...graph.nodes.values()].filter((n) => n.type === "track").length,
              artistsExpanded: expandedArtists.size
            });
            const { scores } = scoreGraph();
            const candidates = [...scores.values()].filter((c) => !fromSource(c.track) && available(c.track));
            candidates.sort((a, b) => b.debiased - a.debiased);
            const enrichPool2 = candidates.slice(0, Math.max(targetSize * 3, 120));
            await hydrate(enrichPool2);
            const maxDeb = enrichPool2.reduce((m, c) => Math.max(m, c.debiased), 1e-9);
            const omega = modeCfg.omega;
            const references = seedTracks.map(extractVibeVector);
            function nearestReference(vec) {
              let nearest = Infinity;
              for (const ref of references) {
                if (vec.vals.slice(0, -1).filter((v, i) => fin(v) && fin(ref.vals[i])).length < 3) continue;
                const d2 = weightedDistSq(vec, ref);
                if (d2 != null) nearest = Math.min(nearest, d2);
              }
              return nearest;
            }
            function relevance(c, gate, nearest) {
              const normGraph = clamp(Math.pow(c.debiased / maxDeb, 0.55), 0.03, 1);
              const coverage = audioDimensions(c.track) / (PRIOR_WEIGHTS.length - 1);
              const local = fin(nearest) ? Math.exp(-nearest / 2) * (0.6 + 0.4 * coverage) : vibeModel.hasFeatures ? 0 : gate;
              return Math.pow(normGraph, 1 - omega) * Math.pow(gate, omega) * (1 - omega + omega * local);
            }
            const finalSeedTracks2 = includeSeeds ? seedTracks.slice(0, Math.max(1, Math.min(seedTracks.length, Math.floor(targetSize * 0.2)))) : [];
            const eligible = (c) => {
              const nearest = nearestReference(extractVibeVector(c.track));
              const gate = vibeGate(c.track, vibeModel, modeCfg.sigmaVibe);
              const best = Math.exp(-nearest / (2 * PRIOR_WEIGHTS.length * modeCfg.sigmaVibe ** 2));
              if (mode === "tight") {
                if (best < modeCfg.vibeMin) return false;
              } else if (fin(nearest) && Math.max(best, gate) < modeCfg.vibeMin) {
                return false;
              }
              c.vibeGate = mode === "tight" ? best : gate;
              c.rel = relevance(c, c.vibeGate, nearest);
              return true;
            };
            const needed2 = Math.max(0, targetSize - finalSeedTracks2.length);
            const options2 = {
              mode,
              seedArtistIds: [...seedArtistIds],
              singleArtistSeed: seeds.length === 1 && seeds[0].type === "artist"
            };
            const matches = enrichPool2.filter(eligible);
            function selectStrict() {
              let discoveryPool3 = matches;
              if (expandedArtists.size >= 2) {
                const vetted = matches.filter((c) => c.inSeedHood || c.triangles >= 2 || c.distinctTypes >= 2);
                if (vetted.length >= Math.min(targetSize, 12)) discoveryPool3 = vetted;
              }
              const picked3 = selectMMR(discoveryPool3, needed2, { ...options2, strictDiversity: true });
              return { picked: picked3, discoveryPool: discoveryPool3 };
            }
            let { picked: picked2, discoveryPool: discoveryPool2 } = selectStrict();
            if (adaptive && picked2.length < needed2 && candidates.length > enrichPool2.length) {
              const counts = /* @__PURE__ */ new Map();
              const rankByArtist = (c) => {
                const key = artistKey(c.track);
                const rank = counts.get(key) || 0;
                counts.set(key, rank + 1);
                return { c, rank };
              };
              picked2.forEach(rankByArtist);
              const next = candidates.slice(enrichPool2.length).map(rankByArtist).sort((a, b) => a.rank - b.rank).slice(0, Math.max(100, targetSize)).map((x) => x.c);
              await hydrate(next);
              enrichPool2.push(...next);
              matches.push(...next.filter(eligible));
              ({ picked: picked2, discoveryPool: discoveryPool2 } = selectStrict());
            }
            return { picked: picked2, options: options2, discoveryPool: discoveryPool2, needed: needed2, enrichPool: enrichPool2, finalSeedTracks: finalSeedTracks2 };
          }
          const { options, discoveryPool, needed, enrichPool, finalSeedTracks } = selection;
          let picked = selection.picked;
          if (!opts.strictDiversity && picked.length < needed && discoveryPool.length > picked.length) {
            picked = selectMMR(discoveryPool, needed, options);
          }
          const SIGNAL_LABELS = [
            ["producer", "Shared producer"],
            ["writer", "Shared writer"],
            ["imprint_label", "Indie label"],
            ["album_sibling", "Album sibling"],
            ["track_sim", "Similar track"],
            ["related_artist", "Same scene"],
            ["featured_artist", "Collaborator"],
            ["primary_artist", "Seed artist"]
          ];
          const explainPick = (p) => {
            const raw = new Set(p.pathTypes || []);
            const signals = [];
            for (const [key, label2] of SIGNAL_LABELS) {
              if (raw.has(key)) signals.push(label2);
              if (signals.length >= 2) break;
            }
            if (!signals.length) signals.push(p.inSeedHood ? "Same scene" : "Graph match");
            const vibePct = fin(p.vibeGate) ? Math.round(clamp(p.vibeGate, 0, 1) * 100) : null;
            const label = vibePct != null ? `${signals[0]} \xB7 ${vibePct}% vibe` : signals[0];
            return { label, signals, vibePct, round: p.round || 1, isSeed: false };
          };
          const explanations = /* @__PURE__ */ Object.create(null);
          for (const st of finalSeedTracks) {
            if (st?.uri) explanations[st.uri] = { label: "Seed", signals: ["Seed"], vibePct: 100, round: 0, isSeed: true };
          }
          for (const p of picked) {
            if (p.track?.uri && !explanations[p.track.uri]) explanations[p.track.uri] = explainPick(p);
          }
          const tracks = [...finalSeedTracks, ...picked.map((p) => p.track)];
          const roundBreakdown = { 0: finalSeedTracks.length, 1: 0, 2: 0, 3: 0, 4: 0 };
          for (const p of picked) {
            const rb = p.round || 1;
            roundBreakdown[rb] = (roundBreakdown[rb] || 0) + 1;
          }
          return {
            tracks,
            explanations,
            vibeModel,
            stats: {
              mode,
              rounds,
              requestedRounds,
              extraRounds: rounds - requestedRounds,
              diversityRelaxed: picked.length > selection.picked.length,
              artistsExpanded: expandedArtists.size,
              albumsScanned: expandedAlbums.size,
              playlistsScanned: 0,
              graphTracks: [...graph.nodes.values()].filter((n) => n.type === "track").length,
              graphArtists: [...graph.nodes.values()].filter((n) => n.type === "artist").length,
              selectedCount: tracks.length,
              targetSize,
              audioCoverage: tracks.length ? tracks.filter((t) => audioDimensions(t) >= 3).length / tracks.length : 0,
              candidateAudioCoverage: enrichPool.length ? enrichPool.filter((c) => audioDimensions(c.track) >= 3).length / enrichPool.length : 0,
              discoveries: picked.length,
              seedMeanPop: Math.round(seedMeanPop),
              betaAdapt: Number(betaAdapt.toFixed(2)),
              roundBreakdown,
              avgVibeGate: picked.length ? Number((picked.reduce((s, p) => s + (p.vibeGate || 0), 0) / picked.length).toFixed(2)) : null
            }
          };
        }
        function evaluatePlaylist(tracks, seedTracks = [], opts = {}) {
          const list = tracks || [];
          const n = list.length;
          if (!n) return { count: 0, pollutionRate: 0, duplicateCount: 0, maxArtistShare: 0, ils: 0, seedSimilarity: 0, epc: 0 };
          let polluted = 0;
          const keys = /* @__PURE__ */ new Set();
          let duplicates = 0;
          const artistCounts = /* @__PURE__ */ new Map();
          for (const t of list) {
            if (!isCleanTrack(t, opts)) polluted++;
            const k = trackDedupKey(t);
            if (keys.has(k)) duplicates++;
            else keys.add(k);
            const a = t.artistIds && t.artistIds[0] || primaryArtistKey(t) || t.uri;
            artistCounts.set(a, (artistCounts.get(a) || 0) + 1);
          }
          let maxArtist = 0;
          for (const cnt of artistCounts.values()) if (cnt > maxArtist) maxArtist = cnt;
          let simSum = 0, pairs = 0;
          for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
              simSum += cosineSimVibe(list[i], list[j]);
              pairs++;
            }
          }
          const ils = pairs ? simSum / pairs : 1;
          const model = fitVibeModel(seedTracks.length ? seedTracks : list.slice(0, 1));
          const seedSimilarity = list.reduce((s, t) => s + vibeGate(t, model, 2.25), 0) / n;
          let epcNum = 0, epcDen = 0;
          for (let k = 0; k < n; k++) {
            const disc = 1 / Math.log2(k + 2);
            const popNorm = fin(list[k].popularity) ? clamp(list[k].popularity / 100, 0, 1) : 0.5;
            epcNum += disc * (1 - popNorm);
            epcDen += disc;
          }
          return {
            count: n,
            pollutionRate: Number((polluted / n).toFixed(3)),
            duplicateCount: duplicates,
            maxArtistShare: Number((maxArtist / n).toFixed(3)),
            ils: Number(ils.toFixed(3)),
            seedSimilarity: Number(seedSimilarity.toFixed(3)),
            epc: epcDen ? Number((epcNum / epcDen).toFixed(3)) : 0
          };
        }
        function createQueue({ concurrency = 4, minIntervalMs = 300 } = {}) {
          let running = 0;
          let lastStart = 0;
          let coolUntil = 0;
          const pending = [];
          const pump = () => {
            while (running < concurrency && pending.length) {
              const now = Date.now();
              const wait = Math.max(coolUntil - now, lastStart + minIntervalMs - now);
              if (wait > 0) {
                setTimeout(pump, Math.min(wait, 2147483647));
                return;
              }
              const job = pending.shift();
              running++;
              lastStart = Date.now();
              Promise.resolve().then(job.fn).then(job.resolve, job.reject).finally(() => {
                running--;
                pump();
              });
            }
          };
          return {
            run: (fn) => new Promise((resolve, reject) => {
              pending.push({ fn, resolve, reject });
              pump();
            }),
            backoff: (ms) => {
              coolUntil = Math.max(coolUntil, Date.now() + Math.max(ms, 500));
            }
          };
        }
        return {
          MODES,
          EDGE_TAU,
          VARIOUS_ARTISTS_ID,
          normalizeTitle,
          trackDedupKey,
          trackIdFromUri,
          artistIdFromUri,
          extractETI,
          toSuperGenres,
          available,
          isCleanTrack,
          dedupeCandidates,
          extractVibeVector,
          fitVibeModel,
          vibeGate,
          MusicGraph,
          computeBetaAdapt,
          selectMMR,
          crawl,
          evaluatePlaylist,
          createQueue
        };
      })();
      if (typeof module !== "undefined") module.exports = WayfinderCrawler2;
    }
  });

  // src/crawler-adapter.js
  var require_crawler_adapter = __commonJS({
    "src/crawler-adapter.js"(exports, module) {
      var WayfinderCrawlerAdapter2 = (() => {
        const VARIOUS_ARTISTS_ID = "spotify:artist:0LyfQWJT6nXafLPZqxe9Of";
        const CREDITS_CACHE_PREFIX = "wayfinder-credits-v3:";
        const CREDITS_TTL_MS = 30 * 24 * 60 * 60 * 1e3;
        const PRODUCER_ROLE_RE = /\b(produced by|producer|co-?producer|executive\s+producer|productor|produtor|producteur|produzent|beatmaker)\b/i;
        const WRITER_ROLE_RE = /\b(written by|writer|songwriter|composer|lyricist|compositor|autor|auteur)\b/i;
        const queues = /* @__PURE__ */ new WeakMap();
        function create({ Spicetify: Spicetify2, Core, Crawler, audioFeatures, getToken, creditsCache = null, log = () => {
        } }) {
          const Platform = Spicetify2.Platform;
          if (!queues.has(Crawler)) queues.set(Crawler, Crawler.createQueue({ concurrency: 3, minIntervalMs: 260 }));
          const spQueue = queues.get(Crawler);
          let overviewSimple = false;
          const mem = /* @__PURE__ */ new Map();
          const pending = /* @__PURE__ */ new Map();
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
                } catch {
                  stale.push(k);
                }
              }
              for (const k of stale) localStorage.removeItem(k);
            } catch {
            }
          }
          async function readCreditsCache(key) {
            sweepLegacyCreditsCache();
            if (creditsCache?.get) {
              try {
                const hit = await creditsCache.get(key);
                if (Array.isArray(hit) && hit.length) return hit;
              } catch {
              }
            }
            try {
              const raw = typeof localStorage !== "undefined" ? localStorage.getItem(CREDITS_CACHE_PREFIX + key) : null;
              if (!raw) return null;
              const parsed = JSON.parse(raw);
              if (parsed && parsed.ts && Date.now() - parsed.ts < CREDITS_TTL_MS && Array.isArray(parsed.data)) {
                if (creditsCache?.put) {
                  creditsCache.put(key, parsed.data).catch(() => {
                  });
                  localStorage.removeItem(CREDITS_CACHE_PREFIX + key);
                }
                return parsed.data;
              }
              localStorage.removeItem(CREDITS_CACHE_PREFIX + key);
            } catch {
            }
            return null;
          }
          async function writeCreditsCache(key, data) {
            if (creditsCache?.put) {
              try {
                await creditsCache.put(key, data);
                if (typeof localStorage !== "undefined") localStorage.removeItem(CREDITS_CACHE_PREFIX + key);
                return;
              } catch {
              }
            }
            try {
              if (typeof localStorage !== "undefined") {
                localStorage.setItem(CREDITS_CACHE_PREFIX + key, JSON.stringify({ ts: Date.now(), data }));
              }
            } catch {
            }
          }
          function isRateLimited(res) {
            if (!res) return false;
            const errs = [res, res?.response, res?.error, ...Array.isArray(res?.errors) ? res.errors : []];
            for (const e of errs) {
              if (!e) continue;
              if ([e.status, e.statusCode, e.extensions?.http?.status, e.code].some((n) => Number(n) === 429)) return true;
              if (/rate[ _-]*limit|too many requests|quota_exceeded|\b429\b/i.test([e.message, e.reason, e.extensions?.code].join(" "))) return true;
            }
            return false;
          }
          async function cosmosGet(url) {
            return spQueue.run(async () => {
              if (Spicetify2.CosmosAsync?.get) {
                for (let attempt = 0; attempt < 2; attempt++) {
                  const start = Date.now();
                  diag.calls++;
                  try {
                    const res = await Spicetify2.CosmosAsync.get(url);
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
                      signal: globalThis.AbortSignal?.timeout?.(12e3)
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
            const defs = Spicetify2.GraphQL?.Definitions;
            if (!defs) return null;
            for (const n of names) if (defs[n]) return defs[n];
            const lower = names.map((x) => x.toLowerCase());
            for (const k of Object.keys(defs)) if (lower.includes(k.toLowerCase())) return defs[k];
            return null;
          }
          async function gqlCall(defNames, variables, context) {
            const def = findGqlDef(...defNames);
            if (!def || !Spicetify2.GraphQL?.Request) {
              recordErr("gql-missing", defNames.join("|"));
              return null;
            }
            return spQueue.run(async () => {
              for (let attempt = 0; attempt < 2; attempt++) {
                const start = Date.now();
                diag.calls++;
                try {
                  const res = await (context ? Spicetify2.GraphQL.Request(def, variables, context) : Spicetify2.GraphQL.Request(def, variables));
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
          const itemsOf = (value) => Array.isArray(value) ? value : Array.isArray(value?.items) ? value.items : [];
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
              ...Array.isArray(t.artists?.items) ? t.artists.items : Array.isArray(t.artists) ? t.artists : [],
              ...Array.isArray(t.firstArtist?.items) ? t.firstArtist.items : [],
              ...Array.isArray(t.otherArtists?.items) ? t.otherArtists.items : [],
              ...Array.isArray(t.artistsWithRoles?.items) ? t.artistsWithRoles.items.map((x) => x.artist || x) : []
            ];
            const seenA = /* @__PURE__ */ new Set();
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
            const albumArtistIds = itemsOf(albObj.artists ?? albumCtx?.artistIds).map((a) => typeof a === "string" ? a : normArtistUri(a)).filter(Boolean);
            const playcount = Number(t.playcount);
            const pop = typeof t.popularity === "number" && Number.isFinite(t.popularity) ? t.popularity : Number.isFinite(playcount) && playcount > 0 ? Math.max(5, Math.min(100, Math.round(Math.log10(playcount) * 11))) : null;
            const explicit = typeof t.explicit === "boolean" ? t.explicit : t.contentRating?.label === "EXPLICIT" ? true : t.contentRating?.label === "NONE" ? false : null;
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
              keySource: cam ? "v2" : null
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
                  artistIds: rArtists
                });
              }
            }
            return out;
          }
          function artistGenres(artist) {
            const raw = artist?.profile?.genres ?? artist?.genres;
            const tags = /* @__PURE__ */ new Map();
            for (const entry of itemsOf(raw)) {
              const name = typeof entry === "string" ? entry : entry?.name;
              if (typeof name === "string" && name.trim()) tags.set(name.trim().toLowerCase(), name.trim());
            }
            return [...tags.values()];
          }
          const overview = (uri) => cached(`overview:${uri}`, async () => {
            if (!findGqlDef("queryArtistOverview")) return null;
            if (!overviewSimple) {
              const data = await gqlCall(["queryArtistOverview"], { uri, locale: "", includePrerelease: false, preReleaseV2: false, includeMusicVideoPreviews: false });
              if (data?.artistUnion) return data.artistUnion;
              overviewSimple = true;
            }
            return (await gqlCall(["queryArtistOverview"], { uri, locale: "" }))?.artistUnion;
          });
          const webArtist = (id) => cached(`webArtist:${id}`, () => cosmosGet(`https://api.spotify.com/v1/artists/${id}`));
          async function searchSeeds(query) {
            const term = query.trim();
            if (!term) return [];
            const data = findGqlDef("searchDesktop") && await gqlCall(["searchDesktop"], {
              searchTerm: term,
              offset: 0,
              limit: 10,
              numberOfTopResults: 5,
              includeAudiobooks: false,
              includePreReleases: false,
              includeAuthors: false,
              includeArtistHasConcertsField: false,
              includeLocalConcertsField: false,
              includeAlbumPreReleases: false,
              includeEpisodeContentRatingsV2: false
            });
            let root = data?.searchV2;
            if (!root && findGqlDef("searchSuggestions")) {
              const suggestions = await gqlCall(["searchSuggestions"], {
                query: term,
                limit: 30,
                numberOfTopResults: 30,
                offset: 0,
                includeAuthors: false,
                includeAlbumPreReleases: false,
                includeEpisodeContentRatingsV2: false
              });
              const items = suggestions?.searchV2?.topResultsV2?.itemsV2;
              if (Array.isArray(items)) root = { top: { items } };
            }
            root ||= await cosmosGet(
              "https://api.spotify.com/v1/search?type=artist,track,playlist&limit=10&q=" + encodeURIComponent(term)
            );
            if (!root || !(root.top || root.artists || root.tracksV2 || root.tracks || root.playlists))
              throw Error("Search unavailable. Open Spotify Search, then try again.");
            const seen = /* @__PURE__ */ new Set();
            const groups = [root.top, root.artists, root.tracksV2 || root.tracks, root.playlists].map((group) => {
              const results = [];
              for (const row of group?.items || []) {
                const t = row?.item?.data || row?.data || row;
                const uri = t?.uri;
                const type = /^spotify:(artist|track|playlist):[a-zA-Z0-9]+$/.exec(uri)?.[1];
                const name = t?.profile?.name || t?.name;
                if (!type || !name || seen.has(uri) || !Crawler.available(t)) continue;
                seen.add(uri);
                const credits = t.artists?.items || t.artists;
                const detail = type === "track" ? (Array.isArray(credits) ? credits : []).map((a) => a?.profile?.name || a?.name).filter(Boolean).join(", ") : t.ownerV2?.data?.name || t.owner?.display_name || "";
                const images = t.visuals?.avatarImage?.sources || t.albumOfTrack?.coverArt?.sources || t.images?.items?.[0]?.sources || t.album?.images || t.images;
                const image = Array.isArray(images) ? (images.find((i) => i?.width >= 60 && i.width <= 320) || images[0])?.url : "";
                results.push({ uri, type, name, detail, image: /^https:\/\/[^/]+\.scdn\.co\//.test(image) ? image : "" });
              }
              return results;
            });
            const hits = [];
            for (let i = 0; i < Math.max(...groups.map((g) => g.length)); i++)
              for (const group of groups) if (group[i]) hits.push(group[i]);
            return hits;
          }
          const adapter = {
            searchSeeds: (term) => cached("search:" + term.trim().toLowerCase(), () => searchSeeds(term)),
            getDiagnostics: () => ({
              ...diag,
              errors: [...diag.errors],
              p95Ms: durations.slice().sort((a, b) => a - b)[Math.ceil(durations.length * 0.95) - 1] ?? null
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
                  return gqlTr ? {
                    ...gqlTr,
                    ...webTr,
                    artists: webTr.artists.length ? webTr.artists : gqlTr.artists,
                    artistIds: webTr.artistIds.length ? webTr.artistIds : gqlTr.artistIds
                  } : webTr;
                }
              }
              return gqlTr || null;
            }),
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
              let topTracks = (u?.discography?.topTracks?.items || []).map((it) => normTrack(it)).filter(Boolean);
              let relatedArtists = (u?.relatedContent?.relatedArtists?.items || []).map((raw) => {
                const a = raw?.artist || raw;
                const uri = normArtistUri(a);
                return uri ? { uri, name: a?.profile?.name || a?.name || "", weight: 0.85 } : null;
              }).filter(Boolean);
              const albums = [
                ...extractReleases(u?.discography?.albums?.items, "album"),
                ...extractReleases(u?.discography?.singles?.items, "single"),
                ...extractReleases(u?.discography?.popularReleasesAlbums?.items, "album")
              ];
              const appearsOn = extractReleases(u?.relatedContent?.appearsOn?.items, "album");
              if (id && (!name || !topTracks.length)) {
                const webArt = await webArtist(id);
                if (webArt) {
                  if (!name && webArt.name) name = webArt.name;
                  if (!genres.length) genres = artistGenres(webArt);
                  if (followers == null && typeof webArt.followers?.total === "number") followers = webArt.followers.total;
                }
                if (!topTracks.length) {
                  const webTop = await cosmosGet(`https://api.spotify.com/v1/artists/${id}/top-tracks?market=from_token`) || await cosmosGet(`https://api.spotify.com/v1/artists/${id}/top-tracks`);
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
                appearsOn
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
              const ctx = {
                uri: albumUri,
                name: album.name || "",
                type,
                label: album.label || null,
                year: parseYearFromRelease(album),
                artistIds
              };
              const tracks = /* @__PURE__ */ new Map();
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
              if (hit?.length) {
                diag.creditsFound++;
                return hit;
              }
              const uri = `spotify:track:${id}`;
              const data = await gqlCall(
                ["queryTrackCreditsGroupedModal", "queryTrackCredits", "getTrackCredits"],
                { trackUri: uri, uri, contributorsLimit: 100, contributorsOffset: 0 }
              );
              const credits = [];
              const groups = data?.trackUnion?.credits?.roleCredits || data?.track?.credits?.roleCredits || data?.trackCredits?.roleCredits || data?.credits?.roleCredits || [];
              const seen = /* @__PURE__ */ new Map();
              const list = (x) => Array.isArray(x) ? x : x?.items || [];
              function add(entry, label) {
                const person = entry?.artist || entry?.contributor || entry;
                const name = person?.profile?.name || person?.name || entry?.name;
                const roleName = String(label?.name || label?.title || label?.role || label || "").replace(/_/g, " ");
                const role = PRODUCER_ROLE_RE.test(roleName) ? "producer" : WRITER_ROLE_RE.test(roleName) ? "writer" : null;
                const key = role + ":" + name;
                if (!role || !name) return;
                const uri2 = normArtistUri(person) || normArtistUri(person?.reference) || normArtistUri(entry) || normArtistUri(entry?.reference);
                if (seen.has(key)) {
                  seen.get(key).uri ??= uri2;
                  return;
                }
                const credit = { role, name, uri: uri2 };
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
              if (credits.length) {
                diag.creditsFound++;
                await writeCreditsCache(id, credits);
              }
              return credits;
            }),
            getPlaylistTracks: async (playlistUri) => {
              let contents;
              try {
                const read = (extra) => spQueue.run(() => Platform.PlaylistAPI.getContents(playlistUri, { offset: 0, limit: 1e4, filter: "", ...extra }));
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
                const data = await gqlCall(["fetchPlaylist"], { uri: playlistUri, offset: 0, limit: 1e4 });
                items = data?.playlistV2?.content?.items;
                totalTracks = data?.playlistV2?.content?.totalCount;
              }
              if (!Array.isArray(items) || items.length !== totalTracks) throw Error("Incomplete seed playlist. Reload and try again.");
              const uris = items.map((i) => (i?.track || i?.itemV2?.data || i)?.uri);
              if (uris.some((uri) => !uri)) throw Error("Some seed entries could not be identified.");
              return { totalTracks, readCount: items.length, uris, tracks: items.map((it) => normTrack(it)).filter(Boolean) };
            },
            enrichAudioFeatures: async (trackIds, signal) => {
              const unique = [...new Set((trackIds || []).filter(Boolean))];
              if (!unique.length || !audioFeatures) return {};
              const out = {};
              try {
                const { features } = await audioFeatures(unique, null, signal);
                for (const id of unique) {
                  const a = features?.[id];
                  if (!a) continue;
                  out[id] = {
                    bpm: a.tempo ?? null,
                    cam: Core.camelot(a.key, a.mode),
                    keySource: "v1",
                    energy: a.energy ?? null,
                    danceability: a.danceability ?? null,
                    valence: a.valence ?? null,
                    acousticness: a.acousticness ?? null,
                    instrumentalness: a.instrumentalness ?? null,
                    speechiness: a.speechiness ?? null,
                    loudness: a.loudness ?? null,
                    liveness: a.liveness ?? null,
                    timeSignature: a.time_signature ?? null
                  };
                }
              } catch (e) {
                if (e?.name === "AbortError") throw e;
                recordErr("audio", e?.message || String(e));
              }
              return out;
            }
          };
          return adapter;
        }
        return { create, VARIOUS_ARTISTS_ID };
      })();
      if (typeof module !== "undefined") module.exports = WayfinderCrawlerAdapter2;
    }
  });

  // src/transitions.js
  var require_transitions = __commonJS({
    "src/transitions.js"(exports, module) {
      var WayfinderTransitions3 = (() => {
        const finite = Number.isFinite;
        const length = (t) => t.duration?.milliseconds ?? t.durationMs;
        const context = (a, b) => ({ trackAUid: a.uid, trackBUid: b.uid });
        const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        const PHRASE_BARS = /* @__PURE__ */ new Set([2, 4, 8, 16]);
        function parseCam(c) {
          if (!c) return null;
          if (typeof c === "object" && Number.isInteger(c.n) && (c.l === "A" || c.l === "B")) return c;
          const m = /^(\d{1,2})([AB])$/.exec(String(c).trim().toUpperCase());
          return m && +m[1] >= 1 && +m[1] <= 12 ? { n: +m[1], l: m[2] } : null;
        }
        const camStr = (c) => {
          const p = parseCam(c);
          return p ? `${p.n}${p.l}` : "";
        };
        function foldedBpmGap(bpmA, bpmB) {
          if (!finite(bpmA) || bpmA <= 0 || !finite(bpmB) || bpmB <= 0) return { pct: null, mult: 1 };
          let bestPct = Infinity;
          let bestMult = 1;
          for (const mult of [1, 2, 0.5]) {
            const bm = bpmB * mult;
            const pct = Math.abs(bm - bpmA) / Math.sqrt(bpmA * bm);
            if (pct < bestPct) {
              bestPct = pct;
              bestMult = mult;
            }
          }
          return { pct: bestPct, mult: bestMult };
        }
        function classifyKey(a, b) {
          const ca = parseCam(a?.cam);
          const cb = parseCam(b?.cam);
          if (!ca || !cb) return { status: "unknown", label: "", relative: false };
          const dn = (cb.n - ca.n + 12) % 12;
          const same = ca.l === cb.l;
          const label = `${ca.n}${ca.l} \u2192 ${cb.n}${cb.l}`;
          if (same && (dn === 0 || dn === 1 || dn === 11)) return { status: "match", label, relative: false };
          if (!same && dn === 0) return { status: "match", label, relative: true };
          if (same && (dn === 2 || dn === 7)) return { status: "energy", label, relative: false };
          if (ca.l === "A" && cb.l === "B" && dn === 1 || ca.l === "B" && cb.l === "A" && dn === 11) return { status: "energy", label, relative: false };
          return { status: "clash", label, relative: false };
        }
        function boundaryBounds(a, b) {
          const lenA = length(a);
          const lenB = length(b);
          const minStartA = finite(lenA) && lenA > 0 ? Math.max(0, lenA - Math.min(28e3, Math.round(lenA * 0.22))) : 0;
          const minEndA = finite(lenA) && lenA > 0 ? Math.max(0, lenA - Math.min(12e3, Math.round(lenA * 0.1))) : 0;
          const maxStartB = finite(lenB) && lenB > 0 ? Math.min(4e3, Math.round(lenB * 0.04)) : Infinity;
          return { lenA, lenB, minStartA, minEndA, maxStartB };
        }
        function hasMidSongIssue(a, b, o) {
          if (!o) return false;
          const { minStartA, minEndA, maxStartB } = boundaryBounds(a, b);
          const endA = o.startAMs + o.durationMs;
          return o.startAMs < minStartA || endA < minEndA || o.startBMs > maxStartB;
        }
        function midLine(lines, t) {
          return !!lines && lines.some(([s, e]) => s < t && t < e);
        }
        function analyzePair(a, b, o, clash = null, lyricsKnown = true) {
          const bpmA = finite(a?.bpm) && a.bpm > 0 ? a.bpm : null;
          const bpmB = finite(b?.bpm) && b.bpm > 0 ? b.bpm : null;
          const { pct: bpmGap, mult: bpmMult } = foldedBpmGap(bpmA, bpmB);
          const speedStretch = o?.isBeatmatched && finite(o.speedB) && o.speedB > 0 ? Math.abs(o.speedB - 1) : null;
          const stretch = speedStretch != null ? speedStretch : bpmGap ?? 0;
          const key = classifyKey(a, b);
          const meterClash = finite(a?.timeSignature) && a.timeSignature > 0 && finite(b?.timeSignature) && b.timeSignature > 0 && a.timeSignature !== b.timeSignature;
          const percussive = finite(a?.instrumentalness) && a.instrumentalness >= 0.65 && finite(b?.instrumentalness) && b.instrumentalness >= 0.65;
          const lenA = length(a);
          const lenB = length(b);
          const minLen = finite(lenA) && finite(lenB) ? Math.min(lenA, lenB) : finite(lenA) ? lenA : finite(lenB) ? lenB : Infinity;
          const veryShort = minLen < 125e3;
          const shortTrack = minLen < 155e3;
          const speechHeavy = (finite(a?.speechiness) && a.speechiness >= 0.22 || finite(b?.speechiness) && b.speechiness >= 0.22) && !percussive;
          const verySpeechHeavy = (finite(a?.speechiness) && a.speechiness >= 0.33 || finite(b?.speechiness) && b.speechiness >= 0.33) && !percussive;
          const bothVocal = finite(a?.instrumentalness) && a.instrumentalness < 0.15 && finite(b?.instrumentalness) && b.instrumentalness < 0.15;
          const anyVocal = finite(a?.instrumentalness) && a.instrumentalness < 0.2 || finite(b?.instrumentalness) && b.instrumentalness < 0.2;
          const midSong = hasMidSongIssue(a, b, o);
          let maxSafeBars = 16;
          if (meterClash) maxSafeBars = 2;
          else if (stretch > 0.08) maxSafeBars = 2;
          else if (stretch > 0.06) maxSafeBars = 4;
          else if (stretch > 0.03) maxSafeBars = 8;
          if (veryShort) maxSafeBars = Math.min(maxSafeBars, 2);
          else if (shortTrack) maxSafeBars = Math.min(maxSafeBars, 4);
          if (verySpeechHeavy) maxSafeBars = Math.min(maxSafeBars, 2);
          else if (speechHeavy) maxSafeBars = Math.min(maxSafeBars, 4);
          if (key.status === "clash" && !percussive) maxSafeBars = Math.min(maxSafeBars, 2);
          else if (key.status === "energy" && !percussive) maxSafeBars = Math.min(maxSafeBars, 4);
          else if (key.relative && anyVocal && !percussive) maxSafeBars = Math.min(maxSafeBars, 4);
          if (!lyricsKnown && bothVocal && !percussive) maxSafeBars = Math.min(maxSafeBars, 4);
          if (clash != null && clash >= 350) maxSafeBars = Math.min(maxSafeBars, 4);
          let maxSafeFreeMs = meterClash || stretch > 0.08 || key.status === "clash" && !percussive ? 2500 : 8e3;
          if (veryShort || verySpeechHeavy) maxSafeFreeMs = Math.min(maxSafeFreeMs, 3e3);
          else if (shortTrack || speechHeavy || !lyricsKnown && bothVocal) maxSafeFreeMs = Math.min(maxSafeFreeMs, 4500);
          return {
            bpmA,
            bpmB,
            bpmGap,
            bpmMult,
            stretch,
            key,
            meterClash,
            percussive,
            veryShort,
            shortTrack,
            speechHeavy,
            bothVocal,
            midSong,
            maxSafeBars,
            maxSafeFreeMs
          };
        }
        function needsAttention(a, b, o, linesA, linesB) {
          if (!o) return false;
          const clash = clashMs(o, linesA, linesB);
          if (clash != null && clash >= 350) return true;
          const info = analyzePair(a, b, o, clash, !!(linesA && linesB));
          if (info.midSong) return true;
          if (o.isBeatmatched) {
            if (o.durationBars > info.maxSafeBars) return true;
            if (o.durationBars >= 3 && !PHRASE_BARS.has(o.durationBars)) return true;
          } else if (o.durationMs > info.maxSafeFreeMs) {
            return true;
          }
          return false;
        }
        function intervals(lyrics, duration) {
          if (!["LINE_SYNCED", "SYLLABLE_SYNCED"].includes(lyrics?.syncType) || !Array.isArray(lyrics.lines) || !finite(duration)) return null;
          const result = [];
          let prev = -1;
          for (let i = 0; i < lyrics.lines.length; i++) {
            const line = lyrics.lines[i];
            const start = Number(line?.startTimeMs);
            if (line?.startTimeMs == null || !finite(start) || start < prev || start < 0 || start > duration) return null;
            prev = start;
            if (!/[\p{L}\p{N}]/u.test(line.words || "")) continue;
            const end = Number(line.endTimeMs);
            const next = Number(lyrics.lines[i + 1]?.startTimeMs);
            const until = end > start ? end : next > start ? next : Math.min(duration, start + 6500);
            const last = result.at(-1);
            const stop = Math.min(duration, until + 250);
            if (last && start - 250 <= last[1]) last[1] = Math.max(last[1], stop);
            else result.push([Math.max(0, start - 250), stop]);
          }
          return result.length ? result : null;
        }
        function clashMs(o, linesA, linesB) {
          if (!linesA || !linesB) return null;
          let total = 0;
          const speed = o.speedB || 1;
          for (const [from, to] of linesA) {
            if (to <= o.startAMs) continue;
            if (from >= o.startAMs + o.durationMs) break;
            for (const [start, end] of linesB) {
              if (end <= o.startBMs) continue;
              if (start >= o.startBMs + o.durationMs * speed) break;
              const lo = Math.max(0, from - o.startAMs, (start - o.startBMs) / speed);
              const hi = Math.min(o.durationMs, to - o.startAMs, (end - o.startBMs) / speed);
              total += Math.max(0, hi - lo);
            }
          }
          return Math.round(total);
        }
        function fits(o, a, b) {
          return !!o && !!a.uid && !!b.uid && a.uid !== b.uid && (!o.trackARowId || o.trackARowId === a.uid) && (!o.trackBRowId || o.trackBRowId === b.uid) && finite(length(a)) && finite(length(b)) && finite(o.speedB ?? 1) && (o.speedB ?? 1) > 0 && o.trackAUri === a.uri && o.trackBUri === b.uri && finite(o.durationMs) && o.durationMs > 0 && finite(o.startAMs) && finite(o.startBMs) && o.startAMs >= 0 && o.startBMs >= 0 && o.startAMs + o.durationMs <= length(a) && o.startBMs + o.durationMs * (o.speedB || 1) <= length(b) && (!o.isBeatmatched || finite(o.speedB) && o.speedB > 0 && Number.isInteger(o.durationBars) && o.durationBars > 0);
        }
        function recipe(base, a, b, o) {
          if (base?.preset?.id == null || !fits(o, a, b)) return null;
          return {
            ...base,
            isOverlapOverride: true,
            isPresetIdOverride: true,
            overlap: { ...o, trackARowId: a.uid, trackBRowId: b.uid }
          };
        }
        function recommendStyle(a, b, o, clash, availableStyles = []) {
          if (!o || !Array.isArray(availableStyles) || !availableStyles.length) return null;
          const byId = new Map(availableStyles.map((s) => [s.id, s]));
          const pick = (ids, reason) => {
            for (const id of ids) {
              if (byId.has(id)) return { id, name: byId.get(id).name, reason };
            }
            return null;
          };
          const info = analyzePair(a, b, o, clash);
          if (o.durationMs <= 1500) {
            return pick([11, 6, 8, 1], "Short transition \u2014 clean cut");
          }
          if (info.meterClash) {
            return pick([6, 8, 11, 1], "Time signature change \u2014 echo or filter exit");
          }
          if (info.stretch > 0.08 || !o.isBeatmatched) {
            const pct = info.stretch > 0.08 ? ` (${Math.round(info.stretch * 100)}% tempo gap)` : "";
            return pick([8, 6, 11, 1], `Free timing / tempo shift${pct} \u2014 filter or echo exit`);
          }
          if (info.key.status === "clash" && !info.percussive) {
            return pick([6, 8, 5, 11], `Key clash (${info.key.label}) \u2014 short echo or filter exit`);
          }
          if (clash != null && clash >= 200) {
            return pick([5, 6, 8, 2], "Vocal overlap \u2014 clear mids with filter or echo");
          }
          if (info.veryShort || info.speechHeavy && o.durationBars <= 2) {
            return pick([6, 8, 11, 5], "Short or vocal-dense track \u2014 clean echo or filter exit");
          }
          if (info.key.status === "energy" || info.stretch > 0.06) {
            const detail = info.key.status === "energy" ? `Harmonic lift (${info.key.label})` : `Moderate tempo stretch (${Math.round(info.stretch * 100)}%)`;
            return pick([5, 2, 6, 3], `${detail} \u2014 tight EQ/filter swap`);
          }
          if (o.durationBars >= 8) {
            const kTxt = info.key.status === "match" ? `In-key (${info.key.label}) ` : "";
            return pick([3, 2, 5, 1], `${kTxt}long beatmatched blend \u2014 swap bass cleanly`);
          }
          if (o.durationBars >= 4) {
            const kTxt = info.key.status === "match" ? `In-key (${info.key.label}) ` : "";
            return pick([2, 3, 5, 1], `${kTxt}4-bar phrase blend \u2014 EQ or bass swap`);
          }
          return pick([6, 5, 11, 2], "Quick phrase handover \u2014 echo or filter exit");
        }
        function presetsFor(row, stats) {
          const base = row?.base;
          const o = base?.overlap;
          if (!o || !row?.a || !row?.b) return [];
          const maxMs = stats?.max > 0 ? stats.max : Infinity;
          const styles = Array.isArray(stats?.styles) ? stats.styles : [];
          const styleId = (ids) => {
            for (const id of ids) {
              if (styles.some((s) => s.id === id)) return id;
            }
            return base.preset?.id;
          };
          const withPreset = (id) => id == null ? base : { ...base, preset: { ...base.preset, id } };
          const barMs = o.isBeatmatched && o.durationBars > 0 ? o.durationMs / o.durationBars : null;
          const bounds = boundaryBounds(row.a, row.b);
          const lenA = bounds.lenA;
          const rawEndA = Math.min(lenA, o.startAMs + o.durationMs);
          const endA = rawEndA < bounds.minEndA ? lenA : rawEndA;
          const startBMs = o.startBMs > bounds.maxStartB ? 0 : o.startBMs;
          const makeBeatPreset = (label, bars, preferredStyles) => {
            if (!barMs) return null;
            const durationMs = Math.round(barMs * bars);
            if (durationMs > maxMs || durationMs <= 0) return null;
            const startAMs = Math.max(0, Math.min(lenA - durationMs, Math.round(endA - durationMs)));
            const next = { ...o, startAMs, startBMs, durationMs, durationBars: bars, isBeatmatched: true };
            const rec = recipe(withPreset(styleId(preferredStyles)), row.a, row.b, next);
            return rec ? { label, transition: rec } : null;
          };
          const makeFreePreset = (label, durationMs, preferredStyles) => {
            if (durationMs > maxMs || durationMs <= 0) return null;
            const startAMs = Math.max(0, Math.min(lenA - durationMs, Math.round(endA - durationMs)));
            const next = { ...o, startAMs, startBMs, durationMs, durationBars: 0, isBeatmatched: false, speedB: 1 };
            const rec = recipe(withPreset(styleId(preferredStyles)), row.a, row.b, next);
            return rec ? { label, transition: rec } : null;
          };
          const list = barMs ? [
            makeBeatPreset("8-bar Bass Swap", 8, [3, 2, 1]),
            makeBeatPreset("4-bar EQ Swap", 4, [2, 3, 1]),
            makeBeatPreset("4-bar Filter Out", 4, [5, 8, 6, 1]),
            makeBeatPreset("2-bar Echo / Cut", 2, [6, 11, 5, 1])
          ] : [
            makeFreePreset("8s Blend", 8e3, [1, 2, 3]),
            makeFreePreset("4s Filter Out", 4e3, [8, 5, 1]),
            makeFreePreset("2s Echo Out", 2e3, [6, 8, 1]),
            makeFreePreset("1s Hard Cut", 1e3, [11, 6, 1])
          ];
          return list.filter(Boolean);
        }
        function plan(a, b, current, candidates, linesA, linesB, opts = {}) {
          const original = current?.overlap;
          if (!original || original.trackAUri !== a.uri || original.trackBUri !== b.uri) return null;
          const bounds = boundaryBounds(a, b);
          const lyricsKnown = !!(linesA && linesB);
          const initial = clashMs(original, linesA, linesB);
          const hasVocalIssue = initial != null && initial >= 350;
          const origInfo = analyzePair(a, b, original, initial, lyricsKnown);
          const hasMidSong = origInfo.midSong;
          const hasMusicalIssue = hasMidSong || (original.isBeatmatched ? original.durationBars > origInfo.maxSafeBars || original.durationBars >= 3 && !PHRASE_BARS.has(original.durationBars) : original.durationMs > origInfo.maxSafeFreeMs);
          if (!hasVocalIssue && !hasMusicalIssue) return null;
          const windowPenalty = (window2, conflict) => {
            const info = analyzePair(a, b, window2, conflict, lyricsKnown);
            let pen = (conflict ?? 0) * 2.5;
            if (info.midSong) pen += 1e5;
            if (midLine(linesA, window2.startAMs + window2.durationMs)) pen += 800;
            if (midLine(linesB, window2.startBMs)) pen += 800;
            if (window2.isBeatmatched) {
              if (window2.durationBars > info.maxSafeBars) pen += (window2.durationBars - info.maxSafeBars) * 320;
              if (window2.durationBars >= 3 && !PHRASE_BARS.has(window2.durationBars)) pen += 320;
              if (PHRASE_BARS.has(window2.durationBars) && window2.durationBars >= 4) pen -= 40;
              else if (window2.durationBars === 2) pen -= 15;
            } else if (window2.durationMs > info.maxSafeFreeMs) {
              pen += (window2.durationMs - info.maxSafeFreeMs) * 0.35;
            }
            return pen;
          };
          const initialPenalty = windowPenalty(original, initial);
          let best = null, cost = initialPenalty;
          for (const base of [current, ...candidates]) {
            const consider = (window2) => {
              if (!fits(window2, a, b) || window2.durationMs > original.durationMs) return;
              const exit = window2.startAMs + window2.durationMs;
              if (window2.startAMs < bounds.minStartA || exit < bounds.minEndA || window2.startBMs > bounds.maxStartB) return;
              const conflict = clashMs(window2, linesA, linesB);
              if (hasVocalIssue && !hasMidSong && conflict != null && initial - conflict < 350) return;
              if (!hasVocalIssue && !hasMidSong && initial != null && conflict != null && conflict > initial + 100) return;
              if (linesA && exit < original.startAMs + original.durationMs && midLine(linesA, exit)) return;
              if (linesB && window2.startBMs > original.startBMs && midLine(linesB, window2.startBMs)) return;
              const lost = hasMidSong ? Math.max(0, bounds.lenA - exit) + window2.startBMs : Math.max(0, original.startAMs + original.durationMs - exit) + Math.max(0, window2.startBMs - original.startBMs);
              const score = windowPenalty(window2, conflict) + 0.35 * lost + 0.25 * window2.startBMs + 0.04 * (original.durationMs - window2.durationMs);
              if (score >= cost) return;
              const recommendedStyle = opts?.styles ? recommendStyle(a, b, window2, conflict, opts.styles) : null;
              const styledBase = recommendedStyle && (hasMusicalIssue || base.preset?.id === 1) ? { ...base, preset: { ...base.preset, id: recommendedStyle.id } } : base;
              const transition = recipe(styledBase, a, b, window2);
              if (!transition) return;
              cost = score;
              best = { transition, initial, conflict, recommendedStyle };
            };
            const o = base?.overlap;
            if (!o || base.preset?.id == null || o.trackAUri !== a.uri || o.trackBUri !== b.uri) continue;
            consider(o);
            if (!o.isBeatmatched) {
              const end = Math.min(bounds.lenA, o.startAMs + o.durationMs);
              const exits = [.../* @__PURE__ */ new Set([
                bounds.lenA,
                end,
                ...(linesA || []).map(([start]) => start),
                ...(linesA || []).map(([, stop]) => stop)
              ])].filter((t) => finite(t) && t <= bounds.lenA && t >= bounds.minEndA);
              const entries = [.../* @__PURE__ */ new Set([
                0,
                o.startBMs,
                ...(linesB || []).map(([, stop]) => stop)
              ])].filter((t) => finite(t) && t >= 0 && t <= bounds.maxStartB);
              for (const durationMs of [o.durationMs, 8e3, 4e3, 2e3, 1e3]) {
                if (durationMs > o.durationMs) continue;
                for (const exit of exits) for (const startBMs of entries)
                  consider({ ...o, startAMs: exit - durationMs, startBMs, durationMs, durationBars: 0 });
              }
              continue;
            }
            if (!finite(o.speedB) || o.speedB <= 0 || !Number.isInteger(o.durationBars) || o.durationBars < 2 || o.durationBars > 64 || !(o.durationMs > 0)) continue;
            const bar = o.durationMs / o.durationBars;
            const lastVocalEndA = linesA?.at(-1)?.[1];
            const introY = Math.ceil(-o.startBMs / (bar * o.speedB));
            const startBCandidates = [.../* @__PURE__ */ new Set([
              0,
              ...[0, -1, 1, -2, introY, introY + 1].map((y) => Math.round(o.startBMs + y * bar * o.speedB))
            ])].filter((t) => t >= 0 && t <= bounds.maxStartB);
            for (const n of /* @__PURE__ */ new Set([o.durationBars, 16, 8, 4, 2])) {
              if (n > o.durationBars) continue;
              const outroX = Math.floor((bounds.lenA - o.startAMs - n * bar) / bar);
              const xSet = /* @__PURE__ */ new Set([0, -1, 1, -2, 2, -4, 4, -6, 6, o.durationBars - n, outroX, outroX - 1, outroX - 2, outroX - 4]);
              if (finite(lastVocalEndA)) {
                xSet.add(Math.ceil((lastVocalEndA - o.startAMs) / bar));
                xSet.add(Math.floor((lastVocalEndA - o.startAMs) / bar));
              }
              for (const x of xSet) {
                for (const startBMs of startBCandidates) {
                  consider({
                    ...o,
                    startAMs: Math.round(o.startAMs + x * bar),
                    startBMs,
                    durationBars: n,
                    durationMs: Math.round(bar * n)
                  });
                }
              }
            }
          }
          return best;
        }
        function sameRecipe(x, y) {
          const a = x?.overlap, b = y?.overlap;
          return !!a && !!b && x.preset?.id === y.preset?.id && a.trackAUri === b.trackAUri && a.trackBUri === b.trackBUri && (!a.trackARowId || !b.trackARowId || a.trackARowId === b.trackARowId) && (!a.trackBRowId || !b.trackBRowId || a.trackBRowId === b.trackBRowId) && a.isBeatmatched === b.isBeatmatched && a.durationBars === b.durationBars && Math.abs(a.startAMs - b.startAMs) <= 2 && Math.abs(a.startBMs - b.startBMs) <= 2 && Math.abs(a.durationMs - b.durationMs) <= 2 && Math.abs((a.speedB || 1) - (b.speedB || 1)) < 1e-4;
        }
        function intersects(left, right) {
          return !!left && !!right && left.startBMs + left.durationMs * (left.speedB || 1) >= right.startAMs;
        }
        function collision(rows) {
          const byIndex = new Map(rows.map((r) => [r.index, r]));
          return rows.find((r) => intersects(r.transition?.overlap, byIndex.get(r.index + 1)?.transition?.overlap));
        }
        async function save(api, uri, rows, read, progress, opts = {}) {
          if (collision(rows)) throw Error("Adjacent transitions overlap. Shorten them before saving.");
          if (opts.fast && rows.length > 1) {
            const live2 = await read();
            const matches = (track, i, items = live2) => items[i]?.uid === track.uid && items[i]?.uri === track.uri;
            const validRows = rows.filter(({ a, b, index, transition }) => matches(a, index) && matches(b, index + 1) && fits(transition.overlap, a, b) && transition.overlap.trackARowId === a.uid && transition.overlap.trackBRowId === b.uid);
            if (!validRows.length) return 0;
            const withGuard = (promise, ms) => new Promise((resolve, reject) => {
              if (opts.signal?.aborted) return reject(Error("Cancelled"));
              let settled = false;
              const doneGuard = (fn, val) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                opts.signal?.removeEventListener?.("abort", onAbort);
                fn(val);
              };
              const onAbort = () => doneGuard(reject, Error("Cancelled"));
              const timer = setTimeout(() => doneGuard(reject, Error("Timed out")), ms);
              opts.signal?.addEventListener?.("abort", onAbort, { once: true });
              Promise.resolve(promise).then((v) => doneGuard(resolve, v), (e) => doneGuard(reject, e));
            });
            const timeoutMs = opts.timeoutMs || 4500;
            const workerCount = Math.min(opts.concurrency || 12, validRows.length);
            let maxActive = workerCount;
            let active = 0;
            let cooldownUntil = 0;
            let saved = 0;
            let skipped = 0;
            let processed = 0;
            const inFlight = /* @__PURE__ */ new Set();
            const queue = [
              ...validRows.filter((r) => r.index % 2 === 0),
              ...validRows.filter((r) => r.index % 2 !== 0)
            ];
            const worker = async () => {
              while (!opts.signal?.aborted) {
                if (!queue.length) return;
                const now = Date.now();
                if (now < cooldownUntil) {
                  await wait(Math.min(150, cooldownUntil - now));
                  continue;
                }
                if (active >= maxActive) {
                  await wait(15);
                  continue;
                }
                const pickIdx = queue.findIndex((r) => !inFlight.has(r.index - 1) && !inFlight.has(r.index) && !inFlight.has(r.index + 1));
                if (pickIdx < 0) {
                  await wait(10);
                  continue;
                }
                const [row] = queue.splice(pickIdx, 1);
                inFlight.add(row.index);
                active++;
                let requeued = false;
                try {
                  await withGuard(api.setTransitionForTrack(uri, row.a.uid, row.transition, { previousTransition: { type: "auto", transition: row.current } }), timeoutMs);
                  saved++;
                } catch (e) {
                  const is429 = Number(e?.status ?? e?.code) === 429;
                  if (is429 && !row._retried && !opts.signal?.aborted) {
                    maxActive = Math.max(2, Math.floor(maxActive / 2));
                    cooldownUntil = Math.max(cooldownUntil, Date.now() + (opts.retryDelayMs ?? 1500));
                    row._retried = true;
                    queue.push(row);
                    requeued = true;
                  } else {
                    skipped++;
                  }
                } finally {
                  active--;
                  inFlight.delete(row.index);
                  if (!requeued) {
                    processed++;
                    progress?.(processed, validRows.length, { saved, skipped });
                  }
                }
              }
            };
            await Promise.all(Array.from({ length: workerCount }, () => worker()));
            api.invalidateTransitionCache(uri);
            return saved;
          }
          let verified = 0;
          let live = null;
          for (const row of rows) {
            const { a, b, index, transition } = row;
            try {
              if (!live) live = await read();
              const matches = (track, i, items = live) => items[i]?.uid === track.uid && items[i]?.uri === track.uri;
              if (!matches(a, index) || !matches(b, index + 1) || !fits(transition.overlap, a, b) || transition.overlap.trackARowId !== a.uid || transition.overlap.trackBRowId !== b.uid)
                throw Error("Track pair changed");
              const custom = async () => {
                api.invalidateTransitionCache(uri);
                return api.getCustomTransitionForTrackPair(uri, a.uri, b.uri, context(a, b));
              };
              if (await custom()) throw Error("A custom transition appeared");
              async function neighbor(i) {
                const x = live[i], y = live[i + 1];
                if (x?.type !== "track" || y?.type !== "track") return null;
                const t = await api.getComposedTransitionForTrackPair(uri, x.uri, y.uri, context(x, y));
                if (!t?.overlap) throw Error("Could not check adjacent transition");
                return t.overlap;
              }
              const [prevOverlap, nextOverlap] = await Promise.all([neighbor(index - 1), neighbor(index + 1)]);
              if (intersects(prevOverlap, transition.overlap) || intersects(transition.overlap, nextOverlap))
                throw Error("Edit overlaps an adjacent transition");
              await api.setTransitionForTrack(uri, a.uid, transition, { previousTransition: { type: "auto", transition: row.current } });
              let saved;
              for (const delay of [0, 100, 250, 600, 1200]) {
                if (delay) await wait(delay);
                saved = await custom();
                if (saved) break;
              }
              if (!sameRecipe(saved, transition)) throw Error("Spotify did not confirm the transition");
              const after = await read();
              if (!matches(a, index, after) || !matches(b, index + 1, after)) throw Error("Order changed while saving");
              live = after;
              verified++;
              progress?.(verified, rows.length);
            } catch (e) {
              throw Error(`Stopped at #${index + 1} after ${verified} verified. ${e.message}. Check Spotify Mix before retrying.`);
            }
          }
          return verified;
        }
        return { intervals, clashMs, plan, recipe, save, context, collision, recommendStyle, presetsFor, analyzePair, needsAttention, camStr };
      })();
      if (typeof module !== "undefined") module.exports = WayfinderTransitions3;
    }
  });

  // src/filter.js
  var require_filter = __commonJS({
    "src/filter.js"(exports, module) {
      var WayfinderFilter3 = /* @__PURE__ */ (() => {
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
            if (track.albumTrackCount >= 4 && track.albumTrackCount <= 6 || /\bep\b/i.test(track?.albumName || "")) return "ep";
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
          if (track.filterScores !== void 0) {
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
              const known = main ? typeof flags[0] === "boolean" : flags.includes(true) || flags.length > 0 && flags.every((flag) => flag === false);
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
              if (!kwMode) parts.push(...t.artists || []);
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
            (missing || matches && !excluded.has(t.uid) ? keep : remove).push(t);
          }
          let finalKeep = keep;
          let finalRemove = remove;
          const unknownSet = new Set(unknown.map((t) => t.uid));
          if (filters.quickRemoveDuplicates) {
            const seen = /* @__PURE__ */ new Set();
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
            const best = /* @__PURE__ */ new Map();
            const artist = (t) => t.artistIds?.[0] || t.artists?.[0]?.toLowerCase();
            for (const t of finalKeep) {
              const id = artist(t);
              if (!id || unknownSet.has(t.uid)) continue;
              const prev = best.get(id);
              if (!prev || (t.playcount ?? -1) > (prev.playcount ?? -1) || t.playcount === prev.playcount && (t.popularity ?? -1) > (prev.popularity ?? -1)) best.set(id, t);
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
      if (typeof module !== "undefined") module.exports = WayfinderFilter3;
    }
  });

  // src/sort.js
  var require_sort = __commonJS({
    "src/sort.js"(exports, module) {
      var WayfinderSort3 = /* @__PURE__ */ (() => {
        const num = (x) => typeof x === "number" && Number.isFinite(x);
        const SORT_METRICS = [
          { id: "playcount", label: "Global Play Count", defaultDir: "desc", needs: "playcount" },
          { id: "popularity", label: "Popularity (0\u2013100)", defaultDir: "desc", needs: "popularity" },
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
          const byArtist = /* @__PURE__ */ new Map();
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
          const lastArtist = /* @__PURE__ */ new Map([[artists[start], 0]]);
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
          if (!num(n)) return "\u2014";
          if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
          if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
          if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
          return String(Math.round(n));
        }
        function formatDuration(ms) {
          if (!num(ms) || ms <= 0) return "\u2014";
          const s = Math.round(ms / 1e3);
          return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
        }
        function formatMetricValue(track, metric, Core) {
          switch (metric) {
            case "playcount":
              return num(track.playcount) ? formatCompact(track.playcount) + " plays" : "\u2014";
            case "popularity":
              return num(track.popularity) ? `${track.popularity}/100` : "\u2014";
            case "monthlyListeners":
              return num(track.monthlyListeners) ? formatCompact(track.monthlyListeners) + "/mo" : "\u2014";
            case "releaseDate":
              return track.releaseDate ? String(track.releaseDate).slice(0, 10) : track.year ? String(track.year) : "\u2014";
            case "trueReleaseDate":
              return track.trueReleaseDate ? String(track.trueReleaseDate).slice(0, 10) : track.trueReleaseYear ? String(track.trueReleaseYear) : track.year ? String(track.year) : "\u2014";
            case "bpm":
              return num(track.bpm) ? `${Math.round(track.bpm)} BPM` : "\u2014";
            case "key":
              return track.cam ? Core?.camStr ? Core.camStr(track.cam) : `${track.cam.n}${track.cam.l}` : "\u2014";
            case "energy":
            case "energyWave":
            case "danceability":
            case "valence":
            case "acousticness":
            case "instrumentalness":
            case "speechiness": {
              const key = metric === "energyWave" ? "energy" : metric;
              return num(track[key]) ? `${Math.round(track[key] * 100)}%` : "\u2014";
            }
            case "loudness":
              return num(track.loudness) ? `${track.loudness.toFixed(1)} dB` : "\u2014";
            case "albumColor":
              return track.albumColor?.hex || "\u2014";
            case "duration":
              return formatDuration(track.durationMs);
            case "addedAt":
              return track.addedAt ? String(track.addedAt).slice(0, 10) : "\u2014";
            case "liked":
              return track.isLiked == null ? "\u2014" : track.isLiked ? "Liked" : "Not liked";
            case "artistDate":
              return [track.artists?.[0], track.releaseDate || track.year].filter(Boolean).join(" \xB7 ");
            case "artist":
              return track.artists?.[0] || "\u2014";
            default:
              return track.title || "\u2014";
          }
        }
        function needsFor(metric) {
          const need = SORT_METRICS.find((m) => m.id === metric)?.needs;
          return need ? { ["need" + need[0].toUpperCase() + need.slice(1)]: true } : null;
        }
        return { needsFor, SORT_METRICS, sortOrder, smartShuffle, formatMetricValue, formatCompact, formatDuration };
      })();
      if (typeof module !== "undefined") module.exports = WayfinderSort3;
    }
  });

  // src/dedupe.js
  var require_dedupe = __commonJS({
    "src/dedupe.js"(exports, module) {
      var WayfinderDedupe3 = /* @__PURE__ */ (() => {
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
          const buckets = /* @__PURE__ */ new Map();
          for (let i = 0; i < tracks.length; i++) {
            const track = tracks[i];
            const key = groupKey(track, mode);
            if (!key) continue;
            if (!buckets.has(key)) buckets.set(key, []);
            buckets.get(key).push({ track, index: i, bucket: releaseBucket(track) });
          }
          const groups = [];
          for (const [id, entries] of buckets) {
            if (entries.length < 2 || mode === "possible" && entries.every((e) => e.track.uri === entries[0].track.uri)) continue;
            const sorted = entries.slice().sort((a, b) => compareCandidates(a, b, mode, priority));
            const label = mode === "one_per_artist" ? sorted[0].track.artists?.[0] || "Unknown artist" : `${sorted[0].track.title || sorted[0].track.uri}${sorted[0].track.artists?.[0] ? " \u2014 " + sorted[0].track.artists[0] : ""}`;
            groups.push({ id, label, entries: sorted, keepIndex: 0 });
          }
          const { keep, remove } = applySwaps(tracks, groups);
          return { groups, keep, remove };
        }
        function applySwaps(tracks, groups) {
          const removeUids = /* @__PURE__ */ new Set();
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
      if (typeof module !== "undefined") module.exports = WayfinderDedupe3;
    }
  });

  // src/index.js
  var import_core2 = __toESM(require_core());
  var import_crawler = __toESM(require_crawler());
  var import_crawler_adapter = __toESM(require_crawler_adapter());
  var import_transitions2 = __toESM(require_transitions());
  var import_filter2 = __toESM(require_filter());
  var import_sort2 = __toESM(require_sort());
  var import_dedupe2 = __toESM(require_dedupe());

  // src/ui/dom.js
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // src/ui/removal-review.js
  function reviewRemoval(snapshot, entries, sorted = false) {
    const dialog = element("dialog", "", "wf-studio wf-removal");
    dialog.setAttribute("aria-label", "Review removals");
    const head = element("div", "", "wf-st-head");
    head.append(element("h2", "Review removals"), element("span", snapshot.name, "wf-st-pl-pill"));
    const body = element("div", "", "wf-st-body");
    body.append(element("p", "These entries will be removed for everyone. Undo last reorder cannot restore them." + (sorted ? " The remaining matches will then be sorted." : "")));
    for (const t of entries) {
      const row = element("div", "", "wf-st-track");
      const meta = element("div", "", "wf-st-meta");
      meta.append(element("strong", t.title || t.uri), element("span", [t.artists?.join(", "), t.albumName, t.addedBy, String(t.addedAt ?? "").slice(0, 10)].filter(Boolean).join(" \xB7 "), "wf-st-sub"));
      row.append(meta);
      body.append(row);
    }
    const foot = element("div", "", "wf-st-foot");
    const cancel = element("button", "Cancel", "wf-st-btn is-ghost");
    const confirm = element("button", "Remove " + entries.length, "wf-st-btn is-danger");
    let accepted = false;
    cancel.onclick = () => dialog.close();
    confirm.onclick = () => {
      accepted = true;
      dialog.close();
    };
    foot.append(cancel, confirm);
    dialog.append(head, body, foot);
    document.body.append(dialog);
    return new Promise((resolve) => {
      dialog.onclose = () => {
        dialog.remove();
        resolve(accepted);
      };
      dialog.showModal();
    });
  }

  // src/ui/index.js
  var import_core = __toESM(require_core());
  var import_filter = __toESM(require_filter());
  var import_transitions = __toESM(require_transitions());
  var import_sort = __toESM(require_sort());
  var import_dedupe = __toESM(require_dedupe());

  // src/ui/styles.js
  var UI_CSS = `
:root{
  --wayfinder-bg:#111524;
  --wayfinder-bg-grad:linear-gradient(160deg,#1a2140 0%,#111524 28%,#0e1220 100%);
  --wayfinder-surface:#161b2e;
  --wayfinder-elev:#1e253d;
  --wayfinder-hover:#273152;
  --wayfinder-text:#f4f7ff;
  --wayfinder-sub:#9aa7c7;
  --wayfinder-aurora:linear-gradient(90deg,#00ddee,#477fff,#8a6bff);
  --wayfinder-accent:#65dcff;
  --wayfinder-accent-hi:#a2ecff;
  --wayfinder-accent-blue:#477fff;
  --wayfinder-accent-soft:#92aaff;
  --wayfinder-accent-fg:#070b14;
  --wayfinder-border:rgba(146,170,255,.15);
}
dialog.wayfinder-confirm,.wayfinder-progress,.wayfinder-banner,.wayfinder-hub{box-sizing:border-box;background:var(--wayfinder-bg-grad);color:var(--wayfinder-text);border:1px solid var(--wayfinder-border);box-shadow:0 24px 72px rgba(4,7,18,.78);font-family:inherit}
dialog.wayfinder-confirm{margin:auto;padding:24px;width:min(540px,calc(100vw - 28px));max-height:90vh;border-radius:16px;overflow:auto}
.wayfinder-confirm::backdrop{background:rgba(5,8,18,.76);backdrop-filter:blur(8px)}
.wayfinder-confirm .wayfinder-brand,.wayfinder-progress,.wayfinder-hub-head{display:flex;align-items:center;gap:10px}
.wayfinder-confirm .wayfinder-brand,.wayfinder-hub-brand{letter-spacing:.25px;color:var(--wayfinder-accent-soft);font-size:13px;font-weight:700}
.wayfinder-mark{display:block;flex:none;width:36px;height:24px;background:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20344%20208%22%20width%3D%22344%22%20height%3D%22208%22%3E%0A%20%20%3Cdefs%3E%0A%20%20%20%20%3ClinearGradient%20id%3D%22wayfinder-aurora%22%20gradientUnits%3D%22userSpaceOnUse%22%20x1%3D%226%22%20y1%3D%220%22%20x2%3D%22338%22%20y2%3D%220%22%3E%0A%20%20%20%20%20%20%3Cstop%20stop-color%3D%22%2300ddee%22%2F%3E%0A%20%20%20%20%20%20%3Cstop%20offset%3D%22.5%22%20stop-color%3D%22%23477fff%22%2F%3E%0A%20%20%20%20%20%20%3Cstop%20offset%3D%221%22%20stop-color%3D%22%239953ff%22%2F%3E%0A%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%3C%2Fdefs%3E%0A%20%20%3Cg%20fill%3D%22none%22%20stroke%3D%22url(%23wayfinder-aurora)%22%20stroke-width%3D%2220%22%20stroke-linejoin%3D%22round%22%3E%0A%20%20%20%20%3Ccircle%20cx%3D%2237%22%20cy%3D%22145%22%20r%3D%2223%22%2F%3E%0A%20%20%20%20%3Cpath%20d%3D%22M60%20145H78Q96%20145%2096%20127V87a16%2016%200%200%201%2032%200v87a16%2016%200%200%200%2032%200V34a16%2016%200%200%201%2032%200v117a16%2016%200%200%200%2032%200V92a15%2015%200%200%201%2030%200v14c0%2017%2013%2019%2022%206l32-46%22%2F%3E%0A%20%20%3C%2Fg%3E%0A%20%20%3Cpath%20fill%3D%22url(%23wayfinder-aurora)%22%20d%3D%22M283%2054%20340%2035%20326%2093Z%22%2F%3E%0A%3C%2Fsvg%3E") center/contain no-repeat}
.wayfinder-confirm h2{font-family:inherit;font-weight:800;font-size:24px;line-height:1.18;margin:14px 0 6px;letter-spacing:-.45px;color:var(--wayfinder-text)}
.wayfinder-confirm .wayfinder-name,.wayfinder-progress small,.wayfinder-banner small{display:block;font-size:13px;color:var(--wayfinder-sub);overflow-wrap:anywhere;line-height:1.45}
.wayfinder-confirm label{gap:10px;display:flex;align-items:center;justify-content:space-between;font-size:13.5px;font-weight:700;margin:14px 0 10px}
.wayfinder-confirm select{max-width:62%;text-overflow:ellipsis;background:var(--wayfinder-elev);color:var(--wayfinder-text);font:inherit;border:1px solid rgba(146,170,255,.22);padding:8px 12px;border-radius:9px;cursor:pointer;color-scheme:dark}
.wayfinder-confirm table{width:100%;font-size:13.5px;font-variant-numeric:tabular-nums;border-collapse:collapse}
.wayfinder-confirm :is(th,td){color:var(--wayfinder-sub);text-align:right;padding:6px 0}
.wayfinder-confirm :is(th,td):first-child{text-align:left}
.wayfinder-confirm th{font-size:11.5px;text-transform:uppercase;letter-spacing:.4px;border-bottom:1px solid rgba(146,170,255,.16);padding-bottom:8px}
.wayfinder-confirm td:last-child{color:var(--wayfinder-text);font-weight:700}
.wayfinder-confirm th:last-child{color:var(--wayfinder-accent)}
.wayfinder-confirm .wayfinder-dna{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:12px 14px;margin:0 0 12px;font-size:12px;line-height:1.45}
.wayfinder-confirm .wayfinder-dna-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.wayfinder-confirm .wayfinder-dna-pill{background:rgba(71,127,255,.22);color:var(--wayfinder-accent-hi);border:1px solid rgba(101,220,255,.35);font-weight:700;padding:2px 9px;border-radius:999px}
.wayfinder-confirm .wayfinder-dna-meta{color:var(--wayfinder-sub);font-variant-numeric:tabular-nums}
.wayfinder-confirm .wayfinder-dna-vibes{color:var(--wayfinder-text);margin-top:5px}
.wayfinder-confirm .wayfinder-dna-flags{color:#f5c56b;margin-top:3px;font-size:11px}
.wayfinder-confirm .wayfinder-status{display:block;margin-top:8px;font-size:12px;line-height:1.4;color:var(--wayfinder-sub)}
.wayfinder-confirm details{margin-top:10px;font-size:13px;color:var(--wayfinder-text)}
.wayfinder-confirm summary{cursor:pointer;color:var(--wayfinder-accent);padding:4px 0;font-weight:600}
.wayfinder-confirm .wayfinder-review{max-height:175px;overflow:auto;overscroll-behavior:contain}
.wayfinder-confirm .wayfinder-review div{padding:7px 0;border-top:1px solid rgba(146,170,255,.12);overflow-wrap:anywhere}
.wayfinder-confirm .wayfinder-review small{display:block;color:var(--wayfinder-sub);margin-top:3px}
.wayfinder-confirm input[type=number]{width:110px;color:var(--wayfinder-text);background:var(--wayfinder-elev);padding:6px 9px;border:1px solid rgba(146,170,255,.22);border-radius:8px;color-scheme:dark}
.wayfinder-confirm input[type=checkbox]{accent-color:var(--wayfinder-accent)}
.wayfinder-filter h2{overflow-wrap:anywhere}
.wayfinder-filter strong{font-size:14px}
.wayfinder-filter .wayfinder-range{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;align-items:center;margin:7px 0}
.wayfinder-filter .wayfinder-range input[type=number],.wayfinder-filter input[type=text]{width:100%;box-sizing:border-box;min-width:0;font:inherit;color:var(--wayfinder-text);background:var(--wayfinder-elev);padding:8px 10px;border:1px solid rgba(146,170,255,.22);border-radius:8px;color-scheme:dark}
.wayfinder-filter input[type=text]{max-width:62%}
.wayfinder-filter .wayfinder-dna{margin:14px 0 4px;color:var(--wayfinder-accent);font-weight:700;font-size:13px}
.wayfinder-filter .wayfinder-pills{max-height:164px}
.wayfinder-filter .wayfinder-vibes{max-height:none}
.wayfinder-filter .wayfinder-pills:empty{display:none}
.wayfinder-filter button:disabled{opacity:.58;cursor:default}

dialog.wayfinder-confirm.wayfinder-tray{width:min(600px,calc(100vw - 24px));background:var(--wayfinder-bg-grad)}
.wayfinder-tray input[type=search]{display:block;width:100%;box-sizing:border-box;padding:11px 16px;border:1px solid rgba(146,170,255,.24);background:var(--wayfinder-surface);color:var(--wayfinder-text);border-radius:999px;font:inherit;font-size:14px;color-scheme:dark;margin:14px 0 8px}
.wayfinder-tray input[type=search]:focus{outline:1.5px solid var(--wayfinder-accent);border-color:var(--wayfinder-accent)}
.wayfinder-tray .wayfinder-tabs button[aria-pressed=true]{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wayfinder-tray .wayfinder-status:empty{display:none}
.wayfinder-tray .wayfinder-results,.wayfinder-tray .wayfinder-seeds{max-height:min(28vh,220px);overflow:auto;overscroll-behavior:contain}
.wayfinder-tray .wayfinder-hit{display:grid;align-items:center;text-align:left;gap:12px;grid-template-columns:38px minmax(0,1fr) 26px;border-radius:10px;width:100%;padding:7px 9px}
.wayfinder-tray .wayfinder-hit[aria-pressed=true]{background:rgba(71,127,255,.22)}
.wayfinder-tray .wayfinder-hit :is(small,strong),.wayfinder-tray .wayfinder-chip span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wayfinder-tray .wayfinder-hit small{font-weight:400;font-size:12px;color:var(--wayfinder-sub);margin-top:3px}
.wayfinder-tray .wayfinder-cover,.wayfinder-tray .wayfinder-toggle{display:grid;place-items:center;border-radius:6px;height:38px;background:#263054;color:#ccd8ff;position:relative;overflow:hidden}
.wayfinder-tray .wayfinder-cover img{position:absolute;width:100%;height:100%;object-fit:cover}
.wayfinder-tray .wayfinder-toggle{border-radius:50%;height:26px;background:rgba(146,170,255,.16);color:white;font-size:17px}
.wayfinder-tray [aria-pressed=true] .wayfinder-toggle{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wayfinder-tray .wayfinder-selection{display:flex;align-items:center;justify-content:space-between;margin-top:12px;border-top:1px solid var(--wayfinder-border);padding-top:8px;font-size:14px}
.wayfinder-tray .wayfinder-selection button{font-size:12px;min-height:30px;padding:5px 9px;color:var(--wayfinder-sub)}
.wayfinder-tray .wayfinder-seeds{display:flex;flex-wrap:wrap;gap:6px;max-height:90px;padding:4px 0}
.wayfinder-tray .wayfinder-chip{display:flex;align-items:center;gap:7px;max-width:100%;background:rgba(71,127,255,.20);border:1px solid rgba(101,220,255,.35);color:white;padding:5px 11px;min-height:31px;font-size:12px}
.wayfinder-tray .wayfinder-chip small{color:var(--wayfinder-accent)}
.wayfinder-tray .wayfinder-chip b{font-size:16px}
.wayfinder-tray .wayfinder-chip span{max-width:155px}
.wayfinder-tray .wayfinder-preset-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0 6px}
.wayfinder-tray .wayfinder-preset-card{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:3px;padding:10px 11px;border-radius:10px;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);min-height:auto;color:var(--wayfinder-text)}
.wayfinder-tray .wayfinder-preset-card strong{font-size:13px;color:var(--wayfinder-text)}
.wayfinder-tray .wayfinder-preset-card small{font-size:11px;font-weight:400;line-height:1.35;color:var(--wayfinder-sub)}
.wayfinder-tray .wayfinder-preset-card[aria-pressed=true]{background:rgba(71,127,255,.20);border-color:var(--wayfinder-accent);box-shadow:0 0 0 1px rgba(101,220,255,.35)}
.wayfinder-tray .wayfinder-preset-card[aria-pressed=true] strong{color:var(--wayfinder-accent-hi)}
.wayfinder-tray .wayfinder-size-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0 4px;flex-wrap:wrap}
.wayfinder-tray .wayfinder-size-row>strong{font-size:13px;color:var(--wayfinder-sub)}
.wayfinder-tray .wayfinder-size-pills{display:flex;gap:5px;flex-wrap:wrap}
.wayfinder-tray .wayfinder-size-pills button{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);color:var(--wayfinder-sub);padding:5px 11px;min-height:30px;font-size:12px;border-radius:999px}
.wayfinder-tray .wayfinder-size-pills button[aria-pressed=true]{background:rgba(71,127,255,.22);border-color:var(--wayfinder-accent);color:var(--wayfinder-accent-hi)}
.wayfinder-tray footer{margin-top:14px;padding-top:8px}
.wayfinder-tray button:disabled{opacity:.5;cursor:default}

dialog.wayfinder-confirm.wayfinder-tune{width:min(640px,calc(100vw - 28px))}
.wayfinder-confirm .wayfinder-listen,.wayfinder-confirm .wayfinder-nav,.wayfinder-confirm .wayfinder-tabs{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.wayfinder-confirm .wayfinder-tabs{margin:10px 0 6px}
.wayfinder-confirm .wayfinder-tabs button{background:var(--wayfinder-elev);color:var(--wayfinder-sub);padding:6px 12px;min-height:32px;font-size:12px}
.wayfinder-confirm .wayfinder-tabs button.wayfinder-tab-on{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wayfinder-confirm .wayfinder-pills{display:flex;flex-wrap:wrap;gap:5px;max-height:74px;overflow:auto;padding:4px 2px;margin:4px 0 8px;overscroll-behavior:contain}
.wayfinder-confirm .wayfinder-pill{display:inline-flex;align-items:center;gap:5px;background:var(--wayfinder-elev);color:var(--wayfinder-sub);border:1px solid var(--wayfinder-border);border-radius:999px;padding:4px 10px;min-height:28px;font-size:12px;font-variant-numeric:tabular-nums}
.wayfinder-confirm .wayfinder-pill:hover:not(:disabled){background:var(--wayfinder-hover)}
.wayfinder-confirm .wayfinder-pill.is-cur{border-color:var(--wayfinder-accent);background:rgba(71,127,255,.22);color:#fff;box-shadow:0 0 0 1px rgba(101,220,255,.4)}
.wayfinder-confirm .wayfinder-pill .wayfinder-dot{width:7px;height:7px;border-radius:50%;background:#5c6b94;flex:none}
.wayfinder-confirm .wayfinder-pill.is-prop .wayfinder-dot{background:var(--wayfinder-accent)}
.wayfinder-confirm .wayfinder-pill.is-edit .wayfinder-dot{background:#f5c56b}
.wayfinder-confirm .wayfinder-pill.is-saved .wayfinder-dot{background:#65dcff}
.wayfinder-confirm .wayfinder-nav{justify-content:space-between;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:10px;padding:6px 8px;margin:6px 0}
.wayfinder-confirm .wayfinder-nav button{background:var(--wayfinder-hover);color:var(--wayfinder-text);padding:6px 12px;min-height:34px;font-size:13px}
.wayfinder-confirm .wayfinder-nav button:hover:not(:disabled){background:#32406a}
.wayfinder-confirm .wayfinder-nav-mid{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--wayfinder-sub);font-variant-numeric:tabular-nums}
.wayfinder-confirm .wayfinder-badge{background:var(--wayfinder-elev);color:#d0dbff;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700}
.wayfinder-confirm .wayfinder-badge.is-prop{background:rgba(71,127,255,.24);color:var(--wayfinder-accent-hi)}
.wayfinder-confirm .wayfinder-badge.is-edit{background:#3b3119;color:#f5c56b}
.wayfinder-confirm .wayfinder-badge.is-saved{background:rgba(101,220,255,.22);color:var(--wayfinder-accent-hi)}

.wayfinder-tl{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:12px 14px;margin:10px 0 8px}
.wayfinder-tl-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;font-size:12px;font-variant-numeric:tabular-nums;flex-wrap:wrap}
.wayfinder-tl-dur{color:var(--wayfinder-accent-hi);font-weight:700}
.wayfinder-tl-clash{padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(71,127,255,.22);color:var(--wayfinder-accent-hi)}
.wayfinder-tl-clash.is-warn{background:#3b3119;color:#f5c56b}
.wayfinder-tl-clash.is-muted{background:var(--wayfinder-elev);color:#b0bddb}
.wayfinder-tl-lanes{position:relative;display:flex;flex-direction:column;gap:6px;padding:4px 0}
.wayfinder-tl-band{position:absolute;top:0;bottom:0;background:rgba(101,220,255,.14);border-left:1.5px dashed var(--wayfinder-accent);border-right:1.5px dashed var(--wayfinder-accent);border-radius:3px;pointer-events:none}
.wayfinder-tl-lane{display:grid;grid-template-columns:86px 1fr 50px;align-items:center;gap:8px;font-size:11px;font-variant-numeric:tabular-nums}
.wayfinder-tl-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--wayfinder-sub);font-weight:600}
.wayfinder-tl-track{position:relative;height:14px;background:rgba(146,170,255,.10);border-radius:4px;overflow:hidden}
.wayfinder-tl-fill{position:absolute;top:0;bottom:0;border-radius:4px}
.wayfinder-tl-fill.is-a{background:linear-gradient(90deg,#477fff,#7ca6ff)}
.wayfinder-tl-fill.is-b{background:linear-gradient(90deg,#00c8e0,#65dcff)}
.wayfinder-tl-time{text-align:right;color:var(--wayfinder-sub)}
.wayfinder-tl-nudge{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid var(--wayfinder-border)}
.wayfinder-tl-nudge span{font-size:11px;color:var(--wayfinder-sub)}
.wayfinder-tl-nudge-btns{display:flex;gap:5px}
.wayfinder-tl-nudge-btns button{background:var(--wayfinder-hover);color:var(--wayfinder-text);padding:4px 10px;min-height:28px;font-size:12px;border-radius:999px}

.wayfinder-confirm .wayfinder-ab{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}
.wayfinder-confirm .wayfinder-ab-col{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:10px;padding:10px 12px;font-size:12px;line-height:1.45;cursor:pointer;transition:border-color .15s,background .15s}
.wayfinder-confirm .wayfinder-ab-col:hover{background:var(--wayfinder-elev)}
.wayfinder-confirm .wayfinder-ab-col.is-edit-card{border-color:rgba(101,220,255,.35);background:rgba(71,127,255,.12)}
.wayfinder-confirm .wayfinder-ab-col.is-custom-card{border-color:#f5c56b55;background:#242016}
.wayfinder-confirm .wayfinder-ab-col.is-playing-auto{border-color:#92aaff;box-shadow:0 0 0 1px #92aaff88;background:#1a2444}
.wayfinder-confirm .wayfinder-ab-col.is-playing-edit{border-color:var(--wayfinder-accent);box-shadow:0 0 0 1px rgba(101,220,255,.65);background:rgba(101,220,255,.15)}
.wayfinder-confirm .wayfinder-ab-top{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;font-weight:700;font-size:11px;letter-spacing:.3px;text-transform:uppercase;color:var(--wayfinder-sub)}
.wayfinder-confirm .wayfinder-ab-col.is-edit-card .wayfinder-ab-top{color:var(--wayfinder-accent)}
.wayfinder-confirm .wayfinder-ab-col.is-custom-card .wayfinder-ab-top{color:#f5c56b}
.wayfinder-confirm .wayfinder-live{display:inline-flex;align-items:center;gap:4px;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wayfinder-confirm .wayfinder-live.is-auto{background:#92aaff;color:#070b14}
.wayfinder-confirm .wayfinder-ab-main{font-size:13px;font-weight:700;color:var(--wayfinder-text);font-variant-numeric:tabular-nums}
.wayfinder-confirm .wayfinder-ab-sub{font-size:11px;color:var(--wayfinder-sub);font-variant-numeric:tabular-nums;margin-top:2px}
.wayfinder-confirm .wayfinder-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}
.wayfinder-confirm .wayfinder-grid3 label{flex-direction:column;align-items:stretch;gap:4px;margin:0;font-size:12px;font-weight:600;color:var(--wayfinder-sub)}
.wayfinder-confirm .wayfinder-grid3 input[type=number]{width:100%;box-sizing:border-box}
.wayfinder-confirm .wayfinder-listen{margin-top:8px}
.wayfinder-confirm .wayfinder-listen button{background:var(--wayfinder-hover);color:var(--wayfinder-text);padding:8px 13px;min-height:36px;font-size:13px}
.wayfinder-confirm .wayfinder-listen button:hover:not(:disabled){background:#32406a}
.wayfinder-confirm .wayfinder-listen button.wayfinder-btn-accent{background:rgba(71,127,255,.22);color:var(--wayfinder-accent-hi)}
.wayfinder-confirm .wayfinder-listen button.wayfinder-btn-accent:hover:not(:disabled){background:rgba(71,127,255,.32)}
.wayfinder-confirm .wayfinder-listen button.is-playing-edit{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg);box-shadow:0 0 0 2px rgba(101,220,255,.35)}
.wayfinder-confirm .wayfinder-listen button.is-playing-auto{background:#92aaff;color:#070b14;box-shadow:0 0 0 2px #92aaff55}
.wayfinder-confirm .wayfinder-listen button.wayfinder-btn-save1{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg);margin-left:auto}
.wayfinder-confirm .wayfinder-listen button.wayfinder-btn-save1:hover:not(:disabled){background:var(--wayfinder-accent-hi)}
.wayfinder-confirm .wayfinder-warn-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:8px 0}
.wayfinder-confirm .wayfinder-warn-row p{margin:0;flex:1;font-size:13px}
.wayfinder-confirm .wayfinder-warn-row button{background:#3b3119;color:#f5c56b;padding:5px 10px;min-height:30px;font-size:12px}
.wayfinder-confirm button:disabled{opacity:.45;cursor:not-allowed}
.wayfinder-confirm ol{padding:4px 14px;margin:12px 0 0;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;list-style:none}
.wayfinder-confirm li{display:flex;align-items:center;gap:12px;padding:10px 0;font-size:14px;line-height:1.4}
.wayfinder-confirm li+li{border-top:1px solid rgba(146,170,255,.10)}
.wayfinder-confirm li span{flex:1;min-width:0}
.wayfinder-confirm li strong,.wayfinder-confirm li small{display:block;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
.wayfinder-confirm li small,.wayfinder-confirm li>i{color:var(--wayfinder-sub);font-size:12px;font-style:normal;font-variant-numeric:tabular-nums}
.wayfinder-confirm li b{background:rgba(71,127,255,.22);color:var(--wayfinder-accent-hi);padding:2px 7px;font-size:12px;border-radius:6px}
.wayfinder-confirm p{font-size:14px;line-height:1.5;margin:14px 0 16px;color:var(--wayfinder-sub)}
.wayfinder-confirm footer{position:sticky;bottom:0;background:var(--wayfinder-bg);box-shadow:0 12px 0 12px var(--wayfinder-bg);display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;padding-top:10px}
.wayfinder-confirm button{cursor:pointer;font-family:inherit;font-size:13.5px;font-weight:700;border:0;background:transparent;color:var(--wayfinder-text);border-radius:999px;padding:10px 18px;min-height:40px}
.wayfinder-confirm footer button:last-child{color:var(--wayfinder-accent-fg);background:var(--wayfinder-accent)}
.wayfinder-confirm button:hover:not(:disabled){background:var(--wayfinder-hover)}
.wayfinder-confirm footer button:last-child:hover:not(:disabled){background:var(--wayfinder-accent-hi)}
.wayfinder-confirm button:focus-visible{outline:2px solid var(--wayfinder-accent);outline-offset:3px}

.wayfinder-stack{position:fixed;z-index:99999;bottom:108px;right:20px;left:auto;width:min(400px,calc(100vw - 40px));pointer-events:none;display:flex;flex-direction:column;gap:8px}
.wayfinder-progress{gap:14px;border-radius:12px;padding:13px 16px;font-size:14px;pointer-events:auto}
.wayfinder-progress .wayfinder-mark{width:42px;height:28px}
.wayfinder-progress-body{flex:1;min-width:0}
.wayfinder-progress-bar{height:4px;border-radius:999px;background:rgba(146,170,255,.16);overflow:hidden;margin-top:7px}
.wayfinder-progress-fill{height:100%;width:0%;background:var(--wayfinder-aurora);border-radius:999px;transition:width .25s ease}
.wayfinder-progress-fill.is-warn{background:#f5c56b}
.wayfinder-progress-cancel{cursor:pointer;font:inherit;font-size:12px;font-weight:700;border-radius:999px;padding:6px 12px;border:1px solid var(--wayfinder-border);background:var(--wayfinder-elev);color:var(--wayfinder-text);flex:none}
.wayfinder-progress-cancel:hover:not(:disabled){background:var(--wayfinder-hover)}
.wayfinder-progress-cancel:disabled{opacity:.5;cursor:default}
.wayfinder-banner{border-radius:12px;padding:13px 16px;pointer-events:auto;border-left:4px solid var(--wayfinder-accent);display:flex;flex-direction:column;gap:8px}
.wayfinder-banner.is-warn{border-left-color:#f5c56b;background:#1c1912}
.wayfinder-banner-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.wayfinder-banner-top strong{font-size:13.5px;color:var(--wayfinder-text);display:block;margin-bottom:2px}
.wayfinder-banner-x{background:transparent;border:0;color:var(--wayfinder-sub);cursor:pointer;font-size:18px;line-height:1;padding:2px 6px;border-radius:6px}
.wayfinder-banner-x:hover{background:var(--wayfinder-hover);color:var(--wayfinder-text)}
.wayfinder-banner-acts{display:flex;flex-wrap:wrap;gap:6px}
.wayfinder-banner-acts button{cursor:pointer;font:inherit;font-size:12px;font-weight:700;border-radius:999px;padding:6px 12px;border:1px solid var(--wayfinder-border);background:var(--wayfinder-elev);color:var(--wayfinder-text)}
.wayfinder-banner-acts button:hover{background:var(--wayfinder-hover)}
.wayfinder-banner-acts button.is-primary{background:var(--wayfinder-accent);border-color:transparent;color:var(--wayfinder-accent-fg)}
.wayfinder-banner-acts button.is-primary:hover{background:var(--wayfinder-accent-hi)}

.wayfinder-bar-btn{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 14px;border-radius:999px;border:1px solid rgba(101,220,255,.28);background:linear-gradient(135deg,#1b2444,#141a30);color:#f4f7ff;font:inherit;font-size:13px;font-weight:700;cursor:pointer;margin-left:4px;position:relative;transition:background .15s,border-color .15s,transform .1s}
.wayfinder-bar-btn:hover{background:#232f58;border-color:var(--wayfinder-accent)}
.wayfinder-bar-btn:active{transform:scale(.98)}
.wayfinder-bar-dot{width:8px;height:8px;border-radius:50%;background:#f5c56b;box-shadow:0 0 0 2px #111524}
.wayfinder-hub{position:fixed;top:64px;right:12px;bottom:96px;width:min(344px,calc(100vw - 24px));z-index:99998;border-radius:16px;display:flex;flex-direction:column;overflow:hidden}
.wayfinder-hub-head{justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--wayfinder-border);background:rgba(26,33,64,.65)}
.wayfinder-hub-title{min-width:0;flex:1}
.wayfinder-hub-title strong{display:block;font-size:14px;color:var(--wayfinder-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wayfinder-hub-title small{display:block;font-size:11.5px;color:var(--wayfinder-sub);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wayfinder-hub-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:10px 12px 6px}
.wayfinder-hub-tabs button{cursor:pointer;font:inherit;font-size:12.5px;font-weight:700;border:0;border-radius:999px;padding:7px 6px;background:transparent;color:var(--wayfinder-sub);transition:background .15s,color .15s}
.wayfinder-hub-tabs button:hover{background:var(--wayfinder-hover);color:var(--wayfinder-text)}
.wayfinder-hub-tabs button[aria-selected=true]{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wayfinder-hub-body{flex:1;overflow:auto;padding:10px 14px 16px;display:flex;flex-direction:column;gap:10px}
.wayfinder-hub-card{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px}
.wayfinder-hub-card.is-warn{border-color:#f5c56b66;background:#241e12}
.wayfinder-hub-card h3{margin:0;font-size:14px;color:var(--wayfinder-text)}
.wayfinder-hub-card p{margin:0;font-size:12.5px;line-height:1.45;color:var(--wayfinder-sub)}
.wayfinder-hub-cta{cursor:pointer;font:inherit;font-size:13px;font-weight:700;border:0;border-radius:999px;padding:10px 14px;background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg);width:100%}
.wayfinder-hub-cta:hover:not(:disabled){background:var(--wayfinder-accent-hi)}
.wayfinder-hub-cta.is-sec{background:var(--wayfinder-elev);color:var(--wayfinder-text);border:1px solid var(--wayfinder-border)}
.wayfinder-hub-cta.is-sec:hover:not(:disabled){background:var(--wayfinder-hover)}
.wayfinder-hub-cta:disabled{opacity:.48;cursor:not-allowed}
.wayfinder-hub-row{display:flex;gap:6px;flex-wrap:wrap}
.wayfinder-hub-row button{flex:1 1 110px}

@media(max-width:420px),(max-height:550px){
  dialog.wayfinder-confirm{padding:18px}
  .wayfinder-confirm h2{margin-top:12px;font-size:21px}
  .wayfinder-confirm table{font-size:12px}
  .wayfinder-confirm ol{margin-top:10px;padding:2px 10px}
  .wayfinder-confirm li{gap:8px;padding:8px 0}
  .wayfinder-confirm p{margin:14px 0 16px}
  .wayfinder-confirm button{padding:9px 11px}
  .wayfinder-confirm footer{gap:4px}
  .wayfinder-confirm select{font-size:13px;padding:8px}
  .wayfinder-confirm .wayfinder-name{font-size:13px}
}
@media(max-height:930px){
  dialog.wayfinder-confirm{padding:18px 22px}
  .wayfinder-confirm h2{margin-top:10px;font-size:23px}
  .wayfinder-confirm li{padding:6px 0}
  .wayfinder-confirm label{margin:10px 0}
  .wayfinder-confirm :is(th,td){padding:3px 0}
  .wayfinder-confirm p{margin:10px 0;font-size:13px}
}
@media(max-height:760px){
  .wayfinder-confirm ol{display:flex;gap:8px;padding:10px}
  .wayfinder-confirm li{flex:1;min-width:0;padding:0}
  .wayfinder-confirm li+li{border:0}
  .wayfinder-confirm li i,.wayfinder-confirm li b,.wayfinder-confirm li small{display:none}
  .wayfinder-confirm li strong{font-size:12px}
  .wayfinder-confirm p{margin:10px 0;font-size:13px}
  .wayfinder-confirm label{margin:8px 0}
}
.wayfinder-preview{width:min(640px,calc(100vw - 32px))}
.wayfinder-preview-meta{margin:4px 0 10px;color:var(--wayfinder-sub);font-size:12px}
.wayfinder-preview-list{list-style:none;margin:10px 0 14px;padding:0;max-height:min(48vh,360px);overflow-y:auto;border:1px solid var(--wayfinder-border);border-radius:12px;background:var(--wayfinder-surface)}
.wayfinder-preview-item{display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid rgba(146,170,255,.08)}
.wayfinder-preview-item:last-child{border-bottom:0}
.wayfinder-preview-item input[type=checkbox]{width:16px;height:16px;margin:0;flex:0 0 auto;accent-color:var(--wayfinder-accent)}
.wayfinder-preview-info{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.wayfinder-preview-info strong{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff}
.wayfinder-preview-info small{font-size:11px;color:var(--wayfinder-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wayfinder-preview-badges{display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex:0 0 auto}
.wayfinder-preview-badges small{font-size:11px;color:var(--wayfinder-sub)}
.wayfinder-why-pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:rgba(71,127,255,.20);color:var(--wayfinder-accent-hi);border:1px solid rgba(101,220,255,.34);white-space:nowrap}
.wayfinder-presets{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid var(--wayfinder-border)}
.wayfinder-presets button{background:var(--wayfinder-elev);color:var(--wayfinder-text);border:1px solid var(--wayfinder-border);padding:4px 10px;min-height:28px;font-size:12px;border-radius:999px}
.wayfinder-presets button:hover:not(:disabled){background:var(--wayfinder-hover);border-color:var(--wayfinder-accent)}
.wayfinder-rec-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;padding:6px 10px;border-radius:8px;background:rgba(71,127,255,.16);border:1px solid rgba(101,220,255,.32);font-size:12px;color:var(--wayfinder-text)}
.wayfinder-rec-bar button{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg);padding:4px 10px;min-height:26px;font-size:12px;border-radius:999px;flex:none}
.wayfinder-hub .wf-tools{gap:2px;padding:5px}
.wf-tools summary,.wf-tools button{list-style:none;cursor:pointer;width:100%;font:inherit;font-size:13.5px;font-weight:600;text-align:left;color:var(--wayfinder-text);background:none;padding:11px 12px;border:0;border-radius:8px}
.wf-tools summary::after{content:"\u203A";float:right;font-size:18px;line-height:15px}
.wf-tools details[open] summary::after{transform:rotate(90deg)}
.wf-tools details[open] summary{color:var(--wayfinder-accent)}
.wf-tools details button{padding:9px 12px 9px 24px;font-size:13px;font-weight:400;color:#d0dbff}
.wf-tools summary:hover,.wf-tools button:hover{background:var(--wayfinder-hover);color:#ffffff}

dialog.wf-studio{box-sizing:border-box;margin:auto;padding:0;width:min(1080px,calc(100vw - 48px));height:min(86vh,840px);background:var(--wayfinder-bg-grad);color:var(--wayfinder-text);border:1px solid var(--wayfinder-border);border-radius:16px;box-shadow:0 28px 90px rgba(4,7,18,.82);font-family:inherit;display:flex;flex-direction:column;overflow:hidden}
dialog.wf-studio::backdrop{background:rgba(5,8,18,.76);backdrop-filter:blur(8px)}
dialog.wf-studio *{box-sizing:border-box}
.wf-st-head{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:22px 26px 14px;flex:none}
.wf-st-head-left{display:flex;align-items:center;gap:12px;min-width:0;flex-wrap:wrap}
.wf-st-head h2{margin:0;font-size:22px;font-weight:800;letter-spacing:-.4px;color:var(--wayfinder-text)}
.wf-st-pl-pill{background:var(--wayfinder-elev);color:#b9c8ee;border:1px solid var(--wayfinder-border);padding:4px 12px;border-radius:999px;font-size:12px;font-weight:600;max-width:340px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wf-st-close{width:34px;height:34px;border-radius:50%;border:0;background:transparent;color:var(--wayfinder-sub);font-size:18px;cursor:pointer;display:grid;place-items:center;flex:none;transition:background .12s,color .12s}
.wf-st-close:hover{background:var(--wayfinder-hover);color:#ffffff}
.wf-st-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 26px 14px;flex-wrap:wrap;flex:none}
.wf-st-tabs{display:inline-flex;align-items:center;gap:4px;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:999px;padding:4px;flex-wrap:wrap}
.wf-st-tab{display:inline-flex;align-items:center;gap:8px;border:0;background:transparent;color:var(--wayfinder-sub);padding:7px 14px;border-radius:999px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;transition:background .12s,color .12s}
.wf-st-tab:hover{color:#ffffff}
.wf-st-tab.is-active{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wf-st-tab-cnt{background:rgba(146,170,255,.16);color:#b9c8ee;padding:1px 7px;border-radius:999px;font-size:11px;font-variant-numeric:tabular-nums}
.wf-st-tab.is-active .wf-st-tab-cnt{background:rgba(7,11,20,.16);color:var(--wayfinder-accent-fg)}
.wf-st-search{min-width:240px;max-width:320px;flex:0 1 280px;background:var(--wayfinder-surface);border:1px solid rgba(146,170,255,.20);border-radius:999px;padding:8px 16px;color:var(--wayfinder-text);font:inherit;font-size:13px;color-scheme:dark}
.wf-st-search:focus{outline:1.5px solid var(--wayfinder-accent);border-color:var(--wayfinder-accent)}
.wf-st-subbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 26px 12px;font-size:12.5px;color:var(--wayfinder-sub);flex-wrap:wrap;flex:none}
.wf-st-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.wf-st-select,.wf-st-input{background:var(--wayfinder-elev);border:1px solid rgba(146,170,255,.20);border-radius:9px;padding:7px 12px;color:var(--wayfinder-text);font:inherit;font-size:12.5px;color-scheme:dark}
.wf-st-select:focus,.wf-st-input:focus{outline:1.5px solid var(--wayfinder-accent);border-color:var(--wayfinder-accent)}
.wf-st-pane .wf-st-select,.wf-st-pane .wf-st-input{width:100%}
.wf-st-chip-btn{background:var(--wayfinder-elev);border:1px solid var(--wayfinder-border);color:#d4defa;border-radius:999px;padding:6px 12px;font:inherit;font-size:12px;font-weight:600;cursor:pointer;transition:background .12s,border-color .12s,color .12s}
.wf-st-chip-btn:hover:not(:disabled){background:var(--wayfinder-hover);color:#ffffff;border-color:rgba(101,220,255,.35)}
.wf-st-chip-btn:disabled{opacity:.45;cursor:not-allowed}
.wf-st-chip-btn.is-on{background:rgba(71,127,255,.22);border-color:rgba(101,220,255,.52);color:var(--wayfinder-accent-hi)}
.wf-st-chip-btn.is-exc{background:rgba(240,71,71,.18);border-color:rgba(240,71,71,.50);color:#ff8a8a}
.wf-st-body{flex:1;min-height:0;overflow-y:auto;padding:0 26px 18px;display:flex;flex-direction:column;gap:10px}
.wf-st-split{flex:1;min-height:0;display:grid;grid-template-columns:340px minmax(0,1fr);gap:18px;padding:0 26px 18px;overflow:hidden}
.wf-st-pane{overflow-y:auto;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:10px}
.wf-st-pane-table{min-height:0;display:flex;flex-direction:column;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;overflow:hidden}
.wf-st-pane-scroll{flex:1;min-height:0;overflow-y:auto}
.wf-st-sec-title{font-size:11px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--wayfinder-accent-soft);margin-top:6px}
.wf-st-pane>.wf-st-sec-title:first-child{margin-top:0}
.wf-st-pills{display:flex;flex-wrap:wrap;gap:6px}
.wf-st-range-grid{display:grid;grid-template-columns:96px 1fr 1fr;gap:6px;align-items:center;font-size:12px;color:#c8d4f2}
.wf-st-range-grid input[type=number]{width:100%;background:var(--wayfinder-bg);border:1px solid var(--wayfinder-border);border-radius:7px;padding:5px 8px;color:var(--wayfinder-text);font:inherit;font-size:12px;color-scheme:dark}
.wf-st-range-grid input[type=range]{accent-color:var(--wayfinder-accent);width:100%}
.wf-st-thead{position:sticky;top:0;z-index:2;background:var(--wayfinder-elev);border-bottom:1px solid var(--wayfinder-border);padding:10px 16px;font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--wayfinder-accent-soft);display:grid;align-items:center;gap:12px;flex:none}
.wf-st-body>.wf-st-thead{border-radius:10px;border:1px solid var(--wayfinder-border)}
.wf-studio .cols-dedupe{grid-template-columns:24px minmax(0,1fr) 170px 68px 54px 66px 84px}
.wf-studio .cols-track{grid-template-columns:36px minmax(0,1fr) 130px 54px 64px}
.wf-st-group{border:1px solid var(--wayfinder-border);border-radius:12px;overflow:hidden;background:var(--wayfinder-surface);flex:none}
.wf-st-row{display:grid;align-items:center;gap:12px;padding:9px 16px;border-bottom:1px solid rgba(146,170,255,.08);transition:background .12s}
.wf-st-row:last-child{border-bottom:0}
.wf-st-row:hover{background:rgba(146,170,255,.06)}
.wf-st-row.is-kept{background:rgba(71,127,255,.15)}
.wf-st-row.is-kept:hover{background:rgba(71,127,255,.21)}
.wf-st-chk{width:17px;height:17px;margin:0;accent-color:var(--wayfinder-accent);cursor:pointer}
.wf-st-track{display:flex;align-items:center;gap:12px;min-width:0}
.wf-st-art{width:38px;height:38px;border-radius:6px;object-fit:cover;flex:none;background:var(--wayfinder-elev)}
.wf-st-meta{min-width:0;display:flex;flex-direction:column;gap:2px}
.wf-st-title{font-size:13.5px;font-weight:600;color:var(--wayfinder-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wf-st-sub{font-size:12px;color:var(--wayfinder-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wf-st-badges{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:nowrap}
.wf-st-badge{display:inline-flex;align-items:center;padding:3px 8px;border-radius:6px;font-size:10.5px;font-weight:800;letter-spacing:.3px;text-transform:uppercase;white-space:nowrap}
.wf-st-badge.is-kept{background:rgba(71,127,255,.22);color:var(--wayfinder-accent-hi);border:1px solid rgba(101,220,255,.38)}
.wf-st-badge.is-dup{background:rgba(240,71,71,.16);color:#ff7888;border:1px solid rgba(240,71,71,.35)}
.wf-st-badge.is-same{background:rgba(101,220,255,.14);color:var(--wayfinder-accent);border:1px solid rgba(101,220,255,.32)}
.wf-st-badge.is-match{background:rgba(245,197,107,.14);color:#f5c56b;border:1px solid rgba(245,197,107,.32)}
.wf-st-badge.is-vibe{background:rgba(71,127,255,.18);color:var(--wayfinder-accent-hi);border:1px solid rgba(101,220,255,.32)}
.wf-st-num{text-align:right;font-size:12.5px;color:#b8c6e8;font-variant-numeric:tabular-nums;display:flex;flex-direction:column;align-items:flex-end;justify-content:center;gap:1px}
.wf-st-num.is-green{color:var(--wayfinder-accent);font-weight:700}
.wf-st-delta{font-size:10.5px;color:var(--wayfinder-sub);font-weight:500}
.wf-st-swatch{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:middle;border:1px solid rgba(255,255,255,.28)}
.wf-st-swap{background:var(--wayfinder-elev);border:1px solid rgba(146,170,255,.24);color:#dbe5ff;border-radius:999px;padding:5px 12px;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background .12s,border-color .12s}
.wf-st-swap:hover{background:var(--wayfinder-hover);border-color:var(--wayfinder-accent);color:#ffffff}
.wf-st-empty{padding:48px 24px;text-align:center;color:var(--wayfinder-sub);font-size:14px}
.wf-st-foot{padding:14px 26px 18px;border-top:1px solid var(--wayfinder-border);background:rgba(14,18,32,.92);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;flex:none}
.wf-st-stats{display:inline-flex;align-items:center;gap:16px;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:10px;padding:8px 16px;font-size:11px;font-weight:700;letter-spacing:.5px;color:var(--wayfinder-sub)}
.wf-st-stats span{display:inline-flex;align-items:center;gap:6px}
.wf-st-stats b{font-size:14px;font-weight:800;color:var(--wayfinder-text);font-variant-numeric:tabular-nums}
.wf-st-stats b.is-red{color:#ff6b7a}
.wf-st-stats b.is-green{color:var(--wayfinder-accent)}
.wf-st-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.wf-st-btn{cursor:pointer;font:inherit;font-size:12.5px;font-weight:800;letter-spacing:.3px;text-transform:uppercase;border-radius:999px;padding:11px 20px;border:0;transition:background .12s,transform .08s}
.wf-st-btn:active:not(:disabled){transform:scale(.98)}
.wf-st-btn:disabled{opacity:.42;cursor:not-allowed}
.wf-st-btn.is-ghost{background:var(--wayfinder-elev);color:#dbe5ff}
.wf-st-btn.is-ghost:hover:not(:disabled){background:var(--wayfinder-hover)}
.wf-st-btn.is-sec{background:#232d4d;color:#ffffff;border:1px solid rgba(146,170,255,.24)}
.wf-st-btn.is-sec:hover:not(:disabled){background:#2d3a63;border-color:rgba(101,220,255,.4)}
.wf-st-btn.is-primary{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wf-st-btn.is-primary:hover:not(:disabled){background:var(--wayfinder-accent-hi)}
.wf-st-btn.is-danger{background:#ff3b56;color:#ffffff}
.wf-st-btn.is-danger:hover:not(:disabled){background:#ff556d}

dialog.wf-studio.wf-gf-dialog{width:min(560px,calc(100vw - 40px));height:fit-content;max-height:88vh;overflow-y:auto}
.wf-gf-sources{display:flex;align-items:center;gap:8px;padding:0 26px 12px;flex-wrap:wrap}
.wf-gf-src-lbl{font-size:10.5px;font-weight:800;letter-spacing:.6px;color:var(--wayfinder-accent-soft)}
.wf-gf-src-pill{background:var(--wayfinder-elev);border:1px solid var(--wayfinder-border);color:#cfd9f5;border-radius:999px;padding:4px 11px;font-size:11.5px;font-weight:600}
.wf-gf-src-pill.is-ready{border-color:rgba(101,220,255,.42);color:var(--wayfinder-accent-hi);background:rgba(71,127,255,.20)}
.wf-gf-search-row{display:flex;align-items:center;gap:8px;padding:0 26px 10px}
.wf-gf-search{flex:1;background:var(--wayfinder-surface);border:1px solid rgba(146,170,255,.20);border-radius:10px;padding:9px 14px;color:var(--wayfinder-text);font:inherit;font-size:13px;color-scheme:dark}
.wf-gf-search:focus{outline:1.5px solid var(--wayfinder-accent);border-color:var(--wayfinder-accent)}
.wf-gf-meta-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 26px 12px;font-size:12px;color:var(--wayfinder-sub);border-top:1px solid var(--wayfinder-border);border-bottom:1px solid var(--wayfinder-border);margin-bottom:14px;flex-wrap:wrap}
.wf-gf-legend{display:flex;align-items:center;gap:14px}
.wf-gf-leg-item{display:inline-flex;align-items:center;gap:6px}
.wf-gf-dot{display:inline-block;width:7px;height:7px;border-radius:50%}
.wf-gf-dot.is-green{background:var(--wayfinder-accent)}
.wf-gf-dot.is-red{background:#ff6b7a}
.wf-gf-box{margin:0 26px 14px;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;display:flex;flex-direction:column;overflow:hidden;min-height:220px;max-height:320px}
.wf-gf-cloud{flex:1;overflow-y:auto;padding:14px;display:flex;flex-wrap:wrap;align-content:flex-start;gap:8px}
.wf-gf-pill{display:inline-flex;align-items:center;gap:7px;background:var(--wayfinder-elev);border:1px solid var(--wayfinder-border);color:#dbe5ff;border-radius:999px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;transition:background .12s,border-color .12s,color .12s}
.wf-gf-pill:hover{background:var(--wayfinder-hover);color:#ffffff}
.wf-gf-pill b{background:rgba(146,170,255,.16);color:#b8c6e8;border-radius:999px;padding:1px 7px;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}
.wf-gf-pill.is-inc{background:rgba(71,127,255,.26);border-color:var(--wayfinder-accent);color:#ffffff}
.wf-gf-pill.is-inc b{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wf-gf-pill.is-exc{background:rgba(255,75,75,.18);border-color:#ff6b7a;color:#ffd0d6;text-decoration:line-through}
.wf-gf-pill.is-exc b{background:rgba(255,75,75,.35);color:#ffffff}
.wf-gf-box-foot{display:flex;align-items:center;justify-content:center;gap:24px;padding:10px 14px;border-top:1px solid var(--wayfinder-border);background:var(--wayfinder-elev);font-size:12.5px;color:#cfd9f5;font-variant-numeric:tabular-nums}
.wf-gf-ctrl-card{margin:0 26px 16px;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:14px 16px;display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:center}
.wf-gf-sort-col{display:flex;flex-direction:column;gap:8px;padding-right:16px;border-right:1px solid var(--wayfinder-border)}
.wf-gf-sort-lbl{font-size:12.5px;font-weight:600;color:#b8c6e8}
.wf-gf-toggle-col{display:flex;flex-direction:column;gap:10px}
.wf-gf-foot{padding:0 26px 22px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.wf-gf-foot .wf-st-btn{text-transform:none;font-size:13px;padding:11px 14px;border-radius:10px}

.wf-sw-row{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;color:#d0dbff;cursor:pointer}
.wf-sw{position:relative;display:inline-flex;width:36px;height:20px;flex:none;cursor:pointer}
.wf-sw input{opacity:0;width:0;height:0;position:absolute}
.wf-sw-track{position:absolute;inset:0;background:#2b3556;border-radius:999px;transition:background .15s}
.wf-sw-track::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#f4f7ff;transition:transform .15s}
.wf-sw input:checked+.wf-sw-track{background:var(--wayfinder-accent-blue)}
.wf-sw input:checked+.wf-sw-track::after{transform:translateX(16px);background:#ffffff}
.wf-sw input:disabled+.wf-sw-track{opacity:.4;cursor:not-allowed}

.wf-seg{display:inline-flex;align-items:center;background:var(--wayfinder-bg);border:1px solid var(--wayfinder-border);border-radius:7px;overflow:hidden}
.wf-seg button{border:0;background:transparent;color:var(--wayfinder-sub);padding:6px 10px;font:inherit;font-size:10.5px;font-weight:800;letter-spacing:.3px;cursor:pointer;border-right:1px solid rgba(146,170,255,.12);transition:background .12s,color .12s;white-space:nowrap}
.wf-seg button:last-child{border-right:0}
.wf-seg button:hover:not(:disabled){color:#ffffff;background:rgba(146,170,255,.08)}
.wf-seg button.is-on{background:rgba(71,127,255,.32);color:var(--wayfinder-accent-hi)}
.wf-seg button:disabled{opacity:.38;cursor:not-allowed}

dialog.wf-studio.wf-cf-dialog{width:min(1180px,calc(100vw - 40px));height:min(88vh,860px)}
dialog.wf-studio.wf-vf-dialog{width:min(850px,calc(100vw - 40px));height:min(92vh,780px)}
.wf-cf-nav{display:flex;align-items:center;gap:22px;padding:0 26px;border-bottom:1px solid var(--wayfinder-border);margin-bottom:14px;flex:none}
.wf-cf-tab{border:0;background:transparent;color:var(--wayfinder-sub);padding:8px 2px 11px;font:inherit;font-size:12px;font-weight:800;letter-spacing:.6px;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;transition:color .12s,border-color .12s}
.wf-cf-tab:hover{color:#ffffff}
.wf-cf-tab.is-active{color:var(--wayfinder-accent-hi);border-bottom-color:var(--wayfinder-accent)}
.wf-cf-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;flex:1;min-height:0}
.wf-cf-col{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;overflow-y:auto}
.wf-cf-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.wf-cf-card-head strong{font-size:13.5px;font-weight:800;color:var(--wayfinder-text)}
.wf-cf-section{display:flex;flex-direction:column;gap:9px}
.wf-cf-section.is-dim,.wf-cf-slider-block.is-dim{opacity:.42}
.wf-cf-line{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;color:#cfd9f5}
.wf-cf-radios{display:flex;align-items:center;gap:12px}
.wf-cf-radios label{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#d0dbff;cursor:pointer}
.wf-cf-radios input{accent-color:var(--wayfinder-accent)}
.wf-cf-inline-togs{display:inline-flex;align-items:center;gap:7px}
.wf-cf-inline-togs small{font-size:11.5px;color:var(--wayfinder-sub)}
.wf-cf-sublbl{font-size:10.5px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--wayfinder-accent-soft);margin-top:2px}
.wf-cf-mt{margin-top:12px;padding-top:12px;border-top:1px solid var(--wayfinder-border)}
.wf-cf-mt-sm{margin-top:8px}
.wf-cf-mt-auto{margin-top:auto;padding-top:12px;border-top:1px solid var(--wayfinder-border)}
.wf-cf-reset{width:26px;height:26px;border-radius:50%;border:0;background:transparent;color:var(--wayfinder-sub);font-size:14px;cursor:pointer;display:grid;place-items:center}
.wf-cf-reset:hover{background:var(--wayfinder-hover);color:#ffffff}
.wf-cf-pill{border:1px solid var(--wayfinder-border);background:var(--wayfinder-elev);color:#b8c6e8;border-radius:999px;padding:6px 13px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;transition:background .12s,color .12s,border-color .12s}
.wf-cf-pill.is-on{background:var(--wayfinder-accent);border-color:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wf-cf-slider-block{display:flex;flex-direction:column;gap:6px}
.wf-cf-slider-top,.wf-cf-date-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:#cfd9f5}
.wf-cf-slider-lbl{font-size:12px;color:#cfd9f5;white-space:nowrap}
.wf-cf-slider-boxes{display:inline-flex;align-items:center;gap:6px}
.wf-cf-valbox{background:var(--wayfinder-elev);border:1px solid rgba(146,170,255,.20);border-radius:6px;padding:3px 7px;font:inherit;font-size:11.5px;color:#eef3ff;font-variant-numeric:tabular-nums;width:72px;text-align:center;color-scheme:dark;transition:border-color .12s,background .12s}
.wf-cf-valbox:focus{outline:none;border-color:var(--wayfinder-accent);background:#18213a}
.wf-cf-valbox:disabled{opacity:.5;cursor:not-allowed}
.wf-cf-dash{color:#5e6c91}
.wf-cf-date{background:var(--wayfinder-elev);border:1px solid rgba(146,170,255,.20);border-radius:6px;padding:3px 6px;color:#eef3ff;font:inherit;font-size:11px;color-scheme:dark;width:112px}
.wf-cf-date:focus{outline:1px solid var(--wayfinder-accent);border-color:var(--wayfinder-accent)}
.wf-dual-wrap{position:relative;height:20px;display:flex;align-items:center}
.wf-dual-rail{position:absolute;left:0;right:0;height:4px;border-radius:999px;background:#263052}
.wf-dual-fill{position:absolute;height:4px;border-radius:999px;background:var(--wayfinder-aurora)}
.wf-dual-in{position:absolute;left:0;width:100%;margin:0;background:transparent;appearance:none;-webkit-appearance:none;pointer-events:none;height:20px}
.wf-dual-in::-webkit-slider-thumb{pointer-events:auto;-webkit-appearance:none;width:14px;height:14px;border-radius:50%;background:#ffffff;border:2px solid var(--wayfinder-accent);cursor:pointer;box-shadow:0 1px 5px rgba(0,0,0,.65)}
.wf-dual-in::-moz-range-thumb{pointer-events:auto;width:14px;height:14px;border-radius:50%;background:#ffffff;border:2px solid var(--wayfinder-accent);cursor:pointer}
.wf-cf-collapse{border:0;background:transparent;color:var(--wayfinder-text);font:inherit;font-size:13px;font-weight:800;cursor:pointer;padding:2px 0}
.wf-cf-keygrid{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin-top:4px}
.wf-cf-keypill{border:1px solid var(--wayfinder-border);background:var(--wayfinder-elev);color:#cfd9f5;border-radius:7px;padding:5px 0;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer}
.wf-cf-keypill.is-on{background:var(--wayfinder-accent);border-color:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wf-cf-active{background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:12px 16px;flex:none}
.wf-cf-active-title{font-size:12.5px;font-weight:800;color:var(--wayfinder-text);margin-bottom:6px}
.wf-cf-active-empty{font-size:12px;font-style:italic;color:var(--wayfinder-sub)}
.wf-cf-foot{padding:14px 26px 18px;border-top:1px solid var(--wayfinder-border);background:rgba(14,18,32,.92);display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;flex:none}
.wf-cf-sort{display:inline-flex;align-items:center;gap:8px;font-size:12.5px;color:#b8c6e8}
.wf-cf-dir-btn{width:32px;height:32px;border-radius:8px;border:1px solid rgba(146,170,255,.20);background:var(--wayfinder-elev);color:var(--wayfinder-text);font:inherit;font-size:14px;cursor:pointer;display:grid;place-items:center}
.wf-cf-dir-btn:hover{background:var(--wayfinder-hover);border-color:var(--wayfinder-accent)}
.wf-cf-summary{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;color:var(--wayfinder-sub);font-variant-numeric:tabular-nums}
.wf-cf-summary b.is-green{color:var(--wayfinder-accent);font-size:13.5px}
.wf-cf-sep{color:#3c4970;margin:0 6px}

.wf-vf-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;flex:none}
.wf-vf-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.wf-vf-card{position:relative;display:flex;flex-direction:column;justify-content:space-between;gap:6px;min-height:100px;text-align:left;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:12px;padding:12px 14px;color:var(--wayfinder-text);font:inherit;cursor:pointer;transition:background .12s,border-color .12s}
.wf-vf-card:hover:not(:disabled){background:var(--wayfinder-elev);border-color:rgba(101,220,255,.35)}
.wf-vf-card:disabled{opacity:.35;cursor:not-allowed}
.wf-vf-card.is-on{background:rgba(71,127,255,.22);border-color:var(--wayfinder-accent)}
.wf-vf-card-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.wf-vf-card-top strong{font-size:13.5px;color:var(--wayfinder-text)}
.wf-vf-cnt{position:absolute;top:10px;right:10px;background:rgba(146,170,255,.16);color:#cfd9f5;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}
.wf-vf-card.is-on .wf-vf-cnt{background:var(--wayfinder-accent);color:var(--wayfinder-accent-fg)}
.wf-vf-card small{font-size:11.5px;color:var(--wayfinder-sub)}
.wf-vf-mixer{display:flex;flex-direction:column;gap:8px}
.wf-vf-mix-row{display:grid;grid-template-columns:200px 1fr 48px;align-items:center;gap:14px;background:var(--wayfinder-surface);border:1px solid var(--wayfinder-border);border-radius:10px;padding:10px 14px}
.wf-vf-mix-info{display:grid;grid-template-columns:28px 1fr;column-gap:10px}
.wf-vf-mix-info img{width:24px;height:24px;grid-row:span 2;align-self:center}
.wf-vf-mix-info strong{font-size:13px;color:var(--wayfinder-text)}
.wf-vf-mix-info small{font-size:11.5px;color:var(--wayfinder-sub)}
.wf-slider{width:100%;accent-color:var(--wayfinder-accent);cursor:pointer}
.wf-vf-mix-pct{text-align:right;font-size:13px;font-weight:800;color:var(--wayfinder-accent);font-variant-numeric:tabular-nums}

.wf-art-play{border:0;padding:0;position:relative;cursor:pointer;background:none}
.wf-art-play span{position:absolute;inset:0;display:grid;place-items:center;background:rgba(7,11,20,.65);border-radius:6px;color:var(--wayfinder-accent-hi);opacity:0;transition:opacity .12s}
.wf-art-play:hover span,.wf-art-play:focus-visible span{opacity:1}
.wf-vibe-strict{display:flex;gap:10px}
.wf-vibe-strict button{flex:1;padding:10px;border-radius:8px;border:1px solid var(--wayfinder-border);background:var(--wayfinder-surface);color:var(--wayfinder-sub);font:inherit;font-weight:700;cursor:pointer;transition:background .12s,border-color .12s,color .12s}
.wf-vibe-strict button:hover{background:var(--wayfinder-hover);color:#ffffff}
.wf-vibe-strict .is-on{background:rgba(71,127,255,.22);color:var(--wayfinder-accent-hi);border-color:var(--wayfinder-accent)}
.wf-studio .wf-st-row{content-visibility:auto;contain-intrinsic-size:auto 57px}
.wf-studio [hidden]{display:none!important}
.wf-studio .wf-st-pane-table{flex:1}
.wf-studio .wf-st-group{flex:none}
.wf-vibe-layout{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:24px}
.wf-vf-dialog .wf-st-actions .wf-st-btn{padding:10px 14px;font-size:12px;text-transform:none}
.wf-vf-dialog .wf-cf-sort select{max-width:135px}
.wf-vibe-icon{width:32px;height:32px;object-fit:contain}
.wf-vibe-info{padding:24px;border-left:1px solid var(--wayfinder-border);background:var(--wayfinder-surface);border-radius:12px;font-size:13.5px;line-height:1.5;color:var(--wayfinder-sub)}
.wf-vibe-info h3{color:var(--wayfinder-text);margin:14px 0 8px}
.wf-vibe-info strong{color:var(--wayfinder-accent)}
.wf-st-track .wf-st-meta{flex:1}
.wf-studio.wf-removal{width:min(620px,94vw);height:auto;max-height:78vh}
.wf-studio.wf-removal .wf-st-track{flex:none;padding:8px;border-top:1px solid var(--wayfinder-border)}

@media(max-width:960px){
  .wf-cf-grid{grid-template-columns:1fr}
  .wf-gf-ctrl-card{grid-template-columns:1fr}
  .wf-gf-sort-col{padding-right:0;border-right:0;padding-bottom:12px;border-bottom:1px solid var(--wayfinder-border)}
}
@media(max-width:860px){
  .wf-st-split{grid-template-columns:1fr;overflow-y:auto}
  .wf-st-pane{overflow:visible}
  .wf-st-hide-sm{display:none}
  .wf-studio .cols-dedupe{grid-template-columns:24px minmax(0,1fr) 140px 58px 78px}
}
@media(max-width:760px){
  .wf-vibe-layout{grid-template-columns:1fr}
  .wf-vibe-info{border:0;padding:12px}
  .wf-vf-grid{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}
  .wf-studio .cols-track{grid-template-columns:24px minmax(120px,1fr) 90px 38px 45px}
  .wf-st-foot,.wf-st-toolbar,.wf-st-head{padding:10px 14px}
}
`;
  function injectStyles(doc = document) {
    const style = doc.createElement("style");
    style.textContent = UI_CSS;
    doc.head?.append(style);
    return style;
  }

  // src/ui/hud.js
  function createHud(metrics = []) {
    const stack = element("div", "", "wayfinder-stack");
    const active = /* @__PURE__ */ new Map();
    const banners = /* @__PURE__ */ new Map();
    function syncStackMount() {
      if (active.size || banners.size) {
        if (!stack._mounted) {
          document.body.append(stack);
          stack._mounted = true;
        }
      } else if (stack._mounted) {
        stack.remove();
        stack._mounted = false;
      }
    }
    function progress(uri, title, detail, pct = null, opts = null) {
      if (!active.has(uri)) {
        const row = element("div", "", "wayfinder-progress");
        row.setAttribute("role", "status");
        const body = element("div", "", "wayfinder-progress-body");
        const heading = element("strong"), sub = element("small");
        const bar = element("div", "", "wayfinder-progress-bar");
        const fill = element("div", "", "wayfinder-progress-fill");
        const cancelBtn = element("button", "Cancel", "wayfinder-progress-cancel");
        cancelBtn.type = "button";
        cancelBtn.style.display = "none";
        bar.append(fill);
        body.append(heading, sub, bar);
        row.append(element("i", "", "wayfinder-mark"), body, cancelBtn);
        stack.append(row);
        active.set(uri, { row, heading, sub, bar, fill, cancelBtn, onCancel: null });
        syncStackMount();
      }
      const entry = active.get(uri);
      entry.heading.textContent = title;
      entry.sub.textContent = detail;
      const isPaused = /paused|slow|wait|cooldown/i.test(String(title) + " " + String(detail));
      if (typeof pct === "number" && Number.isFinite(pct)) {
        entry.bar.style.display = "";
        entry.fill.style.width = Math.max(2, Math.min(100, pct)) + "%";
        entry.fill.className = "wayfinder-progress-fill" + (isPaused ? " is-warn" : "");
      } else {
        entry.bar.style.display = "none";
      }
      if (opts && "onCancel" in opts) {
        const fn = typeof opts.onCancel === "function" ? opts.onCancel : null;
        if (entry.onCancel !== fn) {
          entry.onCancel = fn;
          entry.cancelBtn.disabled = false;
          entry.cancelBtn.textContent = "Cancel";
        }
        entry.cancelBtn.style.display = fn ? "" : "none";
        entry.cancelBtn.onclick = fn ? () => {
          entry.cancelBtn.disabled = true;
          entry.cancelBtn.textContent = "Cancelling\u2026";
          fn();
        } : null;
      }
    }
    function clear(uri) {
      active.get(uri)?.row.remove();
      active.delete(uri);
      syncStackMount();
    }
    function clearBanner(uri) {
      banners.get(uri)?.remove();
      banners.delete(uri);
      syncStackMount();
    }
    function banner(uri, { tone = "ok", title = "", detail = "", actions = [] } = {}) {
      clearBanner(uri);
      const box = element("div", "", "wayfinder-banner" + (tone === "warn" ? " is-warn" : ""));
      box.setAttribute("role", tone === "warn" ? "alert" : "status");
      const top = element("div", "", "wayfinder-banner-top");
      const copy = element("div");
      copy.append(element("strong", title));
      if (detail) copy.append(element("small", detail));
      const close = element("button", "\xD7", "wayfinder-banner-x");
      close.setAttribute("aria-label", "Dismiss");
      close.onclick = () => clearBanner(uri);
      top.append(copy, close);
      box.append(top);
      if (actions.length) {
        const row = element("div", "", "wayfinder-banner-acts");
        for (const act of actions) {
          const btn = element("button", act.label, act.primary ? "is-primary" : "");
          btn.onclick = () => {
            if (act.dismiss !== false) clearBanner(uri);
            act.onClick?.();
          };
          row.append(btn);
        }
        box.append(row);
      }
      stack.append(box);
      banners.set(uri, box);
      syncStackMount();
    }
    let hubEl = null;
    let hubTab = "order";
    let hubCtx = null;
    let hubEsc = null;
    function closeHub() {
      if (hubEsc && typeof document.removeEventListener === "function") {
        document.removeEventListener("keydown", hubEsc);
        hubEsc = null;
      }
      if (hubEl) {
        hubEl.remove();
        hubEl = null;
      }
    }
    function renderHub() {
      if (!hubEl || !hubCtx) return;
      const ctx = hubCtx;
      hubEl.replaceChildren();
      const head = element("div", "", "wayfinder-hub-head");
      const titleWrap = element("div", "", "wayfinder-hub-title");
      titleWrap.append(
        element("strong", ctx.name || "Wayfinder"),
        element("small", ctx.isMix ? "Spotify Mixed playlist" : ctx.uri ? ctx.canEdit === false ? "Read-only playlist" : "Standard playlist" : "Open any playlist for full tools")
      );
      const closeBtn = element("button", "\u2715", "wayfinder-banner-x");
      closeBtn.setAttribute("aria-label", "Close Wayfinder panel");
      closeBtn.onclick = closeHub;
      head.append(element("i", "", "wayfinder-mark"), titleWrap, closeBtn);
      const tabs = element("div", "", "wayfinder-hub-tabs");
      tabs.setAttribute("role", "tablist");
      const tabDefs = [
        ["order", "Order"],
        ["tune", "Tune"],
        ["discover", "Discover"]
      ];
      for (const [id, label] of tabDefs) {
        const btn = element("button", label);
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(hubTab === id));
        btn.onclick = () => {
          hubTab = id;
          renderHub();
        };
        tabs.append(btn);
      }
      const body = element("div", "", "wayfinder-hub-body");
      if (ctx.uri && ctx.canResume) {
        const card = element("div", "", "wayfinder-hub-card is-warn");
        const info = ctx.resumeInfo;
        card.append(
          element("h3", info ? `Sync paused (${info.verified} moves saved)` : "Sync paused"),
          element("p", "Your playlist progress is safe. Resume where it left off or restore the original order.")
        );
        const row = element("div", "", "wayfinder-hub-row");
        const resBtn = element("button", "Resume reorder", "wayfinder-hub-cta");
        resBtn.onclick = () => {
          closeHub();
          ctx.onResume?.();
        };
        const undoBtn = element("button", "Restore original", "wayfinder-hub-cta is-sec");
        undoBtn.onclick = () => {
          closeHub();
          ctx.onRollback?.();
        };
        row.append(resBtn, undoBtn);
        card.append(row);
        body.append(card);
      } else if (ctx.uri && ctx.canUndo) {
        const card = element("div", "", "wayfinder-hub-card");
        card.append(
          element("h3", "Last reorder active"),
          element("p", "You can revert this playlist back to its previous order in one click.")
        );
        const undoBtn = element("button", "Undo last mix", "wayfinder-hub-cta is-sec");
        undoBtn.onclick = () => {
          closeHub();
          ctx.onUndo?.();
        };
        card.append(undoBtn);
        body.append(card);
      }
      if (hubTab === "order") {
        const mainCard = element("div", "", "wayfinder-hub-card");
        mainCard.append(
          element("h3", "Harmonic + BPM sequencing"),
          element("p", ctx.uri ? ctx.canEdit === false ? "You don't have edit rights here, so Wayfinder can build a fresh mixed copy for you." : "Orders tracks by Camelot key, BPM flow, and energy arc. Preview before applying." : "Navigate to any Spotify playlist to reorder it or create a mixed copy.")
        );
        if (ctx.uri) {
          const orderBtn = element("button", "Order this playlist", "wayfinder-hub-cta");
          orderBtn.disabled = ctx.canEdit === false;
          orderBtn.onclick = () => {
            closeHub();
            ctx.onMixExisting?.();
          };
          const copyBtn = element("button", "Create mixed copy", "wayfinder-hub-cta is-sec");
          copyBtn.onclick = () => {
            closeHub();
            ctx.onMixCopy?.();
          };
          mainCard.append(orderBtn, copyBtn);
        }
        body.append(mainCard);
        if (ctx.uri) {
          let section = function(label) {
            const group = element("details");
            group.append(element("summary", label));
            tools.append(group);
            return group;
          }, action = function(parent, label, run) {
            const button = element("button", label);
            button.type = "button";
            button.onclick = () => {
              closeHub();
              run();
            };
            parent.append(button);
          };
          const tools = element("div", "", "wayfinder-hub-card wf-tools");
          const sorts = section("Sort By");
          for (const metric of metrics) action(sorts, metric.label, () => ctx.onSortShuffle?.(metric.id));
          const quick = section("Quick Filters");
          action(quick, "Remove Duplicates\u2026", () => ctx.onDedupe?.());
          for (const [key, label] of [["unavailable", "Remove Unavailable\u2026"], ["artist", "One Track per Artist"], ["exclude", "Remove Liked"], ["only", "Liked Only"]]) {
            action(quick, label, () => ctx.onCustomFilter?.(key));
          }
          const advanced = section("Advanced Filters");
          action(advanced, "Vibe Filter", () => ctx.onVibeFilter?.());
          action(advanced, "Genre Filter", () => ctx.onGenreFilter?.());
          action(advanced, "Custom Filter", () => ctx.onCustomFilter?.());
          action(tools, "Shuffle", () => ctx.onSortShuffle?.("shuffle"));
          body.append(tools);
        }
      } else if (hubTab === "tune") {
        const tuneCard = element("div", "", "wayfinder-hub-card");
        if (ctx.uri && ctx.customMix) {
          tuneCard.append(
            element("h3", "DJ transition engine"),
            element("p", "Automatically fix mid-song cuts, vocal clashes, key clashes, and short tracks in one click \u2014 or inspect pairs by ear.")
          );
          const autoBtn = element("button", "Auto-tune all transitions", "wayfinder-hub-cta");
          autoBtn.onclick = () => {
            closeHub();
            ctx.onAutoTune?.();
          };
          const tBtn = element("button", "Review & tune by ear", "wayfinder-hub-cta is-sec");
          tBtn.onclick = () => {
            closeHub();
            ctx.onTune?.();
          };
          tuneCard.append(autoBtn, tBtn);
        } else {
          tuneCard.append(
            element("h3", "Spotify Mix required"),
            element("p", ctx.uri ? ctx.isMix ? "Transition editing is available on Spotify Mixed playlists that you own." : "Click Spotify's Mix button on a playlist you own first, then open Tune to refine transitions by ear." : "Open a Spotify Mixed playlist you own to tune transitions by ear.")
          );
          const tBtn = element("button", "Tune transitions", "wayfinder-hub-cta is-sec");
          tBtn.disabled = !ctx.uri;
          tBtn.onclick = () => {
            closeHub();
            ctx.onTune?.();
          };
          tuneCard.append(tBtn);
        }
        body.append(tuneCard);
      } else {
        const discCard = element("div", "", "wayfinder-hub-card");
        discCard.append(
          element("h3", "Find matching tracks"),
          element("p", "Pick a vibe preset and let Wayfinder discover compatible tracks from this playlist or your seed tray.")
        );
        if (ctx.uri) {
          const fromHere = element("button", "Find tracks from this playlist", "wayfinder-hub-cta");
          fromHere.onclick = () => {
            closeHub();
            ctx.onCrawlHere?.();
          };
          const addBtn = element("button", "Add playlist to seed tray", "wayfinder-hub-cta is-sec");
          addBtn.onclick = () => {
            ctx.onAddTray?.();
          };
          discCard.append(fromHere, addBtn);
        }
        const trayBtn = element("button", `Open seed tray (${ctx.trayCount || 0})`, ctx.uri ? "wayfinder-hub-cta is-sec" : "wayfinder-hub-cta");
        trayBtn.onclick = () => {
          closeHub();
          ctx.onOpenTray?.();
        };
        discCard.append(trayBtn);
        body.append(discCard);
      }
      hubEl.append(head, tabs, body);
    }
    function toggleHub(ctx, preferredTab) {
      if (hubEl && !preferredTab) {
        closeHub();
        return;
      }
      hubCtx = ctx;
      if (preferredTab) hubTab = preferredTab;
      else if (ctx?.uri && ctx?.customMix && hubTab === "discover") hubTab = "order";
      if (!hubEl) {
        hubEl = element("aside", "", "wayfinder-hub");
        hubEl.setAttribute("aria-label", "Wayfinder panel");
        document.body.append(hubEl);
        if (typeof document.addEventListener === "function") {
          hubEsc = (e) => {
            if (e.key === "Escape") closeHub();
          };
          document.addEventListener("keydown", hubEsc);
        }
      }
      renderHub();
    }
    function refreshHub(ctx) {
      if (!hubEl) return;
      hubCtx = ctx;
      renderHub();
    }
    function scanStatus() {
      const box = element("dialog", "", "wayfinder-confirm");
      const status = element("p"), cancel = element("button", "Cancel scan");
      let cancelled = false;
      cancel.onclick = () => box.close();
      box.onclose = () => {
        cancelled = true;
      };
      box.append(element("h2", "Checking transitions"), status, cancel);
      document.body.append(box);
      box.showModal();
      return {
        update: (i, n, count) => {
          status.textContent = `Pair ${i} / ${n} \xB7 ${count} editable \xB7 No changes yet`;
        },
        cancelled: () => cancelled || box.open === false,
        close: () => {
          box.close();
          box.remove();
        }
      };
    }
    return {
      progress,
      clear,
      banner,
      clearBanner,
      toggleHub,
      closeHub,
      refreshHub,
      isHubOpen: () => !!hubEl,
      scanStatus
    };
  }

  // src/ui/confirm-modal.js
  function createConfirmModal(WayfinderCore3) {
    const presets = {
      auto: "Automatic",
      journey: "Journey",
      warmup: "Warm-up",
      peak: "Peak time",
      cooldown: "Cool-down",
      chill: "Chill"
    };
    function comparison(before, after) {
      const table = element("table");
      table.setAttribute("aria-label", "Mix comparison");
      const pct = (x) => Math.round(x * 100) + "%";
      const metrics = [
        { name: "Energy arc fit", format: (r) => r.arcFit == null ? "\u2014" : r.arcFit + "/100" },
        { name: "Transition estimate", format: (r) => r.fluidityScore != null ? r.fluidityScore + "/100" : "\u2014" },
        { name: "Basic Camelot matches", format: (r) => r.keyPairs ? pct(r.basicPairs / r.keyPairs) : "\u2014" },
        { name: "Tempo jumps > 6% (folded)", format: (r) => r.bpmPairs ? r.badBpmJumps + " / " + r.bpmPairs : "\u2014" },
        { name: "Avg. energy change", format: (r) => r.meanEnergyStep == null ? "\u2014" : pct(r.meanEnergyStep) },
        { name: "Artist repeats", format: (r) => r.artistPairs ? String(r.artistPingPongs) : "\u2014" }
      ];
      const head = element("tr");
      for (const text of ["Transitions", "Before", "After"]) head.append(element("th", text));
      table.append(head);
      for (const { name, format } of metrics) {
        const row = element("tr");
        row.append(element("td", name), element("td", format(before)), element("td", format(after)));
        table.append(row);
      }
      return table;
    }
    function cueText(cue) {
      const style = cue.preset === "Slam" ? "Quick cut" : cue.preset === "Smooth Crossfade" ? "Short fade" : cue.preset;
      return cue.bars ? style + " \xB7 " + cue.bars + " bars" : "Cut without overlap";
    }
    function manualReview(cues) {
      const details = element("details");
      details.append(element("summary", "Review by ear \xB7 " + cues.length + (cues.length === 1 ? " transition" : " transitions")));
      const rows = element("div", "", "wayfinder-review");
      rows.setAttribute("tabindex", "0");
      details.append(rows);
      details.ontoggle = () => {
        if (!details.open || rows.children.length) return;
        for (const cue of cues) {
          const row = element("div", "#" + cue.index + " " + cue.from + " \u2192 " + cue.to);
          row.append(element("small", cueText(cue) + " \xB7 " + cue.reason));
          rows.append(row);
        }
      };
      return details;
    }
    function opening(tracks, cues = []) {
      const list = element("ol");
      list.setAttribute("aria-label", "First tracks in the mix");
      tracks.forEach((track, i) => {
        const row = element("li"), info = element("span");
        const position = track.position ?? i + 1;
        const cue = i > 0 ? cues.find((c) => c.index === position - 1) : null;
        const sub = (track.artists || []).join(", ") + (cue ? ` \xB7 ${cueText(cue)}` : "");
        info.append(element("strong", track.title || "Untitled"), element("small", sub));
        row.append(element("i", String(position)), info);
        if (track.bpm) row.append(element("i", Math.round(track.bpm) + " BPM"));
        if (track.cam) row.append(element("b", WayfinderCore3.camStr(track.cam)));
        list.append(row);
      });
      return list;
    }
    function confirm(name, action, count, review, offerBalanced = false) {
      const dialog = element("dialog", "", "wayfinder-confirm");
      dialog.setAttribute("aria-label", action);
      const brand = element("div", "", "wayfinder-brand");
      brand.append(element("i", "", "wayfinder-mark"), element("span", "Wayfinder"));
      dialog.append(
        brand,
        element("h2", action + "?"),
        element("div", `${name} \xB7 ${count} ${review ? "tracks" : "items"}`, "wayfinder-name")
      );
      dialog.append(element("p", action.startsWith("Create ") ? "Your original playlist stays unchanged." : "This changes the order for everyone. Avoid edits until the update finishes."));
      const actions = element("footer");
      const label = review ? review.existing ? "Apply mix" : "Create copy" : action.startsWith("Create ") ? "Create playlist" : action.startsWith("Restore ") ? "Restore order" : action;
      const cancel = element("button", "Cancel"), accept = element("button", label);
      let current = review?.first;
      let closed = false;
      if (review) {
        let dnaCard = function(dna, activePreset) {
          if (!dna || !dna.hasData) return null;
          const box = element("div", "", "wayfinder-dna");
          const top = element("div", "", "wayfinder-dna-top");
          const recommended = dna.recommendedPreset === "journey" && count > 60 ? "Cycles" : presets[dna.recommendedPreset];
          const arcTag = activePreset === "auto" ? `Auto \u2192 ${recommended || "Journey"}` : presets[activePreset] || activePreset;
          top.append(element("span", `${dna.mixProfileLabel} \xB7 ${arcTag}`, "wayfinder-dna-pill"));
          const bpmStr = dna.medianBpm ? `${Math.round(dna.medianBpm)} BPM${dna.bpmIqr ? ` (IQR ${Math.round(dna.bpmIqr)})` : ""}` : "";
          top.append(element("span", [bpmStr, dna.mood].filter(Boolean).join(" \xB7 "), "wayfinder-dna-meta"));
          box.append(top);
          if (dna.topVibes?.length) {
            const vibes = dna.topVibes.map((v) => `${v.label} ${Math.round(v.share * 100)}%`).join(" \xB7 ");
            box.append(element("div", vibes, "wayfinder-dna-vibes"));
          }
          if (dna.flags?.length) {
            box.append(element("div", dna.flags.join(" \xB7 "), "wayfinder-dna-flags"));
          }
          return box;
        }, render = function() {
          const card = dnaCard(review.dna, current.preset);
          const nodes = [comparison(current.before || review.before, current.report), opening(current.opening, current.cues)];
          if (card) nodes.unshift(card);
          const manual = (current.cues || []).filter((c2) => c2.manual);
          if (manual.length) nodes.push(manualReview(manual));
          preview.replaceChildren(...nodes);
          const c = current.report.coverage;
          status.textContent = (c ? `Tempo + key on ${c.measuredPairs}/${c.pairs} transitions \xB7 Both cues on ${c.cuePairs}/${c.pairs}. Vocals ${c.vocal}/${c.total} \xB7 Mixability ${c.mixability}/${c.total}. ` : "") + "Estimates for music only. Spotify controls playback.";
        };
        const field = element("label", "Energy arc");
        const select = element("select");
        for (const key of WayfinderCore3.ARC_PRESETS) {
          const option = element("option", presets[key]);
          option.value = key;
          select.append(option);
        }
        select.value = current.preset;
        field.append(select);
        const vibeField = element("label", "Group by vibe");
        const vibeBox = document.createElement("input");
        vibeBox.type = "checkbox";
        vibeBox.checked = !!current.groupByVibe;
        vibeBox.style.cssText = "width:18px;height:18px;accent-color:var(--wayfinder-accent);cursor:pointer";
        vibeField.append(vibeBox);
        const preview = element("div");
        const status = element("small", "", "wayfinder-status");
        status.setAttribute("role", "status");
        render();
        const recalc = async () => {
          if (select.disabled || closed) return;
          select.disabled = vibeBox.disabled = accept.disabled = true;
          status.textContent = "Updating preview\u2026";
          accept.textContent = "Calculating\u2026";
          try {
            const next = await review.calculate(select.value, vibeBox.checked);
            if (closed) return;
            current = next;
            render();
          } catch {
            if (closed) return;
            select.value = current.preset;
            vibeBox.checked = !!current.groupByVibe;
            status.textContent = "Could not update. Showing the previous mix.";
          } finally {
            if (!closed) {
              select.disabled = vibeBox.disabled = accept.disabled = false;
              accept.textContent = label;
            }
          }
        };
        select.onchange = recalc;
        vibeBox.onchange = recalc;
        dialog.append(field, vibeField, preview, status);
      }
      cancel.onclick = () => dialog.close();
      accept.onclick = () => {
        if (!accept.disabled) dialog.close("apply");
      };
      actions.append(cancel);
      if (offerBalanced) {
        dialog.append(element("p", "Try Balanced to search again with broader matches. You can review the count before saving."));
        const retry = element("button", "Try Balanced");
        retry.onclick = () => dialog.close("balanced");
        actions.append(retry);
      }
      actions.append(accept);
      dialog.append(actions);
      document.body.append(dialog);
      return new Promise((resolve) => {
        dialog.onclose = () => {
          closed = true;
          dialog.remove();
          if (offerBalanced && dialog.returnValue === "balanced") return resolve("balanced");
          resolve(dialog.returnValue === "apply" && (current ?? true));
        };
        dialog.showModal();
      });
    }
    return confirm;
  }

  // src/ui/genre-filter-modal.js
  function createGenreFilterModal(WayfinderCore3, WayfinderFilter3, WayfinderSort3) {
    return function genreFilterModal(snapshot, tracks, tagGenres) {
      const dialog = element("dialog", "", "wf-studio wf-gf-dialog");
      dialog.setAttribute("aria-label", "Genre Filter");
      let classified = WayfinderFilter3.classify(tracks, WayfinderCore3);
      let closed = false;
      let loading = false;
      let result = null;
      const included = /* @__PURE__ */ new Set();
      const excluded = /* @__PURE__ */ new Set();
      let query = "";
      let groupSimilar = true;
      let filterNoise = true;
      let matchAll = false;
      let sortMetric = "original";
      const head = element("div", "", "wf-st-head");
      const headLeft = element("div", "", "wf-st-head-left");
      headLeft.append(element("h2", "Genre Filter"), element("span", snapshot.name, "wf-st-pl-pill"));
      const closeX = element("button", "\u2715", "wf-st-close");
      closeX.type = "button";
      closeX.setAttribute("aria-label", "Close");
      head.append(headLeft, closeX);
      const srcBar = element("div", "", "wf-gf-sources");
      srcBar.append(element("span", "SOURCES:", "wf-gf-src-lbl"));
      const srcPill = element("span", "Spotify (Artist) \xB7 Loading\u2026", "wf-gf-src-pill");
      srcBar.append(srcPill);
      const searchWrap = element("div", "", "wf-gf-search-row");
      const searchInput = element("input", "", "wf-gf-search");
      searchInput.type = "search";
      searchInput.placeholder = "Search genres\u2026";
      const clearBtn = element("button", "Clear", "wf-st-chip-btn");
      clearBtn.type = "button";
      searchWrap.append(searchInput, clearBtn);
      const metaRow = element("div", "", "wf-gf-meta-row");
      const selStatus = element("span", "No genres selected", "wf-gf-sel-txt");
      const legend = element("div", "", "wf-gf-legend");
      const legInc = element("span", "", "wf-gf-leg-item");
      legInc.append(element("i", "", "wf-gf-dot is-green"), document.createTextNode("Left-click to include"));
      const legExc = element("span", "", "wf-gf-leg-item");
      legExc.append(element("i", "", "wf-gf-dot is-red"), document.createTextNode("Right-click to exclude"));
      legend.append(legInc, legExc);
      metaRow.append(selStatus, legend);
      const box = element("div", "", "wf-gf-box");
      const cloud = element("div", "", "wf-gf-cloud");
      const boxFoot = element("div", "", "wf-gf-box-foot");
      const totalLbl = element("span", `Total tracks: ${tracks.length} (${tracks.length})`);
      const filtLbl = element("span", "Filtered tracks: 0");
      boxFoot.append(totalLbl, filtLbl);
      box.append(cloud, boxFoot);
      const ctrlCard = element("div", "", "wf-gf-ctrl-card");
      const sortCol = element("div", "", "wf-gf-sort-col");
      sortCol.append(element("label", "Sort Order", "wf-gf-sort-lbl"));
      const sortSelect = element("select", "", "wf-st-select");
      const origOpt = element("option", "Original Order");
      origOpt.value = "original";
      sortSelect.append(origOpt);
      for (const m of WayfinderSort3.SORT_METRICS) {
        const opt = element("option", m.label);
        opt.value = m.id;
        sortSelect.append(opt);
      }
      sortSelect.onchange = () => {
        sortMetric = sortSelect.value;
      };
      sortCol.append(sortSelect);
      const toggleCol = element("div", "", "wf-gf-toggle-col");
      function makeSwitch(labelText, initial, onChange) {
        const row = element("label", "", "wf-sw-row");
        const txt = element("span", labelText);
        const sw = element("span", "", "wf-sw");
        const cb = element("input");
        cb.type = "checkbox";
        cb.checked = initial;
        const track = element("span", "", "wf-sw-track");
        sw.append(cb, track);
        row.append(txt, sw);
        cb.onchange = () => onChange(cb.checked);
        return { row, cb };
      }
      const swGroup = makeSwitch("Group Similar Genres", groupSimilar, (v) => {
        groupSimilar = v;
        included.clear();
        excluded.clear();
        render();
      });
      const swNoise = makeSwitch("Filter Noise Tags", filterNoise, (v) => {
        filterNoise = v;
        render();
      });
      const swMatchAll = makeSwitch("Match All Selected", matchAll, (v) => {
        matchAll = v;
        render();
      });
      toggleCol.append(swGroup.row, swNoise.row, swMatchAll.row);
      ctrlCard.append(sortCol, toggleCol);
      const foot = element("div", "", "wf-gf-foot");
      const queueBtn = element("button", "Add to Queue", "wf-st-btn is-ghost");
      queueBtn.type = "button";
      const modifyBtn = element("button", "Modify Current", "wf-st-btn is-sec");
      modifyBtn.type = "button";
      const createBtn = element("button", "Create Playlist", "wf-st-btn is-primary");
      createBtn.type = "button";
      foot.append(queueBtn, modifyBtn, createBtn);
      dialog.append(head, srcBar, searchWrap, metaRow, box, ctrlCard, foot);
      let latestState = null;
      function normTrackGenres(t) {
        let arr = t.genres || [];
        if (filterNoise) arr = arr.filter((g) => !WayfinderFilter3.isNoiseGenre(g));
        if (groupSimilar) arr = [...new Set(arr.map(WayfinderFilter3.groupGenre))];
        return arr;
      }
      function render() {
        const counts = /* @__PURE__ */ new Map();
        for (const t of classified) {
          for (const g of normTrackGenres(t)) counts.set(g, (counts.get(g) || 0) + 1);
        }
        const q = query.trim().toLowerCase();
        const sorted = [...counts.entries()].filter(([g]) => !q || g.includes(q)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
        cloud.replaceChildren();
        if (!sorted.length) {
          cloud.append(element("div", loading ? "Scanning artist genres\u2026" : counts.size ? "No genres match your search." : "No artist genres available for these tracks.", "wf-st-empty"));
        } else {
          for (const [g, cnt] of sorted) {
            const isInc = included.has(g), isExc = excluded.has(g);
            const pill = element("button", "", "wf-gf-pill" + (isInc ? " is-inc" : isExc ? " is-exc" : ""));
            pill.type = "button";
            pill.append(element("span", g), element("b", String(cnt)));
            pill.onclick = () => {
              excluded.delete(g);
              if (included.has(g)) included.delete(g);
              else included.add(g);
              render();
            };
            pill.oncontextmenu = (e) => {
              e.preventDefault();
              included.delete(g);
              if (excluded.has(g)) excluded.delete(g);
              else excluded.add(g);
              render();
            };
            cloud.append(pill);
          }
        }
        const active = included.size > 0 || excluded.size > 0;
        const parts = [];
        if (included.size) parts.push(`${included.size} included`);
        if (excluded.size) parts.push(`${excluded.size} excluded`);
        selStatus.textContent = parts.length ? parts.join(" \xB7 ") : "No genres selected";
        clearBtn.disabled = !active;
        const rules = {
          genres: [...included],
          excludeGenres: [...excluded],
          genreMatchAll: matchAll,
          groupSimilarGenres: groupSimilar,
          filterNoiseTags: filterNoise
        };
        const { keep, remove, unknown } = WayfinderFilter3.evaluate(classified, rules);
        const unknownSet = new Set(unknown.map((t) => t.uid));
        const matches = active ? keep.filter((t) => !unknownSet.has(t.uid)) : [];
        latestState = { rules, classified, keep, remove, unknown, matches };
        const taggedCount = classified.filter((t) => (t.genres || []).length > 0).length;
        totalLbl.textContent = `Total tracks: ${tracks.length} (${taggedCount} tagged)`;
        filtLbl.textContent = `Filtered tracks: ${matches.length}`;
        queueBtn.disabled = loading || !active || !matches.length;
        modifyBtn.disabled = loading || !active || !matches.length || !remove.length || !snapshot.canEdit;
        createBtn.disabled = loading || !active || !matches.length;
      }
      function submit(destination) {
        if (!latestState) return;
        const tagSummary = [...included].slice(0, 3).join(", ");
        const copyTitle = `${snapshot.name} \xB7 ${tagSummary || "Genre Filter"}`.slice(0, 100);
        result = {
          existing: destination === "existing",
          destination,
          name: copyTitle,
          sortMetric,
          classified: latestState.classified,
          rules: latestState.rules,
          keep: latestState.keep,
          remove: latestState.remove,
          unknown: latestState.unknown
        };
        dialog.close();
      }
      clearBtn.onclick = () => {
        included.clear();
        excluded.clear();
        render();
      };
      searchInput.oninput = () => {
        query = searchInput.value;
        render();
      };
      closeX.onclick = () => dialog.close();
      queueBtn.onclick = () => !queueBtn.disabled && submit("queue");
      modifyBtn.onclick = () => !modifyBtn.disabled && submit("existing");
      createBtn.onclick = () => !createBtn.disabled && submit("copy");
      render();
      document.body.append(dialog);
      (async () => {
        if (!tagGenres) {
          srcPill.textContent = "Spotify (Artist)";
          return;
        }
        loading = true;
        render();
        try {
          const tagged = await tagGenres(tracks, (n, total) => {
            if (!closed) srcPill.textContent = `Spotify (Artist) \xB7 ${n}/${total}`;
          }, () => closed);
          if (closed) return;
          classified = WayfinderFilter3.classify(tagged, WayfinderCore3);
          srcPill.textContent = "Spotify (Artist)";
          srcPill.className = "wf-gf-src-pill is-ready";
        } catch {
          if (!closed) srcPill.textContent = "Spotify (Artist) \xB7 Unavailable";
        } finally {
          loading = false;
          if (!closed) render();
        }
      })();
      return new Promise((resolve) => {
        dialog.onclose = () => {
          closed = true;
          dialog.remove();
          resolve(result);
        };
        dialog.showModal();
      });
    };
  }

  // src/ui/track-art.js
  function trackArt(track, play) {
    const art = element(track.albumImage ? "img" : "div", "", "wf-st-art");
    if (track.albumImage) {
      art.src = track.albumImage;
      art.alt = "";
      art.loading = "lazy";
    }
    if (!play || track.unavailable) return art;
    const button = element("button", "", "wf-art-play");
    button.type = "button";
    button.title = "Play " + (track.title || "track") + " in Spotify";
    button.setAttribute("aria-label", button.title);
    button.append(art, element("span", "\u25B6"));
    button.onclick = () => play(track.uri);
    return button;
  }

  // src/ui/vibe-profiles.js
  var flameSvg = `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor"><path fill-rule="evenodd" d="M12.963 2.286a.75.75 0 00-1.071-.136 9.742 9.742 0 00-3.539 6.177A7.547 7.547 0 016.648 6.61a.75.75 0 00-1.152.082A9 9 0 1015.68 4.534a7.46 7.46 0 01-2.717-2.248zM15.75 14.25a3.75 3.75 0 11-7.313-1.172c.628.46 1.354.81 2.133 1a5.99 5.99 0 011.925-3.545 3.75 3.75 0 013.255 3.717z" clip-rule="evenodd" /></svg>`;
  var partyIconSvg = `<svg viewBox="21 0 512 512" width="95%" height="95%" fill="currentColor"><path d="M337.329,83.426c4.776-8.208,7.714-17.614,7.714-27.774C345.043,24.968,320.076,0,289.391,0s-55.652,24.968-55.652,55.652c0,10.16,2.938,19.566,7.714,27.774C144.795,105.331,72.348,191.767,72.348,294.957C72.348,414.635,169.712,512,289.391,512s217.043-97.365,217.043-217.043C506.435,191.767,433.988,105.331,337.329,83.426zM352.701,178.087h-46.614v-62.325C323.399,124.578,340.243,146.489,352.701,178.087zM126.013,211.478h55.21c-4.532,20.736-7.335,43.193-8.262,66.783h-66.376C108.75,254.378,115.557,231.858,126.013,211.478zM126.012,378.435c-10.455-20.38-17.262-42.9-19.427-66.783h66.376c0.927,23.59,3.73,46.047,8.261,66.783H126.012zM147.834,411.826h42.673c6.47,19.102,14.432,36.195,23.729,50.524C188.414,450.708,165.677,433.398,147.834,411.826zM272.696,474.151c-17.312-8.816-34.156-30.727-46.614-62.325h46.614V474.151zM272.696,278.261h-66.36c1.043-24.363,4.353-46.755,9.275-66.783h57.085V278.261zM272.696,178.087h-46.614c12.458-31.598,29.302-53.508,46.614-62.325V178.087zM289.391,77.913c-12.277,0-22.261-9.984-22.261-22.261c0-12.277,9.984-22.261,22.261-22.261s22.261,9.984,22.261,22.261C311.652,67.929,301.668,77.913,289.391,77.913zM306.087,474.151v-62.325h46.614C340.243,443.424,323.399,465.335,306.087,474.151zM363.172,378.435h-57.085v-66.783h66.36C371.404,336.016,368.094,358.407,363.172,378.435zM306.087,278.261v-66.783h57.085c4.923,20.028,8.232,42.419,9.275,66.783H306.087zM364.545,127.563c25.824,11.642,48.561,28.953,66.403,50.524h-42.674C381.804,158.985,373.842,141.892,364.545,127.563zM397.559,378.435c4.532-20.736,7.335-43.193,8.262-66.783h66.376c-2.165,23.883-8.972,46.403-19.428,66.783H397.559zM89.044,77.913H72.348V61.217c0-9.223-7.473-16.696-16.696-16.696c-9.223,0-16.696,7.473-16.696,16.696v16.696H22.261c-9.223,0-16.696,7.473-16.696,16.696s7.473,16.696,16.696,16.696h16.696V128c0,9.223,7.473,16.696,16.696,16.696c9.223,0,16.696-7.473,16.696-16.696v-16.696h16.696c9.223,0,16.696-7.473,16.696-16.696S98.266,77.913,89.044,77.913z"/></svg>`;
  var focusIconSvg = `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none"><g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="16" y="12" width="4" height="7" rx="2" fill="currentColor"/><rect x="4" y="12" width="4" height="7" rx="2" fill="currentColor"/><path d="M20 16v-3C20 10.6131 19.1571 8.32387 17.6569 6.63604 16.1566 4.94821 14.1217 4 12 4 9.87827 4 7.84344 4.94821 6.34315 6.63604 4.84286 8.32387 4 10.6131 4 13v3"/></g></svg>`;
  var chillIconSvg = `<svg viewBox="0 0 24 24" width="95%" height="95%" fill="currentColor"><rect x="4" y="5" width="16" height="9" rx="2"/><rect x="2" y="12" width="20" height="5" rx="1.5"/><path d="M5 17v2a1 1 0 0 0 2 0v-2zm12 0v2a1 1 0 0 0 2 0v-2z"/></svg>`;
  var driveIconSvg = `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor"><path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"/></svg>`;
  var morningIconSvg = `<svg viewBox="-1.5 0 24 24" width="95%" height="95%" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M14.032 5H5.96802C5.52939 4.99999 5.15087 4.99998 4.83762 5.02135C4.50779 5.04386 4.17788 5.09336 3.85195 5.22836C3.11687 5.53285 2.53285 6.11687 2.22836 6.85195C2.09336 7.17788 2.04386 7.50779 2.02135 7.83762C1.99998 8.15087 1.99999 8.52934 2 8.96797V15.6667C2 17.7784 2.16809 19.6089 3.56583 20.7366C4.24347 21.2833 5.11558 21.5861 6.14322 21.7617C7.17262 21.9377 8.44648 22 10 22C11.5535 22 12.8274 21.9377 13.8568 21.7617C14.8844 21.5861 15.7565 21.2833 16.4342 20.7366C17.528 19.8541 17.8688 18.5412 17.9652 17H19C20.6569 17 22 15.6569 22 14V11C22 9.34315 20.6569 8 19 8H17.9877C17.9852 7.94407 17.9822 7.88994 17.9787 7.83762C17.9561 7.50779 17.9066 7.17788 17.7716 6.85195C17.4672 6.11687 16.8831 5.53285 16.1481 5.22836C15.8221 5.09336 15.4922 5.04386 15.1624 5.02135C14.8491 4.99998 14.4706 4.99999 14.032 5ZM18 10V15H19C19.5523 15 20 14.5523 20 14V11C20 10.4477 19.5523 10 19 10H18Z"/></svg>`;
  var gamingIconSvg = `<svg viewBox="0 0 24 24" width="95%" height="95%" fill="currentColor"><path d="M21.986 9.74a3.193 3.193 0 0 0-.008-.088A5.003 5.003 0 0 0 17 5H7a4.97 4.97 0 0 0-4.987 4.737c-.01.079-.013.161-.013.253v6.51c0 .925.373 1.828 1.022 2.476A3.524 3.524 0 0 0 5.5 20c1.8 0 2.504-1 3.5-3 .146-.292.992-2 3-2 1.996 0 2.853 1.707 3 2 1.004 2 1.7 3 3.5 3 .925 0 1.828-.373 2.476-1.022A3.524 3.524 0 0 0 22 16.5V10c0-.095-.004-.18-.014-.26zM7 12.031a2 2 0 1 1-.001-3.999A2 2 0 0 1 7 12.031zm10-5a1 1 0 1 1 0 2 1 1 0 1 1 0-2zm-2 4a1 1 0 1 1 0-2 1 1 0 1 1 0 2zm2 2a1 1 0 1 1 0-2 1 1 0 1 1 0 2zm2-2a1 1 0 1 1 0-2 1 1 0 1 1 0 2z"/></svg>`;
  var rainyIconSvg = `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none"><path fill-rule="evenodd" d="M6 14H18C19.6569 14 21 12.6569 21 11 21 9.34315 19.6569 8 18 8 17.36 8 16.826 7.53873 16.5639 6.95481 15.7822 5.21307 14.0328 4 12 4 9.96722 4 8.21776 5.21308 7.43606 6.95481 7.17399 7.53873 6.64004 8 6 8 4.34315 8 3 9.34315 3 11 3 12.6569 4.34315 14 6 14Z" fill="currentColor"/><path d="M12 19V17M17 20V17M7 21V17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
  var pregameIconSvg = `<svg viewBox="0 -64 640 640" width="95%" height="95%" fill="currentColor"><path d="M639.4 433.6c-8.4-20.4-31.8-30.1-52.2-21.6l-22.1 9.2-38.7-101.9c47.9-35 64.8-100.3 34.5-152.8L474.3 16c-8-13.9-25.1-19.7-40-13.6L320 49.8 205.7 2.4c-14.9-6.2-32-.3-40 13.6L79.1 166.5C48.9 219 65.7 284.3 113.6 319.2L74.9 421.1l-22.1-9.2c-20.4-8.5-43.7 1.2-52.2 21.6-1.7 4.1.2 8.8 4.3 10.5l162.3 67.4c4.1 1.7 8.7-.2 10.4-4.3 8.4-20.4-1.2-43.8-21.6-52.3l-22.1-9.2L173.3 342c4.4.5 8.8 1.3 13.1 1.3 51.7 0 99.4-33.1 113.4-85.3l20.2-75.4 20.2 75.4c14 52.2 61.7 85.3 113.4 85.3 4.3 0 8.7-.8 13.1-1.3L506 445.6l-22.1 9.2c-20.4 8.5-30.1 31.9-21.6 52.3 1.7 4.1 6.4 6 10.4 4.3L635.1 444c4-1.7 6-6.3 4.3-10.4zM275.9 162.1l-112.1-46.5 36.5-63.4 94.5 39.2-18.9 70.7zm88.2 0l-18.9-70.7 94.5-39.2 36.5 63.4-112.1 46.5z"/></svg>`;
  var VIBE_DEFS = [
    { id: "workout", label: "Hype / Adrenaline", icon: flameSvg, color: "#D16666", desc: "High energy, fast tempo, and a heavy beat to get your adrenaline pumping and keep you energized.", long_desc: "Focuses on high energy, fast tempos, and strong rhythmic elements. Tracks with heavy beats and intense drops perfect for feeling unstoppable, powering through tasks, or intense exercise." },
    { id: "party", label: "Party / Dance", icon: partyIconSvg, color: "#D4B856", desc: "Highly danceable, upbeat, and positive tracks perfectly picked to energize a room or boost your mood.", long_desc: "Highly danceable and always upbeat tracks. Features high valence (happiness) and steady beats to keep the energy high and the vibes entirely positive." },
    { id: "focus", label: "Focus / Study", icon: focusIconSvg, color: "#9B5DE5", desc: "Instrumental, calm, and steady background tracks designed to help you concentrate without distractions.", long_desc: "Instrumental-heavy or low-speech tracks with steady, non-distracting energy. Avoids sudden loud changes to maintain a calm, focused environment." },
    { id: "chill", label: "Chill / Relax", icon: chillIconSvg, color: "#60B080", desc: "Gentle, acoustic-leaning, and relaxed tracks creating a peaceful atmosphere to comfortably wind down to.", long_desc: "Low energy, gentle, and relaxing tracks. Often features acoustic elements or soft synths with a positive, pleasant feel to help you comfortably wind down." },
    { id: "drive", label: "Late Night Drive", icon: driveIconSvg, color: "#6090C0", desc: "Moderate energy with a steady, rhythmic beat perfect for long drives or night-time focus.", long_desc: "Moderate, steady energy with a consistent beat. Perfectly balances focus and relaxation for long, late-night drives without being too intense." },
    { id: "morning", label: "Morning Coffee", icon: morningIconSvg, color: "#E28743", desc: "Positive, mild-tempo, and warm acoustic-friendly vibes to gently lift your spirits.", long_desc: "Mild-tempo, acoustic-friendly tracks with high valence. Creates a warm, positive, and gentle atmosphere to start your day off right or instantly lift your mood." },
    { id: "gaming", label: "Gaming / Cyber", icon: gamingIconSvg, color: "#00F0FF", desc: "Fast-paced, electronic-heavy, and intense tracks built for highly competitive or immersive gaming sessions.", long_desc: "Fast-paced, electronic-heavy, and immersive. Features high intensity and synthetic beats, built for competitive matches or deep cyber/sci-fi sessions." },
    { id: "rainy", label: "Rainy / Melancholy", icon: rainyIconSvg, color: "#4A6FA5", desc: "Sad, slow-tempo, and moody tracks ideal for quiet, thoughtful moments or a grey day.", long_desc: "Low energy combined with low valence. Moody, sad, and thoughtful tracks ideal for quiet moments or staying indoors on a rainy day." },
    { id: "pregame", label: "Festival / Anthem", icon: pregameIconSvg, color: "#F15BB5", desc: "Very high energy and highly danceable tracks with massive drops designed to bring pure excitement.", long_desc: "Very high energy and highly danceable. Build-up hype tracks with massive drops and driving beats designed to bring pure joy, excitement, and festival-level energy." }
  ];

  // src/ui/vibe-filter-modal.js
  function createVibeFilterModal(WayfinderCore3, WayfinderFilter3, WayfinderSort3) {
    return function vibeFilterModal(snapshot, tracks) {
      const dialog = element("dialog", "", "wf-studio wf-vf-dialog");
      dialog.setAttribute("aria-label", "Vibe Filter");
      const classified = tracks.map((t) => ({ ...t, filterScores: WayfinderCore3.filterVibeScores(t) }));
      let selectionMode = "grid";
      let result = null;
      let activeTab = "grid";
      let strictness = "balanced";
      let sortMetric = "original";
      let sortDir = "desc";
      let searchQuery = "";
      const selectedVibes = /* @__PURE__ */ new Set();
      const mixerPct = /* @__PURE__ */ Object.create(null);
      let mixerLimit = "";
      const vibeDefs = VIBE_DEFS;
      const vibeLabels = Object.fromEntries(vibeDefs.map((v) => [v.id, v.label]));
      const vibeCounts = /* @__PURE__ */ new Map();
      function icon(v) {
        const img = element("img", "", "wf-vibe-icon");
        img.alt = "";
        img.src = "data:image/svg+xml," + encodeURIComponent(v.icon.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replaceAll("currentColor", v.color));
        return img;
      }
      const head = element("div", "", "wf-st-head");
      const headLeft = element("div", "", "wf-st-head-left");
      headLeft.append(element("h2", "Vibe Filter"), element("span", snapshot.name, "wf-st-pl-pill"));
      const closeX = element("button", "\u2715", "wf-st-close");
      closeX.type = "button";
      head.append(headLeft, closeX);
      const navBar = element("div", "", "wf-cf-nav");
      const tabBtns = {};
      for (const [id, lbl] of [["grid", "Grid"], ["mixer", "Mixer"], ["tracks", "Tracklist"]]) {
        const btn = element("button", lbl, "wf-cf-tab" + (id === activeTab ? " is-active" : ""));
        btn.type = "button";
        btn.onclick = () => {
          activeTab = id;
          if (id !== "tracks") selectionMode = id;
          for (const [k, b] of Object.entries(tabBtns)) b.className = "wf-cf-tab" + (k === activeTab ? " is-active" : "");
          renderBody();
        };
        tabBtns[id] = btn;
        navBar.append(btn);
      }
      const body = element("div", "", "wf-st-body");
      const foot = element("div", "", "wf-cf-foot");
      const sortWrap = element("div", "", "wf-cf-sort");
      sortWrap.append(element("span", "Sort By:"));
      const sortSelect = element("select", "", "wf-st-select");
      const o0 = element("option", "Original Order");
      o0.value = "original";
      sortSelect.append(o0);
      for (const m of WayfinderSort3.SORT_METRICS) {
        const opt = element("option", m.label);
        opt.value = m.id;
        sortSelect.append(opt);
      }
      sortSelect.onchange = () => {
        sortMetric = sortSelect.value;
        if (activeTab === "tracks") renderBody();
      };
      const dirBtn = element("button", "\u2193", "wf-cf-dir-btn");
      dirBtn.type = "button";
      dirBtn.onclick = () => {
        sortDir = sortDir === "desc" ? "asc" : "desc";
        if (activeTab === "tracks") renderBody();
        dirBtn.textContent = sortDir === "desc" ? "\u2193" : "\u2191";
      };
      sortWrap.append(sortSelect, dirBtn);
      const summaryEl = element("div", "", "wf-cf-summary");
      const actions = element("div", "", "wf-st-actions");
      const queueBtn = element("button", "Add to Queue", "wf-st-btn is-ghost");
      queueBtn.type = "button";
      const modifyBtn = element("button", "Modify Current", "wf-st-btn is-sec");
      modifyBtn.type = "button";
      const createBtn = element("button", "Create New Playlist", "wf-st-btn is-primary");
      createBtn.type = "button";
      actions.append(queueBtn, modifyBtn, createBtn);
      foot.append(sortWrap, summaryEl, actions);
      dialog.append(head, navBar, body, foot);
      function fmtTotalDur(list) {
        const ms = list.reduce((s, t) => s + (Number.isFinite(t.durationMs) ? t.durationMs : 0), 0);
        const mins = Math.round(ms / 6e4);
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return h ? `${h}h ${m}m` : `${m}m`;
      }
      let latestState = null;
      function computeState() {
        const rules = { vibeStrictness: strictness };
        if (selectionMode === "mixer") {
          const activeMixer = {};
          for (const [k, v] of Object.entries(mixerPct)) if (v > 0) activeMixer[k] = v;
          if (Object.keys(activeMixer).length) {
            rules.vibeMixer = activeMixer;
            if (Number(mixerLimit) > 0) rules.mixerLimit = Number(mixerLimit);
          }
        } else {
          rules.vibes = [...selectedVibes];
        }
        const active = Boolean(rules.vibes?.length || rules.vibeMixer);
        const { keep, remove, unknown } = WayfinderFilter3.evaluate(classified, rules);
        const unknownSet = new Set(unknown.map((t) => t.uid));
        const matches = keep.filter((t) => !unknownSet.has(t.uid));
        latestState = { rules, active, keep, remove, unknown, matches };
        summaryEl.replaceChildren();
        const cntB = element("b", String(matches.length), "is-green");
        const durB = element("b", fmtTotalDur(matches), "is-green");
        summaryEl.append(
          cntB,
          document.createTextNode(` / ${tracks.length} tracks`),
          element("span", "|", "wf-cf-sep"),
          durB,
          document.createTextNode(` / ${fmtTotalDur(tracks)}`)
        );
        queueBtn.disabled = !active || !matches.length;
        modifyBtn.disabled = !active || !matches.length || !remove.length || !snapshot.canEdit;
        createBtn.disabled = !active || !matches.length;
        return latestState;
      }
      function renderBody() {
        const threshold = { broad: 0.4, balanced: 0.6, strict: 0.8 }[strictness];
        for (const v of vibeDefs) vibeCounts.set(v.id, classified.filter((t) => t.filterScores?.[v.id] >= threshold).length);
        const state = computeState();
        body.replaceChildren();
        if (activeTab !== "tracks") {
          const topRow = element("div", "", "wf-vf-bar");
          topRow.append(element("span", "Vibe Match Strictness Level", "wf-st-sec-title"));
          const seg = element("div", "", "wf-vibe-strict");
          for (const [id, lbl] of [["broad", "Broad"], ["balanced", "Balanced"], ["strict", "Strict"]]) {
            const b = element("button", lbl + " Match", strictness === id ? "is-on" : "");
            b.type = "button";
            b.onclick = () => {
              strictness = id;
              renderBody();
            };
            seg.append(b);
          }
          const clearBtn = element("button", "Clear Selection", "wf-st-chip-btn");
          clearBtn.type = "button";
          clearBtn.disabled = !selectedVibes.size;
          clearBtn.onclick = () => {
            selectedVibes.clear();
            renderBody();
          };
          if (activeTab === "grid") topRow.append(clearBtn);
          body.append(topRow, seg);
        }
        if (activeTab === "grid") {
          let showInfo = function(v) {
            panel.replaceChildren(icon(v), element("h3", v.label), element("p", v.long_desc), element("strong", vibeCounts.get(v.id) + " matching tracks"));
          };
          const grid = element("div", "", "wf-vf-grid");
          const orderedVibes = vibeDefs;
          for (const v of orderedVibes) {
            const cnt = vibeCounts.get(v.id) || 0;
            const card = element("button", "", "wf-vf-card" + (selectedVibes.has(v.id) ? " is-on" : ""));
            card.type = "button";
            card.disabled = cnt === 0 && !selectedVibes.has(v.id);
            const top = element("div", "", "wf-vf-card-top");
            top.append(element("strong", v.label), element("span", String(cnt), "wf-vf-cnt"));
            card.append(icon(v), top);
            card.setAttribute("aria-pressed", String(selectedVibes.has(v.id)));
            card.onmouseenter = card.onfocus = () => showInfo(v);
            card.onclick = () => {
              if (selectedVibes.has(v.id)) selectedVibes.delete(v.id);
              else selectedVibes.add(v.id);
              renderBody();
            };
            grid.append(card);
          }
          const panel = element("aside", "", "wf-vibe-info");
          showInfo(vibeDefs.find((v) => selectedVibes.has(v.id)) || vibeDefs[0]);
          const layout = element("div", "", "wf-vibe-layout");
          layout.append(grid, panel);
          body.append(layout);
        } else if (activeTab === "mixer") {
          const bar = element("div", "", "wf-vf-bar");
          const totalPct = Object.values(mixerPct).reduce((s, n) => s + (Number(n) || 0), 0);
          bar.append(element("span", `Total Mix Allocation: ${totalPct}%`, "wf-st-sec-title"));
          const limitIn = element("input", "", "wf-st-input");
          limitIn.type = "number";
          limitIn.min = "1";
          limitIn.style.width = "210px";
          limitIn.placeholder = "Target track count (optional)";
          limitIn.value = mixerLimit;
          limitIn.oninput = () => {
            mixerLimit = limitIn.value;
            computeState();
          };
          const resetBtn = element("button", "Reset Mixer", "wf-st-chip-btn");
          resetBtn.type = "button";
          resetBtn.onclick = () => {
            for (const k of Object.keys(mixerPct)) mixerPct[k] = 0;
            mixerLimit = "";
            renderBody();
          };
          bar.append(limitIn, resetBtn);
          const list = element("div", "", "wf-vf-mixer");
          const present = vibeDefs.filter((v) => (vibeCounts.get(v.id) || 0) > 0 || mixerPct[v.id]).sort((a, b) => (vibeCounts.get(b.id) || 0) - (vibeCounts.get(a.id) || 0));
          for (const v of present) {
            const val = Number(mixerPct[v.id] || 0);
            const row = element("div", "", "wf-vf-mix-row");
            const info = element("div", "", "wf-vf-mix-info");
            info.append(icon(v), element("strong", v.label), element("small", `${vibeCounts.get(v.id)} tracks`));
            const slider = element("input", "", "wf-slider");
            slider.type = "range";
            slider.min = "0";
            slider.max = "100";
            slider.step = "1";
            slider.setAttribute("aria-label", v.label);
            slider.value = String(val);
            const pctEl = element("span", `${val}%`, "wf-vf-mix-pct");
            slider.oninput = () => {
              mixerPct[v.id] = Number(slider.value);
              pctEl.textContent = `${slider.value}%`;
              const tot = Object.values(mixerPct).reduce((s, n) => s + (Number(n) || 0), 0);
              bar.firstChild.textContent = `Total Mix Allocation: ${tot}%`;
              computeState();
            };
            row.append(info, slider, pctEl);
            list.append(row);
          }
          body.append(bar, list);
        } else {
          const sRow = element("div", "", "wf-vf-bar");
          const sIn = element("input", "", "wf-st-search");
          sIn.type = "search";
          sIn.placeholder = "Search matched tracks\u2026";
          sIn.value = searchQuery;
          sIn.oninput = () => {
            searchQuery = sIn.value;
            const cursor = sIn.selectionStart;
            renderBody();
            const next = body.querySelector("input[type=search]");
            next.focus();
            next.setSelectionRange(cursor, cursor);
          };
          sRow.append(sIn);
          const tbl = element("div", "", "wf-st-pane-table");
          const thead = element("div", "", "wf-st-thead cols-track");
          thead.append(element("span", "#"), element("span", "Track"), element("span", "Vibe \xB7 BPM"), element("span", "Energy"), element("span", "Duration"));
          const scroll = element("div", "", "wf-st-pane-scroll");
          const q = searchQuery.trim().toLowerCase();
          let shown = 0;
          const preview = sortMetric === "original" ? state.matches : WayfinderSort3.sortOrder(state.matches, { metric: sortMetric, direction: sortDir }).order.map((i) => state.matches[i]);
          for (let i = 0; i < preview.length; i++) {
            const t = preview[i];
            if (q && ![t.title, ...t.artists || [], t.albumName].filter(Boolean).join(" ").toLowerCase().includes(q)) continue;
            shown++;
            const row = element("div", "", "wf-st-row cols-track");
            const idxEl = element("span", String(i + 1), "wf-st-num");
            idxEl.style.textAlign = "left";
            const trackCell = element("div", "", "wf-st-track");
            const art = trackArt(t, snapshot.playTrack);
            const meta = element("div", "", "wf-st-meta");
            meta.append(element("span", t.title || t.uri, "wf-st-title"), element("span", [t.artists?.join(", "), t.albumName].filter(Boolean).join(" \xB7 "), "wf-st-sub"));
            trackCell.append(art, meta);
            const vb = element("span", "", "wf-st-num");
            if (t.filterScores) vb.append(element("span", vibeLabels[Object.keys(t.filterScores || {}).sort((a, b) => t.filterScores[b] - t.filterScores[a])[0]] || t.vibe, "wf-st-badge is-vibe"));
            if (t.bpm) vb.append(document.createTextNode(" " + Math.round(t.bpm)));
            const en = element("span", t.energy != null ? `${Math.round(t.energy * 100)}%` : "\u2014", "wf-st-num is-green");
            const dur = element("span", WayfinderSort3.formatDuration(t.durationMs), "wf-st-num");
            row.append(idxEl, trackCell, vb, en, dur);
            scroll.append(row);
          }
          if (!shown) scroll.append(element("div", "No matching tracks yet. Select vibes in Vibe Grid or Vibe Mixer.", "wf-st-empty"));
          tbl.append(thead, scroll);
          body.append(sRow, tbl);
        }
      }
      function submit(destination) {
        if (!latestState) return;
        const names = (selectionMode === "grid" ? [...selectedVibes] : []).map((id) => vibeLabels[id] || id).slice(0, 3).join(", ");
        result = {
          existing: destination === "existing",
          destination,
          name: `${snapshot.name} \xB7 ${names || "Vibe Mix"}`.slice(0, 100),
          sortMetric,
          sortDir,
          classified,
          rules: latestState.rules,
          keep: latestState.keep,
          remove: latestState.remove,
          unknown: latestState.unknown
        };
        dialog.close();
      }
      closeX.onclick = () => dialog.close();
      queueBtn.onclick = () => !queueBtn.disabled && submit("queue");
      modifyBtn.onclick = () => !modifyBtn.disabled && submit("existing");
      createBtn.onclick = () => !createBtn.disabled && submit("copy");
      renderBody();
      document.body.append(dialog);
      return new Promise((resolve) => {
        dialog.onclose = () => {
          dialog.remove();
          resolve(result);
        };
        dialog.showModal();
      });
    };
  }

  // src/ui/custom-filter-modal.js
  function createCustomFilterModal(WayfinderCore3, WayfinderFilter3, WayfinderSort3) {
    return function customFilterModal(snapshot, tracks, enrich, preset = "") {
      const dialog = element("dialog", "", "wf-studio wf-cf-dialog");
      dialog.setAttribute("aria-label", "Custom Filter");
      let classified = WayfinderFilter3.classify(tracks, WayfinderCore3);
      let closed = false;
      let busy = false;
      let statsLoading = false;
      let result = null;
      let activeTab = "filters";
      let searchQuery = "";
      const excluded = /* @__PURE__ */ new Set();
      let kwEnabled = false;
      let kwMode = "exclude";
      let kwWholeWord = false;
      let kwTitle = true;
      let kwAlbum = true;
      let kwArtistsOn = true;
      let kwList = [];
      let artistKwList = [];
      const versions = { live: "any", remix: "any", acoustic: "any", instrumental: "any" };
      let followed = "any";
      let removeUnavailable = preset === "unavailable";
      let excludeLanguage = false;
      let likedMode = ["exclude", "only"].includes(preset) ? preset : "any";
      let explicitMode = "any";
      const relTypes = /* @__PURE__ */ new Set(["album", "ep", "single", "compilation"]);
      let quickDedup = false;
      let quickOneArtist = preset === "artist";
      let langVal = "all";
      const features = ["Danceability", "Valence", "Acousticness", "Instrumentalness", "Speechiness"];
      const featureRanges = /* @__PURE__ */ new Map();
      let rangesEnabled = true;
      let keyOpen = false;
      let harmonicKeys = false;
      const camelotKeys = /* @__PURE__ */ new Set();
      let sortMetric = "original";
      let sortDir = "desc";
      function dataBounds(getter, fallbackMin, fallbackMax) {
        let lo = Infinity, hi = -Infinity;
        for (const t of classified) {
          const v = getter(t);
          if (Number.isFinite(v)) {
            if (v < lo) lo = v;
            if (v > hi) hi = v;
          }
        }
        if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { min: fallbackMin, max: fallbackMax, has: false };
        if (lo === hi) return { min: lo, max: hi + 1, has: true };
        return { min: lo, max: hi, has: true };
      }
      function dateBounds(getter) {
        const vals = classified.map(getter).filter((s) => typeof s === "string" && s.length >= 4).map((s) => s.slice(0, 10)).sort();
        if (!vals.length) return { min: "", max: "", has: false };
        return { min: vals[0].length === 4 ? `${vals[0]}-01-01` : vals[0], max: vals[vals.length - 1].length === 4 ? `${vals[vals.length - 1]}-12-31` : vals[vals.length - 1], has: true };
      }
      let bounds = {};
      let rangeState = {};
      function recalcBounds(resetValues = false) {
        const prev = bounds;
        bounds = {
          plays: dataBounds((t) => t.playcount, 0, 1e8),
          pop: dataBounds((t) => t.popularity, 0, 100),
          dur: dataBounds((t) => Number.isFinite(t.durationMs) ? Math.round(t.durationMs / 1e3) : null, 30, 600),
          bpm: dataBounds((t) => Number.isFinite(t.bpm) ? Math.round(t.bpm) : null, 60, 200),
          energy: dataBounds((t) => Number.isFinite(t.energy) ? Math.round(t.energy * 100) : null, 0, 100),
          rel: dateBounds((t) => t.releaseDate || (t.year ? `${t.year}-01-01` : "")),
          added: dateBounds((t) => t.addedAt || "")
        };
        const sync = (key, minK, maxK) => {
          const untouched = resetValues || rangeState[minK] == null || !prev[key]?.has || rangeState[minK] === prev[key].min && rangeState[maxK] === prev[key].max;
          if (untouched) {
            rangeState[minK] = bounds[key].min;
            rangeState[maxK] = bounds[key].max;
          }
        };
        sync("plays", "playsMin", "playsMax");
        sync("pop", "popMin", "popMax");
        sync("dur", "durMin", "durMax");
        sync("bpm", "bpmMin", "bpmMax");
        sync("energy", "energyMin", "energyMax");
        sync("rel", "relMin", "relMax");
        sync("added", "addedMin", "addedMax");
      }
      recalcBounds(true);
      const head = element("div", "", "wf-st-head");
      const headLeft = element("div", "", "wf-st-head-left");
      headLeft.append(element("h2", "Custom Filter"), element("span", snapshot.name, "wf-st-pl-pill"));
      const headRight = element("div", "", "wf-st-controls");
      const statsBtn = element("button", "Load Plays & Liked", "wf-st-chip-btn");
      statsBtn.type = "button";
      const closeX = element("button", "\u2715", "wf-st-close");
      closeX.type = "button";
      headRight.append(statsBtn, closeX);
      head.append(headLeft, headRight);
      const navBar = element("div", "", "wf-cf-nav");
      const tabBtns = {};
      for (const [id, lbl] of [["filters", "FILTERS"], ["tracks", "TRACKLIST"]]) {
        const btn = element("button", lbl, "wf-cf-tab" + (id === activeTab ? " is-active" : ""));
        btn.type = "button";
        btn.onclick = () => {
          activeTab = id;
          for (const [k, b] of Object.entries(tabBtns)) b.className = "wf-cf-tab" + (k === activeTab ? " is-active" : "");
          renderBody();
        };
        tabBtns[id] = btn;
        navBar.append(btn);
      }
      const body = element("div", "", "wf-st-body");
      const foot = element("div", "", "wf-cf-foot");
      const sortWrap = element("div", "", "wf-cf-sort");
      sortWrap.append(element("span", "Sort By:"));
      const sortSelect = element("select", "", "wf-st-select");
      const o0 = element("option", "Original Order");
      o0.value = "original";
      sortSelect.append(o0);
      for (const m of WayfinderSort3.SORT_METRICS) {
        const opt = element("option", m.label);
        opt.value = m.id;
        sortSelect.append(opt);
      }
      sortSelect.onchange = () => {
        sortMetric = sortSelect.value;
        if (activeTab === "tracks") renderBody();
      };
      const dirBtn = element("button", "\u2193", "wf-cf-dir-btn");
      dirBtn.type = "button";
      dirBtn.onclick = () => {
        sortDir = sortDir === "desc" ? "asc" : "desc";
        if (activeTab === "tracks") renderBody();
        dirBtn.textContent = sortDir === "desc" ? "\u2193" : "\u2191";
      };
      sortWrap.append(sortSelect, dirBtn);
      const summaryEl = element("div", "", "wf-cf-summary");
      const actions = element("div", "", "wf-st-actions");
      const queueBtn = element("button", "Add to Queue", "wf-st-btn is-ghost");
      queueBtn.type = "button";
      const modifyBtn = element("button", "Modify Current", "wf-st-btn is-sec");
      modifyBtn.type = "button";
      const createBtn = element("button", "Create New Playlist", "wf-st-btn is-primary");
      createBtn.type = "button";
      actions.append(queueBtn, modifyBtn, createBtn);
      foot.append(sortWrap, summaryEl, actions);
      dialog.append(head, navBar, body, foot);
      function makeSwitch(checked, onChange, disabled = false) {
        const sw = element("label", "", "wf-sw");
        const cb = element("input");
        cb.type = "checkbox";
        cb.checked = checked;
        cb.disabled = disabled;
        const track = element("span", "", "wf-sw-track");
        sw.append(cb, track);
        cb.onchange = () => onChange(cb.checked);
        return sw;
      }
      function makeSeg(options, value, onChange, disabled = false) {
        const wrap = element("div", "", "wf-seg");
        for (const [val, lbl] of options) {
          const b = element("button", lbl, value === val ? "is-on" : "");
          b.type = "button";
          b.disabled = disabled;
          b.onclick = () => onChange(val);
          wrap.append(b);
        }
        return wrap;
      }
      function fmtTotalDur(list) {
        const ms = list.reduce((s, t) => s + (Number.isFinite(t.durationMs) ? t.durationMs : 0), 0);
        const mins = Math.round(ms / 6e4);
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return h ? `${h}h ${m}m` : `${m}m`;
      }
      function fmtSec(sec) {
        if (!Number.isFinite(sec)) return "\u2014";
        const s = Math.max(0, Math.round(sec));
        return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
      }
      function buildRules() {
        const rules = {};
        if (kwEnabled && (kwList.length || artistKwList.length)) {
          rules.keywordMode = kwMode;
          rules.keywordWholeWord = kwWholeWord;
          rules.keywordMatchTitle = kwTitle;
          rules.keywordMatchAlbum = kwAlbum;
          if (kwList.length) rules.keywords = kwList.slice();
          if (kwArtistsOn && artistKwList.length) rules.artistKeywords = artistKwList.slice();
        }
        if (Object.values(versions).some((v) => v !== "any")) rules.versions = { ...versions };
        if (followed !== "any") rules.followed = followed;
        if (removeUnavailable) rules.removeUnavailable = true;
        if (likedMode !== "any") rules.liked = likedMode;
        if (explicitMode !== "any") rules.explicit = explicitMode;
        if (relTypes.size < 4) rules.releaseTypes = [...relTypes];
        if (quickDedup) rules.quickRemoveDuplicates = true;
        if (quickOneArtist) rules.quickOnePerArtist = true;
        if (langVal !== "all") rules[excludeLanguage ? "excludeLanguages" : "languages"] = [langVal];
        if (rangesEnabled) {
          if (bounds.plays.has && (rangeState.playsMin > bounds.plays.min || rangeState.playsMax < bounds.plays.max)) {
            rules.minPlaycount = rangeState.playsMin;
            rules.maxPlaycount = rangeState.playsMax;
          }
          if (bounds.pop.has && (rangeState.popMin > bounds.pop.min || rangeState.popMax < bounds.pop.max)) {
            rules.minPopularity = rangeState.popMin;
            rules.maxPopularity = rangeState.popMax;
          }
          if (bounds.dur.has && (rangeState.durMin > bounds.dur.min || rangeState.durMax < bounds.dur.max)) {
            rules.minDurationSec = Math.max(1, rangeState.durMin);
            rules.maxDurationSec = Math.max(1, rangeState.durMax);
          }
          if (bounds.bpm.has && (rangeState.bpmMin > bounds.bpm.min || rangeState.bpmMax < bounds.bpm.max)) {
            rules.minBpm = Math.max(1, rangeState.bpmMin);
            rules.maxBpm = Math.max(1, rangeState.bpmMax);
          }
          if (bounds.energy.has && (rangeState.energyMin > bounds.energy.min || rangeState.energyMax < bounds.energy.max)) {
            rules.minEnergy = rangeState.energyMin / 100;
            rules.maxEnergy = rangeState.energyMax / 100;
          }
          if (bounds.rel.has && (rangeState.relMin > bounds.rel.min || rangeState.relMax < bounds.rel.max)) {
            if (rangeState.relMin) rules.minReleaseDate = rangeState.relMin;
            if (rangeState.relMax) rules.maxReleaseDate = rangeState.relMax;
          }
          if (bounds.added.has && (rangeState.addedMin > bounds.added.min || rangeState.addedMax < bounds.added.max)) {
            if (rangeState.addedMin) rules.minAddedAt = rangeState.addedMin;
            if (rangeState.addedMax) rules.maxAddedAt = rangeState.addedMax;
          }
          for (const [key, [lo, hi]] of featureRanges) {
            rules["min" + key] = lo / 100;
            rules["max" + key] = hi / 100;
          }
          if (camelotKeys.size) {
            rules.camelotKeys = [...camelotKeys];
            rules.harmonicKeys = harmonicKeys;
          }
        }
        if (excluded.size) rules.excludedUids = [...excluded];
        return rules;
      }
      function activeFilterBadges(rules) {
        const chips = [];
        if (excluded.size) chips.push({ label: "Excluded tracks (" + excluded.size + ")", clear: () => {
          excluded.clear();
          renderBody();
        } });
        if (rules.keywords?.length) chips.push({ label: `${rules.keywordMode === "keep" ? "Keep" : "Exclude"}: ${rules.keywords.join(", ")}`, clear: () => {
          kwList = [];
          renderBody();
        } });
        if (rules.artistKeywords?.length) chips.push({ label: `Artists (${rules.keywordMode}): ${rules.artistKeywords.join(", ")}`, clear: () => {
          artistKwList = [];
          renderBody();
        } });
        for (const [k, v] of Object.entries(rules.versions || {})) if (v !== "any") chips.push({ label: `${k}: ${v}`, clear: () => {
          versions[k] = "any";
          renderBody();
        } });
        if (rules.followed) chips.push({ label: "Followed artists \xB7 " + followed, clear: () => {
          followed = "any";
          renderBody();
        } });
        if (rules.removeUnavailable) chips.push({ label: "Unavailable", clear: () => {
          removeUnavailable = false;
          renderBody();
        } });
        if (rules.excludeLanguages) chips.push({ label: "Exclude language \xB7 " + langVal, clear: () => {
          langVal = "all";
          renderBody();
        } });
        if (rules.liked) chips.push({ label: `Liked: ${rules.liked}`, clear: () => {
          likedMode = "any";
          renderBody();
        } });
        if (rules.explicit) chips.push({ label: `Explicit: ${rules.explicit}`, clear: () => {
          explicitMode = "any";
          renderBody();
        } });
        if (rules.releaseTypes) chips.push({ label: `Types: ${rules.releaseTypes.join(", ")}`, clear: () => {
          for (const t of ["album", "ep", "single", "compilation"]) relTypes.add(t);
          renderBody();
        } });
        if (rules.quickRemoveDuplicates) chips.push({ label: "Remove Duplicates", clear: () => {
          quickDedup = false;
          renderBody();
        } });
        if (rules.quickOnePerArtist) chips.push({ label: "One Track per Artist", clear: () => {
          quickOneArtist = false;
          renderBody();
        } });
        if (rules.languages?.length) chips.push({ label: `Language: ${WayfinderFilter3.LANGUAGE_LABELS[rules.languages[0]] || rules.languages[0]}`, clear: () => {
          langVal = "all";
          renderBody();
        } });
        if (rules.minPlaycount != null || rules.maxPlaycount != null) chips.push({ label: `Plays: ${WayfinderSort3.formatCompact(rules.minPlaycount)} \u2013 ${WayfinderSort3.formatCompact(rules.maxPlaycount)}`, clear: () => {
          rangeState.playsMin = bounds.plays.min;
          rangeState.playsMax = bounds.plays.max;
          renderBody();
        } });
        if (rules.minPopularity != null || rules.maxPopularity != null) chips.push({ label: `Popularity: ${rules.minPopularity} \u2013 ${rules.maxPopularity}`, clear: () => {
          rangeState.popMin = bounds.pop.min;
          rangeState.popMax = bounds.pop.max;
          renderBody();
        } });
        if (rules.minDurationSec != null || rules.maxDurationSec != null) chips.push({ label: `Duration: ${fmtSec(rules.minDurationSec)} \u2013 ${fmtSec(rules.maxDurationSec)}`, clear: () => {
          rangeState.durMin = bounds.dur.min;
          rangeState.durMax = bounds.dur.max;
          renderBody();
        } });
        if (rules.minReleaseDate || rules.maxReleaseDate) chips.push({ label: `Release: ${rules.minReleaseDate} \u2013 ${rules.maxReleaseDate}`, clear: () => {
          rangeState.relMin = bounds.rel.min;
          rangeState.relMax = bounds.rel.max;
          renderBody();
        } });
        if (rules.minAddedAt || rules.maxAddedAt) chips.push({ label: `Added: ${rules.minAddedAt} \u2013 ${rules.maxAddedAt}`, clear: () => {
          rangeState.addedMin = bounds.added.min;
          rangeState.addedMax = bounds.added.max;
          renderBody();
        } });
        if (rules.minBpm != null || rules.maxBpm != null) chips.push({ label: `BPM: ${rules.minBpm} \u2013 ${rules.maxBpm}`, clear: () => {
          rangeState.bpmMin = bounds.bpm.min;
          rangeState.bpmMax = bounds.bpm.max;
          renderBody();
        } });
        if (rules.minEnergy != null || rules.maxEnergy != null) chips.push({ label: `Energy: ${Math.round(rules.minEnergy * 100)}% \u2013 ${Math.round(rules.maxEnergy * 100)}%`, clear: () => {
          rangeState.energyMin = bounds.energy.min;
          rangeState.energyMax = bounds.energy.max;
          renderBody();
        } });
        if (rules.camelotKeys?.length) chips.push({ label: `Key: ${rules.camelotKeys.join(", ")}${rules.harmonicKeys ? " (Harmonic)" : ""}`, clear: () => {
          camelotKeys.clear();
          renderBody();
        } });
        if (rangesEnabled) for (const [key, [lo, hi]] of featureRanges) {
          chips.push({ label: key + " " + lo + "\u2013" + hi + "%", clear: () => {
            featureRanges.delete(key);
            renderBody();
          } });
        }
        return chips;
      }
      let latestState = null;
      function updateSummary() {
        const rules = buildRules();
        const chips = activeFilterBadges(rules);
        const { keep, remove, unknown } = WayfinderFilter3.evaluate(classified, rules);
        const unknownSet = new Set(unknown.map((t) => t.uid));
        const matches = keep.filter((t) => !unknownSet.has(t.uid));
        latestState = { rules, chips, keep, remove, unknown, matches };
        summaryEl.replaceChildren();
        summaryEl.append(
          element("b", String(matches.length), "is-green"),
          document.createTextNode(` / ${tracks.length} tracks`),
          element("span", "|", "wf-cf-sep"),
          element("b", fmtTotalDur(matches), "is-green"),
          document.createTextNode(` / ${fmtTotalDur(tracks)}`)
        );
        const hasAny = chips.length > 0;
        queueBtn.disabled = busy || !matches.length;
        modifyBtn.disabled = busy || !hasAny || !matches.length || !remove.length || !snapshot.canEdit;
        createBtn.disabled = busy || !matches.length;
        return latestState;
      }
      function parseCompact(raw) {
        const s = String(raw || "").trim().replace(/,/g, "").replace(/\s+/g, "").toUpperCase();
        const m = /^(\d+(?:\.\d+)?)([KMB])?$/.exec(s);
        if (!m) return null;
        const n = Number(m[1]);
        if (!Number.isFinite(n)) return null;
        const mult = m[2] === "B" ? 1e9 : m[2] === "M" ? 1e6 : m[2] === "K" ? 1e3 : 1;
        return Math.round(n * mult);
      }
      function parseDuration(raw) {
        const s = String(raw || "").trim().toLowerCase().replace(/s$/, "");
        if (!s) return null;
        if (s.includes(":")) {
          const parts = s.split(":").map((p) => Number(p));
          if (parts.some((p) => !Number.isFinite(p) || p < 0)) return null;
          if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
          if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
          return null;
        }
        const n = Number(s);
        return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
      }
      function parsePercent(raw) {
        const s = String(raw || "").trim().replace(/%$/, "").trim();
        if (!s) return null;
        const n = Number(s);
        return Number.isFinite(n) ? Math.round(n) : null;
      }
      function parseNumber(raw) {
        const s = String(raw || "").trim().replace(/,/g, "");
        if (!s) return null;
        const n = Number(s);
        return Number.isFinite(n) ? Math.round(n) : null;
      }
      function makeDualSlider(labelText, minVal, maxVal, curMin, curMax, fmt, onInput, disabled = false, useLog = false, parseFn = parseNumber) {
        const logMode = useLog && maxVal > Math.max(1, minVal) * 20;
        const logLo = logMode ? Math.log1p(Math.max(0, minVal)) : 0;
        const logHi = logMode ? Math.log1p(Math.max(0, maxVal)) : 1;
        const toSlider = (v) => logMode ? Math.round((Math.log1p(Math.max(0, v)) - logLo) / Math.max(1e-6, logHi - logLo) * 1e3) : v;
        const fromSlider = (s) => {
          if (!logMode) return s;
          if (s <= 0) return minVal;
          if (s >= 1e3) return maxVal;
          return Math.max(minVal, Math.min(maxVal, Math.round(Math.expm1(logLo + s / 1e3 * (logHi - logLo)))));
        };
        let valLo = curMin;
        let valHi = curMax;
        const wrap = element("div", "", "wf-cf-slider-block" + (disabled ? " is-dim" : ""));
        const top = element("div", "", "wf-cf-slider-top");
        top.append(element("span", labelText, "wf-cf-slider-lbl"));
        const boxes = element("div", "", "wf-cf-slider-boxes");
        const minBox = element("input", "", "wf-cf-valbox");
        const maxBox = element("input", "", "wf-cf-valbox");
        minBox.type = maxBox.type = "text";
        minBox.inputMode = maxBox.inputMode = "decimal";
        minBox.disabled = maxBox.disabled = disabled;
        minBox.setAttribute("aria-label", `${labelText} min`);
        maxBox.setAttribute("aria-label", `${labelText} max`);
        boxes.append(minBox, element("span", "\u2013", "wf-cf-dash"), maxBox);
        top.append(boxes);
        const trackWrap = element("div", "", "wf-dual-wrap");
        const rail = element("div", "", "wf-dual-rail");
        const fill = element("div", "", "wf-dual-fill");
        const r1 = element("input", "", "wf-dual-in");
        const r2 = element("input", "", "wf-dual-in");
        r1.type = r2.type = "range";
        const sMin = logMode ? 0 : minVal;
        const sMax = logMode ? 1e3 : maxVal;
        r1.min = r2.min = String(sMin);
        r1.max = r2.max = String(sMax);
        r1.value = String(toSlider(curMin));
        r2.value = String(toSlider(curMax));
        r1.disabled = r2.disabled = disabled;
        const paintFill = (lo, hi) => {
          const span = Math.max(1, sMax - sMin);
          const sLo = Math.min(Number(r1.value), Number(r2.value));
          const sHi = Math.max(Number(r1.value), Number(r2.value));
          fill.style.left = `${(sLo - sMin) / span * 100}%`;
          fill.style.width = `${(sHi - sLo) / span * 100}%`;
          minBox.value = fmt(lo);
          maxBox.value = fmt(hi);
        };
        paintFill(valLo, valHi);
        const handleSlider = () => {
          const sLo = Math.min(Number(r1.value), Number(r2.value));
          const sHi = Math.max(Number(r1.value), Number(r2.value));
          valLo = fromSlider(sLo);
          valHi = fromSlider(sHi);
          paintFill(valLo, valHi);
          onInput(valLo, valHi);
        };
        r1.oninput = r2.oninput = handleSlider;
        const clamp = (v) => Math.max(minVal, Math.min(maxVal, v));
        const commitBox = (which) => {
          const parsed = parseFn(which === "min" ? minBox.value : maxBox.value);
          if (parsed == null) {
            minBox.value = fmt(valLo);
            maxBox.value = fmt(valHi);
            return;
          }
          let nextLo = which === "min" ? clamp(parsed) : valLo;
          let nextHi = which === "max" ? clamp(parsed) : valHi;
          if (nextLo > nextHi) [nextLo, nextHi] = [nextHi, nextLo];
          valLo = nextLo;
          valHi = nextHi;
          r1.value = String(toSlider(valLo));
          r2.value = String(toSlider(valHi));
          paintFill(valLo, valHi);
          onInput(valLo, valHi);
        };
        for (const [box, which] of [[minBox, "min"], [maxBox, "max"]]) {
          box.onfocus = () => box.select();
          box.onkeydown = (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              box.blur();
            } else if (e.key === "Escape") {
              e.preventDefault();
              box.value = fmt(which === "min" ? valLo : valHi);
              box.blur();
            }
          };
          box.onblur = () => commitBox(which);
        }
        trackWrap.append(rail, fill, r1, r2);
        wrap.append(top, trackWrap);
        return wrap;
      }
      let activeBar = null;
      function refreshActiveBar() {
        if (!activeBar || !latestState) return;
        activeBar.replaceChildren();
        activeBar.append(element("div", "Active Filters", "wf-cf-active-title"));
        if (!latestState.chips.length) {
          activeBar.append(element("div", "No active filters.", "wf-cf-active-empty"));
        } else {
          const row = element("div", "", "wf-st-pills");
          for (const c of latestState.chips) {
            const b = element("button", `${c.label} \xD7`, "wf-st-chip-btn is-on");
            b.type = "button";
            b.onclick = c.clear;
            row.append(b);
          }
          activeBar.append(row);
        }
      }
      function renderBody() {
        const state = updateSummary();
        body.replaceChildren();
        if (activeTab === "tracks") {
          const sRow = element("div", "", "wf-vf-bar");
          const sIn = element("input", "", "wf-st-search");
          sIn.type = "search";
          sIn.placeholder = "Search matching tracks\u2026";
          sIn.value = searchQuery;
          sIn.oninput = () => {
            searchQuery = sIn.value;
            const cursor = sIn.selectionStart;
            renderBody();
            const next = body.querySelector("input[type=search]");
            next.focus();
            next.setSelectionRange(cursor, cursor);
          };
          sRow.append(sIn);
          const tbl = element("div", "", "wf-st-pane-table");
          const thead = element("div", "", "wf-st-thead cols-track");
          thead.append(element("span", "#"), element("span", "Track"), element("span", "Plays \xB7 BPM"), element("span", "Year"), element("span", "Duration"));
          const scroll = element("div", "", "wf-st-pane-scroll");
          const q = searchQuery.trim().toLowerCase();
          let shown = 0;
          const preview = sortMetric === "original" ? state.matches : WayfinderSort3.sortOrder(state.matches, { metric: sortMetric, direction: sortDir }).order.map((i) => state.matches[i]);
          for (let i = 0; i < preview.length; i++) {
            const t = preview[i];
            if (q && ![t.title, ...t.artists || [], t.albumName].filter(Boolean).join(" ").toLowerCase().includes(q)) continue;
            shown++;
            const row = element("div", "", "wf-st-row cols-track");
            const idxEl = element("span", String(i + 1), "wf-st-num");
            idxEl.style.textAlign = "left";
            const trackCell = element("div", "", "wf-st-track");
            const art = trackArt(t, snapshot.playTrack);
            const meta = element("div", "", "wf-st-meta");
            meta.append(element("span", t.title || t.uri, "wf-st-title"), element("span", [t.artists?.join(", "), t.albumName].filter(Boolean).join(" \xB7 "), "wf-st-sub"));
            const skip = element("button", "\xD7", "wf-st-chip-btn");
            skip.setAttribute("aria-label", "Exclude " + t.title);
            skip.onclick = () => {
              excluded.add(t.uid);
              renderBody();
            };
            trackCell.append(art, meta, skip);
            const stat = element("span", t.playcount != null ? WayfinderSort3.formatCompact(t.playcount) : t.bpm ? `${Math.round(t.bpm)} BPM` : "\u2014", "wf-st-num is-green");
            const yr = element("span", t.year ? String(t.year) : "\u2014", "wf-st-num");
            const dur = element("span", WayfinderSort3.formatDuration(t.durationMs), "wf-st-num");
            row.append(idxEl, trackCell, stat, yr, dur);
            scroll.append(row);
          }
          if (!shown) scroll.append(element("div", "No tracks match the current filters.", "wf-st-empty"));
          tbl.append(thead, scroll);
          body.append(sRow, tbl);
          return;
        }
        const grid = element("div", "", "wf-cf-grid");
        const col1 = element("div", "", "wf-cf-col");
        const kwHead = element("div", "", "wf-cf-card-head");
        kwHead.append(element("strong", "Keyword Filters"), makeSwitch(kwEnabled, (v) => {
          kwEnabled = v;
          renderBody();
        }));
        const kwBody = element("div", "", "wf-cf-section" + (kwEnabled ? "" : " is-dim"));
        const modeRow = element("div", "", "wf-cf-line");
        modeRow.append(element("span", "Mode:"));
        const radios = element("div", "", "wf-cf-radios");
        for (const [val, lbl] of [["exclude", "Exclude"], ["keep", "Keep"]]) {
          const l = element("label");
          const r = element("input");
          r.type = "radio";
          r.name = "wf-kw-mode";
          r.checked = kwMode === val;
          r.disabled = !kwEnabled;
          r.onchange = () => {
            kwMode = val;
            renderBody();
          };
          l.append(r, document.createTextNode(lbl));
          radios.append(l);
        }
        modeRow.append(radios);
        const wwRow = element("div", "", "wf-cf-line");
        wwRow.append(element("span", "Match Whole Word:"), makeSwitch(kwWholeWord, (v) => {
          kwWholeWord = v;
          renderBody();
        }, !kwEnabled));
        const taRow = element("div", "", "wf-cf-line");
        taRow.append(element("span", "Titles/Albums"));
        const taTogs = element("div", "", "wf-cf-inline-togs");
        taTogs.append(element("small", "Title"), makeSwitch(kwTitle, (v) => {
          kwTitle = v;
          renderBody();
        }, !kwEnabled), element("small", "Album"), makeSwitch(kwAlbum, (v) => {
          kwAlbum = v;
          renderBody();
        }, !kwEnabled));
        taRow.append(taTogs);
        const kwIn = element("input", "", "wf-st-input");
        kwIn.type = "text";
        kwIn.placeholder = "Add title/album keywords (Enter)\u2026";
        kwIn.disabled = !kwEnabled;
        kwIn.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            const v = kwIn.value.replace(/,/g, "").trim();
            if (v && !kwList.includes(v)) {
              kwList.push(v);
              kwIn.value = "";
              renderBody();
            }
          }
        };
        const kwChips = element("div", "", "wf-st-pills");
        for (const kw of kwList) {
          const c = element("button", `${kw} \xD7`, "wf-st-chip-btn is-on");
          c.type = "button";
          c.onclick = () => {
            kwList = kwList.filter((x) => x !== kw);
            renderBody();
          };
          kwChips.append(c);
        }
        const artRow = element("div", "", "wf-cf-line");
        artRow.append(element("span", "Artists"), makeSwitch(kwArtistsOn, (v) => {
          kwArtistsOn = v;
          renderBody();
        }, !kwEnabled));
        const artIn = element("input", "", "wf-st-input");
        artIn.type = "text";
        artIn.placeholder = "Add artist name (Enter)\u2026";
        artIn.disabled = !kwEnabled || !kwArtistsOn;
        artIn.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            const v = artIn.value.replace(/,/g, "").trim();
            if (v && !artistKwList.includes(v)) {
              artistKwList.push(v);
              artIn.value = "";
              renderBody();
            }
          }
        };
        const artChips = element("div", "", "wf-st-pills");
        for (const a of artistKwList) {
          const c = element("button", `${a} \xD7`, "wf-st-chip-btn is-on");
          c.type = "button";
          c.onclick = () => {
            artistKwList = artistKwList.filter((x) => x !== a);
            renderBody();
          };
          artChips.append(c);
        }
        const presets = element("select", "", "wf-st-select");
        presets.append(element("option", "Load keyword group\u2026"));
        const saved = WayfinderFilter3.loadPresets();
        for (const preset2 of saved) presets.append(element("option", preset2.name));
        presets.onchange = () => {
          const preset2 = saved[presets.selectedIndex - 1]?.rules;
          if (!preset2) return;
          kwEnabled = true;
          kwList = preset2.keywords || [];
          artistKwList = preset2.artistKeywords || [];
          kwMode = preset2.keywordMode || "exclude";
          kwWholeWord = Boolean(preset2.keywordWholeWord);
          kwTitle = preset2.keywordMatchTitle !== false;
          kwAlbum = preset2.keywordMatchAlbum !== false;
          kwArtistsOn = true;
          renderBody();
        };
        const saveGroup = element("button", "Save group", "wf-st-chip-btn");
        const groupName = element("input", "", "wf-st-input");
        groupName.placeholder = "Group name";
        saveGroup.disabled = !kwEnabled || !(kwList.length || artistKwList.length);
        saveGroup.onclick = () => {
          if (!groupName.value.trim()) return;
          const rules = buildRules();
          WayfinderFilter3.savePreset(groupName.value, Object.fromEntries(Object.entries(rules).filter(([k]) => k.startsWith("keyword") || k === "artistKeywords")));
          renderBody();
        };
        const groupRow = element("div", "", "wf-cf-line");
        groupRow.append(groupName, saveGroup);
        kwBody.append(presets, modeRow, wwRow, taRow, kwIn, kwChips, artRow, artIn, artChips, groupRow);
        const verHead = element("div", "", "wf-cf-card-head wf-cf-mt");
        const verReset = element("button", "\u21BA", "wf-cf-reset");
        verReset.type = "button";
        verReset.onclick = () => {
          versions.live = versions.remix = versions.acoustic = versions.instrumental = "any";
          renderBody();
        };
        verHead.append(element("strong", "Track Versions"), verReset);
        const verList = element("div", "", "wf-cf-section");
        for (const [k, lbl] of [["live", "Live"], ["remix", "Remix"], ["acoustic", "Acoustic"], ["instrumental", "Instrumental"]]) {
          const r = element("div", "", "wf-cf-line");
          r.append(element("span", lbl), makeSeg([["any", "ANY"], ["exclude", "EXCLUDE"], ["only", "ONLY"]], versions[k], (v) => {
            versions[k] = v;
            renderBody();
          }));
          verList.append(r);
        }
        col1.append(kwHead, kwBody, verHead, verList);
        const col2 = element("div", "", "wf-cf-col");
        const stHead = element("div", "", "wf-cf-card-head");
        const stReset = element("button", "\u21BA", "wf-cf-reset");
        stReset.type = "button";
        stReset.onclick = () => {
          followed = likedMode = explicitMode = "any";
          renderBody();
        };
        stHead.append(element("strong", "Track Status"), stReset);
        const hasLikedData = classified.some((t) => typeof t.isLiked === "boolean");
        const stBody = element("div", "", "wf-cf-section");
        stBody.append(
          element("span", "General", "wf-cf-sublbl"),
          makeSeg([["any", "ANY"], ["exclude", "EXCLUDE LIKED"], ["only", "ONLY LIKED"]], likedMode, (v) => {
            likedMode = v;
            renderBody();
          }, !hasLikedData),
          makeSeg([["any", "ANY"], ["exclude", "EXCLUDE EXPLICIT"], ["only", "ONLY EXPLICIT"]], explicitMode, (v) => {
            explicitMode = v;
            renderBody();
          })
        );
        stBody.append(
          element("span", "Followed Artists", "wf-cf-sublbl"),
          makeSeg(
            [["any", "ALL"], ["main", "MAIN"], ["include", "ANY"], ["exclude", "NOT FOLLOWED"]],
            followed,
            (v) => {
              followed = v;
              renderBody();
            },
            !classified.some((t) => t.followed?.some((f) => typeof f === "boolean"))
          )
        );
        const rtHead = element("div", "", "wf-cf-card-head wf-cf-mt");
        rtHead.append(element("strong", "Release Types"));
        const rtRow = element("div", "", "wf-st-pills");
        for (const [id, lbl] of [["album", "Albums"], ["ep", "EPs"], ["single", "Singles"], ["compilation", "Compilations"]]) {
          const b = element("button", lbl, "wf-cf-pill" + (relTypes.has(id) ? " is-on" : ""));
          b.type = "button";
          b.onclick = () => {
            if (relTypes.has(id) && relTypes.size > 1) relTypes.delete(id);
            else relTypes.add(id);
            renderBody();
          };
          rtRow.append(b);
        }
        const qHead = element("div", "", "wf-cf-card-head wf-cf-mt");
        qHead.append(element("strong", "Quick Filters"));
        const qBody = element("div", "", "wf-cf-section");
        const q1 = element("div", "", "wf-cf-line");
        q1.append(element("span", "Remove Duplicates"), makeSwitch(quickDedup, (v) => {
          quickDedup = v;
          renderBody();
        }));
        const q2 = element("div", "", "wf-cf-line");
        q2.append(element("span", "One Track per Artist"), makeSwitch(quickOneArtist, (v) => {
          quickOneArtist = v;
          renderBody();
        }));
        const q3 = element("div", "", "wf-cf-line");
        q3.append(element("span", "Remove Unavailable"), makeSwitch(removeUnavailable, (v) => {
          removeUnavailable = v;
          renderBody();
        }));
        qBody.append(q1, q2, q3, makeSeg([["keep", "INCLUDE LANGUAGE"], ["exclude", "EXCLUDE LANGUAGE"]], excludeLanguage ? "exclude" : "keep", (v) => {
          excludeLanguage = v === "exclude";
          renderBody();
        }));
        if (snapshot.exclusionTracks) {
          const playlist = element("input", "", "wf-st-input");
          playlist.placeholder = "Spotify playlist URL or URI";
          const excludeList = element("button", "Exclude via Playlist", "wf-st-chip-btn");
          excludeList.disabled = busy;
          excludeList.onclick = async () => {
            if (busy) return;
            busy = excludeList.disabled = true;
            updateSummary();
            try {
              const uris = await snapshot.exclusionTracks(playlist.value);
              if (closed) return;
              for (const t of tracks) if (uris.has(t.uri)) excluded.add(t.uid);
              renderBody();
            } catch (error) {
              excludeList.textContent = error.message;
            } finally {
              busy = excludeList.disabled = false;
              if (!closed) {
                updateSummary();
                const current = body.querySelector(".wf-exclude-list");
                if (current) current.disabled = false;
              }
            }
          };
          excludeList.classList.add("wf-exclude-list");
          qBody.append(playlist, excludeList);
        }
        const langRow = element("div", "", "wf-cf-line wf-cf-mt-auto");
        const langCounts = /* @__PURE__ */ new Map();
        for (const t of classified) if (t.language) langCounts.set(t.language, (langCounts.get(t.language) || 0) + 1);
        const langSel = element("select", "", "wf-st-select");
        const lAll = element("option", `All (${langCounts.size})`);
        lAll.value = "all";
        langSel.append(lAll);
        for (const [code, cnt] of [...langCounts.entries()].sort((a, b) => b[1] - a[1])) {
          const opt = element("option", `${WayfinderFilter3.LANGUAGE_LABELS[code] || code} (${cnt})`);
          opt.value = code;
          langSel.append(opt);
        }
        langSel.value = langVal;
        langSel.onchange = () => {
          langVal = langSel.value;
          renderBody();
        };
        const langReset = element("button", "\u21BA", "wf-cf-reset");
        langReset.type = "button";
        langReset.onclick = () => {
          langVal = "all";
          renderBody();
        };
        const langCtrl = element("div", "", "wf-st-controls");
        langCtrl.append(langSel, langReset);
        langRow.append(element("strong", "Language"), langCtrl);
        col2.append(stHead, stBody, rtHead, rtRow, qHead, qBody, langRow);
        const col3 = element("div", "", "wf-cf-col");
        const rngHead = element("div", "", "wf-cf-card-head");
        const rngRight = element("div", "", "wf-st-controls");
        const rngReset = element("button", "\u21BA", "wf-cf-reset");
        rngReset.type = "button";
        rngReset.onclick = () => {
          featureRanges.clear();
          recalcBounds(true);
          camelotKeys.clear();
          renderBody();
        };
        rngRight.append(rngReset, makeSwitch(rangesEnabled, (v) => {
          rangesEnabled = v;
          renderBody();
        }));
        rngHead.append(element("strong", "Range Filters"), rngRight);
        const rngBody = element("div", "", "wf-cf-section" + (rangesEnabled ? "" : " is-dim"));
        rngBody.append(element("span", "GENERAL", "wf-cf-sublbl"));
        rngBody.append(
          makeDualSlider("Plays", bounds.plays.min, bounds.plays.max, rangeState.playsMin, rangeState.playsMax, (v) => WayfinderSort3.formatCompact(v), (lo, hi) => {
            rangeState.playsMin = lo;
            rangeState.playsMax = hi;
            updateSummary();
            refreshActiveBar();
          }, !rangesEnabled || !bounds.plays.has, true, parseCompact),
          makeDualSlider("Popularity", bounds.pop.min, bounds.pop.max, rangeState.popMin, rangeState.popMax, (v) => String(Math.round(v)), (lo, hi) => {
            rangeState.popMin = lo;
            rangeState.popMax = hi;
            updateSummary();
            refreshActiveBar();
          }, !rangesEnabled || !bounds.pop.has, false, parseNumber),
          makeDualSlider("Duration", bounds.dur.min, bounds.dur.max, rangeState.durMin, rangeState.durMax, fmtSec, (lo, hi) => {
            rangeState.durMin = lo;
            rangeState.durMax = hi;
            updateSummary();
            refreshActiveBar();
          }, !rangesEnabled || !bounds.dur.has, false, parseDuration)
        );
        const relRow = element("div", "", "wf-cf-date-row");
        relRow.append(element("span", "Release Date", "wf-cf-slider-lbl"));
        const relInputs = element("div", "", "wf-cf-slider-boxes");
        const rMin = element("input", "", "wf-cf-date");
        const rMax = element("input", "", "wf-cf-date");
        rMin.type = rMax.type = "date";
        rMin.value = rangeState.relMin;
        rMax.value = rangeState.relMax;
        rMin.disabled = rMax.disabled = !rangesEnabled || !bounds.rel.has;
        rMin.onchange = () => {
          rangeState.relMin = rMin.value;
          updateSummary();
          refreshActiveBar();
        };
        rMax.onchange = () => {
          rangeState.relMax = rMax.value;
          updateSummary();
          refreshActiveBar();
        };
        relInputs.append(rMin, element("span", "\u2013", "wf-cf-dash"), rMax);
        relRow.append(relInputs);
        const addRow = element("div", "", "wf-cf-date-row");
        addRow.append(element("span", "Date Added", "wf-cf-slider-lbl"));
        const addInputs = element("div", "", "wf-cf-slider-boxes");
        const aMin = element("input", "", "wf-cf-date");
        const aMax = element("input", "", "wf-cf-date");
        aMin.type = aMax.type = "date";
        aMin.value = rangeState.addedMin;
        aMax.value = rangeState.addedMax;
        aMin.disabled = aMax.disabled = !rangesEnabled || !bounds.added.has;
        aMin.onchange = () => {
          rangeState.addedMin = aMin.value;
          updateSummary();
          refreshActiveBar();
        };
        aMax.onchange = () => {
          rangeState.addedMax = aMax.value;
          updateSummary();
          refreshActiveBar();
        };
        addInputs.append(aMin, element("span", "\u2013", "wf-cf-dash"), aMax);
        addRow.append(addInputs);
        rngBody.append(relRow, addRow);
        rngBody.append(element("span", "AUDIO", "wf-cf-sublbl wf-cf-mt-sm"));
        rngBody.append(
          makeDualSlider("BPM", bounds.bpm.min, bounds.bpm.max, rangeState.bpmMin, rangeState.bpmMax, (v) => String(Math.round(v)), (lo, hi) => {
            rangeState.bpmMin = lo;
            rangeState.bpmMax = hi;
            updateSummary();
            refreshActiveBar();
          }, !rangesEnabled || !bounds.bpm.has, false, parseNumber),
          makeDualSlider("Energy %", bounds.energy.min, bounds.energy.max, rangeState.energyMin, rangeState.energyMax, (v) => `${Math.round(v)}%`, (lo, hi) => {
            rangeState.energyMin = lo;
            rangeState.energyMax = hi;
            updateSummary();
            refreshActiveBar();
          }, !rangesEnabled || !bounds.energy.has, false, parsePercent)
        );
        for (const feature of features) {
          const [min, max] = featureRanges.get(feature) || [0, 100];
          const available = classified.some((t) => Number.isFinite(t[feature.toLowerCase()]));
          rngBody.append(makeDualSlider(feature + " %", 0, 100, min, max, (n) => n + "%", (lo, hi) => {
            if (lo === 0 && hi === 100) featureRanges.delete(feature);
            else featureRanges.set(feature, [lo, hi]);
            updateSummary();
            refreshActiveBar();
          }, !rangesEnabled || !available, false, parsePercent));
        }
        const keyHead = element("div", "", "wf-cf-card-head wf-cf-mt-sm");
        const keyToggle = element("button", `${keyOpen ? "\u25BE" : "\u25B8"} Key (Camelot)`, "wf-cf-collapse");
        keyToggle.type = "button";
        keyToggle.onclick = () => {
          keyOpen = !keyOpen;
          renderBody();
        };
        const keyRight = element("div", "", "wf-st-controls");
        const harmBtn = element("button", "Harmonic", "wf-st-chip-btn" + (harmonicKeys ? " is-on" : ""));
        harmBtn.type = "button";
        harmBtn.onclick = () => {
          harmonicKeys = !harmonicKeys;
          renderBody();
        };
        const keyReset = element("button", "\u21BA", "wf-cf-reset");
        keyReset.type = "button";
        keyReset.onclick = () => {
          camelotKeys.clear();
          renderBody();
        };
        keyRight.append(harmBtn, keyReset);
        keyHead.append(keyToggle, keyRight);
        rngBody.append(keyHead);
        if (keyOpen) {
          const keyGrid = element("div", "", "wf-cf-keygrid");
          for (let n = 1; n <= 12; n++) {
            for (const l of ["A", "B"]) {
              const code = `${n}${l}`;
              const b = element("button", code, "wf-cf-keypill" + (camelotKeys.has(code) ? " is-on" : ""));
              b.type = "button";
              b.onclick = () => {
                if (camelotKeys.has(code)) camelotKeys.delete(code);
                else camelotKeys.add(code);
                renderBody();
              };
              keyGrid.append(b);
            }
          }
          rngBody.append(keyGrid);
        }
        col3.append(rngHead, rngBody);
        grid.append(col1, col2, col3);
        activeBar = element("div", "", "wf-cf-active");
        refreshActiveBar();
        body.append(grid, activeBar);
      }
      async function loadStats() {
        if (!enrich || statsLoading) return;
        statsLoading = statsBtn.disabled = true;
        statsBtn.textContent = "Loading stats\u2026";
        let lastPaint = 0;
        const isTyping = () => {
          const ae = document.activeElement;
          return Boolean(ae && dialog.contains(ae) && (ae.tagName === "INPUT" || ae.tagName === "SELECT") && ae.getAttribute("type") !== "range");
        };
        const applyLive = (force = false) => {
          if (closed) return;
          classified = WayfinderFilter3.classify(tracks, WayfinderCore3);
          recalcBounds(false);
          const now = Date.now();
          if (!force && (now - lastPaint < 250 || isTyping())) {
            updateSummary();
            refreshActiveBar();
            return;
          }
          lastPaint = now;
          if (!isTyping()) renderBody();
          else {
            updateSummary();
            refreshActiveBar();
          }
        };
        try {
          await enrich(tracks, {
            needPlaycount: true,
            needPopularity: true,
            needReleaseDate: true,
            needLiked: true,
            needFollowed: true,
            needAudio: !bounds.bpm.has || !bounds.energy.has
          }, (n, total) => {
            if (!closed) statsBtn.textContent = `Loading\u2026 ${n}/${total}`;
          }, () => closed, () => applyLive(false));
          if (closed) return;
          statsBtn.textContent = "Stats & Liked Loaded";
          statsBtn.className = "wf-st-chip-btn is-on";
        } catch {
          statsBtn.textContent = "Retry Load Stats";
          statsBtn.disabled = false;
        } finally {
          statsLoading = false;
          if (!closed) applyLive(true);
        }
      }
      statsBtn.onclick = () => loadStats();
      function submit(destination) {
        if (!latestState) return;
        result = {
          existing: destination === "existing",
          destination,
          name: `${snapshot.name} \xB7 Filtered`.slice(0, 100),
          sortMetric,
          sortDir,
          classified,
          rules: latestState.rules,
          keep: latestState.keep,
          remove: latestState.remove,
          unknown: latestState.unknown
        };
        dialog.close();
      }
      closeX.onclick = () => dialog.close();
      queueBtn.onclick = () => !queueBtn.disabled && submit("queue");
      modifyBtn.onclick = () => !modifyBtn.disabled && submit("existing");
      createBtn.onclick = () => !createBtn.disabled && submit("copy");
      renderBody();
      if (enrich && (!bounds.plays.has || !bounds.pop.has || !bounds.bpm.has || !bounds.energy.has || !classified.some((t) => typeof t.isLiked === "boolean"))) {
        loadStats();
      }
      document.body.append(dialog);
      return new Promise((resolve) => {
        dialog.onclose = () => {
          closed = true;
          dialog.remove();
          resolve(result);
        };
        dialog.showModal();
      });
    };
  }

  // src/ui/sort-modal.js
  function createSortModal(WayfinderCore3, WayfinderSort3) {
    return function sortModal(snapshot, tracks, enrich, initial = "playcount") {
      const dialog = element("dialog", "", "wf-studio");
      dialog.setAttribute("aria-label", "Sort & Smart Shuffle");
      let closed = false;
      let loading = false;
      let result = null;
      let mode = "sort";
      let shuffleMode = "artist";
      let shuffleSeed = Date.now() & 65535;
      let currentOrder = tracks.map((_, i) => i);
      let query = "";
      const loadedNeeds = /* @__PURE__ */ new Set();
      const head = element("div", "", "wf-st-head");
      const headLeft = element("div", "", "wf-st-head-left");
      headLeft.append(
        element("h2", "Sort & Smart Shuffle"),
        element("span", snapshot.name, "wf-st-pl-pill")
      );
      const closeX = element("button", "\u2715", "wf-st-close");
      closeX.type = "button";
      head.append(headLeft, closeX);
      const toolbar = element("div", "", "wf-st-toolbar");
      const tabsWrap = element("div", "", "wf-st-tabs");
      const searchInput = element("input", "", "wf-st-search");
      searchInput.type = "search";
      searchInput.placeholder = "Filter preview tracks\u2026";
      toolbar.append(tabsWrap, searchInput);
      const modeBtns = {};
      for (const [id, label] of [["sort", "Sort by Metric"], ["shuffle", "Smart Shuffle"]]) {
        const btn = element("button", label, "wf-st-tab" + (mode === id ? " is-active" : ""));
        btn.type = "button";
        btn.onclick = () => {
          mode = id;
          for (const [k, b] of Object.entries(modeBtns)) b.className = "wf-st-tab" + (k === mode ? " is-active" : "");
          sortControls.hidden = mode !== "sort";
          shuffleControls.hidden = mode !== "shuffle";
          recompute();
        };
        modeBtns[id] = btn;
        tabsWrap.append(btn);
      }
      const split = element("div", "", "wf-st-split");
      const leftPane = element("div", "", "wf-st-pane");
      const sortControls = element("div");
      sortControls.style.cssText = "display:flex;flex-direction:column;gap:10px";
      const metricSelect = element("select", "", "wf-st-select");
      for (const m of WayfinderSort3.SORT_METRICS) {
        const opt = element("option", m.label);
        opt.value = m.id;
        metricSelect.append(opt);
      }
      const dirRow = element("div", "", "wf-st-pills");
      let direction = "desc";
      const dirBtns = {};
      for (const [v, lbl] of [["desc", "High \u2192 Low"], ["asc", "Low \u2192 High"]]) {
        const btn = element("button", lbl, "wf-st-chip-btn" + (direction === v ? " is-on" : ""));
        btn.type = "button";
        btn.onclick = () => {
          direction = v;
          for (const [k, b] of Object.entries(dirBtns)) b.className = "wf-st-chip-btn" + (k === direction ? " is-on" : "");
          recompute();
        };
        dirBtns[v] = btn;
        dirRow.append(btn);
      }
      const loadBtn = element("button", "Load Metric Data", "wf-st-chip-btn");
      loadBtn.type = "button";
      loadBtn.style.display = "none";
      sortControls.append(
        element("div", "Sort Metric", "wf-st-sec-title"),
        metricSelect,
        element("div", "Direction", "wf-st-sec-title"),
        dirRow,
        loadBtn
      );
      const shuffleControls = element("div");
      shuffleControls.hidden = true;
      shuffleControls.style.cssText = "display:flex;flex-direction:column;gap:10px";
      const shufPills = element("div", "", "wf-st-pills");
      const shufBtns = {};
      for (const [id, lbl] of [["artist", "Artist-Spaced Shuffle"], ["vibe_flow", "Vibe & Flow Shuffle"]]) {
        const btn = element("button", lbl, "wf-st-chip-btn" + (shuffleMode === id ? " is-on" : ""));
        btn.type = "button";
        btn.onclick = () => {
          shuffleMode = id;
          for (const [k, b] of Object.entries(shufBtns)) b.className = "wf-st-chip-btn" + (k === shuffleMode ? " is-on" : "");
          recompute();
        };
        shufBtns[id] = btn;
        shufPills.append(btn);
      }
      const rerollBtn = element("button", "Re-shuffle Order", "wf-st-chip-btn");
      rerollBtn.type = "button";
      rerollBtn.onclick = () => {
        shuffleSeed = shuffleSeed + 7919 & 65535;
        recompute();
      };
      shuffleControls.append(
        element("div", "Shuffle Algorithm", "wf-st-sec-title"),
        shufPills,
        rerollBtn
      );
      const nameInput = element("input", "", "wf-st-input");
      nameInput.type = "text";
      nameInput.maxLength = 100;
      const noteText = element("small", "Sorting in place keeps each entry\u2019s date and contributor. Copies start with new dates and attribution.");
      noteText.style.cssText = "color:#9a9a9a;line-height:1.45;font-size:12px";
      leftPane.append(
        sortControls,
        shuffleControls,
        element("div", "Copy Playlist Name", "wf-st-sec-title"),
        nameInput,
        noteText
      );
      const rightPane = element("div", "", "wf-st-pane-table");
      const thead = element("div", "", "wf-st-thead cols-track");
      const hIdx = element("span", "#");
      const hTrk = element("span", "Track");
      const hVal = element("span", "Metric");
      hVal.style.textAlign = "right";
      const hYr = element("span", "Year");
      hYr.style.textAlign = "right";
      const hDur = element("span", "Duration");
      hDur.style.textAlign = "right";
      thead.append(hIdx, hTrk, hVal, hYr, hDur);
      const tableScroll = element("div", "", "wf-st-pane-scroll");
      rightPane.append(thead, tableScroll);
      split.append(leftPane, rightPane);
      const foot = element("div", "", "wf-st-foot");
      const statsPill = element("div", "", "wf-st-stats");
      const actions = element("div", "", "wf-st-actions");
      const closeBtn = element("button", "Close", "wf-st-btn is-ghost");
      closeBtn.type = "button";
      const queueBtn = element("button", "Add to Queue", "wf-st-btn is-ghost");
      queueBtn.type = "button";
      const copyBtn = element("button", "Create Copy", "wf-st-btn is-sec");
      copyBtn.type = "button";
      const applyBtn = element("button", "Sort In Place", "wf-st-btn is-primary");
      applyBtn.type = "button";
      actions.append(closeBtn, queueBtn, copyBtn, applyBtn);
      foot.append(statsPill, actions);
      dialog.append(head, toolbar, split, foot);
      function currentMetricDef() {
        return WayfinderSort3.SORT_METRICS.find((m) => m.id === metricSelect.value) || WayfinderSort3.SORT_METRICS[0];
      }
      async function ensureMetricData() {
        const def = currentMetricDef();
        if (!def.needs || loadedNeeds.has(def.needs) || !enrich) return;
        loading = true;
        metricSelect.disabled = true;
        recompute();
        loadBtn.style.display = "";
        loadBtn.disabled = true;
        applyBtn.disabled = true;
        try {
          await enrich(tracks, WayfinderSort3.needsFor(def.id), (n, total) => {
            if (!closed) loadBtn.textContent = `Loading ${def.label}\u2026 ${n} / ${total}`;
          }, () => closed);
          if (closed) return;
          loadedNeeds.add(def.needs);
          loadBtn.style.display = "none";
        } catch {
          loadBtn.textContent = `Retry ${def.label}`;
          loadBtn.disabled = false;
        } finally {
          metricSelect.disabled = false;
          loading = false;
          if (!closed) recompute();
        }
      }
      loadBtn.onclick = () => ensureMetricData();
      metricSelect.onchange = () => {
        const def = currentMetricDef();
        direction = def.defaultDir;
        for (const [k, b] of Object.entries(dirBtns)) b.className = "wf-st-chip-btn" + (k === direction ? " is-on" : "");
        recompute();
        if (def.needs && !loadedNeeds.has(def.needs)) ensureMetricData();
      };
      searchInput.oninput = () => {
        query = searchInput.value;
        renderRows();
      };
      nameInput.addEventListener("input", () => {
        nameInput.dataset.touched = "1";
        recompute();
      });
      function renderRows() {
        const def = currentMetricDef();
        hVal.textContent = mode === "sort" ? def.label : "BPM \xB7 Key";
        const q = query.trim().toLowerCase();
        tableScroll.replaceChildren();
        let shown = 0;
        for (let pos = 0; pos < currentOrder.length; pos++) {
          const t = tracks[currentOrder[pos]];
          if (q && ![t.title, ...t.artists || [], t.albumName].filter(Boolean).join(" ").toLowerCase().includes(q)) continue;
          shown++;
          const row = element("div", "", "wf-st-row cols-track");
          const idxEl = element("span", String(pos + 1), "wf-st-num");
          idxEl.style.textAlign = "left";
          const trackCell = element("div", "", "wf-st-track");
          const art = trackArt(t, snapshot.playTrack);
          const meta = element("div", "", "wf-st-meta");
          meta.append(
            element("span", t.title || t.uri, "wf-st-title"),
            element("span", [t.artists?.join(", "), t.albumName || t.album].filter(Boolean).join(" \xB7 "), "wf-st-sub")
          );
          trackCell.append(art, meta);
          const valCell = element("span", "", "wf-st-num is-green");
          if (mode === "sort") {
            if (def.id === "albumColor" && t.albumColor?.hex) {
              const sw = element("span", "", "wf-st-swatch");
              sw.style.background = t.albumColor.hex;
              valCell.append(sw);
            }
            valCell.append(document.createTextNode(WayfinderSort3.formatMetricValue(t, def.id, WayfinderCore3)));
          } else {
            valCell.textContent = [t.bpm && Math.round(t.bpm) + " BPM", t.cam && WayfinderCore3.camStr(t.cam)].filter(Boolean).join(" \xB7 ") || "\u2014";
          }
          const yr = element("span", t.year ? String(t.year) : "\u2014", "wf-st-num");
          const dur = element("span", WayfinderSort3.formatDuration(t.durationMs), "wf-st-num");
          row.append(idxEl, trackCell, valCell, yr, dur);
          tableScroll.append(row);
        }
        if (!shown) tableScroll.append(element("div", "No tracks match your filter.", "wf-st-empty"));
      }
      function recompute() {
        const def = currentMetricDef();
        if (!nameInput.dataset.touched) {
          const suffix = mode === "sort" ? `(${def.label})` : shuffleMode === "vibe_flow" ? "(Vibe & Flow)" : "(Smart Shuffle)";
          nameInput.value = `${snapshot.name} ${suffix}`.slice(0, 100);
        }
        let extraLabel = "";
        let extraVal = "";
        if (mode === "sort") {
          const res = WayfinderSort3.sortOrder(tracks, { metric: def.id, direction });
          currentOrder = res.order;
          extraLabel = "MISSING";
          extraVal = String(res.missingCount);
        } else {
          currentOrder = WayfinderSort3.smartShuffle(tracks, { mode: shuffleMode, Core: WayfinderCore3, seed: shuffleSeed });
          let b2b = 0;
          for (let i = 1; i < currentOrder.length; i++) {
            const a = tracks[currentOrder[i - 1]].artists?.[0]?.toLowerCase();
            const b = tracks[currentOrder[i]].artists?.[0]?.toLowerCase();
            if (a && a === b) b2b++;
          }
          extraLabel = "BACK-TO-BACK";
          extraVal = String(b2b);
        }
        statsPill.replaceChildren();
        const sTot = element("span", "TRACKS");
        sTot.append(element("b", String(tracks.length)));
        const sEx = element("span", extraLabel);
        sEx.append(element("b", extraVal, extraVal === "0" ? "is-green" : ""));
        statsPill.append(sTot, sEx);
        applyBtn.textContent = mode === "sort" ? "Sort In Place" : "Shuffle In Place";
        const missingAll = mode === "sort" && Number(extraVal) === tracks.length;
        applyBtn.disabled = missingAll || loading || !tracks.length || !snapshot.canEdit;
        copyBtn.disabled = missingAll || loading || !tracks.length || !nameInput.value.trim();
        queueBtn.disabled = missingAll || loading || !tracks.length;
        renderRows();
      }
      function submit(destination) {
        result = {
          mode,
          metric: metricSelect.value,
          direction,
          shuffleMode,
          destination,
          name: nameInput.value.trim() || snapshot.name,
          order: currentOrder
        };
        dialog.close();
      }
      closeX.onclick = closeBtn.onclick = () => dialog.close();
      queueBtn.onclick = () => !queueBtn.disabled && submit("queue");
      copyBtn.onclick = () => !copyBtn.disabled && submit("copy");
      applyBtn.onclick = () => !applyBtn.disabled && submit("existing");
      if (initial === "shuffle") modeBtns.shuffle.click();
      else {
        metricSelect.value = initial;
        metricSelect.onchange();
      }
      document.body.append(dialog);
      return new Promise((resolve) => {
        dialog.onclose = () => {
          closed = true;
          dialog.remove();
          resolve(result);
        };
        dialog.showModal();
      });
    };
  }

  // src/ui/dedupe-modal.js
  function createDedupeModal(WayfinderDedupe3, WayfinderSort3) {
    return function dedupeModal(snapshot, tracks, enrich) {
      const dialog = element("dialog", "", "wf-studio");
      dialog.setAttribute("aria-label", "Duplicate Tracks Manager");
      let closed = false;
      let loading = false;
      let result = null;
      let mode = "exact";
      let priority = "playcount";
      let query = "";
      let groups = [];
      const uncheckedUids = /* @__PURE__ */ new Set();
      const head = element("div", "", "wf-st-head");
      const headLeft = element("div", "", "wf-st-head-left");
      headLeft.append(
        element("h2", "Duplicate Tracks Manager"),
        element("span", snapshot.name, "wf-st-pl-pill")
      );
      const closeX = element("button", "\u2715", "wf-st-close");
      closeX.type = "button";
      closeX.setAttribute("aria-label", "Close");
      head.append(headLeft, closeX);
      const toolbar = element("div", "", "wf-st-toolbar");
      const tabsWrap = element("div", "", "wf-st-tabs");
      const searchInput = element("input", "", "wf-st-search");
      searchInput.type = "search";
      searchInput.placeholder = "Filter tracks or artists\u2026";
      toolbar.append(tabsWrap, searchInput);
      const subbar = element("div", "", "wf-st-subbar");
      const subText = element("span", "Verified duplicates pre-selected for removal. Remaining tracks keep Date added & Added by.");
      const ctrlWrap = element("div", "", "wf-st-controls");
      const prioSelect = element("select", "", "wf-st-select");
      for (const p of WayfinderDedupe3.DEDUPE_PRIORITIES) {
        const opt = element("option", `Keep: ${p.label}`);
        opt.value = p.id;
        prioSelect.append(opt);
      }
      const statsBtn = element("button", "Load Plays & Popularity", "wf-st-chip-btn");
      statsBtn.type = "button";
      const strategy = element("select", "", "wf-st-select");
      strategy.setAttribute("aria-label", "Duplicate strategy");
      for (const m of WayfinderDedupe3.DEDUPE_MODES) {
        const opt = element("option", m.label);
        opt.value = m.id;
        strategy.append(opt);
      }
      strategy.onchange = () => tabBtns.get(strategy.value).btn.click();
      ctrlWrap.append(strategy, prioSelect, statsBtn);
      subbar.append(subText, ctrlWrap);
      const body = element("div", "", "wf-st-body");
      const foot = element("div", "", "wf-st-foot");
      const statsPill = element("div", "", "wf-st-stats");
      const actions = element("div", "", "wf-st-actions");
      const closeBtn = element("button", "Close", "wf-st-btn is-ghost");
      closeBtn.type = "button";
      const copyBtn = element("button", "Create Clean Copy", "wf-st-btn is-sec");
      copyBtn.type = "button";
      const removeBtn = element("button", "Remove Selected", "wf-st-btn is-danger");
      removeBtn.type = "button";
      const more = element("select", "", "wf-st-select");
      more.setAttribute("aria-label", "Selected tracks");
      for (const [value, label] of [["", "More\u2026"], ["archive", "Archive to playlist"], ["txt", "Export text"], ["json", "Export JSON"]]) {
        const option = element("option", label);
        option.value = value;
        more.append(option);
      }
      more.onchange = () => {
        const format = more.value;
        more.value = "";
        const { selected, kept } = selectedRemovals();
        if (!format || !selected.length) return;
        if (format === "archive") {
          result = { mode, destination: "archive", name: (snapshot.name + " \xB7 Duplicates").slice(0, 100), keep: kept, remove: selected };
          dialog.close();
          return;
        }
        const rows = selected.map(({ title, artists, albumName, uri, isrc, durationMs }) => ({ title, artists, albumName, uri, isrc, durationMs }));
        const text = format === "json" ? JSON.stringify(rows, null, 2) : rows.map((t) => [t.title, t.artists?.join(", "), t.albumName, t.uri].join(" \xB7 ")).join("\n");
        const link = element("a");
        link.href = URL.createObjectURL(new Blob([text], { type: format === "json" ? "application/json" : "text/plain" }));
        link.download = "wayfinder-duplicates." + format;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1e3);
      };
      actions.append(closeBtn, more, copyBtn, removeBtn);
      foot.append(statsPill, actions);
      dialog.append(head, toolbar, subbar, body, foot);
      const tabBtns = /* @__PURE__ */ new Map();
      for (const m of WayfinderDedupe3.DEDUPE_MODES) {
        const btn = element("button", "", "wf-st-tab" + (m.id === mode ? " is-active" : ""));
        btn.type = "button";
        const lbl = element("span", m.label);
        const cnt = element("span", "0", "wf-st-tab-cnt");
        btn.append(lbl, cnt);
        btn.onclick = () => {
          mode = strategy.value = m.id;
          uncheckedUids.clear();
          for (const [id, b] of tabBtns) b.btn.className = "wf-st-tab" + (id === mode ? " is-active" : "");
          analyze();
        };
        tabBtns.set(m.id, { btn, cnt });
        if (["exact", "possible"].includes(m.id)) tabsWrap.append(btn);
      }
      function refreshTabCounts() {
        for (const m of WayfinderDedupe3.DEDUPE_MODES) {
          const res = WayfinderDedupe3.analyze(tracks, { mode: m.id, priority });
          const item = tabBtns.get(m.id);
          if (item) item.cnt.textContent = String(res.remove.length);
        }
      }
      function selectedRemovals() {
        const { remove } = WayfinderDedupe3.applySwaps(tracks, groups);
        const selected = remove.filter((t) => !uncheckedUids.has(t.uid));
        const remSet = new Set(selected.map((t) => t.uid));
        const kept = tracks.filter((t) => !remSet.has(t.uid));
        return { selected, kept };
      }
      function formatDelta(ms, refMs) {
        if (!Number.isFinite(ms) || !Number.isFinite(refMs)) return "";
        const diff = Math.round((ms - refMs) / 1e3);
        if (diff === 0) return "";
        return (diff > 0 ? "+" : "") + diff + "s";
      }
      function render() {
        const { selected, kept } = selectedRemovals();
        const q = query.trim().toLowerCase();
        const visibleGroups = q ? groups.filter((g) => g.entries.some((e) => [e.track.title, ...e.track.artists || [], e.track.albumName].filter(Boolean).join(" ").toLowerCase().includes(q))) : groups;
        const allDupUids = [];
        for (const g of visibleGroups) {
          g.entries.forEach((e, idx) => {
            if (idx !== g.keepIndex && e.track.uid) allDupUids.push(e.track.uid);
          });
        }
        const allChecked = allDupUids.length > 0 && allDupUids.every((uid) => !uncheckedUids.has(uid));
        body.replaceChildren();
        const thead = element("div", "", "wf-st-thead cols-dedupe");
        const selAll = element("input", "", "wf-st-chk");
        selAll.type = "checkbox";
        selAll.checked = allChecked;
        selAll.disabled = !allDupUids.length;
        selAll.onchange = () => {
          for (const uid of allDupUids) {
            if (selAll.checked) uncheckedUids.delete(uid);
            else uncheckedUids.add(uid);
          }
          render();
        };
        const selLabel = element("span", `Select All (${allDupUids.length})`);
        const hMatch = element("span", "Status");
        hMatch.style.textAlign = "right";
        const hPlays = element("span", "Plays", "wf-st-hide-sm");
        hPlays.style.textAlign = "right";
        const hYear = element("span", "Year", "wf-st-hide-sm");
        hYear.style.textAlign = "right";
        const hDur = element("span", "Duration");
        hDur.style.textAlign = "right";
        const hAct = element("span", "");
        thead.append(selAll, selLabel, hMatch, hPlays, hYear, hDur, hAct);
        body.append(thead);
        if (!visibleGroups.length) {
          body.append(element("div", groups.length ? "No duplicate groups match your filter." : `No duplicates found across ${tracks.length} tracks in this mode.`, "wf-st-empty"));
        } else {
          for (const g of visibleGroups) {
            const card = element("div", "", "wf-st-group");
            const keptEntry = g.entries[g.keepIndex] || g.entries[0];
            const keptTrack = keptEntry.track;
            const ordered = [g.keepIndex, ...g.entries.map((_, i) => i).filter((i) => i !== g.keepIndex)];
            for (const idx of ordered) {
              const entry = g.entries[idx];
              const t = entry.track;
              const isKept = idx === g.keepIndex;
              const row = element("div", "", `wf-st-row cols-dedupe ${isKept ? "is-kept" : "is-dup"}`);
              const leftCell = element("div");
              if (!isKept) {
                const chk = element("input", "", "wf-st-chk");
                chk.type = "checkbox";
                chk.checked = !uncheckedUids.has(t.uid);
                chk.onchange = () => {
                  if (chk.checked) uncheckedUids.delete(t.uid);
                  else uncheckedUids.add(t.uid);
                  renderFooterOnly();
                };
                leftCell.append(chk);
              }
              const trackCell = element("div", "", "wf-st-track");
              const art = trackArt(t, snapshot.playTrack);
              const meta = element("div", "", "wf-st-meta");
              meta.append(
                element("span", t.title || t.uri, "wf-st-title"),
                element("span", [t.artists?.join(", "), t.albumName || t.album, t.isrc, t.addedBy, String(t.addedAt ?? "").slice(0, 10)].filter(Boolean).join(" \xB7 "), "wf-st-sub")
              );
              trackCell.append(art, meta);
              const badges = element("div", "", "wf-st-badges");
              badges.append(element("span", isKept ? "Kept" : "Duplicate", `wf-st-badge ${isKept ? "is-kept" : "is-dup"}`));
              const matchTag = isKept ? entry.bucket.toUpperCase() : t.uri === keptTrack.uri ? "Same URI" : t.isrc && t.isrc === keptTrack.isrc ? "Same ISRC" : mode === "possible" ? "Similar title" : entry.bucket.toUpperCase();
              badges.append(element("span", matchTag, `wf-st-badge ${t.uri === keptTrack.uri || isKept ? "is-same" : "is-match"}`));
              const plays = element("span", t.playcount != null ? WayfinderSort3.formatCompact(t.playcount) : t.popularity != null ? `${t.popularity}/100` : "\u2014", "wf-st-num is-green wf-st-hide-sm");
              const yr = element("span", t.year ? String(t.year) : "\u2014", "wf-st-num wf-st-hide-sm");
              const dur = element("span", WayfinderSort3.formatDuration(t.durationMs), "wf-st-num");
              if (!isKept) {
                const delta = formatDelta(t.durationMs, keptTrack.durationMs);
                if (delta) dur.append(element("span", delta, "wf-st-delta"));
              }
              const actCell = element("div");
              actCell.style.display = "flex";
              actCell.style.justifyContent = "flex-end";
              if (!isKept) {
                const swap = element("button", "Keep \u21C4", "wf-st-swap");
                swap.type = "button";
                swap.onclick = () => {
                  if (uncheckedUids.has(t.uid)) uncheckedUids.add(keptTrack.uid);
                  else uncheckedUids.delete(keptTrack.uid);
                  uncheckedUids.delete(t.uid);
                  g.keepIndex = idx;
                  render();
                };
                actCell.append(swap);
              }
              row.append(leftCell, trackCell, badges, plays, yr, dur, actCell);
              card.append(row);
            }
            body.append(card);
          }
        }
        renderFooterOnly(selected, kept);
      }
      function renderFooterOnly(preSel, preKept) {
        const { selected, kept } = preSel && preKept ? { selected: preSel, kept: preKept } : selectedRemovals();
        statsPill.replaceChildren();
        const sTot = element("span", "TOTAL");
        sTot.append(element("b", String(tracks.length)));
        const sRem = element("span", "REMOVE");
        sRem.append(element("b", String(selected.length), "is-red"));
        const sKep = element("span", "KEPT");
        sKep.append(element("b", String(kept.length), "is-green"));
        statsPill.append(sTot, sRem, sKep);
        copyBtn.textContent = `Create Clean Copy (${kept.length})`;
        more.disabled = copyBtn.disabled = loading || !selected.length;
        removeBtn.textContent = `Remove Selected (${selected.length})`;
        removeBtn.disabled = loading || !selected.length || !snapshot.canEdit;
      }
      function analyze() {
        const res = WayfinderDedupe3.analyze(tracks, { mode, priority });
        groups = res.groups;
        subText.textContent = WayfinderDedupe3.DEDUPE_MODES.find((m) => m.id === mode).desc;
        if (mode === "possible") {
          for (const track of tracks) uncheckedUids.add(track.uid);
        }
        refreshTabCounts();
        render();
      }
      statsBtn.onclick = async () => {
        if (!enrich || loading) return;
        loading = statsBtn.disabled = true;
        try {
          await enrich(tracks, { needPlaycount: true, needPopularity: true, needReleaseDate: true }, (n, total) => {
            if (!closed) statsBtn.textContent = `Loading stats\u2026 ${n} / ${total}`;
          }, () => closed);
          if (closed) return;
          statsBtn.textContent = "Plays & Popularity Loaded";
          statsBtn.className = "wf-st-chip-btn is-on";
        } catch {
          statsBtn.textContent = "Stats Unavailable \xB7 Retry";
          statsBtn.disabled = false;
        } finally {
          loading = false;
          if (!closed) render();
        }
      };
      prioSelect.onchange = () => {
        priority = prioSelect.value;
        analyze();
      };
      searchInput.oninput = () => {
        query = searchInput.value;
        render();
      };
      closeX.onclick = closeBtn.onclick = () => dialog.close();
      copyBtn.onclick = () => {
        if (copyBtn.disabled) return;
        const { selected, kept } = selectedRemovals();
        result = { mode, destination: "copy", name: `${snapshot.name} \xB7 Clean`.slice(0, 100), keep: kept, remove: selected, groups };
        dialog.close();
      };
      removeBtn.onclick = () => {
        if (removeBtn.disabled) return;
        const { selected, kept } = selectedRemovals();
        result = { mode, destination: "existing", name: snapshot.name, keep: kept, remove: selected, groups };
        dialog.close();
      };
      analyze();
      document.body.append(dialog);
      return new Promise((resolve) => {
        dialog.onclose = () => {
          closed = true;
          dialog.remove();
          resolve(result);
        };
        dialog.showModal();
      });
    };
  }

  // src/ui/crawler-modal.js
  function crawlerModal(initialSeeds, { defaultName = "", onChange = void 0, search = void 0 } = {}) {
    const dialog = element("dialog", "", "wayfinder-confirm wayfinder-tray");
    dialog.setAttribute("aria-label", "Find Matching Tracks");
    const brand = element("div", "", "wayfinder-brand");
    brand.append(element("i", "", "wayfinder-mark"), element("span", "Wayfinder \xB7 Find Matching Tracks"));
    const input = element("input");
    input.type = "search";
    input.autocomplete = "off";
    input.placeholder = "Search artists, songs or playlists to seed\u2026";
    input.setAttribute("aria-label", input.placeholder);
    const tabs = element("div", "", "wayfinder-tabs");
    const hits = element("div", "", "wayfinder-results");
    const status = element("small", "", "wayfinder-status");
    status.setAttribute("role", "status");
    const selection = element("div", "", "wayfinder-selection");
    const count = element("strong");
    const clearBtn = element("button", "Clear all");
    selection.append(count, clearBtn);
    const seedWrap = element("div", "", "wayfinder-seeds");
    const settings = element("details");
    settings.append(element("summary", "Advanced options (name, rounds, auto-mix)"));
    const actions = element("footer");
    const cancel = element("button", "Close");
    const accept = element("button", "Find matching tracks");
    const typeTag = { track: "Song", artist: "Artist", playlist: "Playlist" };
    let seeds = [...initialSeeds], results = [], category = "all";
    let generation = 0, timer, customName = !!defaultName;
    let selectedMode = "balanced";
    let selectedSize = 50;
    function renderResults() {
      hits.replaceChildren();
      const visible = results.filter((s) => category === "all" || s.type === category);
      for (const seed of visible) {
        const active = seeds.some((s) => s.uri === seed.uri);
        const row = element("button", "", "wayfinder-hit");
        row.setAttribute("aria-pressed", String(active));
        const art = element("span", typeTag[seed.type][0], "wayfinder-cover");
        if (seed.type === "artist") art.style.borderRadius = "50%";
        if (seed.image) {
          const image = element("img");
          image.alt = "";
          image.loading = "lazy";
          image.src = seed.image;
          image.onerror = () => image.remove();
          art.append(image);
        }
        const text = element("span");
        text.append(element("strong", seed.name), element("small", [typeTag[seed.type], seed.detail].filter(Boolean).join(" \xB7 ")));
        row.append(art, text, element("span", active ? "\u2713" : "+", "wayfinder-toggle"));
        row.onclick = () => {
          if (active) seeds = seeds.filter((s) => s.uri !== seed.uri);
          else seeds.push(seed);
          const top = hits.scrollTop;
          renderSeeds(true);
          hits.scrollTop = top;
          input.focus({ preventScroll: true });
          input.select();
        };
        hits.append(row);
      }
      if (results.length) status.textContent = visible.length ? "" : "No matches in this category.";
    }
    for (const [key, title] of Object.entries({ all: "All", artist: "Artists", track: "Songs", playlist: "Playlists" })) {
      const btn = element("button", title);
      btn.setAttribute("aria-pressed", String(key === category));
      btn.onclick = () => {
        category = key;
        for (const child of tabs.children) child.setAttribute("aria-pressed", String(child === btn));
        renderResults();
        hits.scrollTop = 0;
      };
      tabs.append(btn);
    }
    input.oninput = () => {
      dialog.scrollTop = 0;
      clearTimeout(timer);
      const request = ++generation;
      const query = input.value.trim();
      results = [];
      renderResults();
      status.textContent = query ? "Searching Spotify\u2026" : "";
      if (!query) return;
      let retried = false;
      const lookup = async () => {
        if (request !== generation) return;
        try {
          const matches = await search(query);
          if (request !== generation) return;
          results = matches;
          status.textContent = matches.length ? "" : "No matches. Try another name.";
          renderResults();
          hits.scrollTop = 0;
        } catch (error) {
          if (request !== generation) return;
          status.textContent = error.message || "Search unavailable";
        }
      };
      timer = setTimeout(lookup, 450);
    };
    input.onkeydown = (event) => {
      if (event.key === "ArrowDown" && hits.firstChild) {
        event.preventDefault();
        hits.firstChild.focus();
      }
    };
    function renderSeeds(changed = false) {
      if (changed) onChange?.(seeds);
      count.textContent = seeds.length + (seeds.length === 1 ? " seed selected" : " seeds selected");
      clearBtn.disabled = accept.disabled = !seeds.length;
      seedWrap.replaceChildren();
      if (!seeds.length) seedWrap.append(element("small", "Pick one or more artists, songs, or playlists above to start.", "wayfinder-status"));
      for (const seed of seeds) {
        const chip = element("button", "", "wayfinder-chip");
        const name = seed.name || seed.uri.split(":").pop();
        chip.title = [typeTag[seed.type], name, seed.detail].filter(Boolean).join(" \xB7 ");
        chip.setAttribute("aria-label", "Remove " + chip.title);
        chip.append(element("small", typeTag[seed.type]), element("span", name), element("b", "\xD7"));
        chip.onclick = () => {
          seeds = seeds.filter((s) => s.uri !== seed.uri);
          renderSeeds(true);
        };
        seedWrap.append(chip);
      }
      if (!customName) nameInput.value = "Wayfinder \u2014 " + (seeds[0]?.name || "Custom Mix");
      renderResults();
    }
    const presetGrid = element("div", "", "wayfinder-preset-grid");
    const presetDefs = [
      { id: "tight", title: "Tight Mix", desc: "Strict BPM & harmonic match \xB7 seamless flow", rounds: 3 },
      { id: "balanced", title: "Balanced Vibe", desc: "Same scene \xB7 fresh artists \xB7 smart variety", rounds: 3 },
      { id: "deep", title: "Deep Cuts", desc: "Hidden gems \xB7 lower popularity \xB7 deeper dig", rounds: 4 }
    ];
    for (const p of presetDefs) {
      const card = element("button", "", "wayfinder-preset-card");
      card.type = "button";
      card.setAttribute("aria-pressed", String(p.id === selectedMode));
      card.append(element("strong", p.title), element("small", p.desc));
      card.onclick = () => {
        selectedMode = p.id;
        roundsCtl.sel.value = String(p.rounds);
        for (const child of presetGrid.children) child.setAttribute("aria-pressed", String(child === card));
      };
      presetGrid.append(card);
    }
    const sizeRow = element("div", "", "wayfinder-size-row");
    sizeRow.append(element("strong", "Target tracks"));
    const sizePills = element("div", "", "wayfinder-size-pills");
    for (const sz of [30, 50, 75, 100, 150]) {
      const btn = element("button", String(sz));
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(sz === selectedSize));
      btn.onclick = () => {
        selectedSize = sz;
        for (const child of sizePills.children) child.setAttribute("aria-pressed", String(child === btn));
      };
      sizePills.append(btn);
    }
    sizeRow.append(sizePills);
    const nameRow = element("label", "Playlist name");
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.value = defaultName || `Wayfinder \u2014 ${seeds[0]?.name || "Custom Mix"}`;
    nameInput.style.cssText = "background:#1e1e1e;color:#ffffff;font:inherit;border:1px solid rgba(255,255,255,.13);padding:8px 12px;border-radius:9px;width:58%;font-weight:400";
    nameInput.oninput = () => {
      customName = !!nameInput.value.trim();
    };
    nameRow.append(nameInput);
    const makeSelectRow = (labelText, options, value) => {
      const row = element("label", labelText);
      const sel = element("select");
      for (const [val, txt] of options) {
        const opt = element("option", txt);
        opt.value = String(val);
        sel.append(opt);
      }
      sel.value = String(value);
      row.append(sel);
      return { row, sel };
    };
    const roundsCtl = makeSelectRow("Search depth", [[1, "1 round (fast)"], [2, "2 rounds"], [3, "3 rounds (default)"], [4, "4 rounds (deep)"]], 3);
    const checkRow = (labelText, checked) => {
      const row = element("label", labelText);
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = checked;
      box.style.cssText = "width:18px;height:18px;accent-color:var(--wayfinder-accent);cursor:pointer";
      row.append(box);
      return { row, box };
    };
    const incSeedsCtl = checkRow("Include seed tracks", true);
    const autoMixCtl = checkRow("Order result with Wayfinder", true);
    const note = element("p", "Tight requires matching audio features. If fewer tracks match than requested, you'll review the count before anything is created.");
    clearBtn.onclick = () => {
      seeds = [];
      renderSeeds(true);
    };
    cancel.onclick = () => dialog.close();
    accept.onclick = () => {
      if (!accept.disabled) dialog.close("crawl");
    };
    actions.append(cancel, accept);
    settings.append(nameRow, roundsCtl.row, incSeedsCtl.row, autoMixCtl.row, note);
    dialog.append(brand, input, tabs, status, hits, selection, seedWrap, presetGrid, sizeRow, settings, actions);
    renderSeeds();
    document.body.append(dialog);
    return new Promise((resolve) => {
      dialog.onclose = () => {
        ++generation;
        clearTimeout(timer);
        dialog.remove();
        if (dialog.returnValue !== "crawl" || !seeds.length) return resolve(null);
        resolve({
          seeds,
          name: nameInput.value.trim() || `Wayfinder \u2014 ${seeds[0]?.name || "Custom Mix"}`,
          rounds: Number(roundsCtl.sel.value),
          targetSize: selectedSize,
          mode: selectedMode,
          includeSeeds: incSeedsCtl.box.checked,
          autoMix: autoMixCtl.box.checked
        });
      };
      dialog.showModal();
      input.focus({ preventScroll: true });
      dialog.scrollTop = 0;
    });
  }

  // src/ui/crawler-preview-modal.js
  function createCrawlerPreviewModal(WayfinderCore3) {
    return function crawlerPreviewModal(cfg, result, { offerBalanced = false, subtitle = "" } = {}) {
      const tracks = result?.tracks || [];
      const explanations = result?.explanations || {};
      const stats = result?.stats || {};
      const dialog = element("dialog", "", "wayfinder-confirm wayfinder-preview");
      dialog.setAttribute("aria-label", "Review discovered tracks");
      const brand = element("div", "", "wayfinder-brand");
      brand.append(element("i", "", "wayfinder-mark"), element("span", "Wayfinder \xB7 Review Discovered Tracks"));
      const audioPct = Number.isFinite(stats.audioCoverage) ? `${Math.round(stats.audioCoverage * 100)}% audio` : "";
      const metaParts = [
        `${tracks.length} of ${cfg.targetSize ?? tracks.length} tracks`,
        stats.mode ? String(stats.mode) : cfg.mode || "",
        audioPct,
        subtitle
      ].filter(Boolean);
      const summary = element("p", metaParts.join(" \xB7 "), "wayfinder-preview-meta");
      const nameRow = element("label", "Playlist name");
      const nameInput = element("input");
      nameInput.type = "text";
      nameInput.value = cfg.name || "Wayfinder \u2014 Discovery";
      nameRow.append(nameInput);
      const selected = new Set(tracks.map((_, i) => i));
      const list = element("ul", "", "wayfinder-preview-list");
      const createBtn = element("button", "", "wayfinder-preview-create");
      const updateCount = () => {
        createBtn.textContent = `Create playlist (${selected.size})`;
        createBtn.disabled = selected.size === 0;
      };
      tracks.forEach((tr, idx) => {
        const li = element("li", "", "wayfinder-preview-item");
        const cb = element("input");
        cb.type = "checkbox";
        cb.checked = true;
        cb.setAttribute("aria-label", tr.title || tr.uri || `Track ${idx + 1}`);
        cb.onchange = () => {
          if (cb.checked) selected.add(idx);
          else selected.delete(idx);
          updateCount();
        };
        const info = element("div", "", "wayfinder-preview-info");
        info.append(
          element("strong", tr.title || tr.uri || "Unknown track"),
          element("small", (tr.artists || []).join(", ") || "")
        );
        const meta = element("div", "", "wayfinder-preview-badges");
        const why = explanations[tr.uri]?.label || "";
        if (why) meta.append(element("span", why, "wayfinder-why-pill"));
        const cam = tr.cam ? WayfinderCore3?.camStr?.(tr.cam) : "";
        const bpm = Number.isFinite(tr.bpm) ? `${Math.round(tr.bpm)} BPM` : "";
        const tech = [bpm, cam].filter(Boolean).join(" \xB7 ");
        if (tech) meta.append(element("small", tech));
        li.append(cb, info, meta);
        list.append(li);
      });
      const cancelBtn = element("button", "Cancel");
      const footer = element("footer");
      footer.append(cancelBtn);
      let balancedBtn = null;
      if (offerBalanced) {
        balancedBtn = element("button", "Try Balanced");
        footer.append(balancedBtn);
      }
      footer.append(createBtn);
      updateCount();
      dialog.append(brand, summary, nameRow, list, footer);
      document.body.append(dialog);
      return new Promise((resolve) => {
        let outcome = null;
        cancelBtn.onclick = () => {
          outcome = null;
          dialog.close("cancel");
        };
        if (balancedBtn) {
          balancedBtn.onclick = () => {
            outcome = { action: "balanced" };
            dialog.close("balanced");
          };
        }
        createBtn.onclick = () => {
          const pickedTracks = tracks.filter((_, i) => selected.has(i));
          outcome = {
            action: "create",
            name: nameInput.value.trim() || cfg.name || "Wayfinder \u2014 Discovery",
            tracks: pickedTracks
          };
          dialog.close("apply");
        };
        dialog.onclose = () => {
          dialog.remove();
          resolve(outcome);
        };
        dialog.showModal();
      });
    };
  }

  // src/ui/tune-modal.js
  function createTuneModal(WayfinderTransitions3) {
    return function tune(rows, stats, api, uri, onSave) {
      const T = WayfinderTransitions3;
      const box = element("dialog", "", "wayfinder-confirm wayfinder-tune");
      const pair = element("select"), style = element("select"), fields = element("div", "", "wayfinder-grid3");
      const label = (text, control) => {
        const el = element("label", text);
        el.append(control);
        return el;
      };
      const marked = element("input"), selectAll = element("input"), autoPlay = element("input");
      marked.type = selectAll.type = autoPlay.type = "checkbox";
      const tabProp = element("button", "Proposed & edited"), tabAll = element("button", "All pairs");
      const tabs = element("div", "", "wayfinder-tabs");
      tabs.append(tabProp, tabAll);
      const pills = element("div", "", "wayfinder-pills");
      const prevBtn = element("button", "\u2190 Prev"), nextBtn = element("button", "Next \u2192");
      const counter = element("span", ""), badge = element("span", "", "wayfinder-badge");
      const navMid = element("div", "", "wayfinder-nav-mid");
      navMid.append(counter, badge);
      const nav = element("div", "", "wayfinder-nav");
      nav.append(prevBtn, navMid, nextBtn);
      const tlBox = element("div", "", "wayfinder-tl");
      const tlHead = element("div", "", "wayfinder-tl-head");
      const tlDur = element("span", "", "wayfinder-tl-dur"), tlClash = element("span", "", "wayfinder-tl-clash");
      tlHead.append(tlDur, tlClash);
      const tlLanes = element("div", "", "wayfinder-tl-lanes");
      const tlBand = element("div", "", "wayfinder-tl-band");
      const tlLaneA = element("div", "", "wayfinder-tl-lane"), tlLaneB = element("div", "", "wayfinder-tl-lane");
      const tlNameA = element("span", "", "wayfinder-tl-name"), tlTrackA = element("div", "", "wayfinder-tl-track"), tlFillA = element("div", "", "wayfinder-tl-fill is-a"), tlTimeA = element("span", "", "wayfinder-tl-time");
      tlTrackA.append(tlFillA);
      tlLaneA.append(tlNameA, tlTrackA, tlTimeA);
      const tlNameB = element("span", "", "wayfinder-tl-name"), tlTrackB = element("div", "", "wayfinder-tl-track"), tlFillB = element("div", "", "wayfinder-tl-fill is-b"), tlTimeB = element("span", "", "wayfinder-tl-time");
      tlTrackB.append(tlFillB);
      tlLaneB.append(tlNameB, tlTrackB, tlTimeB);
      tlLanes.append(tlBand, tlLaneA, tlLaneB);
      const tlNudge = element("div", "", "wayfinder-tl-nudge");
      const tlNudgeLabel = element("span", "Quick nudge");
      const tlNudgeBtns = element("div", "", "wayfinder-tl-nudge-btns");
      const shiftAMinus = element("button", "A \u22121"), shiftAPlus = element("button", "A +1");
      const shiftBMinus = element("button", "B \u22121"), shiftBPlus = element("button", "B +1");
      const nudgeMinus = element("button", "\u2212 Shorten"), nudgePlus = element("button", "+ Extend");
      for (const b of [shiftAMinus, shiftAPlus, shiftBMinus, shiftBPlus, nudgeMinus, nudgePlus]) b.type = "button";
      tlNudgeBtns.append(shiftAMinus, shiftAPlus, shiftBMinus, shiftBPlus, nudgeMinus, nudgePlus);
      tlNudge.append(tlNudgeLabel, tlNudgeBtns);
      const presetStrip = element("div", "", "wayfinder-presets");
      const recBar = element("div", "", "wayfinder-rec-bar");
      recBar.style.display = "none";
      tlBox.append(tlHead, tlLanes, tlNudge, presetStrip, recBar);
      const abWrap = element("div", "", "wayfinder-ab");
      const abAuto = element("div", "", "wayfinder-ab-col"), abEdit = element("div", "", "wayfinder-ab-col");
      abWrap.append(abAuto, abEdit);
      const notice = element("p"), jumpWarn = element("button", "Jump to conflict");
      jumpWarn.style.display = "none";
      const warnRow = element("div", "", "wayfinder-warn-row");
      warnRow.append(notice, jumpWarn);
      const title = element("strong"), status = element("small", "", "wayfinder-status");
      const preview = element("button", "\u25B6 Hear Edit", "wayfinder-btn-accent"), original = element("button", "\u25B6 Hear Auto"), stop = element("button", "\u25A0 Stop");
      const reset = element("button", "Reset"), saveOne = element("button", "Save this", "wayfinder-btn-save1");
      const footer = element("footer"), cancel = element("button", "Close"), save = element("button", "Save");
      const input = () => {
        const el = element("input");
        el.type = "number";
        el.step = "0.001";
        return el;
      };
      const startA = input(), startB = input(), duration = input();
      fields.append(label("Exit A (s)", startA), label("Enter B (s)", startB), label("Overlap (s)", duration));
      const fineDetails = element("details", "", "wayfinder-fine");
      fineDetails.append(element("summary", "Fine-tune timing (seconds) & pair list"), label("Track pair", pair), fields);
      const actions = element("div", "", "wayfinder-listen");
      actions.append(preview, original, stop, reset, saveOne);
      footer.append(cancel, save);
      const selectAllLabel = label("Select all proposed", selectAll);
      box.append(
        element("div", "WAYFINDER  /  TUNE TRANSITIONS", "wayfinder-brand"),
        element("h2", "Tune transitions by ear"),
        element("small", `${rows.length} Auto \xB7 ${stats.custom} custom kept \xB7 ${stats.unavailable} unavailable \xB7 ${stats.missing} without synced lyrics`, "wayfinder-status"),
        tabs,
        pills,
        nav,
        title,
        tlBox,
        abWrap,
        actions,
        status,
        warnRow,
        label("Spotify style", style),
        fineDetails,
        label("Auto-play edit when stepping", autoPlay),
        label("Include in Save All", marked),
        selectAllLabel,
        element("small", "Click A/B cards or press Tab to switch \xB7 Space Edit \xB7 A Auto \xB7 \u2190/\u2192 Step \xB7 [ / ] Nudge \xB7 S Save", "wayfinder-status"),
        footer
      );
      let filterMode = rows.some((r) => r.suggested || r.selected) ? "proposed" : "all";
      let visibleIdx = [];
      let curRowIdx = Math.max(0, rows.findIndex((r) => r.suggested || r.selected));
      let row = rows[curRowIdx], bases = [], active = false, playingMode = null, pending = false, saving = false, closed = false;
      const isEdited = (r) => !!r.suggested || r.transition !== r.base;
      const isCustomTweak = (r) => r.transition !== r.base && (!r.suggested || r.transition !== r.suggested);
      const editableRows = () => rows.filter((r) => !r.saved && r.transition && isEdited(r));
      const fmtTime = (ms) => {
        if (!Number.isFinite(ms)) return "--";
        const s = Math.max(0, ms) / 1e3;
        const m = Math.floor(s / 60);
        return `${m}:${(s % 60).toFixed(1).padStart(4, "0")}`;
      };
      const styleNameOf = (t) => stats.styles.find((s) => s.id === t?.preset?.id)?.name ?? (t?.preset?.id != null ? `Preset ${t.preset.id}` : "Auto");
      const describeSide = (t, linesA, linesB) => {
        if (!t?.overlap) return { main: "Invalid timing", sub: "Exceeds track or Spotify limits" };
        const o = t.overlap;
        const bars = o.isBeatmatched && o.durationBars > 0 ? `${o.durationBars} bars \xB7 ` : "Free \xB7 ";
        const clash = T.clashMs(o, linesA, linesB);
        const clashTxt = clash == null ? "no lyrics" : `${(clash / 1e3).toFixed(1)}s clash`;
        return {
          main: `${styleNameOf(t)} \xB7 ${bars}${(o.durationMs / 1e3).toFixed(1)}s`,
          sub: `${fmtTime(o.startAMs)} \u2192 ${fmtTime(o.startBMs)} \xB7 ${clashTxt}`
        };
      };
      function updateTimeline() {
        const t = row.transition || row.base;
        const o = t?.overlap;
        tlNameA.textContent = "A: " + (row.a.name || "Track A");
        tlNameB.textContent = "B: " + (row.b.name || "Track B");
        if (!o) {
          tlDur.textContent = "Timing outside Spotify limits";
          tlClash.textContent = "Invalid";
          tlClash.className = "wayfinder-tl-clash is-warn";
          tlBand.style.display = "none";
          return;
        }
        tlBand.style.display = "";
        const barsTxt = o.isBeatmatched && o.durationBars > 0 ? `${o.durationBars} bars \xB7 ` : "Free \xB7 ";
        tlDur.textContent = `${styleNameOf(t)} \xB7 ${barsTxt}${(o.durationMs / 1e3).toFixed(1)}s overlap`;
        const clash = T.clashMs(o, row.linesA, row.linesB);
        if (clash == null) {
          tlClash.textContent = "No synced lyrics";
          tlClash.className = "wayfinder-tl-clash is-muted";
        } else if (clash >= 350) {
          tlClash.textContent = `${(clash / 1e3).toFixed(1)}s vocal clash \u26A0`;
          tlClash.className = "wayfinder-tl-clash is-warn";
        } else {
          tlClash.textContent = `${(clash / 1e3).toFixed(1)}s vocal clash \u2713`;
          tlClash.className = "wayfinder-tl-clash";
        }
        const winMs = Math.max(o.durationMs * 2.4, 24e3);
        const ovPct = Math.max(14, Math.min(58, o.durationMs / winMs * 100));
        const leftPct = (100 - ovPct) / 2;
        tlFillA.style.left = "0%";
        tlFillA.style.width = leftPct + ovPct + "%";
        tlFillB.style.left = leftPct + "%";
        tlFillB.style.width = 100 - leftPct + "%";
        tlBand.style.left = `calc(94px + (100% - 152px) * ${(leftPct / 100).toFixed(3)})`;
        tlBand.style.width = `calc((100% - 152px) * ${(ovPct / 100).toFixed(3)})`;
        tlTimeA.textContent = fmtTime(o.startAMs);
        tlTimeB.textContent = fmtTime(o.startBMs);
        const stepLabel = o.isBeatmatched && o.durationBars > 0 ? "\xB11 bar" : "\xB10.5s";
        tlNudgeLabel.textContent = `Overlap nudge (${stepLabel})`;
        nudgeMinus.textContent = o.isBeatmatched && o.durationBars > 0 ? "\u22121 bar" : "\u22120.5s";
        nudgePlus.textContent = o.isBeatmatched && o.durationBars > 0 ? "+1 bar" : "+0.5s";
      }
      function stepMs() {
        const base = bases[+style.value];
        if (base?.overlap?.isBeatmatched && base.overlap.durationBars > 0) {
          return base.overlap.durationMs / base.overlap.durationBars;
        }
        return 500;
      }
      function nudgeOverlap(dir) {
        if (row.saved || saving) return;
        const cur = row.transition?.overlap || bases[+style.value]?.overlap;
        if (!cur) return;
        const nextDur = Math.max(1e3, Math.round(cur.durationMs + dir * stepMs()));
        duration.value = (nextDur / 1e3).toFixed(3);
        edit(false);
      }
      function shiftBoundary(side, dir) {
        if (row.saved || saving) return;
        const cur = row.transition?.overlap || bases[+style.value]?.overlap;
        if (!cur) return;
        const delta = dir * stepMs() * (side === "b" ? cur.speedB || 1 : 1);
        if (side === "a") startA.value = (Math.max(0, Math.round(cur.startAMs + delta)) / 1e3).toFixed(3);
        else startB.value = (Math.max(0, Math.round(cur.startBMs + delta)) / 1e3).toFixed(3);
        edit(false);
      }
      function applyPresetTransition(t) {
        if (!t || row.saved || saving) return;
        let sIdx = bases.findIndex((c) => c.preset?.id === t.preset?.id && c.overlap.isBeatmatched === t.overlap.isBeatmatched);
        if (sIdx < 0) sIdx = bases.findIndex((c) => c.preset?.id === t.preset?.id);
        if (sIdx >= 0) style.value = String(sIdx);
        startA.value = (t.overlap.startAMs / 1e3).toFixed(3);
        startB.value = (t.overlap.startBMs / 1e3).toFixed(3);
        duration.value = (t.overlap.durationMs / 1e3).toFixed(3);
        row.transition = t;
        row.selected = true;
        status.textContent = t.overlap.isBeatmatched ? "Preset applied \xB7 check beat alignment by ear." : "Preset applied \xB7 free timing";
        refresh();
      }
      function updatePresetsAndRec() {
        const busyNow = pending || saving || !!row.saved;
        const list = T.presetsFor?.(row, stats) || [];
        presetStrip.replaceChildren();
        presetStrip.style.display = list.length ? "" : "none";
        for (const p of list) {
          const btn = element("button", p.label);
          btn.type = "button";
          btn.disabled = busyNow;
          btn.onclick = () => applyPresetTransition(p.transition);
          presetStrip.append(btn);
        }
        const cur = row.transition || row.base;
        const rec = cur?.overlap ? T.recommendStyle?.(row.a, row.b, cur.overlap, T.clashMs(cur.overlap, row.linesA, row.linesB), stats.styles) || row.recommendedStyle : null;
        recBar.replaceChildren();
        if (rec && cur && cur.preset?.id !== rec.id && !row.saved) {
          recBar.style.display = "";
          const txt = element("span", `Suggested: ${rec.name} \u2014 ${rec.reason}`);
          const applyBtn = element("button", `Use ${rec.name}`);
          applyBtn.type = "button";
          applyBtn.disabled = busyNow;
          applyBtn.onclick = () => {
            const sIdx = bases.findIndex((c) => c.preset?.id === rec.id);
            if (sIdx >= 0) {
              style.value = String(sIdx);
              edit(false);
            }
          };
          recBar.append(txt, applyBtn);
        } else {
          recBar.style.display = "none";
        }
      }
      function rebuildVisible() {
        const propList = rows.map((r, i) => i).filter((i) => isEdited(rows[i]) || rows[i].selected || rows[i].saved);
        tabProp.textContent = `Proposed & edited (${propList.length})`;
        tabAll.textContent = `All pairs (${rows.length})`;
        tabProp.className = filterMode === "proposed" ? "wayfinder-tab-on" : "";
        tabAll.className = filterMode === "all" ? "wayfinder-tab-on" : "";
        visibleIdx = filterMode === "proposed" && propList.length ? propList : rows.map((_, i) => i);
        if (!visibleIdx.includes(curRowIdx)) curRowIdx = visibleIdx[0] ?? 0;
        pair.replaceChildren();
        pills.replaceChildren();
        const showPills = visibleIdx.length <= 60;
        pills.style.display = showPills ? "" : "none";
        for (const idx of visibleIdx) {
          const r = rows[idx];
          const tag = r.saved ? "\u2714 " : r.selected ? "\u2713 " : r.suggested ? "\u2605 " : "";
          const opt = element("option", `${tag}#${r.index + 1} \xB7 ${r.a.name} \u2192 ${r.b.name}`);
          opt.value = String(idx);
          pair.append(opt);
          if (showPills) {
            const p = element("button", "", "wayfinder-pill");
            p.type = "button";
            p.dataset.idx = String(idx);
            p.title = `#${r.index + 1} \xB7 ${r.a.name} \u2192 ${r.b.name}`;
            p.append(element("span", "", "wayfinder-dot"), element("span", `#${r.index + 1}${r.saved ? " \u2713" : ""}`));
            p.onclick = () => jumpTo(idx, autoPlay.checked);
            pills.append(p);
          }
        }
        pair.value = String(curRowIdx);
      }
      function refresh() {
        const busy = pending || saving;
        const selected = rows.filter((r) => r.selected && !r.saved);
        const validSelected = selected.filter((r) => !!r.transition);
        const collision = T.collision(validSelected);
        const editable = editableRows();
        const pos = visibleIdx.indexOf(curRowIdx);
        counter.textContent = visibleIdx.length ? `${pos + 1} / ${visibleIdx.length}` : "0 / 0";
        prevBtn.disabled = busy || pos <= 0;
        nextBtn.disabled = busy || pos < 0 || pos >= visibleIdx.length - 1;
        const editedNow = isEdited(row);
        const customNow = isCustomTweak(row);
        if (row.saved) {
          badge.textContent = "Saved \u2713";
          badge.className = "wayfinder-badge is-saved";
        } else if (customNow) {
          badge.textContent = "Custom edit";
          badge.className = "wayfinder-badge is-edit";
        } else if (row.suggested) {
          badge.textContent = "Proposed edit";
          badge.className = "wayfinder-badge is-prop";
        } else {
          badge.textContent = "Auto (unchanged)";
          badge.className = "wayfinder-badge";
        }
        updateTimeline();
        const autoInfo = describeSide(row.current, row.linesA, row.linesB);
        const editInfo = describeSide(row.transition, row.linesA, row.linesB);
        abAuto.className = "wayfinder-ab-col" + (playingMode === "auto" ? " is-playing-auto" : "");
        abAuto.replaceChildren();
        const aTop = element("div", "", "wayfinder-ab-top");
        aTop.append(element("span", "A \xB7 Original (Auto)"));
        if (playingMode === "auto") aTop.append(element("span", "\u25CF PLAYING", "wayfinder-live is-auto"));
        abAuto.append(aTop, element("div", autoInfo.main, "wayfinder-ab-main"), element("div", autoInfo.sub, "wayfinder-ab-sub"));
        const editKind = row.saved ? "B \xB7 Saved Edit" : customNow ? "B \xB7 Custom Edit" : row.suggested ? "B \xB7 Proposed Edit" : "B \xB7 Same as Auto";
        abEdit.className = "wayfinder-ab-col" + (customNow ? " is-custom-card" : editedNow ? " is-edit-card" : "") + (playingMode === "edit" ? " is-playing-edit" : "");
        abEdit.replaceChildren();
        const eTop = element("div", "", "wayfinder-ab-top");
        eTop.append(element("span", editKind));
        if (playingMode === "edit") eTop.append(element("span", "\u25CF PLAYING", "wayfinder-live"));
        abEdit.append(eTop, element("div", editInfo.main, "wayfinder-ab-main"), element("div", editInfo.sub, "wayfinder-ab-sub"));
        preview.textContent = playingMode === "edit" ? "\u25A0 Playing Edit" : "\u25B6 Hear Edit";
        preview.className = playingMode === "edit" ? "is-playing-edit" : "wayfinder-btn-accent";
        original.textContent = playingMode === "auto" ? "\u25A0 Playing Auto" : "\u25B6 Hear Auto";
        original.className = playingMode === "auto" ? "is-playing-auto" : "";
        stop.disabled = !active || saving;
        save.textContent = selected.length === 1 ? "Save 1 edit" : `Save all (${selected.length})`;
        save.disabled = !selected.length || selected.length !== validSelected.length || busy || !!collision;
        saveOne.textContent = row.saved ? "Saved \u2713" : "Save this";
        saveOne.disabled = !onSave || !!row.saved || !row.transition || busy;
        marked.checked = !!row.selected && !row.saved;
        marked.disabled = !row.transition || !!row.saved || busy;
        preview.disabled = !row.transition || busy;
        original.disabled = busy;
        reset.disabled = !!row.saved || busy;
        shiftAMinus.disabled = shiftAPlus.disabled = shiftBMinus.disabled = shiftBPlus.disabled = nudgeMinus.disabled = nudgePlus.disabled = !!row.saved || busy;
        startA.disabled = startB.disabled = duration.disabled = style.disabled = !!row.saved || saving;
        updatePresetsAndRec();
        selectAllLabel.firstChild.textContent = `Select all proposed (${editable.length})`;
        selectAll.disabled = !editable.length || busy;
        selectAll.checked = editable.length > 0 && editable.every((r) => r.selected);
        for (const opt of pair.options) {
          const r = rows[+opt.value];
          const tag = r.saved ? "\u2714 " : r.selected ? "\u2713 " : r.suggested ? "\u2605 " : "";
          opt.textContent = `${tag}#${r.index + 1} \xB7 ${r.a.name} \u2192 ${r.b.name}`;
        }
        for (const p of pills.children) {
          const idx = +p.dataset.idx, r = rows[idx];
          p.className = "wayfinder-pill" + (idx === curRowIdx ? " is-cur" : "") + (r.saved ? " is-saved" : isCustomTweak(r) ? " is-edit" : r.suggested ? " is-prop" : "");
          if (p.lastChild) p.lastChild.textContent = `#${r.index + 1}${r.saved ? " \u2713" : idx === curRowIdx && playingMode ? playingMode === "edit" ? " \u266AB" : " \u266AA" : ""}`;
        }
        const conflict = (o) => T.clashMs(o, row.linesA, row.linesB);
        const before = conflict(row.current.overlap);
        if (collision) {
          notice.textContent = `Edits #${collision.index + 1} and #${collision.index + 2} overlap. Shorten one or uncheck one.`;
          jumpWarn.style.display = "";
          jumpWarn.onclick = () => {
            const targetIdx = rows.indexOf(collision);
            if (targetIdx >= 0) jumpTo(targetIdx);
          };
        } else {
          jumpWarn.style.display = "none";
          notice.textContent = !row.transition ? "Timing exceeds track or Spotify limits." : row.saved ? "Saved to Spotify Mix. Revert in Spotify Mix with Auto if needed." : before == null ? "No synchronized lyrics for this pair. Compare A vs B by ear." : `Vocal overlap \xB7 ${(before / 1e3).toFixed(1)}s (Auto) \u2192 ${(conflict(row.transition.overlap) / 1e3).toFixed(1)}s (Edit)`;
        }
      }
      function render(autoListen = false) {
        rebuildVisible();
        row = rows[curRowIdx];
        const tagOf = (tr) => {
          const parts = [];
          if (Number.isFinite(tr?.bpm) && tr.bpm > 0) parts.push(`${Math.round(tr.bpm)} BPM`);
          const k = T.camStr?.(tr?.cam);
          if (k) parts.push(k);
          return parts.length ? ` (${parts.join(" \xB7 ")})` : "";
        };
        title.textContent = `#${row.index + 1} \xB7 ${row.a.name}${tagOf(row.a)} \u2192 ${row.b.name}${tagOf(row.b)}`;
        bases = [row.base, ...row.choices.filter((c) => T.recipe(c, row.a, row.b, c.overlap))];
        for (const { id, name } of stats.styles) {
          if (!bases.some((c) => c.preset.id === id))
            bases.push({ ...row.base, preset: { id, type: row.base.preset.type }, styleName: name });
        }
        style.replaceChildren();
        bases.forEach((base, i) => {
          const name = stats.styles.find((s) => s.id === base.preset.id)?.name ?? base.preset.id;
          const option = element("option", base.styleName || `${i === 0 ? "Auto" : base.overlap.isBeatmatched ? "Beatmatched" : "Alternative"} \xB7 ${name}`);
          option.value = String(i);
          style.append(option);
        });
        const t = row.transition || row.base;
        let sIdx = bases.findIndex((c) => c.preset?.id === t.preset?.id && c.overlap.isBeatmatched === t.overlap.isBeatmatched);
        if (sIdx < 0) sIdx = bases.findIndex((c) => c.preset?.id === t.preset?.id);
        style.value = String(Math.max(0, sIdx));
        startA.value = t.overlap.startAMs / 1e3;
        startB.value = t.overlap.startBMs / 1e3;
        duration.value = t.overlap.durationMs / 1e3;
        status.textContent = "";
        refresh();
        if (autoListen && row.transition && !saving) listen(row.transition, "edit");
      }
      function edit(fromStyle = false) {
        const base = bases[+style.value];
        if (fromStyle && !base.styleName) {
          startA.value = base.overlap.startAMs / 1e3;
          startB.value = base.overlap.startBMs / 1e3;
          duration.value = base.overlap.durationMs / 1e3;
        }
        const o = {
          ...base.overlap,
          startAMs: Math.round(startA.valueAsNumber * 1e3),
          startBMs: Math.round(startB.valueAsNumber * 1e3),
          durationMs: Math.round(duration.valueAsNumber * 1e3)
        };
        if (o.isBeatmatched) {
          const bars = o.durationMs * base.overlap.durationBars / base.overlap.durationMs;
          if (Math.abs(bars - Math.round(bars)) < 1e-3) o.durationBars = Math.round(bars);
          else {
            o.isBeatmatched = false;
            o.speedB = 1;
            o.durationBars = 0;
          }
        }
        row.transition = stats.max > 0 && o.durationMs > stats.max ? null : T.recipe(base, row.a, row.b, o);
        if (!row.saved) row.selected = !!row.transition;
        status.textContent = o.isBeatmatched ? "Check beat alignment by ear." : "Free timing \xB7 beatmatching off";
        refresh();
      }
      startA.oninput = startB.oninput = duration.oninput = () => edit(false);
      style.onchange = () => edit(true);
      shiftAMinus.onclick = () => shiftBoundary("a", -1);
      shiftAPlus.onclick = () => shiftBoundary("a", 1);
      shiftBMinus.onclick = () => shiftBoundary("b", -1);
      shiftBPlus.onclick = () => shiftBoundary("b", 1);
      nudgeMinus.onclick = () => nudgeOverlap(-1);
      nudgePlus.onclick = () => nudgeOverlap(1);
      reset.onclick = () => {
        if (row.saved) return;
        row.transition = row.suggested || row.base;
        row.selected = !!row.suggested;
        render(false);
      };
      marked.onchange = () => {
        row.selected = marked.checked;
        refresh();
      };
      selectAll.onchange = () => {
        for (const r of editableRows()) r.selected = selectAll.checked;
        refresh();
      };
      async function halt() {
        playingMode = null;
        if (active) {
          active = false;
          try {
            await api.stopTransitionPreview();
          } catch {
          }
        }
        if (!closed) refresh();
      }
      async function listen(t, mode = "edit") {
        if (!t || saving) return;
        if (active && playingMode === mode) {
          await halt();
          return;
        }
        pending = true;
        refresh();
        const { a, b } = row;
        try {
          if (active) {
            active = false;
            try {
              await api.stopTransitionPreview();
            } catch {
            }
          }
          if (closed) return;
          active = true;
          playingMode = mode;
          status.textContent = mode === "edit" ? `Listening to B (EDIT) for #${row.index + 1}\u2026` : `Listening to A (AUTO) for #${row.index + 1}\u2026`;
          await api.playTransitionPreview(t, uri, a.uri, b.uri);
          if (closed) await halt();
        } catch {
          active = false;
          playingMode = null;
          status.textContent = "Preview unavailable. Check local playback in Spotify.";
        } finally {
          pending = false;
          if (!closed) refresh();
        }
      }
      function jumpTo(targetRowIdx, autoListen = false) {
        halt();
        curRowIdx = targetRowIdx;
        if (!visibleIdx.includes(curRowIdx)) filterMode = "all";
        render(autoListen);
      }
      function step(delta) {
        const pos = visibleIdx.indexOf(curRowIdx);
        const nextPos = pos + delta;
        if (nextPos < 0 || nextPos >= visibleIdx.length) return;
        jumpTo(visibleIdx[nextPos], autoPlay.checked);
      }
      prevBtn.onclick = () => step(-1);
      nextBtn.onclick = () => step(1);
      tabProp.onclick = () => {
        if (filterMode !== "proposed") {
          halt();
          filterMode = "proposed";
          render(false);
        }
      };
      tabAll.onclick = () => {
        if (filterMode !== "all") {
          halt();
          filterMode = "all";
          render(false);
        }
      };
      original.onclick = () => listen(row.current, "auto");
      preview.onclick = () => listen(row.transition, "edit");
      abAuto.onclick = () => listen(row.current, "auto");
      abEdit.onclick = () => listen(row.transition, "edit");
      stop.onclick = () => halt();
      pair.onchange = () => {
        halt();
        curRowIdx = +pair.value;
        render(autoPlay.checked);
      };
      saveOne.onclick = async () => {
        if (saveOne.disabled || !onSave) return;
        saving = true;
        status.textContent = `Saving #${row.index + 1} to Spotify Mix\u2026`;
        refresh();
        try {
          await halt();
          await onSave([row]);
          row.saved = true;
          row.selected = false;
          status.textContent = `Saved #${row.index + 1} to Spotify Mix.`;
        } catch (e) {
          status.textContent = e?.message || "Could not save this transition.";
        } finally {
          saving = false;
          refresh();
        }
      };
      const onKeyDown = (e) => {
        if (closed || saving) return;
        const tag = document.activeElement?.tagName;
        if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          step(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          step(1);
        } else if (e.key === "Tab") {
          e.preventDefault();
          if (playingMode === "edit") listen(row.current, "auto");
          else listen(row.transition, "edit");
        } else if (e.key === " ") {
          e.preventDefault();
          listen(row.transition, "edit");
        } else if (e.key === "a" || e.key === "A") {
          e.preventDefault();
          listen(row.current, "auto");
        } else if (e.key === "[") {
          e.preventDefault();
          nudgeOverlap(-1);
        } else if (e.key === "]") {
          e.preventDefault();
          nudgeOverlap(1);
        } else if ((e.key === "s" || e.key === "S") && !e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          saveOne.onclick();
        }
      };
      box.addEventListener?.("keydown", onKeyDown);
      cancel.onclick = () => box.close();
      save.onclick = () => {
        if (!save.disabled) box.close("save");
      };
      render(false);
      document.body.append(box);
      return new Promise((resolve) => {
        box.onclose = async () => {
          closed = true;
          box.removeEventListener?.("keydown", onKeyDown);
          await halt();
          box.remove();
          resolve(box.returnValue === "save" ? rows.filter((r) => r.selected && !r.saved && r.transition) : []);
        };
        box.showModal();
      });
    };
  }

  // src/ui/index.js
  function createUI({
    Core = import_core.default,
    Filter = import_filter.default,
    Transitions = import_transitions.default,
    Sort = import_sort.default,
    Dedupe = import_dedupe.default
  } = {}) {
    injectStyles(document);
    const hud = createHud(Sort.SORT_METRICS);
    const customFilterModal = createCustomFilterModal(Core, Filter, Sort);
    return {
      reviewRemoval,
      confirm: createConfirmModal(Core),
      genreFilterModal: createGenreFilterModal(Core, Filter, Sort),
      vibeFilterModal: createVibeFilterModal(Core, Filter, Sort),
      customFilterModal,
      sortModal: createSortModal(Core, Sort),
      dedupeModal: createDedupeModal(Dedupe, Sort),
      crawlerModal,
      crawlerPreviewModal: createCrawlerPreviewModal(Core),
      tune: createTuneModal(Transitions),
      ...hud
    };
  }

  // src/playlist.js
  function createPlaylistManager(WayfinderUI2) {
    const audioOptions = { trackExtensions: [28, 218, 219, 222] };
    const fallbackAudioOptions = { trackExtensions: [222] };
    const RECOVERY_KEY = "wayfinder-recovery-v1";
    const UNDO_KEY = "wayfinder-undo-v1";
    const RECOVERY_TTL_MS = 24 * 60 * 60 * 1e3;
    const MAX_INTERRUPTED = 5;
    const busy = /* @__PURE__ */ new Set();
    const id = (uri) => uri.split(":").pop();
    let undo;
    const interrupted = /* @__PURE__ */ new Map();
    async function exclusive(uri, operation) {
      const key = id(uri);
      if (busy.has(key)) throw Error("playlist already in use");
      busy.add(key);
      try {
        return await operation();
      } finally {
        busy.delete(key);
        WayfinderUI2.clear(uri);
      }
    }
    async function run(uri, operation) {
      try {
        return await exclusive(uri, operation);
      } catch (e) {
        console.error("[Wayfinder]", e);
        Spicetify.showNotification(`Wayfinder: ${e.message}`, true);
      }
    }
    async function read(uri, audio = false, { allowReadOnly = false } = {}) {
      const api = Spicetify.Platform.PlaylistAPI;
      let res;
      try {
        res = await api.getPlaylist(uri, {}, {
          offset: 0,
          limit: 1e4,
          filter: "",
          ...audio && audioOptions
        });
      } catch (e) {
        if (!audio) throw e;
        res = await api.getPlaylist(uri, {}, {
          offset: 0,
          limit: 1e4,
          filter: "",
          ...fallbackAudioOptions
        });
      }
      const { metadata, contents } = res;
      if (!allowReadOnly && metadata.canEditItems !== true) throw Error("playlist edit permission required");
      const items = contents.items;
      if (!metadata.uri || id(metadata.uri) !== id(uri) || metadata.isLoaded !== true || !Array.isArray(items) || items.length !== contents.totalLength || items.length !== metadata.totalLength || contents.offset !== 0 || api.getCapabilities?.().hasUidsGeneratedFromIndicies || items.some((e) => !e?.uri || typeof e.uid !== "string" || !e.uid.trim()) || new Set(items.map((e) => e.uid)).size !== items.length) {
        throw Error("cannot verify all playlist entries");
      }
      const isMix = metadata.formatListData?.attributes?.mix === "true";
      return {
        name: metadata.name,
        canEdit: metadata.canEditItems === true,
        isMix,
        customMix: metadata.isOwnedBySelf === true && isMix && metadata.formatListData.attributes["mix-type"] !== "only-auto",
        isCollaborative: metadata.isCollaborative === true || metadata.isOwnedBySelf === false,
        items: items.map((item) => ({ ...item }))
      };
    }
    const entries = (items) => items.map(({ uid, uri }) => ({ uid, uri }));
    const same = (a, b) => a.length === b.length && a.every((e, i) => e.uid === b[i].uid && e.uri === b[i].uri);
    const sameEntrySet = (a, b) => {
      if (a.length !== b.length) return false;
      const byUid = new Map(a.map((e) => [e.uid, e.uri]));
      return b.every((e) => byUid.get(e.uid) === e.uri && byUid.delete(e.uid));
    };
    function validOrder(list) {
      if (!Array.isArray(list) || !list.length) return false;
      const seen = /* @__PURE__ */ new Set();
      for (const e of list) {
        if (!e || typeof e.uid !== "string" || !e.uid.trim() || typeof e.uri !== "string" || !e.uri.trim() || seen.has(e.uid)) return false;
        seen.add(e.uid);
      }
      return true;
    }
    function sanitizeOrder(list) {
      return list.map(({ uid, uri }) => ({ uid, uri }));
    }
    function persistInterrupted() {
      try {
        if (typeof localStorage === "undefined") return;
        if (!interrupted.size) {
          localStorage.removeItem(RECOVERY_KEY);
          return;
        }
        const payload = {};
        for (const [key, rec] of interrupted.entries()) {
          payload[key] = {
            original: sanitizeOrder(rec.original),
            desired: sanitizeOrder(rec.desired),
            restoring: !!rec.restoring,
            known: (rec.known || []).map(sanitizeOrder),
            verified: Number.isInteger(rec.verified) ? rec.verified : 0,
            name: typeof rec.name === "string" ? rec.name : "",
            savedAt: Number.isFinite(rec.savedAt) ? rec.savedAt : Date.now()
          };
        }
        localStorage.setItem(RECOVERY_KEY, JSON.stringify(payload));
      } catch {
      }
    }
    function hydrateInterrupted() {
      try {
        if (typeof localStorage === "undefined") return;
        const raw = localStorage.getItem(RECOVERY_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          localStorage.removeItem(RECOVERY_KEY);
          return;
        }
        const now = Date.now();
        let dirty = false;
        for (const [key, rec] of Object.entries(parsed)) {
          if (!key || !rec || typeof rec !== "object" || !Number.isFinite(rec.savedAt) || now - rec.savedAt > RECOVERY_TTL_MS || !validOrder(rec.original) || !validOrder(rec.desired) || !sameEntrySet(rec.original, rec.desired) || !Array.isArray(rec.known) || !rec.known.length || !rec.known.every((k) => validOrder(k) && sameEntrySet(rec.original, k))) {
            dirty = true;
            continue;
          }
          interrupted.set(key, {
            original: sanitizeOrder(rec.original),
            desired: sanitizeOrder(rec.desired),
            restoring: !!rec.restoring,
            known: rec.known.map(sanitizeOrder),
            verified: Number.isInteger(rec.verified) && rec.verified >= 0 ? rec.verified : 0,
            name: typeof rec.name === "string" ? rec.name : "",
            savedAt: rec.savedAt
          });
          if (interrupted.size > MAX_INTERRUPTED) {
            interrupted.delete(interrupted.keys().next().value);
            dirty = true;
          }
        }
        if (dirty) persistInterrupted();
      } catch {
      }
    }
    function persistUndo() {
      try {
        if (typeof sessionStorage === "undefined") return;
        if (!undo) {
          sessionStorage.removeItem(UNDO_KEY);
          return;
        }
        sessionStorage.setItem(UNDO_KEY, JSON.stringify({
          uri: undo.uri,
          original: sanitizeOrder(undo.original),
          desired: sanitizeOrder(undo.desired)
        }));
      } catch {
      }
    }
    function hydrateUndo() {
      try {
        if (typeof sessionStorage === "undefined") return;
        const raw = sessionStorage.getItem(UNDO_KEY);
        if (!raw) return;
        const rec = JSON.parse(raw);
        if (!rec || typeof rec !== "object" || typeof rec.uri !== "string" || !rec.uri.trim() || !validOrder(rec.original) || !validOrder(rec.desired) || !sameEntrySet(rec.original, rec.desired)) {
          sessionStorage.removeItem(UNDO_KEY);
          return;
        }
        undo = { uri: rec.uri, original: sanitizeOrder(rec.original), desired: sanitizeOrder(rec.desired) };
      } catch {
      }
    }
    hydrateInterrupted();
    hydrateUndo();
    function* moves(original, desired) {
      const index = new Map(original.map((e, i) => [e.uid, i]));
      if (index.size !== original.length || desired.length !== original.length) {
        throw Error("invalid playlist order");
      }
      const run2 = /* @__PURE__ */ new Map();
      let last = -1, group = 0;
      for (const { uid } of desired) {
        const i = index.get(uid);
        if (i === void 0 || run2.has(uid)) throw Error("invalid playlist order");
        if (i < last) group++;
        run2.set(uid, group);
        last = i;
      }
      let current = original;
      for (let bit = 1; bit <= group; bit *= 2) {
        const low = [], high = [];
        for (const row of current) (run2.get(row.uid) & bit ? high : low).push(row);
        if (same(current, low.concat(high))) continue;
        let p = 0;
        while (p < low.length && current[p].uid === low[p].uid) p++;
        let s = 0;
        while (s < high.length && current[current.length - 1 - s].uid === high[high.length - 1 - s].uid) s++;
        const lowMove = low.slice(p);
        const highMove = high.slice(0, high.length - s);
        const front = s > 0 || lowMove.length <= highMove.length;
        const rows = front ? lowMove : highMove;
        const anchor = front ? p === 0 ? { before: "start" } : { after: current[p - 1] } : { after: "end" };
        for (let i = 0; i < rows.length; i += 500) {
          const end = rows.length - i;
          const batch = front ? rows.slice(Math.max(0, end - 500), end) : rows.slice(i, i + 500);
          const moved = new Set(batch.map((e) => e.uid));
          const rest = current.filter((e) => !moved.has(e.uid));
          const next = front ? rest.slice(0, p).concat(batch, rest.slice(p)) : rest.concat(batch);
          if (same(current, next)) continue;
          yield { batch, position: anchor, next };
          current = next;
        }
      }
    }
    function* contiguousMoves(start, desired) {
      let cur = start.slice();
      let k = 0;
      while (k < desired.length) {
        while (k < desired.length && cur[k].uid === desired[k].uid) k++;
        if (k >= desired.length) break;
        const pos = cur.findIndex((e, idx) => idx >= k && e.uid === desired[k].uid);
        if (pos < 0) throw Error("invalid playlist order");
        let len = 1;
        while (pos + len < cur.length && k + len < desired.length && cur[pos + len].uid === desired[k + len].uid) len++;
        const batch = cur.slice(pos, pos + len);
        const position = k === 0 ? { before: "start" } : { after: cur[k - 1] };
        const next = cur.slice(0, k).concat(batch, cur.slice(k, pos), cur.slice(pos + len));
        yield { batch, position, next };
        cur = next;
        k += len;
      }
    }
    async function verifyMove(uri, history, next, shared) {
      let lastItems = null;
      for (const delay of [shared ? 120 : 0, 100, 250, 500, 1e3, 1800, 2800]) {
        if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
        const { items } = await read(uri);
        if (same(items, next)) return items;
        if (!sameEntrySet(next, items)) {
          throw Error("Another order or different entries appeared. Check Custom order.");
        }
        lastItems = items;
      }
      if (lastItems && !history.some((order) => same(lastItems, order))) {
        throw Object.assign(Error("Another order or different entries appeared. Check Custom order."), { settledItems: lastItems });
      }
      throw Error("Spotify is still showing an earlier order. Wait for sync.");
    }
    async function applyConfirmed(uri, snapshot, target, restoring = false, prior = null) {
      const original = entries(snapshot.items), desired = entries(target);
      if (!sameEntrySet(original, desired)) throw Error("invalid playlist order");
      const preRead = await read(uri);
      if (!same(original, preRead.items)) throw Error("Playlist changed before mixing. No moves sent.");
      if (same(original, desired)) {
        Spicetify.showNotification("Wayfinder: already in order");
        return true;
      }
      const isCollaborative = !!(snapshot.isCollaborative || preRead.isCollaborative);
      const isMix = !!(snapshot.isMix || preRead.isMix);
      const history = [original];
      let expected = original;
      let pending;
      const key = id(uri);
      interrupted.delete(key);
      let verified = 0;
      async function runStep(batch, position, next, label, pct = null) {
        WayfinderUI2.progress(uri, "Updating playlist", label, pct);
        if (verified && isCollaborative) await verifyMove(uri, history, expected, true);
        pending = next;
        let timedOut = false;
        try {
          await Spicetify.Platform.PlaylistAPI.move(uri, batch, position);
        } catch (error) {
          if (error?.name !== "TimeoutError" && error?.code !== "ETIMEDOUT") throw error;
          timedOut = true;
        }
        await verifyMove(uri, history, next, isCollaborative || timedOut);
        if (timedOut) await verifyMove(uri, history, next, true);
        expected = next;
        verified++;
        history.push(next);
      }
      try {
        if (isMix) {
          let replans = 0;
          while (!same(expected, desired)) {
            const plan = [...contiguousMoves(expected, desired)];
            const total = plan.length;
            let drifted = false;
            for (let i = 0; i < total; i++) {
              const { batch, position, next } = plan[i];
              if (verified > 0) await new Promise((resolve) => setTimeout(resolve, 180));
              const pct = total ? Math.round(i / total * 100) : 100;
              try {
                await runStep(batch, position, next, `Syncing block ${i + 1} / ${total}`, pct);
              } catch (stepErr) {
                if (!isCollaborative && replans < 3 && stepErr?.settledItems && sameEntrySet(original, stepErr.settledItems)) {
                  replans++;
                  const live = entries(stepErr.settledItems);
                  expected = live;
                  history.push(live);
                  drifted = true;
                  break;
                }
                throw stepErr;
              }
            }
            if (!drifted) break;
          }
        } else {
          const plan = [...moves(original, desired)];
          const total = plan.length;
          let fellBack = false;
          for (let i = 0; i < total; i++) {
            const { batch, position, next } = plan[i];
            try {
              const pct = total ? Math.round(i / total * 100) : 100;
              await runStep(batch, position, next, `Move ${i + 1} / ${total}`, pct);
            } catch (stepErr) {
              if (!isCollaborative && stepErr?.settledItems && sameEntrySet(original, stepErr.settledItems)) {
                console.warn("[Wayfinder] Multi-row move settled to unexpected order; switching to contiguous-block sync.");
                const live = entries(stepErr.settledItems);
                expected = live;
                history.push(live);
                fellBack = true;
                break;
              }
              throw stepErr;
            }
          }
          if (fellBack) {
            const fallbackPlan = [...contiguousMoves(expected, desired)];
            const fTotal = fallbackPlan.length;
            for (let i = 0; i < fTotal; i++) {
              const { batch, position, next } = fallbackPlan[i];
              const pct = fTotal ? Math.round(i / fTotal * 100) : 100;
              await runStep(batch, position, next, `Syncing block ${i + 1} / ${fTotal}`, pct);
            }
          }
        }
        if (!same(expected, desired)) throw Error("unexpected final order");
        if (isCollaborative || verified > 1) {
          WayfinderUI2.progress(uri, "Verifying settled order", "Checking sync\u2026", 99);
          await verifyMove(uri, history, desired, true);
        }
      } catch (e) {
        const known = [...history, pending].filter(Boolean);
        interrupted.set(key, { original: prior?.original ?? original, desired, restoring, known, verified, name: snapshot.name, savedAt: Date.now() });
        if (interrupted.size > MAX_INTERRUPTED) interrupted.delete(interrupted.keys().next().value);
        persistInterrupted();
        WayfinderUI2.banner?.(uri, {
          tone: "warn",
          title: `Sync paused after ${verified} verified move${verified === 1 ? "" : "s"}`,
          detail: "Your completed progress is safe. Resume when Spotify finishes syncing or restore the original order.",
          actions: [
            { label: "Resume reorder", primary: true, onClick: () => run(uri, () => recover(uri, false, { skipConfirm: true })) },
            { label: "Restore original", onClick: () => run(uri, () => recover(uri, true)) }
          ]
        });
        throw Error(`Paused after ${verified} verified move${verified === 1 ? "" : "s"}. ${e.message} Use Wayfinder \u2192 Resume reorder.`);
      } finally {
        WayfinderUI2.clear(uri);
      }
      WayfinderUI2.clearBanner?.(uri);
      if (restoring) {
        if (undo && id(undo.uri) === id(uri)) {
          undo = void 0;
          persistUndo();
        }
      } else {
        undo = { uri, original: prior?.original ?? original, desired };
        persistUndo();
      }
      return true;
    }
    function forgetOrder(uri) {
      if (interrupted.delete(id(uri))) persistInterrupted();
      if (undo && id(undo.uri) === id(uri)) {
        undo = void 0;
        persistUndo();
      }
      WayfinderUI2.clearBanner?.(uri);
    }
    const canResume = (uri) => interrupted.has(id(uri));
    const resumeInfo = (uri) => interrupted.get(id(uri)) || null;
    async function recover(uri, rollback = false, { skipConfirm = false } = {}) {
      const key = id(uri), saved = interrupted.get(key);
      const snapshot = await read(uri);
      if (saved && !sameEntrySet(saved.original, snapshot.items)) {
        interrupted.delete(key);
        persistInterrupted();
      }
      const matchesKnown = !!saved && (saved.known.some((order) => same(order, snapshot.items)) || !snapshot.isCollaborative && sameEntrySet(saved.original, snapshot.items));
      if (!matchesKnown)
        throw Error("Order differs from the last move. Wait for sync or start a new mix after reviewing Custom order.");
      const target = rollback ? saved.original : saved.desired;
      if (!skipConfirm && !await WayfinderUI2.confirm(snapshot.name, rollback ? "Restore order before interruption" : "Resume interrupted reorder", target.length)) return;
      await applyConfirmed(uri, snapshot, target, rollback || saved.restoring, saved);
      interrupted.delete(key);
      persistInterrupted();
      if (!rollback && !saved.restoring) {
        undo = { uri, original: saved.original, desired: target };
        persistUndo();
      }
      if (saved.restoring && !rollback && undo && id(undo.uri) === key) {
        undo = void 0;
        persistUndo();
      }
      Spicetify.showNotification("Wayfinder: order verified");
    }
    const canUndo = (uri) => !!undo && id(uri) === id(undo.uri);
    async function restore(uri) {
      const saved = undo;
      const snapshot = await read(uri);
      if (!saved || id(saved.uri) !== id(uri) || !same(saved.desired, snapshot.items))
        throw Error("playlist changed, cannot undo");
      if (!await WayfinderUI2.confirm(snapshot.name, "Restore previous order", saved.original.length)) return;
      if (await applyConfirmed(uri, snapshot, saved.original, true))
        Spicetify.showNotification("Wayfinder: previous order restored");
    }
    return { audioOptions, exclusive, run, read, forgetOrder, applyConfirmed, recover, canResume, resumeInfo, canUndo, restore };
  }

  // src/extension/cache.js
  function createCache() {
    const memCache = /* @__PURE__ */ new Map();
    const creditsMem = /* @__PURE__ */ new Map();
    const CREDITS_TTL_MS = 30 * 24 * 60 * 60 * 1e3;
    let dbPromise = null;
    function openCacheDB() {
      if (dbPromise) return dbPromise;
      if (typeof indexedDB === "undefined") return Promise.resolve(null);
      dbPromise = new Promise((resolve) => {
        try {
          const req = indexedDB.open("dj-mix-audio-cache", 2);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains("features")) db.createObjectStore("features");
            if (!db.objectStoreNames.contains("credits")) db.createObjectStore("credits");
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = req.onblocked = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
      return dbPromise;
    }
    async function cacheGet(ids) {
      const found = /* @__PURE__ */ Object.create(null);
      const missing = [];
      for (const id of ids) {
        if (memCache.has(id)) found[id] = memCache.get(id);
        else missing.push(id);
      }
      if (!missing.length) return found;
      const db = await openCacheDB();
      if (!db) return found;
      await new Promise((resolve) => {
        try {
          const tx = db.transaction("features", "readonly");
          const store = tx.objectStore("features");
          let left = missing.length;
          for (const id of missing) {
            const req = store.get(id);
            req.onsuccess = () => {
              if (req.result) {
                found[id] = req.result;
                memCache.set(id, req.result);
              }
              if (--left === 0) resolve(void 0);
            };
            req.onerror = () => {
              if (--left === 0) resolve(void 0);
            };
          }
        } catch {
          resolve(void 0);
        }
      });
      return found;
    }
    async function cachePut(entries) {
      const keys = Object.keys(entries);
      if (!keys.length) return;
      for (const k of keys) memCache.set(k, entries[k]);
      const db = await openCacheDB();
      if (!db) return;
      await new Promise((resolve) => {
        try {
          const tx = db.transaction("features", "readwrite");
          const store = tx.objectStore("features");
          for (const k of keys) store.put(entries[k], k);
          tx.oncomplete = () => resolve(void 0);
          tx.onerror = tx.onabort = () => resolve(void 0);
        } catch {
          resolve(void 0);
        }
      });
    }
    const creditsCache = {
      async get(id) {
        if (!id) return null;
        if (creditsMem.has(id)) {
          const rec = creditsMem.get(id);
          if (rec && Date.now() - rec.ts <= CREDITS_TTL_MS) return rec.credits;
          creditsMem.delete(id);
        }
        const db = await openCacheDB();
        if (!db || !db.objectStoreNames?.contains?.("credits")) return null;
        return new Promise((resolve) => {
          try {
            const tx = db.transaction("credits", "readonly");
            const req = tx.objectStore("credits").get(id);
            req.onsuccess = () => {
              const rec = req.result;
              if (!rec || !Array.isArray(rec.credits) || !Number.isFinite(rec.ts)) {
                resolve(null);
                return;
              }
              if (Date.now() - rec.ts > CREDITS_TTL_MS) {
                try {
                  db.transaction("credits", "readwrite").objectStore("credits").delete(id);
                } catch {
                }
                resolve(null);
                return;
              }
              creditsMem.set(id, rec);
              resolve(rec.credits);
            };
            req.onerror = () => resolve(null);
          } catch {
            resolve(null);
          }
        });
      },
      async put(id, credits) {
        if (!id || !Array.isArray(credits)) return;
        const rec = { ts: Date.now(), credits };
        creditsMem.set(id, rec);
        const db = await openCacheDB();
        if (!db || !db.objectStoreNames?.contains?.("credits")) return;
        await new Promise((resolve) => {
          try {
            const tx = db.transaction("credits", "readwrite");
            tx.objectStore("credits").put(rec, id);
            tx.oncomplete = () => resolve(void 0);
            tx.onerror = tx.onabort = () => resolve(void 0);
          } catch {
            resolve(void 0);
          }
        });
      }
    };
    return { cacheGet, cachePut, creditsCache };
  }

  // src/extension/audio.js
  function createAudioClient({ Platform, Spicetify: Spicetify2, Core, playlists, cacheGet, cachePut, say }) {
    let tokenRefreshPromise = null;
    async function token(refresh = false) {
      if (refresh || !Platform.Session?.accessToken) {
        if (!tokenRefreshPromise) {
          tokenRefreshPromise = Spicetify2.CosmosAsync.get("sp://auth/v2/token").then((res) => {
            if (res?.accessToken) Platform.Session.accessToken = res.accessToken;
            return Platform.Session?.accessToken || "";
          }).finally(() => {
            tokenRefreshPromise = null;
          });
        }
        return tokenRefreshPromise;
      }
      return Platform.Session.accessToken;
    }
    function parseRetryAfterMs(hdr) {
      if (!hdr) return 0;
      const sec = Number(hdr);
      if (Number.isFinite(sec) && sec >= 0) return sec * 1e3;
      const ts = Date.parse(hdr);
      if (Number.isFinite(ts)) return Math.max(0, ts - Date.now());
      return 0;
    }
    function validatedAudio(data, id) {
      if (!data || typeof data !== "object" || Array.isArray(data) || data.error || data.id && data.id !== id || data.uri && data.uri !== "spotify:track:" + id) return null;
      const result = {};
      for (const field of ["energy", "danceability", "valence", "acousticness", "instrumentalness", "speechiness", "liveness"]) {
        const v = data[field];
        if (Number.isFinite(v) && v >= 0 && v <= 1) result[field] = v;
      }
      if (Number.isFinite(data.tempo) && data.tempo > 0) result.tempo = data.tempo;
      if (Number.isFinite(data.loudness)) result.loudness = data.loudness;
      if (Number.isInteger(data.time_signature) && data.time_signature > 0) result.time_signature = data.time_signature;
      if (Core.camelot(data.key, data.mode)) {
        result.key = data.key;
        result.mode = data.mode;
      }
      if (!Object.keys(result).length) return null;
      if (Number.isFinite(data.duration_ms) && data.duration_ms > 0) result.duration_ms = data.duration_ms;
      return result;
    }
    function abortError(msg = "Cancelled") {
      const e = Error(msg);
      e.name = "AbortError";
      return e;
    }
    const isAbortError = (e) => e?.name === "AbortError";
    function checkAborted(signal) {
      if (signal?.aborted) throw abortError();
    }
    function sleep(ms, signal) {
      if (!signal) return new Promise((r) => setTimeout(r, ms));
      if (signal.aborted) return Promise.reject(abortError());
      return new Promise((resolve, reject) => {
        const onAbort = () => {
          clearTimeout(t);
          reject(abortError());
        };
        const t = setTimeout(() => {
          signal.removeEventListener?.("abort", onAbort);
          resolve(void 0);
        }, ms);
        signal.addEventListener?.("abort", onAbort, { once: true });
      });
    }
    function buildFetchSignal(signal, timeoutMs) {
      const timeoutSig = globalThis.AbortSignal?.timeout?.(timeoutMs);
      if (signal && timeoutSig && typeof globalThis.AbortSignal?.any === "function") {
        return globalThis.AbortSignal.any([signal, timeoutSig]);
      }
      return signal || timeoutSig;
    }
    let rateLimitUntil = 0;
    async function audioFeatures(ids, progress, signal) {
      checkAborted(signal);
      const uniqueIds = [...new Set((ids || []).filter(Boolean))];
      const out = /* @__PURE__ */ Object.create(null);
      try {
        const cached = await cacheGet(uniqueIds);
        for (const id of uniqueIds) {
          const valid = validatedAudio(cached[id], id);
          if (valid) out[id] = valid;
        }
      } catch {
      }
      checkAborted(signal);
      const toFetch = uniqueIds.filter((id) => !out[id]);
      let done = uniqueIds.length - toFetch.length;
      progress?.(done, uniqueIds.length);
      const fresh = /* @__PURE__ */ Object.create(null);
      let failed = 0;
      const unavailable = /* @__PURE__ */ new Set();
      const one = async (id, maxAttempts = 4) => {
        let forceRefresh = false;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          checkAborted(signal);
          while (rateLimitUntil > Date.now()) {
            const cool = rateLimitUntil - Date.now();
            if (cool > 3e4) return false;
            await sleep(cool, signal);
          }
          try {
            const tok = await token(forceRefresh);
            forceRefresh = false;
            checkAborted(signal);
            if (rateLimitUntil > Date.now()) continue;
            const res = await fetch(`https://spclient.wg.spotify.com/audio-attributes/v1/audio-features/${id}`, {
              headers: { Authorization: `Bearer ${tok}` },
              signal: buildFetchSignal(signal, 12e3)
            });
            if (res.status === 401) {
              forceRefresh = true;
              continue;
            }
            if (res.status === 429) {
              const retryMs = parseRetryAfterMs(res.headers?.get?.("Retry-After"));
              const jitter = Math.floor(Math.random() * 250);
              const waitMs = Math.max(retryMs, 600 * Math.pow(2, attempt) + jitter);
              rateLimitUntil = Math.max(rateLimitUntil, Date.now() + waitMs);
              if (waitMs > 3e4) return false;
              continue;
            }
            if (res.ok) {
              const data = validatedAudio(await res.json(), id);
              if (data) {
                out[id] = data;
                fresh[id] = data;
                return true;
              }
              unavailable.add(id);
              return false;
            }
            if (res.status >= 400 && res.status < 500 && res.status !== 408) {
              unavailable.add(id);
              return false;
            }
          } catch (e) {
            if (signal?.aborted || isAbortError(e)) throw abortError();
          }
          if (attempt < maxAttempts - 1) {
            await sleep(400 * Math.pow(2, attempt) + Math.floor(Math.random() * 150), signal);
          }
        }
        return false;
      };
      try {
        const failedIds = [];
        let nextIdx = 0;
        const workers = Array.from({ length: Math.min(16, toFetch.length) }, async () => {
          while (nextIdx < toFetch.length) {
            checkAborted(signal);
            const id = toFetch[nextIdx++];
            if (!await one(id, 3)) {
              if (unavailable.has(id)) failed++;
              else failedIds.push(id);
            }
            if (!signal?.aborted) progress?.(++done, uniqueIds.length);
          }
        });
        await Promise.all(workers);
        if (failedIds.length > 0 && failedIds.length <= 25) {
          await sleep(1500, signal);
          for (const id of failedIds) {
            checkAborted(signal);
            if (!await one(id, 2)) failed++;
          }
        } else {
          failed += failedIds.length;
        }
      } finally {
        if (Object.keys(fresh).length) {
          try {
            await cachePut(fresh);
          } catch {
          }
        }
      }
      return { features: out, failed, total: uniqueIds.length };
    }
    const supported = (it) => it?.type === "track" && /^spotify:track:[a-zA-Z0-9]+$/.test(it.uri);
    function parseYear(it) {
      const iso = it.release?.isoString || it.album?.releaseDate?.isoString;
      if (!iso) return null;
      const y = Number(iso.slice(0, 4));
      return Number.isFinite(y) && y > 1900 && y < 2100 ? y : null;
    }
    function parseMixable(it) {
      const m = it.mixability ?? it.playlistAudioAttributes?.mixability ?? it.audioAttributes?.mixability;
      if (m == null) return null;
      if (typeof m === "boolean") return m;
      if (typeof m === "object") {
        if (typeof m.isMixable === "boolean") return m.isMixable;
        if (typeof m.mixable === "boolean") return m.mixable;
      }
      return null;
    }
    function parseVocalActivity(it) {
      if (!it || typeof it !== "object") return null;
      const src = it.vocalActivity != null || it.vocal_activity != null ? it : it.playlistAudioAttributes || it.audioAttributes || it;
      const v = src.vocalActivity ?? src.vocal_activity;
      if (v == null) return null;
      const finite = (x) => typeof x === "number" && Number.isFinite(x) ? x : null;
      if (typeof v === "number") return finite(v);
      if (typeof v === "object") {
        return finite(v.ratio) ?? finite(v.score) ?? finite(v.activity);
      }
      return null;
    }
    function parseCuepoints(it, durationMs = null) {
      const c = it?.cuepoints || it?.cuePoints || it?.playlistAudioAttributes?.cuepoints || it?.audioAttributes?.cuepoints;
      if (!c || typeof c !== "object") return { cueFadeIn: null, cueFadeOut: null };
      const rawIn = c.best_fade_in ?? c.bestFadeIn ?? c.fadeIn ?? c.fade_in;
      const rawOut = c.best_fade_out ?? c.bestFadeOut ?? c.fadeOut ?? c.fade_out;
      const validRaw = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
      const vIn = validRaw(rawIn), vOut = validRaw(rawOut);
      if (vIn == null && vOut == null) return { cueFadeIn: null, cueFadeOut: null };
      const durSec = typeof durationMs === "number" && Number.isFinite(durationMs) && durationMs > 0 ? durationMs / 1e3 : null;
      const maxRaw = Math.max(vIn ?? 0, vOut ?? 0);
      const isMs = durSec != null ? maxRaw > durSec * 1.1 : maxRaw > 1e3;
      const norm = (v) => {
        if (v == null) return null;
        const s = isMs ? v / 1e3 : v;
        if (durSec != null && s > durSec * 1.05) return null;
        return s;
      };
      const cueFadeIn = norm(vIn);
      const cueFadeOut = norm(vOut);
      if (cueFadeIn != null && cueFadeOut != null && cueFadeIn >= cueFadeOut) {
        return { cueFadeIn: null, cueFadeOut: null };
      }
      return { cueFadeIn, cueFadeOut };
    }
    function parseBpmV2(it) {
      const raw = it.bpm ?? it.playlistAudioAttributes?.bpm ?? it.audioAttributes?.bpm;
      return typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? raw : null;
    }
    function parseCamelotV2(it) {
      return Core.parseCamelot(
        it.key?.camelotKey ?? it.playlistAudioAttributes?.key?.camelotKey ?? it.audioAttributes?.key?.camelotKey ?? it.camelotKey
      );
    }
    async function loadTracks(uri, progress, signal) {
      checkAborted(signal);
      let contents;
      try {
        contents = await Platform.PlaylistAPI.getContents(uri, { offset: 0, limit: 1e4, filter: "", ...playlists.audioOptions });
      } catch {
        contents = await Platform.PlaylistAPI.getContents(uri, { offset: 0, limit: 1e4, filter: "", trackExtensions: [222] });
      }
      checkAborted(signal);
      if (!Array.isArray(contents.items) || contents.items.length !== contents.totalLength)
        throw Error("could not load the entire playlist");
      return describe(contents.items.filter(supported), progress, signal);
    }
    async function describe(items, progress, signal, opts = {}) {
      checkAborted(signal);
      const ids = [...new Set(items.map((it) => it.uri.split(":")[2]))];
      const v2Keys = ids.map((id) => "v2:" + id);
      let f = /* @__PURE__ */ Object.create(null);
      let failed = 0;
      let total = ids.length;
      let v2Cached = {};
      if (opts.skipAudioFetch) {
        const [rawAudio, v2Res] = await Promise.all([
          cacheGet(ids).catch(() => ({})),
          cacheGet(v2Keys).catch(() => ({}))
        ]);
        v2Cached = v2Res || {};
        for (const id of ids) {
          const valid = validatedAudio(rawAudio?.[id], id);
          if (valid) f[id] = valid;
        }
        progress?.(ids.length, ids.length);
      } else {
        const [afRes, v2Res] = await Promise.all([
          audioFeatures(ids, progress, signal),
          cacheGet(v2Keys).catch(() => ({}))
        ]);
        f = afRes.features;
        failed = afRes.failed;
        total = afRes.total;
        v2Cached = v2Res || {};
        if (total >= 5 && failed / total > 0.3) {
          say(`warning: audio features unavailable for ${failed}/${total} tracks (using available metadata)`);
        }
      }
      checkAborted(signal);
      const v2Fresh = {};
      const described = items.map((it) => {
        const tid = it.uri.split(":")[2];
        const a = f[tid] || {};
        const prevV2 = v2Cached["v2:" + tid] || {};
        const rawDurationMs = it.duration?.milliseconds ?? a.duration_ms ?? null;
        const durationMs = rawDurationMs ?? prevV2.durationMs ?? null;
        const rawYear = parseYear(it);
        const rawCamV2 = parseCamelotV2(it);
        const rawBpmV2 = parseBpmV2(it);
        const rawCues = parseCuepoints(it, durationMs);
        const rawVocal = parseVocalActivity(it);
        const rawMixable = parseMixable(it);
        if (rawCamV2 || rawBpmV2 != null || rawCues.cueFadeIn != null || rawCues.cueFadeOut != null || rawVocal != null || rawMixable != null || rawYear != null || rawDurationMs != null) {
          const merged = {
            camelotKey: rawCamV2 ? Core.camStr(rawCamV2) : prevV2.camelotKey ?? null,
            bpm: rawBpmV2 ?? prevV2.bpm ?? null,
            cueFadeIn: rawCues.cueFadeIn ?? prevV2.cueFadeIn ?? null,
            cueFadeOut: rawCues.cueFadeOut ?? prevV2.cueFadeOut ?? null,
            vocalActivity: rawVocal ?? prevV2.vocalActivity ?? null,
            mixable: rawMixable ?? prevV2.mixable ?? null,
            year: rawYear ?? prevV2.year ?? null,
            durationMs: rawDurationMs ?? prevV2.durationMs ?? null
          };
          v2Fresh["v2:" + tid] = merged;
          v2Cached["v2:" + tid] = merged;
        }
        const effV2 = v2Cached["v2:" + tid] || {};
        const camV2 = rawCamV2 || Core.parseCamelot(effV2.camelotKey);
        const camV1 = camV2 ? null : Core.camelot(a.key, a.mode);
        return {
          uri: it.uri,
          uid: it.uid,
          title: it.name || "",
          artists: (it.artists || []).map((x) => x.name),
          artistIds: (it.artists || []).map((x) => x.uri || x.id || x.name).filter(Boolean),
          album: it.album?.uri || it.album?.name || "",
          albumName: it.album?.name || "",
          isrc: it.isrc || it.external_ids?.isrc || null,
          albumTrackCount: it.album?.totalTracks ?? it.album?.total_tracks,
          albumType: String(it.album?.albumType || it.album?.type || "").toLowerCase(),
          albumImage: it.album?.images?.[0]?.url || it.images?.[0]?.url || "",
          releaseDate: it.release?.isoString || it.album?.releaseDate?.isoString || null,
          addedAt: it.addedAt || null,
          addedBy: it.addedBy?.displayName || it.addedBy?.username || it.addedBy?.uri || null,
          unavailable: [it.isPlayable, it.is_playable, it.playability?.playable].includes(false),
          explicit: it.isExplicit ?? it.explicit ?? null,
          popularity: Number.isFinite(it.popularity) ? it.popularity : null,
          playcount: it.playcount != null && it.playcount !== "" && Number.isFinite(Number(it.playcount)) ? Number(it.playcount) : null,
          durationMs,
          year: rawYear ?? effV2.year ?? null,
          cam: camV2 || camV1,
          keySource: camV2 ? "v2" : camV1 ? "v1" : null,
          bpm: rawBpmV2 ?? effV2.bpm ?? a.tempo ?? null,
          energy: a.energy ?? null,
          danceability: a.danceability ?? null,
          valence: a.valence ?? null,
          acousticness: a.acousticness ?? null,
          instrumentalness: a.instrumentalness ?? null,
          speechiness: a.speechiness ?? null,
          loudness: a.loudness ?? null,
          liveness: a.liveness ?? null,
          timeSignature: a.time_signature ?? null,
          mixable: rawMixable ?? effV2.mixable ?? null,
          vocalActivity: rawVocal ?? effV2.vocalActivity ?? null,
          cueFadeIn: rawCues.cueFadeIn ?? effV2.cueFadeIn ?? null,
          cueFadeOut: rawCues.cueFadeOut ?? effV2.cueFadeOut ?? null
        };
      });
      if (Object.keys(v2Fresh).length) {
        try {
          await cachePut(v2Fresh);
        } catch {
        }
      }
      return described;
    }
    function rgbToHsl(r, g, b) {
      const rn = r / 255, gn = g / 255, bn = b / 255;
      const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
      const l = (max + min) / 2;
      let h = 0, s = 0;
      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
        else if (max === gn) h = ((bn - rn) / d + 2) / 6;
        else h = ((rn - gn) / d + 4) / 6;
      }
      const hex = "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
      return { h, s, l, hex };
    }
    function extractImageColor(url) {
      if (!url || typeof Image === "undefined" || typeof document === "undefined") return Promise.resolve(null);
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        const timer = setTimeout(() => resolve(null), 4e3);
        img.onload = () => {
          clearTimeout(timer);
          try {
            const canvas = document.createElement("canvas");
            canvas.width = 16;
            canvas.height = 16;
            const ctx = canvas.getContext("2d");
            if (!ctx) return resolve(null);
            ctx.drawImage(img, 0, 0, 16, 16);
            const data = ctx.getImageData(0, 0, 16, 16).data;
            let rSum = 0, gSum = 0, bSum = 0, wSum = 0;
            for (let i = 0; i < data.length; i += 4) {
              const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
              if (a < 128) continue;
              const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
              const w = 0.25 + sat * 1.5;
              rSum += r * w;
              gSum += g * w;
              bSum += b * w;
              wSum += w;
            }
            resolve(wSum > 0 ? rgbToHsl(rSum / wSum, gSum / wSum, bSum / wSum) : null);
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => {
          clearTimeout(timer);
          resolve(null);
        };
        img.src = url;
      });
    }
    async function fetchWebApiJson(url, signal) {
      checkAborted(signal);
      if (typeof Spicetify2.CosmosAsync?.get === "function") {
        try {
          const res = await Promise.race([
            Spicetify2.CosmosAsync.get(url),
            new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 1e4))
          ]);
          if (res && typeof res === "object" && !res.error) return res;
        } catch (e) {
          if (signal?.aborted || isAbortError(e)) throw abortError();
        }
      }
      for (let attempt = 0; attempt < 2; attempt++) {
        checkAborted(signal);
        const tok = await token(attempt > 0);
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${tok}` },
          signal: buildFetchSignal(signal, 1e4)
        });
        if (res.status === 401 && attempt === 0) continue;
        if (res.ok) return res.json();
        return null;
      }
      return null;
    }
    async function enrichTrackStats(tracks, opts = {}, progress, signal, onPartial) {
      checkAborted(signal);
      const {
        needPlaycount = false,
        needPopularity = false,
        needMonthlyListeners = false,
        needAlbumColor = false,
        needReleaseDate = false,
        needTrueReleaseDate = false,
        needFollowed = false,
        needLiked = false,
        needAudio = false
      } = opts;
      const fresh = /* @__PURE__ */ Object.create(null);
      const tids = [...new Set(tracks.map((t) => t.uri?.split(":")[2]).filter(Boolean))];
      let progDone = 0;
      let progTotal = 0;
      const addProgTotal = (n) => {
        if (n > 0) {
          progTotal += n;
          if (!signal?.aborted) progress?.(progDone, progTotal);
        }
      };
      const bumpProg = (n = 1) => {
        if (n > 0) {
          progDone += n;
          if (!signal?.aborted) progress?.(Math.min(progDone, progTotal), Math.max(progTotal, progDone));
        }
      };
      const tasks = [];
      if ((needLiked || needFollowed) && typeof Platform.LibraryAPI?.contains === "function") {
        tasks.push((async () => {
          const uris = [...new Set(tracks.flatMap((t) => [
            ...needLiked ? [t.uri] : [],
            ...needFollowed ? (t.artistIds || []).filter((id) => id.startsWith("spotify:artist:")) : []
          ]))];
          const batches = [];
          for (let i = 0; i < uris.length; i += 50) batches.push(uris.slice(i, i + 50));
          addProgTotal(batches.length);
          const likedMap = /* @__PURE__ */ new Map();
          let bIdx = 0;
          const workers = Array.from({ length: Math.min(8, batches.length) }, async () => {
            while (bIdx < batches.length) {
              checkAborted(signal);
              const batch = batches[bIdx++];
              try {
                const flags = await Platform.LibraryAPI.contains(...batch);
                if (Array.isArray(flags)) batch.forEach((u, idx) => {
                  if (typeof flags[idx] === "boolean") likedMap.set(u, flags[idx]);
                });
              } catch (e) {
                if (signal?.aborted || isAbortError(e)) throw abortError();
              }
              bumpProg(1);
            }
          });
          await Promise.all(workers);
          for (const t of tracks) {
            if (needFollowed) t.followed = (t.artistIds || []).map((id) => likedMap.get(id));
            if (likedMap.has(t.uri)) t.isLiked = likedMap.get(t.uri);
          }
          if (!signal?.aborted) onPartial?.("liked");
        })());
      }
      if (needPopularity || needReleaseDate || needTrueReleaseDate) {
        tasks.push((async () => {
          const metaKeys = tids.map((id) => "trm:" + id);
          const cached = await cacheGet(metaKeys).catch(() => ({}));
          const applyMeta = () => {
            for (const t of tracks) {
              const rec = cached["trm:" + t.uri?.split(":")[2]];
              if (!rec) continue;
              if (rec.popularity != null && t.popularity == null) t.popularity = rec.popularity;
              if (rec.releaseDate && !t.releaseDate) {
                t.releaseDate = rec.releaseDate;
                const y = Number(String(rec.releaseDate).slice(0, 4));
                if (!t.year && Number.isFinite(y) && y > 1900 && y < 2100) t.year = y;
              }
              t.isrc ??= rec.isrc;
              t.albumTrackCount ??= rec.albumTrackCount;
              if (rec.albumType) t.albumType = rec.albumType;
              if (rec.albumName && !t.albumName) t.albumName = rec.albumName;
            }
          };
          const missing = tids.filter((id) => !cached["trm:" + id]);
          if (missing.length < tids.length) {
            applyMeta();
            if (!signal?.aborted) onPartial?.("meta");
          }
          const batches = [];
          for (let i = 0; i < missing.length; i += 50) batches.push(missing.slice(i, i + 50));
          addProgTotal(missing.length);
          let bIdx = 0;
          const workers = Array.from({ length: Math.min(6, batches.length) }, async () => {
            while (bIdx < batches.length) {
              checkAborted(signal);
              const batch = batches[bIdx++];
              try {
                const json = await fetchWebApiJson(`https://api.spotify.com/v1/tracks?ids=${batch.join(",")}`, signal);
                for (const item of json?.tracks || []) {
                  if (!item?.id) continue;
                  const rec = {
                    popularity: Number.isFinite(item.popularity) ? item.popularity : null,
                    releaseDate: item.album?.release_date || null,
                    isrc: item.external_ids?.isrc,
                    albumTrackCount: item.album?.total_tracks,
                    albumType: String(item.album?.album_type || "").toLowerCase(),
                    albumName: item.album?.name || ""
                  };
                  cached["trm:" + item.id] = rec;
                  fresh["trm:" + item.id] = rec;
                }
              } catch (e) {
                if (signal?.aborted || isAbortError(e)) throw abortError();
              }
              bumpProg(batch.length);
            }
          });
          await Promise.all(workers);
          applyMeta();
          if (needTrueReleaseDate) {
            const earliest = /* @__PURE__ */ new Map();
            const normKey = (t) => `${String(t.title || "").toLowerCase().replace(/\s*[(\[].*$/, "").replace(/\s+[-–—]\s+.*$/, "").trim()}|${String(t.artists?.[0] || "").toLowerCase().trim()}`;
            for (const t of tracks) {
              const k = normKey(t);
              const raw = t.releaseDate || (t.year ? `${t.year}-01-01` : null);
              if (!raw) continue;
              const ms = Date.parse(raw);
              if (!Number.isFinite(ms)) continue;
              const prev = earliest.get(k);
              if (!prev || ms < prev.ms) earliest.set(k, { ms, raw, year: Number(String(raw).slice(0, 4)) });
            }
            for (const t of tracks) {
              const best = earliest.get(normKey(t));
              if (best) {
                t.trueReleaseDate = best.raw;
                t.trueReleaseYear = best.year;
              }
            }
          }
          if (!signal?.aborted) onPartial?.("meta");
        })());
      }
      if (needPlaycount && Spicetify2.GraphQL?.Request) {
        tasks.push((async () => {
          const parsePc = (v) => v != null && v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : null;
          const pcKeys = tids.map((id) => "pc:" + id);
          const cached = await cacheGet(pcKeys).catch(() => ({}));
          const applyPc = () => {
            for (const t of tracks) {
              const val = cached["pc:" + t.uri?.split(":")[2]];
              if (Number.isFinite(val)) t.playcount = val;
            }
          };
          const missingSet = new Set(tids.filter((id) => !Number.isFinite(cached["pc:" + id])));
          if (missingSet.size < tids.length) {
            applyPc();
            if (!signal?.aborted) onPartial?.("playcount");
          }
          addProgTotal(missingSet.size);
          const defs = Spicetify2.GraphQL.Definitions || {};
          let newlyFound = 0;
          if (missingSet.size && defs.getAlbum) {
            const albumUris = [...new Set(
              tracks.filter((t) => missingSet.has(t.uri?.split(":")[2]) && /^spotify:album:[a-zA-Z0-9]+$/.test(t.album || "")).map((t) => t.album)
            )];
            let aIdx = 0;
            const aWorkers = Array.from({ length: Math.min(16, albumUris.length) }, async () => {
              while (aIdx < albumUris.length) {
                checkAborted(signal);
                const albumUri = albumUris[aIdx++];
                try {
                  const res = await Promise.race([
                    Spicetify2.GraphQL.Request(defs.getAlbum, { uri: albumUri, locale: "", offset: 0, limit: 300 }),
                    new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 6e3))
                  ]);
                  const items = res?.data?.albumUnion?.tracksV2?.items || res?.data?.albumUnion?.tracks?.items || [];
                  let hit = 0;
                  for (const entry of items) {
                    const tr = entry?.track || entry;
                    const id = tr?.uri?.split(":")[2];
                    const raw = parsePc(tr?.playcount);
                    if (id && raw != null) {
                      cached["pc:" + id] = raw;
                      fresh["pc:" + id] = raw;
                      if (missingSet.delete(id)) hit++;
                    }
                  }
                  if (hit > 0) {
                    bumpProg(hit);
                    newlyFound += hit;
                    if (newlyFound >= 25) {
                      newlyFound = 0;
                      applyPc();
                      if (!signal?.aborted) onPartial?.("playcount");
                    }
                  }
                } catch (e) {
                  if (signal?.aborted || isAbortError(e)) throw abortError();
                }
              }
            });
            await Promise.all(aWorkers);
            applyPc();
            if (!signal?.aborted) onPartial?.("playcount");
          }
          const stillMissing = [...missingSet];
          if (stillMissing.length && defs.getTrack) {
            let idx = 0;
            const workers = Array.from({ length: Math.min(16, stillMissing.length) }, async () => {
              while (idx < stillMissing.length) {
                checkAborted(signal);
                const id = stillMissing[idx++];
                try {
                  const res = await Promise.race([
                    Spicetify2.GraphQL.Request(defs.getTrack, { uri: "spotify:track:" + id }),
                    new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 5e3))
                  ]);
                  const raw = parsePc(res?.data?.trackUnion?.playcount);
                  if (raw != null) {
                    cached["pc:" + id] = raw;
                    fresh["pc:" + id] = raw;
                  }
                } catch (e) {
                  if (signal?.aborted || isAbortError(e)) throw abortError();
                }
                bumpProg(1);
              }
            });
            await Promise.all(workers);
          } else if (stillMissing.length) {
            bumpProg(stillMissing.length);
          }
          applyPc();
          if (!signal?.aborted) onPartial?.("playcount");
        })());
      }
      if (needAudio) {
        tasks.push((async () => {
          const missingAudioIds = [...new Set(tracks.filter((t) => t.energy == null || t.bpm == null).map((t) => t.uri?.split(":")[2]).filter(Boolean))];
          if (!missingAudioIds.length) return;
          addProgTotal(missingAudioIds.length);
          let lastDone = 0;
          const { features: f } = await audioFeatures(missingAudioIds, (d) => {
            const delta = d - lastDone;
            if (delta > 0) {
              lastDone = d;
              bumpProg(delta);
            }
          }, signal);
          for (const t of tracks) {
            const a = f[t.uri?.split(":")[2]];
            if (!a) continue;
            if (t.bpm == null && a.tempo != null) t.bpm = a.tempo;
            if (!t.cam) {
              const c = Core.camelot(a.key, a.mode);
              if (c) {
                t.cam = c;
                t.keySource = "v1";
              }
            }
            t.energy ??= a.energy ?? null;
            t.danceability ??= a.danceability ?? null;
            t.valence ??= a.valence ?? null;
            t.acousticness ??= a.acousticness ?? null;
            t.instrumentalness ??= a.instrumentalness ?? null;
            t.speechiness ??= a.speechiness ?? null;
            t.loudness ??= a.loudness ?? null;
            t.liveness ??= a.liveness ?? null;
            t.timeSignature ??= a.time_signature ?? null;
          }
          if (!signal?.aborted) onPartial?.("audio");
        })());
      }
      if (needMonthlyListeners) {
        tasks.push((async () => {
          const aids = [...new Set(tracks.map((t) => {
            const first = t.artistIds?.[0] || "";
            return /^spotify:artist:[a-zA-Z0-9]+$/.test(first) ? first.split(":")[2] : /^[a-zA-Z0-9]{22}$/.test(first) ? first : null;
          }).filter(Boolean))];
          const mlKeys = aids.map((id) => "ml:" + id);
          const cached = await cacheGet(mlKeys).catch(() => ({}));
          const missing = aids.filter((id) => !Number.isFinite(cached["ml:" + id]));
          addProgTotal(missing.length);
          if (missing.length && Spicetify2.GraphQL?.Request && Spicetify2.GraphQL?.Definitions?.queryArtistOverview) {
            let idx = 0;
            const workers = Array.from({ length: Math.min(14, missing.length) }, async () => {
              while (idx < missing.length) {
                checkAborted(signal);
                const id = missing[idx++];
                try {
                  const res = await Promise.race([
                    Spicetify2.GraphQL.Request(Spicetify2.GraphQL.Definitions.queryArtistOverview, { uri: "spotify:artist:" + id, locale: "", includePrerelease: false }),
                    new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 5e3))
                  ]);
                  const raw = Number(res?.data?.artistUnion?.stats?.monthlyListeners);
                  if (Number.isFinite(raw) && raw >= 0) {
                    cached["ml:" + id] = raw;
                    fresh["ml:" + id] = raw;
                  }
                } catch (e) {
                  if (signal?.aborted || isAbortError(e)) throw abortError();
                }
                bumpProg(1);
              }
            });
            await Promise.all(workers);
          }
          for (const t of tracks) {
            const first = t.artistIds?.[0] || "";
            const aid = /^spotify:artist:[a-zA-Z0-9]+$/.test(first) ? first.split(":")[2] : /^[a-zA-Z0-9]{22}$/.test(first) ? first : null;
            if (aid && Number.isFinite(cached["ml:" + aid])) t.monthlyListeners = cached["ml:" + aid];
          }
          if (!signal?.aborted) onPartial?.("monthlyListeners");
        })());
      }
      if (needAlbumColor) {
        tasks.push((async () => {
          const urls = [...new Set(tracks.map((t) => t.albumImage).filter(Boolean))];
          const colKeys = urls.map((u) => "col:" + u);
          const cached = await cacheGet(colKeys).catch(() => ({}));
          const missing = urls.filter((u) => !cached["col:" + u]);
          addProgTotal(missing.length);
          let idx = 0;
          const workers = Array.from({ length: Math.min(16, missing.length) }, async () => {
            while (idx < missing.length) {
              checkAborted(signal);
              const url = missing[idx++];
              const col = await extractImageColor(url);
              if (col) {
                cached["col:" + url] = col;
                fresh["col:" + url] = col;
              }
              bumpProg(1);
            }
          });
          await Promise.all(workers);
          for (const t of tracks) {
            if (t.albumImage && cached["col:" + t.albumImage]) t.albumColor = cached["col:" + t.albumImage];
          }
          if (!signal?.aborted) onPartial?.("albumColor");
        })());
      }
      try {
        await Promise.all(tasks);
      } finally {
        if (Object.keys(fresh).length) {
          cachePut(fresh).catch(() => {
          });
        }
      }
      return tracks;
    }
    return {
      token,
      abortError,
      isAbortError,
      checkAborted,
      sleep,
      audioFeatures,
      supported,
      loadTracks,
      describe,
      enrichTrackStats
    };
  }

  // src/extension/hub.js
  function createHubController({
    Platform,
    playlists,
    WayfinderUI: WayfinderUI2,
    loadTray,
    start,
    filterPlaylist,
    sortOrShufflePlaylist,
    dedupePlaylist,
    tuneTransitions,
    openCrawler,
    addToTray
  }) {
    function activePlaylistUri() {
      const path = Platform.History?.location?.pathname || window.location?.pathname || "";
      const m = /^\/playlist\/([a-zA-Z0-9]+)/.exec(path);
      return m ? `spotify:playlist:${m[1]}` : null;
    }
    function makeHubContext(uri, meta = null) {
      const trayCount = loadTray().length;
      if (!uri) {
        return {
          uri: null,
          name: "Wayfinder",
          trayCount,
          onOpenTray: () => openCrawler([])
        };
      }
      return {
        uri,
        name: meta?.name || "Current playlist",
        canEdit: meta?.canEdit,
        isMix: !!meta?.isMix,
        customMix: !!meta?.customMix,
        canResume: playlists.canResume(uri),
        resumeInfo: playlists.resumeInfo?.(uri) ?? null,
        canUndo: playlists.canUndo(uri),
        trayCount,
        onMixExisting: () => start(uri, true),
        onMixCopy: () => start(uri, false),
        onSortShuffle: (metric) => playlists.run(uri, () => sortOrShufflePlaylist(uri, metric)),
        onDedupe: () => playlists.run(uri, () => dedupePlaylist(uri)),
        onGenreFilter: () => playlists.run(uri, () => filterPlaylist(uri, "genre")),
        onVibeFilter: () => playlists.run(uri, () => filterPlaylist(uri, "vibe")),
        onCustomFilter: (preset) => playlists.run(uri, () => filterPlaylist(uri, "custom", preset)),
        onFilter: () => playlists.run(uri, () => filterPlaylist(uri, "custom")),
        onAutoTune: () => playlists.run(uri, () => tuneTransitions(uri, { autoApply: true, notify: true })),
        onTune: () => playlists.run(uri, () => tuneTransitions(uri)),
        onResume: () => playlists.run(uri, () => playlists.recover(uri, false)),
        onRollback: () => playlists.run(uri, () => playlists.recover(uri, true)),
        onUndo: () => playlists.run(uri, () => playlists.restore(uri)),
        onCrawlHere: () => openCrawler([uri]),
        onAddTray: async () => {
          await addToTray([uri]);
          refreshOpenHub();
        },
        onOpenTray: () => openCrawler([])
      };
    }
    async function loadHubMeta(uri) {
      if (!uri) return null;
      try {
        const m = await Platform.PlaylistAPI.getMetadata(uri);
        if (!m) return null;
        const isMix = m.formatListData?.attributes?.mix === "true";
        const canEdit = typeof m.canEditItems === "boolean" ? m.canEditItems : m.canAdd ?? m.isOwnedBySelf;
        return {
          name: m.name,
          canEdit,
          isMix,
          customMix: m.isOwnedBySelf === true && isMix && m.formatListData?.attributes?.["mix-type"] !== "only-auto"
        };
      } catch {
        return null;
      }
    }
    let hubReqSeq = 0;
    async function refreshOpenHub() {
      if (!WayfinderUI2.isHubOpen?.()) return;
      const uri = activePlaylistUri();
      const seq = ++hubReqSeq;
      const meta = uri ? await loadHubMeta(uri) : null;
      if (seq === hubReqSeq && activePlaylistUri() === uri && WayfinderUI2.isHubOpen?.()) {
        WayfinderUI2.refreshHub?.(makeHubContext(uri, meta));
      }
    }
    async function openHub(preferredTab) {
      const uri = activePlaylistUri();
      WayfinderUI2.toggleHub?.(makeHubContext(uri), preferredTab);
      if (!uri || !WayfinderUI2.isHubOpen?.()) return;
      const seq = ++hubReqSeq;
      const meta = await loadHubMeta(uri);
      if (seq === hubReqSeq && activePlaylistUri() === uri && WayfinderUI2.isHubOpen?.()) {
        WayfinderUI2.refreshHub?.(makeHubContext(uri, meta));
      }
    }
    function isOwnNode(node) {
      if (!node || node.nodeType !== 1) return false;
      return Boolean(
        node.classList?.contains("wayfinder-hub") || node.classList?.contains("wayfinder-stack") || node.classList?.contains("wayfinder-bar-btn") || node.classList?.contains("wayfinder-year") || node.closest?.(".wayfinder-hub, .wayfinder-stack, .wayfinder-confirm, .wayfinder-year")
      );
    }
    function syncBarAndHub() {
      if (typeof document.querySelector !== "function") return;
      const uri = activePlaylistUri();
      const bar = document.querySelector('[data-testid="action-bar-row"]');
      if (bar && uri) {
        let btn = bar.querySelector(".wayfinder-bar-btn");
        if (!btn) {
          const created = document.createElement("button");
          created.type = "button";
          created.className = "wayfinder-bar-btn";
          created.setAttribute("aria-label", "Open Wayfinder Hub");
          const mark = document.createElement("i");
          mark.className = "wayfinder-mark";
          mark.style.cssText = "width:26px;height:16px";
          const lbl = document.createElement("span");
          lbl.textContent = "Wayfinder";
          const dot2 = document.createElement("span");
          dot2.className = "wayfinder-bar-dot";
          dot2.style.display = "none";
          created.append(mark, lbl, dot2);
          created.onclick = () => openHub();
          bar.append(created);
          btn = created;
        }
        const dot = btn.querySelector(".wayfinder-bar-dot");
        const wantDisplay = playlists.canResume(uri) ? "" : "none";
        if (dot instanceof HTMLElement && dot.style.display !== wantDisplay) dot.style.display = wantDisplay;
      }
    }
    if (typeof MutationObserver === "function" && typeof document.querySelector === "function") {
      let barTimer = null;
      const scheduleBar = () => {
        if (barTimer) return;
        barTimer = setTimeout(() => {
          barTimer = null;
          syncBarAndHub();
        }, 250);
      };
      const obs = new MutationObserver((muts) => {
        const uri = activePlaylistUri();
        if (!uri) return;
        if (Array.isArray(muts) && muts.length) {
          const relevant = muts.some((m) => {
            if (isOwnNode(m.target)) return false;
            const touched = [...m.addedNodes || [], ...m.removedNodes || []];
            if (touched.length && touched.every(isOwnNode)) return false;
            return true;
          });
          if (!relevant) return;
        }
        const bar = document.querySelector('[data-testid="action-bar-row"]');
        if (bar && bar.querySelector(".wayfinder-bar-btn")) return;
        scheduleBar();
      });
      const target = document.querySelector(".Root__main-view") || document.body;
      if (target) obs.observe(target, { childList: true, subtree: true });
      Platform.History?.listen?.(() => {
        WayfinderUI2.closeHub?.();
        scheduleBar();
      });
      scheduleBar();
    }
    return { activePlaylistUri, makeHubContext, loadHubMeta, openHub, syncBarAndHub, refreshOpenHub };
  }

  // src/extension/order-worker.js
  function createOrderRunner(Core, { workerThreshold = 150 } = {}) {
    let workerSupported = true;
    let jobCounter = 0;
    function makeAbortError() {
      const err = Error("Cancelled");
      err.name = "AbortError";
      return err;
    }
    async function runInWorker(tracks, opts) {
      const signal = opts?.signal || null;
      if (signal?.aborted) throw makeAbortError();
      const factorySrc = Core._factory.toString();
      const workerCode = `
      const Core = (${factorySrc})();
      self.onmessage = async (ev) => {
        const { id, tracks, opts } = ev.data;
        try {
          const order = await Core.order(tracks, opts);
          self.postMessage({ id, ok: true, order });
        } catch (err) {
          self.postMessage({ id, ok: false, error: err?.message || String(err) });
        }
      };
    `;
      const blob = new Blob([workerCode], { type: "application/javascript" });
      const url = URL.createObjectURL(blob);
      let worker = null;
      try {
        worker = new Worker(url);
      } catch {
        URL.revokeObjectURL(url);
        workerSupported = false;
        return null;
      }
      const id = ++jobCounter;
      const { signal: _ignored, ...serializableOpts } = opts || {};
      return new Promise((resolve, reject) => {
        let settled = false;
        const cleanup = () => {
          if (signal) signal.removeEventListener?.("abort", onAbort);
          try {
            worker?.terminate();
          } catch {
          }
          try {
            URL.revokeObjectURL(url);
          } catch {
          }
        };
        const onAbort = () => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(makeAbortError());
        };
        if (signal) {
          if (signal.aborted) {
            onAbort();
            return;
          }
          signal.addEventListener?.("abort", onAbort, { once: true });
        }
        worker.onmessage = (ev) => {
          if (settled || ev?.data?.id !== id) return;
          settled = true;
          cleanup();
          if (ev.data.ok && Array.isArray(ev.data.order)) resolve(ev.data.order);
          else reject(Error(ev.data.error || "Worker ordering failed"));
        };
        worker.onerror = () => {
          if (settled) return;
          settled = true;
          workerSupported = false;
          cleanup();
          resolve(null);
        };
        try {
          worker.postMessage({ id, tracks, opts: serializableOpts });
        } catch {
          if (!settled) {
            settled = true;
            workerSupported = false;
            cleanup();
            resolve(null);
          }
        }
      });
    }
    async function runOrder(tracks, opts = {}) {
      const usesDefaultOrder = !Core?._defaultOrder || Core.order === Core._defaultOrder;
      const canUseWorker = workerSupported && usesDefaultOrder && Array.isArray(tracks) && tracks.length >= workerThreshold && typeof Core?._factory === "function" && typeof Worker === "function" && typeof Blob === "function" && typeof URL?.createObjectURL === "function";
      if (canUseWorker) {
        const workerResult = await runInWorker(tracks, opts);
        if (Array.isArray(workerResult)) return workerResult;
      }
      if (opts?.signal?.aborted) throw makeAbortError();
      return Core.order(tracks, opts);
    }
    return { runOrder };
  }

  // src/extension/index.js
  async function initExtension({
    WayfinderCore: WayfinderCore3,
    WayfinderCrawler: WayfinderCrawler2,
    WayfinderCrawlerAdapter: WayfinderCrawlerAdapter2,
    WayfinderTransitions: WayfinderTransitions3,
    WayfinderFilter: WayfinderFilter3,
    WayfinderSort: WayfinderSort3,
    WayfinderDedupe: WayfinderDedupe3,
    WayfinderUI: WayfinderUI2,
    WayfinderPlaylist: WayfinderPlaylist2
  }) {
    while (!window.Spicetify?.Platform?.PlaylistAPI || !Spicetify.ContextMenu || !Spicetify.showNotification || !Spicetify.URI) {
      await new Promise((r) => setTimeout(r, 300));
    }
    const { Platform, URI } = Spicetify;
    const Core = WayfinderCore3;
    const playlists = WayfinderPlaylist2;
    const say = (msg, isError = false) => Spicetify.showNotification(`Wayfinder: ${msg}`, isError);
    const log = (...a) => console.log("[Wayfinder]", ...a);
    const { runOrder } = createOrderRunner(Core);
    const { cacheGet, cachePut, creditsCache } = createCache();
    const {
      token,
      isAbortError,
      checkAborted,
      audioFeatures,
      supported,
      loadTracks,
      describe,
      enrichTrackStats
    } = createAudioClient({ Platform, Spicetify, Core, playlists, cacheGet, cachePut, say });
    function matchesCopy(items, uris) {
      return items.length === uris.length && items.every((item, i) => item.uri === uris[i]);
    }
    async function createPlaylist(sources, name, uris) {
      if (!uris.length) throw Error("No tracks to copy");
      const uri = await Platform.RootlistAPI.createPlaylist(name, { before: "start" });
      if (!uri || !URI.isPlaylistV1OrV2(uri) || sources.some((source) => source.split(":").pop() === uri.split(":").pop()))
        throw Error("could not verify the new playlist");
      await new Promise((r) => setTimeout(r, 300));
      try {
        for (let i = 0; i < uris.length; i += 100) {
          await Platform.PlaylistAPI.add(uri, uris.slice(i, i + 100), { after: "end" });
          if (i + 100 < uris.length) await new Promise((r) => setTimeout(r, 80));
        }
      } catch (e) {
        throw Error(`copy created but may be incomplete. ${e.message}`);
      }
      for (const delay of [120, 250, 500, 1e3, 1800]) {
        await new Promise((resolve) => setTimeout(resolve, delay));
        try {
          if (matchesCopy((await playlists.read(uri)).items, uris)) return uri;
        } catch (error) {
          log("Waiting for copy", error.message);
        }
      }
      throw Error("Copy created, but Spotify did not confirm every track in order. Check Custom order.");
    }
    function validateOrder(tracks, order) {
      if (!Array.isArray(order) || order.length !== tracks.length || new Set(order).size !== tracks.length || order.some((i) => !Number.isInteger(i) || i < 0 || i >= tracks.length))
        throw Error("could not order every track");
    }
    const mixSnapshots = /* @__PURE__ */ new Map();
    const trackDigest = (t) => ({
      uri: t.uri,
      bpm: t.bpm,
      cam: Core.camStr(t.cam),
      ks: t.keySource,
      e: t.energy,
      d: t.danceability,
      v: t.valence,
      ac: t.acousticness,
      in: t.instrumentalness,
      sp: t.speechiness,
      ld: t.loudness,
      yr: t.year,
      dur: t.durationMs,
      cIn: t.cueFadeIn,
      cOut: t.cueFadeOut,
      voc: t.vocalActivity,
      mix: t.mixable
    });
    async function mix(uri, existing, opts = {}) {
      const ac = typeof AbortController === "function" ? new AbortController() : null;
      const cancelOpts = ac ? { onCancel: () => ac.abort() } : void 0;
      let meta, tracks;
      try {
        WayfinderUI2.progress(uri, "Reading playlist", "Checking tracks\u2026", null, cancelOpts);
        meta = existing ? await playlists.read(uri, true) : await Platform.PlaylistAPI.getMetadata(uri);
        checkAborted(ac?.signal);
        if (!meta || existing && !Array.isArray(meta.items)) throw Error("could not read playlist");
        const progress = (done, total) => WayfinderUI2.progress(uri, "Analyzing tracks", `${meta.name} \xB7 ${done} / ${total}`, total ? done / total * 100 : null, cancelOpts);
        tracks = existing ? await describe(meta.items.filter(supported), progress, ac?.signal) : await loadTracks(uri, progress, ac?.signal);
      } catch (e) {
        if (isAbortError(e)) {
          WayfinderUI2.clear(uri);
          say("Cancelled");
          return;
        }
        throw e;
      }
      if (tracks.length < 3) return say("this playlist needs at least 3 tracks", true);
      const dna = Core.analyzePlaylist ? Core.analyzePlaylist(tracks) : null;
      const defaultGroupByVibe = typeof opts.groupByVibe === "boolean" ? opts.groupByVibe : !!(dna && (dna.effectiveVibes >= 2 || dna.mixProfile === "open_format"));
      const before = Core.check(tracks, tracks.map((_, i) => i), { dna });
      const prevSnap = mixSnapshots.get(uri.split(":").pop());
      if (prevSnap && prevSnap.fluidityScore !== before.fluidityScore) {
        const orderDiffIdx = tracks.findIndex((t, i) => t.uri !== prevSnap.digests[i]?.uri);
        const fieldDiffs = [];
        if (orderDiffIdx === -1 && tracks.length === prevSnap.digests.length) {
          for (let i = 0; i < tracks.length && fieldDiffs.length < 5; i++) {
            const cur = trackDigest(tracks[i]), prev = prevSnap.digests[i];
            const changed = Object.keys(cur).filter((k) => cur[k] !== prev[k]);
            if (changed.length) fieldDiffs.push({ i, uri: cur.uri, changed, prev, cur });
          }
        }
        log("fluidity diff diagnostic", {
          expected: prevSnap.fluidityScore,
          actual: before.fluidityScore,
          prevProfile: prevSnap.profile,
          curProfile: dna?.mixProfile,
          lenDiff: [prevSnap.digests.length, tracks.length],
          orderDiffIdx,
          fieldDiffs
        });
      }
      const slots = existing ? meta.items.flatMap((item, i) => supported(item) ? [i + 1] : []) : null;
      async function calculate(preset2, groupByVibe = defaultGroupByVibe) {
        const order2 = await runOrder(tracks, { ...opts, preset: preset2, groupByVibe, dna });
        validateOrder(tracks, order2);
        const cues2 = Core.analyzeTransitions(tracks, order2).flatMap((cue) => {
          const i = cue.index;
          if (slots && slots[i] !== slots[i - 1] + 1) return [];
          return [{ ...cue, index: slots ? slots[i - 1] : i }];
        });
        return { preset: preset2, groupByVibe, order: order2, before: preset2 === "auto" ? before : Core.check(tracks, tracks.map((_, i) => i), { dna, preset: preset2 }), report: Core.check(tracks, order2, { dna, preset: preset2 }), opening: order2.slice(0, 3).map((i, j) => ({ ...tracks[i], position: slots?.[j] ?? j + 1 })), cues: cues2 };
      }
      WayfinderUI2.progress(uri, "Finding the best order", `${meta.name} \xB7 ${tracks.length} tracks`);
      const first = await calculate(Core.ARC_PRESETS.includes(opts.preset) ? opts.preset : "auto", defaultGroupByVibe);
      WayfinderUI2.clear(uri);
      const review = await WayfinderUI2.confirm(
        meta.name,
        existing ? "Mix existing playlist" : "Create mixed copy",
        tracks.length,
        { first, before, calculate, existing, dna }
      );
      if (!review) return;
      const { order, report, preset, cues } = review;
      let newUri;
      if (existing) {
        let next = 0;
        const target = meta.items.map((item) => supported(item) ? tracks[order[next++]] : item);
        if (!await playlists.applyConfirmed(uri, meta, target)) return;
        mixSnapshots.set(uri.split(":").pop(), {
          fluidityScore: report.fluidityScore,
          profile: dna?.mixProfile,
          digests: order.map((i) => trackDigest(tracks[i]))
        });
      } else {
        WayfinderUI2.progress(uri, "Creating mixed copy", meta.name);
        newUri = await createPlaylist([uri], `Wayfinder \u2014 ${meta.name}`, order.map((i) => tracks[i].uri));
        mixSnapshots.set(newUri.split(":").pop(), {
          fluidityScore: report.fluidityScore,
          profile: dna?.mixProfile,
          digests: order.map((i) => trackDigest(tracks[i]))
        });
        Platform.History.push(URI.fromString(newUri).toURLPath(true));
      }
      window.Wayfinder.lastPlan = cues;
      window.Wayfinder.lastDNA = dna;
      log("done", {
        tracks: tracks.length,
        preset,
        profile: dna?.mixProfile,
        autoPreset: dna?.recommendedPreset,
        beforeFluidity: before.fluidityScore,
        afterFluidity: report.fluidityScore,
        v2Keys: tracks.filter((t) => t.keySource === "v2").length,
        bpmCount: tracks.filter((t) => t.bpm != null).length,
        cueCount: tracks.filter((t) => t.cueFadeIn != null || t.cueFadeOut != null).length,
        ...report,
        manualCues: (cues || []).filter((c) => c.manual).length
      });
      let tunedCount = 0;
      let tuneSkipped = false;
      if (existing && meta.customMix && hasMixingApi()) {
        try {
          tunedCount = await tuneTransitions(uri, { autoApply: true, audioTracks: tracks }) || 0;
        } catch (tuneErr) {
          tuneSkipped = true;
          log("auto-tune skipped", tuneErr?.message || tuneErr);
        }
      }
      const tuneSuffix = tunedCount > 0 ? ` \xB7 ${tunedCount} transition${tunedCount === 1 ? "" : "s"} tuned` : "";
      const summaryText = `${tracks.length} tracks \xB7 ${report.fluidityScore == null ? "limited data" : "fluidity " + report.fluidityScore + "/100"}${tuneSuffix}`;
      say(`${existing ? tunedCount > 0 ? "Mix complete" : "Playlist order verified" : "Mixed copy created"} \xB7 ${summaryText}`);
      const targetUri = existing ? uri : newUri;
      const bannerActions = [];
      if (existing) {
        bannerActions.push({ label: "Undo", onClick: () => playlists.run(uri, () => playlists.restore(uri)) });
      }
      if (existing && meta.customMix) {
        bannerActions.push({ label: tunedCount > 0 ? "Review transitions" : "Tune transitions", primary: !tunedCount || tuneSkipped, onClick: () => playlists.run(uri, () => tuneTransitions(uri)) });
      }
      if (targetUri && bannerActions.length) {
        WayfinderUI2.banner?.(targetUri, {
          tone: "ok",
          title: existing ? tunedCount > 0 ? "Mix complete" : "Playlist order verified" : "Mixed copy created",
          detail: `${meta.name} \xB7 ${summaryText}`,
          actions: bannerActions
        });
      }
      syncBarAndHub();
      refreshOpenHub();
      return { newUri, order, tracks, preset, cues, dna, ...report };
    }
    const start = (uri, existing = false, opts = {}) => playlists.run(uri, () => mix(uri, existing, opts));
    const TRAY_KEY = "dj-mix-seed-tray";
    function loadTray() {
      try {
        return JSON.parse(sessionStorage.getItem(TRAY_KEY) || "[]");
      } catch {
        return [];
      }
    }
    function saveTray(list) {
      try {
        sessionStorage.setItem(TRAY_KEY, JSON.stringify(list));
      } catch {
      }
    }
    function seedTypeFromUri(uri) {
      if (URI.isTrack(uri)) return "track";
      if (URI.isArtist(uri)) return "artist";
      if (URI.isPlaylistV1OrV2(uri)) return "playlist";
      return null;
    }
    let sharedCrawlerAdapter = null;
    const getCrawlerAdapter = () => {
      if (!sharedCrawlerAdapter) {
        sharedCrawlerAdapter = WayfinderCrawlerAdapter2.create({
          Spicetify,
          Core,
          Crawler: WayfinderCrawler2,
          audioFeatures,
          getToken: token,
          creditsCache,
          log
        });
      }
      return sharedCrawlerAdapter;
    };
    async function tagGenres(tracks, progress, cancelled) {
      const adapter = getCrawlerAdapter();
      const tags = /* @__PURE__ */ new Map();
      const ids = [...new Set(tracks.flatMap((t) => t.artistIds).filter((id) => /^spotify:artist:[a-zA-Z0-9]+$/.test(id)))];
      const cacheKeys = ids.map((id) => "gn:" + id.split(":")[2]);
      const cached = await cacheGet(cacheKeys).catch(() => ({}));
      const fresh = /* @__PURE__ */ Object.create(null);
      const missing = [];
      for (const id of ids) {
        const aid = id.split(":")[2];
        if (Array.isArray(cached["gn:" + aid])) tags.set(id, cached["gn:" + aid]);
        else missing.push(id);
      }
      if (tags.size) progress(tags.size, ids.length);
      try {
        if (missing.length) {
          const batches = [];
          for (let i = 0; i < missing.length; i += 50) batches.push(missing.slice(i, i + 50));
          let bIdx = 0;
          await Promise.all(Array.from({ length: Math.min(6, batches.length) }, async () => {
            while (bIdx < batches.length && !cancelled()) {
              const batch = batches[bIdx++];
              const rawIds = batch.map((u) => u.split(":")[2]);
              let json = null;
              if (Spicetify.CosmosAsync?.get) {
                try {
                  const res = await Spicetify.CosmosAsync.get(`https://api.spotify.com/v1/artists?ids=${rawIds.join(",")}`);
                  if (res?.artists) json = res;
                } catch {
                }
              }
              if (!json) {
                try {
                  const tok = await token();
                  const res = await fetch(`https://api.spotify.com/v1/artists?ids=${rawIds.join(",")}`, {
                    headers: { Authorization: `Bearer ${tok}` }
                  });
                  if (res.ok) json = await res.json();
                } catch {
                }
              }
              for (const art of json?.artists || []) {
                if (!art?.id) continue;
                const u = "spotify:artist:" + art.id;
                const g = Array.isArray(art.genres) ? art.genres.filter((x) => typeof x === "string" && x.trim()) : [];
                tags.set(u, g);
                fresh["gn:" + art.id] = g;
                progress(tags.size, ids.length);
              }
            }
          }));
        }
        const stillMissing = ids.filter((id) => !tags.has(id));
        let cursor = 0;
        await Promise.all(Array.from({ length: Math.min(10, stillMissing.length) }, async () => {
          while (cursor < stillMissing.length && !cancelled()) {
            const id = stillMissing[cursor++];
            const genres = await adapter.getArtistGenres(id);
            const list = Array.isArray(genres) ? genres : [];
            tags.set(id, list);
            fresh["gn:" + id.split(":")[2]] = list;
            progress(tags.size, ids.length);
          }
        }));
      } finally {
        if (Object.keys(fresh).length) cachePut(fresh).catch(() => {
        });
      }
      return tracks.map((t) => ({
        ...t,
        genres: [...new Set(t.artistIds.flatMap((id) => tags.get(id) || []))],
        genresIncomplete: !t.artistIds.length || t.artistIds.length < t.artists.length || t.artistIds.some((id) => !tags.get(id)?.length)
      }));
    }
    async function queueTracks(uris, playFirst = false) {
      if (!uris.length) throw Error("No tracks to queue");
      const player = Platform.PlayerAPI;
      const add = Spicetify.addToQueue?.bind(Spicetify) ?? player?.addToQueue?.bind(player);
      const pending = uris.slice(playFirst ? 1 : 0);
      if (pending.length && !add) throw Error("Queue API unavailable in this Spotify client");
      if (playFirst) {
        if (!player?.play) throw Error("Playback unavailable in this Spotify client");
        await player.play({ uri: uris[0] });
      }
      for (let i = 0; i < pending.length; i += 100) {
        try {
          await add(pending.slice(i, i + 100).map((uri) => ({ uri })));
        } catch {
          throw Error("Queue update interrupted. Check the queue before trying again.");
        }
      }
      return uris.length;
    }
    async function loadPlaylistTracksForTools(uri, opts = {}) {
      const ac = typeof AbortController === "function" ? new AbortController() : null;
      const cancelOpts = ac ? { onCancel: () => ac.abort() } : void 0;
      let snapshot, rows, tracks;
      try {
        WayfinderUI2.progress(uri, "Reading playlist", "Checking track metadata\u2026", null, cancelOpts);
        snapshot = await playlists.read(uri, true, { allowReadOnly: true });
        checkAborted(ac?.signal);
        rows = snapshot.items.filter((t) => supported(t) && !t.isLocal && !t.is_local);
        tracks = await describe(rows, (n, total) => WayfinderUI2.progress(uri, "Analyzing tracks", n + " / " + total, total ? n / total * 100 : null, cancelOpts), ac?.signal, opts);
      } catch (e) {
        if (isAbortError(e)) {
          WayfinderUI2.clear(uri);
          say("Cancelled");
          return null;
        }
        throw e;
      }
      WayfinderUI2.clear(uri);
      if (!tracks.length) throw Error("No supported tracks found");
      tracks.forEach((track, i) => {
        track.artistIds = (rows[i].artists || []).map((a) => a.uri || (/^[a-zA-Z0-9]{22}$/.test(a.id) ? "spotify:artist:" + a.id : null)).filter(Boolean);
      });
      const exclusionTracks = async (value) => {
        const id = /^(?:spotify:playlist:|https:\/\/open\.spotify\.com\/playlist\/)([a-zA-Z0-9]{22})(?:\?.*)?$/.exec(value.trim())?.[1];
        if (!id) throw Error("Paste a Spotify playlist link or URI");
        const other = await playlists.read("spotify:playlist:" + id, false, { allowReadOnly: true });
        return new Set(other.items.map((item) => item.uri));
      };
      const playTrack = async (trackUri) => {
        try {
          if (Spicetify.Player?.playUri) await Spicetify.Player.playUri(trackUri);
          else await Platform.PlayerAPI.play({ uri: trackUri });
        } catch {
          say("Could not play this track");
        }
      };
      return { snapshot: { ...snapshot, playTrack, exclusionTracks }, rows, tracks };
    }
    function makeEnricher() {
      return (list, flags, onProg, isCancelled, onPartial) => {
        const ac = typeof AbortController === "function" ? new AbortController() : null;
        const poll = ac && isCancelled ? setInterval(() => {
          if (isCancelled()) ac.abort();
        }, 150) : null;
        return enrichTrackStats(list, flags, onProg, ac?.signal, onPartial).finally(() => {
          if (poll) clearInterval(poll);
        });
      };
    }
    async function sortOrShufflePlaylist(uri, metric = "playcount") {
      const needsAudio = WayfinderSort3.needsFor(metric)?.needAudio === true;
      const loaded = await loadPlaylistTracksForTools(uri, { skipAudioFetch: !needsAudio });
      if (!loaded) return;
      const { snapshot, tracks } = loaded;
      const choice = await WayfinderUI2.sortModal(snapshot, tracks, makeEnricher(), metric);
      if (!choice) return;
      const { destination, order, name, mode } = choice;
      validateOrder(tracks, order);
      if (destination === "existing") {
        if (!snapshot.canEdit) throw Error("You do not have edit rights on this playlist");
        let next = 0;
        const target = snapshot.items.map((item) => supported(item) && !item.isLocal && !item.is_local ? tracks[order[next++]] : item);
        if (!await playlists.applyConfirmed(uri, snapshot, target)) return;
        say(`${mode === "shuffle" ? "Shuffled" : "Sorted"} ${tracks.length} tracks in place \xB7 Date added preserved`);
        syncBarAndHub();
        refreshOpenHub();
      } else if (destination === "queue") {
        const n = await queueTracks(order.map((i) => tracks[i].uri), false);
        say(`Added ${n} tracks to Queue`);
      } else {
        WayfinderUI2.progress(uri, "Creating playlist copy", name);
        const copy = await createPlaylist([uri], name, order.map((i) => tracks[i].uri));
        WayfinderUI2.clear(uri);
        Platform.History.push(URI.fromString(copy).toURLPath(true));
        say(`Created "${name}" \xB7 ${tracks.length} tracks`);
      }
    }
    async function quickShuffleAndPlay(uri, shuffleMode = "artist") {
      const loaded = await loadPlaylistTracksForTools(uri, { skipAudioFetch: shuffleMode !== "vibe_flow" });
      if (!loaded) return;
      const { tracks } = loaded;
      const order = WayfinderSort3.smartShuffle(tracks, { mode: shuffleMode, Core });
      const n = await queueTracks(order.map((i) => tracks[i].uri), true);
      say(`${shuffleMode === "vibe_flow" ? "Vibe & Flow" : "Smart"} Shuffle playing \xB7 ${n} tracks queued`);
    }
    async function dedupePlaylist(uri) {
      const loaded = await loadPlaylistTracksForTools(uri, { skipAudioFetch: true });
      if (!loaded) return;
      const { snapshot, tracks } = loaded;
      const choice = await WayfinderUI2.dedupeModal(snapshot, tracks, makeEnricher());
      if (!choice) return;
      const { destination, keep, remove, name } = choice;
      if (!remove.length) return say("No duplicates to remove");
      if (destination === "existing") {
        if (!snapshot.canEdit) throw Error("You do not have edit rights on this playlist");
        if (!await WayfinderUI2.reviewRemoval(snapshot, remove)) return;
        WayfinderUI2.progress(uri, "Removing duplicates", `Removing ${remove.length} tracks\u2026`);
        await WayfinderFilter3.removeVerified(uri, snapshot, remove, playlists, Platform.PlaylistAPI);
        WayfinderUI2.clear(uri);
        playlists.forgetOrder(uri);
        say(`Removed ${remove.length} duplicate${remove.length === 1 ? "" : "s"} \xB7 ${keep.length} tracks kept with Date added preserved`);
        syncBarAndHub();
        refreshOpenHub();
      } else {
        const archive = destination === "archive";
        WayfinderUI2.progress(uri, archive ? "Archiving selected tracks" : "Creating clean copy", name);
        const copy = await createPlaylist([uri], name, (archive ? remove : keep).map((t) => t.uri));
        WayfinderUI2.clear(uri);
        Platform.History.push(URI.fromString(copy).toURLPath(true));
        say(archive ? `Archived ${remove.length} tracks \xB7 Original unchanged` : `Clean copy verified \xB7 ${keep.length} tracks (${remove.length} duplicates removed)`);
      }
    }
    async function filterPlaylist(uri, kind = "custom", preset = "") {
      const loaded = await loadPlaylistTracksForTools(uri, { skipAudioFetch: kind !== "vibe" });
      if (!loaded) return;
      const { snapshot, tracks } = loaded;
      let choice;
      if (kind === "genre") choice = await WayfinderUI2.genreFilterModal(snapshot, tracks, tagGenres);
      else if (kind === "vibe") choice = await WayfinderUI2.vibeFilterModal(snapshot, tracks);
      else {
        if (preset === "only" || preset === "exclude") await enrichTrackStats(tracks, { needLiked: true });
        choice = await WayfinderUI2.customFilterModal(snapshot, tracks, makeEnricher(), preset);
      }
      if (!choice) return;
      const { rules, classified, existing, destination, name, sortMetric, sortDir } = choice;
      const { keep, remove, unknown } = WayfinderFilter3.evaluate(classified, rules);
      const unverified = new Set(unknown.map((t) => t.uid));
      let matches = keep.filter((t) => !unverified.has(t.uid));
      if (!matches.length) throw Error("No confirmed matches");
      if (sortMetric && sortMetric !== "original") {
        const needs = WayfinderSort3.needsFor(sortMetric);
        if (needs) {
          WayfinderUI2.progress(uri, "Loading sort data", snapshot.name);
          try {
            await enrichTrackStats(matches, needs);
          } finally {
            WayfinderUI2.clear(uri);
          }
        }
        const { order, missingCount } = WayfinderSort3.sortOrder(matches, { metric: sortMetric, direction: sortDir });
        if (missingCount === matches.length) throw Error("No data for this sort. Choose another metric.");
        matches = order.map((i) => matches[i]);
      }
      if (existing) {
        if (!snapshot.canEdit || !remove.length) throw Error("No editable selection");
        if (!await WayfinderUI2.reviewRemoval(snapshot, remove, sortMetric !== "original")) return;
        WayfinderUI2.progress(uri, "Filtering playlist", "Verifying entries\u2026");
        const after = await WayfinderFilter3.removeVerified(uri, snapshot, remove, playlists, Platform.PlaylistAPI);
        WayfinderUI2.clear(uri);
        playlists.forgetOrder(uri);
        if (sortMetric && sortMetric !== "original") {
          const byUid = new Map(matches.map((t, i) => [t.uid, i]));
          const keptItems = after.items.filter((it) => byUid.has(it.uid)).sort((a, b) => byUid.get(a.uid) - byUid.get(b.uid));
          let next = 0;
          const target = after.items.map((it) => byUid.has(it.uid) ? keptItems[next++] : it);
          if (!await playlists.applyConfirmed(uri, after, target)) return;
        }
        say("Removed " + remove.length + " tracks \xB7 Remaining order verified");
        syncBarAndHub();
        refreshOpenHub();
      } else if (destination === "queue") {
        const n = await queueTracks(matches.map((t) => t.uri), false);
        say(`Added ${n} filtered tracks to Queue`);
      } else {
        WayfinderUI2.progress(uri, "Creating filtered copy", name);
        const copy = await createPlaylist([uri], name, matches.map((t) => t.uri));
        WayfinderUI2.clear(uri);
        Platform.History.push(URI.fromString(copy).toURLPath(true));
        say("Filtered copy verified \xB7 " + matches.length + " tracks");
      }
    }
    async function resolveSeedLabel(uri, type) {
      const adapter = getCrawlerAdapter();
      try {
        if (type === "track") {
          const tr = await adapter.getTrack(uri);
          if (tr?.title) return `${tr.title}${tr.artists?.[0] ? ` \u2014 ${tr.artists[0]}` : ""}`;
        } else if (type === "artist") {
          const ag = await adapter.getArtistGraph(uri);
          if (ag?.name) return ag.name;
        } else if (type === "playlist") {
          const meta = await Platform.PlaylistAPI.getMetadata(uri);
          if (meta?.name) return meta.name;
        }
      } catch {
      }
      return uri.split(":").pop();
    }
    async function addToTray(uris) {
      const tray = loadTray();
      let added = 0;
      for (const uri of uris) {
        const type = seedTypeFromUri(uri);
        if (!type || tray.some((s) => s.uri === uri)) continue;
        const name = await resolveSeedLabel(uri, type);
        tray.push({ type, uri, name });
        added++;
      }
      saveTray(tray);
      say(added ? `Added ${added} seed${added === 1 ? "" : "s"} to Crawler tray (${tray.length} total)` : `Already in Crawler tray (${tray.length} seeds)`);
    }
    let crawling = false;
    async function openCrawler(extraUris = []) {
      if (crawling) return say("Seed Crawler is already running.");
      crawling = true;
      try {
        return await runCrawler(extraUris);
      } finally {
        crawling = false;
      }
    }
    async function runCrawler(extraUris) {
      const tray = loadTray();
      const merged = [...tray];
      for (const uri of extraUris) {
        const type = seedTypeFromUri(uri);
        if (type && !merged.some((s) => s.uri === uri)) {
          merged.unshift({ type, uri, name: await resolveSeedLabel(uri, type) });
        }
      }
      const adapter = getCrawlerAdapter();
      const cfg = await WayfinderUI2.crawlerModal(merged, { onChange: saveTray, search: adapter.searchSeeds });
      if (!cfg) return;
      saveTray(cfg.seeds);
      const jobKey = "crawler:" + Date.now();
      try {
        log("crawl start", { seeds: cfg.seeds, rounds: cfg.rounds, targetSize: cfg.targetSize, mode: cfg.mode, includeSeeds: cfg.includeSeeds });
        const search = (mode) => {
          const ac = typeof AbortController === "function" ? new AbortController() : null;
          const cancelOpts = ac ? { onCancel: () => ac.abort() } : void 0;
          return WayfinderCrawler2.crawl(cfg.seeds, adapter, {
            rounds: cfg.rounds,
            targetSize: cfg.targetSize,
            mode,
            includeSeeds: cfg.includeSeeds,
            signal: ac?.signal,
            onProgress: (p) => {
              const pct = p.totalRounds ? Math.min(95, Math.round(p.round / p.totalRounds * 90)) : null;
              WayfinderUI2.progress(jobKey, `Finding tracks \xB7 Round ${p.round}/${p.totalRounds}`, `${p.phase} (${p.candidates} tracks \xB7 ${p.artistsExpanded ?? 0} artists)`, pct, cancelOpts);
            }
          });
        };
        let result = await search(cfg.mode);
        if (!result.tracks.length) {
          log("crawl empty", { stats: result.stats, diag: adapter.getDiagnostics?.() });
          throw Error(cfg.mode === "tight" ? "No verified matches in Tight. Try Balanced or different seeds." : "No tracks found from those seeds");
        }
        if (!result.stats.discoveries) throw Error("No new matches. Try Balanced or change your seeds.");
        WayfinderUI2.clear(jobKey);
        let playlistName = cfg.name;
        let finalTracks = result.tracks;
        const offerBalanced = result.tracks.length < cfg.targetSize && cfg.mode === "tight";
        if (typeof WayfinderUI2.crawlerPreviewModal === "function") {
          let preview = await WayfinderUI2.crawlerPreviewModal(cfg, result, { offerBalanced });
          if (!preview) return;
          if (preview.action === "balanced") {
            const wider = await search("balanced");
            WayfinderUI2.clear(jobKey);
            const improved = wider.stats.discoveries && wider.tracks.length > result.tracks.length;
            if (improved) result = wider;
            const subtitle = improved ? "Balanced" : "Tight \xB7 Balanced found no more tracks";
            preview = await WayfinderUI2.crawlerPreviewModal(cfg, result, { offerBalanced: false, subtitle });
            if (!preview || preview.action !== "create") return;
          }
          playlistName = preview.name || cfg.name;
          finalTracks = preview.tracks || [];
          if (!finalTracks.length) return;
        } else if (result.tracks.length < cfg.targetSize) {
          const decision = await WayfinderUI2.confirm(
            cfg.name,
            `Create ${result.tracks.length} of ${cfg.targetSize} requested tracks`,
            result.tracks.length,
            null,
            cfg.mode === "tight"
          );
          if (!decision) return;
          if (decision === "balanced") {
            const wider = await search("balanced");
            WayfinderUI2.clear(jobKey);
            const improved = wider.stats.discoveries && wider.tracks.length > result.tracks.length;
            if (improved) result = wider;
            const label = improved ? "Balanced" : "Tight \xB7 Balanced found no more tracks";
            if (!await WayfinderUI2.confirm(cfg.name, `Create ${result.tracks.length} of ${cfg.targetSize} tracks (${label})`, result.tracks.length)) return;
          }
          finalTracks = result.tracks;
        }
        let fluidityMsg = "";
        WayfinderUI2.progress(jobKey, "Creating playlist", playlistName);
        const requested = finalTracks.map((t) => t.uri);
        const sources = cfg.seeds.filter((s) => s.type === "playlist" && s.uri).map((s) => s.uri);
        const newUri = await createPlaylist(sources, playlistName, requested);
        if (cfg.autoMix && finalTracks.length >= 3) {
          WayfinderUI2.progress(jobKey, "Mixing crawled playlist", `Loading Spotify v2 audio data & ordering ${finalTracks.length} tracks\u2026`);
          await new Promise((r) => setTimeout(r, 900));
          try {
            await playlists.exclusive(newUri, async () => {
              const meta = await playlists.read(newUri, true);
              if (!matchesCopy(meta.items, requested) || !meta.items.every(supported)) throw Error("Playlist changed or contains unsupported tracks");
              const v2Tracks = await describe(meta.items);
              if (!matchesCopy(v2Tracks, requested)) throw Error("Incomplete audio metadata read");
              const dna = Core.analyzePlaylist(v2Tracks);
              const groupByVibe = !!(dna && (dna.effectiveVibes >= 2 || dna.mixProfile === "open_format"));
              const order = await runOrder(v2Tracks, { preset: "auto", groupByVibe, dna });
              validateOrder(v2Tracks, order);
              const rep = Core.check(v2Tracks, order, { dna });
              const target = order.map((i) => v2Tracks[i]);
              WayfinderUI2.clear(jobKey);
              if (await playlists.applyConfirmed(newUri, meta, target)) {
                finalTracks = order.map((i) => v2Tracks[i]);
                fluidityMsg = rep.fluidityScore == null ? " \xB7 limited data" : ` \xB7 fluidity ${rep.fluidityScore}/100`;
                mixSnapshots.set(newUri.split(":").pop(), {
                  fluidityScore: rep.fluidityScore,
                  profile: dna?.mixProfile,
                  digests: order.map((i) => trackDigest(v2Tracks[i]))
                });
              }
            });
          } catch (mixErr) {
            throw Error(`Playlist created. Auto Mix not verified. ${mixErr.message}`);
          }
        }
        Platform.History.push(URI.fromString(newUri).toURLPath(true));
        WayfinderUI2.clear(jobKey);
        const diagnostics = adapter.getDiagnostics();
        const expansion = result.stats.extraRounds ? " \xB7 +" + result.stats.extraRounds + " rounds" : "";
        const repeats = result.stats.diversityRelaxed ? " \xB7 Repeat limits eased" : "";
        const credits = diagnostics.creditsRequested ? ` \xB7 Credits ${diagnostics.creditsFound}/${diagnostics.creditsRequested}` : "";
        const audio = Math.round(result.stats.audioCoverage * 100);
        say(`Created "${playlistName}" \xB7 ${finalTracks.length} tracks \xB7 Audio coverage ${audio}%${expansion}${repeats}${credits}${fluidityMsg}`);
        log("crawl done", result.stats, adapter.getDiagnostics?.());
        return { newUri, ...result, tracks: finalTracks };
      } catch (e) {
        WayfinderUI2.clear(jobKey);
        if (isAbortError(e)) {
          say("Search cancelled");
          return;
        }
        log("crawl error", e?.message || e, adapter.getDiagnostics?.());
        say(e?.message || "crawler failed", true);
      }
    }
    function hasMixingApi() {
      const api = Platform.PlaylistMixingAPI;
      return [
        "getComposedTransitionForTrackPair",
        "getCustomTransitionForTrackPair",
        "invalidateTransitionCache",
        "setTransitionForTrack",
        "playTransitionPreview",
        "stopTransitionPreview"
      ].every((k) => typeof api?.[k] === "function");
    }
    async function tuneTransitions(uri, { autoApply = false, audioTracks = null, notify = false } = {}) {
      const api = Platform.PlaylistMixingAPI;
      const T = WayfinderTransitions3;
      if (!hasMixingApi())
        throw Error("This Spotify client does not expose the Mix editor.");
      const read = async () => {
        const snapshot = await playlists.read(uri, true);
        if (!snapshot.customMix) throw Error("Enable Mix on a playlist you own with editable transitions.");
        return snapshot.items;
      };
      if (autoApply && !notify) await new Promise((resolve) => setTimeout(resolve, 250));
      const items = await read();
      const supportedItems = items.filter(supported);
      const lyrKeys = [...new Set(supportedItems.map((it) => "lyr:" + it.uri.split(":")[2]))];
      const styles = {
        1: "Fade",
        2: "EQ swap",
        3: "Bass swap",
        4: "Bass swap + filter in",
        5: "Bass swap + filter out",
        6: "Bass swap + echo",
        8: "Filter out",
        9: "Filter in",
        10: "Filter in/out",
        11: "Cut"
      };
      const ids = Object.keys(styles).map(Number);
      const limited = (e) => Number(e?.status ?? e?.code) === 429;
      const [described, lyrStored, maxLen, styleRes] = await Promise.all([
        Array.isArray(audioTracks) && audioTracks.length ? Promise.resolve(audioTracks) : describe(supportedItems, null, null, { skipAudioFetch: true }).catch(() => []),
        cacheGet(lyrKeys).catch(() => ({})),
        api.getMaxTransitionLength?.().catch((e) => {
          if (limited(e)) throw e;
          return void 0;
        }),
        api.getStylesForPresetIds?.(ids).catch((e) => {
          if (limited(e)) throw e;
          return null;
        })
      ]);
      const audioByUri = /* @__PURE__ */ new Map();
      for (const t of described || []) {
        if (t?.uri) audioByUri.set(t.uri, t);
      }
      const withAudio = (item) => {
        const m = audioByUri.get(item?.uri);
        return m ? { ...item, bpm: m.bpm, cam: m.cam, energy: m.energy, timeSignature: m.timeSignature, instrumentalness: m.instrumentalness, speechiness: m.speechiness } : item;
      };
      const stats = { custom: 0, missing: 0, unavailable: 0, styles: [], max: maxLen };
      if (styleRes?.presetStyles?.length === ids.length)
        stats.styles = ids.filter((id, i) => styleRes.presetStyles[i]?.volumeStyle).map((id) => ({ id, name: styles[id] }));
      const lyricMem = /* @__PURE__ */ new Map();
      for (const it of supportedItems) {
        const tid = it.uri.split(":")[2];
        const rec = lyrStored["lyr:" + tid];
        if (Array.isArray(rec)) lyricMem.set(it.uri, rec);
      }
      const lyricInFlight = /* @__PURE__ */ new Map();
      const freshLyrics = /* @__PURE__ */ Object.create(null);
      let lyricCooldown = false;
      function vocals(t) {
        if (lyricMem.has(t.uri)) return Promise.resolve(lyricMem.get(t.uri));
        if (lyricInFlight.has(t.uri)) return lyricInFlight.get(t.uri);
        if (lyricCooldown || !Spicetify.CosmosAsync?.get) return Promise.resolve(null);
        const p = (async () => {
          const tid = t.uri.split(":")[2];
          const image = t.album?.images?.[0]?.url || t.images?.[0]?.url || "";
          const path = image ? "/image/" + encodeURIComponent(image) : "";
          let timing = null;
          try {
            const data = await Promise.race([
              Spicetify.CosmosAsync.get("https://spclient.wg.spotify.com/color-lyrics/v2/track/" + tid + path + "?format=json&vocalRemoval=false"),
              new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 3500))
            ]);
            if ([401, 403, 429].includes(Number(data?.code ?? data?.status))) lyricCooldown = true;
            timing = T.intervals(data?.lyrics, t.duration?.milliseconds);
          } catch (e) {
            if ([401, 403, 429].includes(Number(e?.status ?? e?.code))) lyricCooldown = true;
          }
          lyricMem.set(t.uri, timing);
          if (Array.isArray(timing)) freshLyrics["lyr:" + tid] = timing;
          lyricInFlight.delete(t.uri);
          return timing;
        })();
        lyricInFlight.set(t.uri, p);
        return p;
      }
      const rows = [];
      let autoCancelled = false;
      const totalPairs = Math.max(0, items.length - 1);
      const scan = autoApply ? {
        cancelled: () => autoCancelled,
        update: (done2, total) => WayfinderUI2.progress(uri, "Tuning DJ transitions", `Scanning ${done2} / ${total}`, total ? Math.round(done2 / total * 100) : null, { onCancel: () => {
          autoCancelled = true;
        } }),
        close: () => WayfinderUI2.clear(uri)
      } : WayfinderUI2.scanStatus();
      let cursor = 0;
      let done = 0;
      let rateLimitErr = null;
      try {
        api.invalidateTransitionCache(uri);
        const worker = async () => {
          while (cursor < totalPairs && !scan.cancelled() && !rateLimitErr) {
            const i = cursor++;
            const a = withAudio(items[i]), b = withAudio(items[i + 1]);
            if (!supported(a) || !supported(b) || !a.duration?.milliseconds || !b.duration?.milliseconds) {
              stats.unavailable++;
              scan.update(++done, totalPairs, rows.length);
              continue;
            }
            const ctx = T.context(a, b);
            let current;
            let A = null, B = null;
            try {
              const guardRpc = (p) => Promise.race([p, new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 4500))]);
              if (await guardRpc(api.getCustomTransitionForTrackPair(uri, a.uri, b.uri, ctx))) {
                stats.custom++;
                scan.update(++done, totalPairs, rows.length);
                continue;
              }
              [current, A, B] = await Promise.all([
                guardRpc(api.getComposedTransitionForTrackPair(uri, a.uri, b.uri, ctx)),
                vocals(a),
                vocals(b)
              ]);
            } catch (e) {
              if (limited(e)) {
                rateLimitErr = e;
                return;
              }
              stats.unavailable++;
              scan.update(++done, totalPairs, rows.length);
              continue;
            }
            if (scan.cancelled() || rateLimitErr) return;
            const o = current?.overlap;
            const base = T.recipe(current, a, b, o?.startBMs < 0 ? { ...o, startBMs: 0 } : o);
            if (!base) {
              stats.unavailable++;
              scan.update(++done, totalPairs, rows.length);
              continue;
            }
            if (!A || !B) stats.missing++;
            const choices = [];
            if (T.needsAttention(a, b, current.overlap, A, B) && api.getAutoTransitionCandidatesForTrackPair) {
              try {
                const pair = await Promise.race([
                  api.getAutoTransitionCandidatesForTrackPair(a.uri, b.uri, ctx),
                  new Promise((_, reject) => setTimeout(() => reject(Error("timeout")), 4500))
                ]);
                if (pair?.autoTransition) choices.push(pair.autoTransition);
                if (pair?.beatmatchedCandidate && pair.beatmatchOverrideAllowed !== false) choices.push(pair.beatmatchedCandidate);
              } catch (e) {
                if (limited(e)) {
                  rateLimitErr = e;
                  return;
                }
              }
            }
            if (scan.cancelled() || rateLimitErr) return;
            const candidate = T.plan(a, b, current, choices, A, B, { styles: stats.styles });
            const proposed = stats.max > 0 && candidate?.transition.overlap.durationMs > stats.max ? null : candidate;
            const activeTransition = proposed?.transition || base;
            const recommendedStyle = proposed?.recommendedStyle || T.recommendStyle?.(a, b, activeTransition.overlap, T.clashMs(activeTransition.overlap, A, B), stats.styles) || null;
            rows.push({
              a,
              b,
              index: i,
              current,
              base,
              transition: base,
              choices,
              linesA: A,
              linesB: B,
              ...proposed,
              recommendedStyle,
              suggested: proposed?.transition,
              selected: !!proposed
            });
            scan.update(++done, totalPairs, rows.length);
          }
        };
        await Promise.all(Array.from({ length: Math.min(16, totalPairs) }, () => worker()));
        if (rateLimitErr) throw rateLimitErr;
        if (scan.cancelled()) return 0;
      } finally {
        scan.close();
        if (Object.keys(freshLyrics).length) {
          cachePut(freshLyrics).catch(() => {
          });
        }
      }
      rows.sort((x, y) => x.index - y.index);
      if (!rows.length) {
        if (autoApply) {
          if (notify) say("All transitions already look clean.");
          return 0;
        }
        throw Error("No editable Auto transitions found. Existing custom transitions were preserved.");
      }
      let savedTotal = 0;
      const onSave = async (batch, onProgress, saveOpts) => {
        const count = await T.save(api, uri, batch, read, onProgress, saveOpts);
        savedTotal += count;
        return count;
      };
      const saveBatchFast = async (batch, label) => {
        const saveAc = typeof AbortController === "function" ? new AbortController() : null;
        const saveCancelOpts = saveAc ? { onCancel: () => saveAc.abort() } : void 0;
        const saveStart = Date.now();
        const formatEta = (doneCount, totalCount, info) => {
          const skippedSuffix = info?.skipped ? ` \xB7 ${info.skipped} skipped` : "";
          if (doneCount < 3 || doneCount >= totalCount) return `${doneCount} / ${totalCount}${skippedSuffix}`;
          const remainSec = Math.max(1, Math.round((Date.now() - saveStart) / doneCount * (totalCount - doneCount) / 1e3));
          const eta = remainSec >= 60 ? `~${Math.floor(remainSec / 60)}m ${remainSec % 60}s left` : `~${remainSec}s left`;
          return `${doneCount} / ${totalCount} \xB7 ${eta}${skippedSuffix}`;
        };
        try {
          WayfinderUI2.progress(uri, label, `0 / ${batch.length}`, 0, saveCancelOpts);
          await onSave(
            batch,
            (n, total, info) => WayfinderUI2.progress(uri, label, formatEta(n, total, info), total ? Math.round(n / total * 100) : null, saveCancelOpts),
            { fast: batch.length > 1, signal: saveAc?.signal }
          );
        } finally {
          WayfinderUI2.clear(uri);
          log("tune save", { saved: savedTotal, total: batch.length, ms: Date.now() - saveStart });
        }
      };
      if (autoApply) {
        const proposedRows = rows.filter((r) => r.suggested).map((r) => ({ ...r, transition: r.suggested }));
        const safeBatch = [];
        for (const row of proposedRows) {
          const prev = safeBatch.at(-1);
          if (!prev || prev.index + 1 !== row.index || !T.collision([prev, row])) safeBatch.push(row);
        }
        if (!safeBatch.length) {
          if (notify) say("All transitions already look clean.");
          return 0;
        }
        await saveBatchFast(safeBatch, "Applying DJ transitions");
        if (notify && savedTotal > 0) {
          say(`Auto-tuned ${savedTotal} transition${savedTotal === 1 ? "" : "s"}. Playlist order unchanged.`);
        }
        return savedTotal;
      }
      const selected = await WayfinderUI2.tune(rows, stats, api, uri, onSave);
      if (selected?.length) {
        await saveBatchFast(selected, "Saving transitions");
      }
      if (savedTotal > 0) {
        say(`Saved ${savedTotal} custom transition${savedTotal === 1 ? "" : "s"}. Playlist order unchanged.`);
      }
      return savedTotal;
    }
    const { activePlaylistUri, openHub, syncBarAndHub, refreshOpenHub } = createHubController({
      Platform,
      playlists,
      WayfinderUI: WayfinderUI2,
      loadTray,
      start,
      filterPlaylist,
      sortOrShufflePlaylist,
      dedupePlaylist,
      tuneTransitions,
      openCrawler,
      addToTray
    });
    Spicetify.SVGIcons["wayfinder"] = '<g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><circle cx="1.8" cy="10" r="1.15"/><path d="M3 10h1V7a.8.8 0 0 1 1.6 0v5a.8.8 0 0 0 1.6 0V4a.8.8 0 0 1 1.6 0v7a.8.8 0 0 0 1.6 0V7a.8.8 0 0 1 1.6 0v2l2.5-3.5"/></g><path fill="currentColor" d="M12.3 4.8 16 3.6 15.2 7Z"/>';
    const { Item, SubMenu } = Spicetify.ContextMenu;
    new SubMenu("Wayfinder", [
      new Item("Mix existing playlist", ([uri]) => start(uri, true), ([uri]) => URI.isPlaylistV1OrV2(uri)),
      new Item("Create mixed copy", ([uri]) => start(uri), ([uri]) => URI.isPlaylistV1OrV2(uri)),
      new Item(
        "Undo last reorder",
        ([uri]) => playlists.run(uri, () => playlists.restore(uri)),
        ([uri]) => URI.isPlaylistV1OrV2(uri) && playlists.canUndo(uri)
      ),
      new Item("Sort & Smart Shuffle", ([uri]) => playlists.run(uri, () => sortOrShufflePlaylist(uri)), ([uri]) => URI.isPlaylistV1OrV2(uri)),
      new Item("Shuffle & Play (Smart)", ([uri]) => playlists.run(uri, () => quickShuffleAndPlay(uri, "artist")), ([uri]) => URI.isPlaylistV1OrV2(uri)),
      new Item("Shuffle & Play (Vibe & Flow)", ([uri]) => playlists.run(uri, () => quickShuffleAndPlay(uri, "vibe_flow")), ([uri]) => URI.isPlaylistV1OrV2(uri)),
      new Item("Duplicate Tracks Manager", ([uri]) => playlists.run(uri, () => dedupePlaylist(uri)), ([uri]) => URI.isPlaylistV1OrV2(uri)),
      new Item("Genre Filter", ([uri]) => playlists.run(uri, () => filterPlaylist(uri, "genre")), ([uri]) => URI.isPlaylistV1OrV2(uri)),
      new Item("Vibe Filter", ([uri]) => playlists.run(uri, () => filterPlaylist(uri, "vibe")), ([uri]) => URI.isPlaylistV1OrV2(uri)),
      new Item("Custom Filter", ([uri]) => playlists.run(uri, () => filterPlaylist(uri, "custom")), ([uri]) => URI.isPlaylistV1OrV2(uri)),
      new Item("Find matching tracks", (uris) => openCrawler(uris)),
      new Item("Add to seed tray", (uris) => addToTray(uris)),
      new Item("Open seed tray", () => openCrawler([])),
      new Item(
        "Auto-tune transitions",
        ([uri]) => playlists.run(uri, () => tuneTransitions(uri, { autoApply: true, notify: true })),
        ([uri]) => URI.isPlaylistV1OrV2(uri)
      ),
      new Item(
        "Tune transitions",
        ([uri]) => playlists.run(uri, () => tuneTransitions(uri)),
        ([uri]) => URI.isPlaylistV1OrV2(uri)
      ),
      ...["Resume reorder", "Restore original order"].map((label, i) => new Item(
        label,
        ([uri]) => playlists.run(uri, () => playlists.recover(uri, i === 1)),
        ([uri]) => URI.isPlaylistV1OrV2(uri) && playlists.canResume(uri)
      ))
    ], (uris) => uris.length >= 1 && uris.every((u) => !!seedTypeFromUri(u)), false, "wayfinder").register();
    if (Spicetify.Topbar?.Button)
      new Spicetify.Topbar.Button("Wayfinder Hub", "wayfinder", () => openHub(activePlaylistUri() ? "order" : "discover"));
    window.Wayfinder = { run: start, crawl: openCrawler, openHub, loadTracks, core: Core, crawler: WayfinderCrawler2, sort: WayfinderSort3, dedupe: WayfinderDedupe3, filter: WayfinderFilter3, presets: Core.ARC_PRESETS };
    log("loaded");
  }

  // src/year-column.js
  async function initYearColumn({ WayfinderPlaylist: WayfinderPlaylist2, WayfinderUI: WayfinderUI2, skipMount = false, onReady = null }) {
    while (!window.Spicetify?.Platform?.PlaylistAPI || !Spicetify.Platform.History) await new Promise((r) => setTimeout(r, 300));
    const { Platform } = Spicetify;
    const YEAR_WIDTH = 64;
    const NATIVE = ["main-trackList-rowSectionIndex", "main-trackList-rowSectionStart", "main-trackList-rowSectionVariable", "main-trackList-rowSectionEnd"];
    let years = { uri: null, map: /* @__PURE__ */ new Map(), loading: null, missesAt: 0 };
    const playlistUri = () => {
      const m = /^\/playlist\/([A-Za-z0-9]+)/.exec(Platform.History.location?.pathname || "");
      return m ? `spotify:playlist:${m[1]}` : null;
    };
    async function loadYears(uri) {
      const contents = await Platform.PlaylistAPI.getContents(uri, { offset: 0, limit: 1e4 });
      const map = /* @__PURE__ */ new Map();
      for (const it of contents.items || []) {
        if (!it) continue;
        const iso = it.release?.isoString || it.album?.releaseDate?.isoString;
        if (it.uri && iso) map.set(it.uri, iso.slice(0, 4));
      }
      return map;
    }
    function ensureYears(uri) {
      if (years.uri === uri && !years.loading) return;
      if (years.uri === uri && years.loading) return;
      years = { uri, map: /* @__PURE__ */ new Map(), loading: null, missesAt: 0 };
      years.loading = loadYears(uri).then((map) => {
        if (years.uri === uri) {
          years.map = map;
          years.loading = null;
          refresh(true);
        }
      }).catch((e) => {
        console.warn("[Wayfinder] years", e);
        years.loading = null;
      });
    }
    function rowTrackUri(row) {
      const key = Object.keys(row).find((k) => k.startsWith("__reactFiber"));
      let f = key && row[key];
      for (let d = 0; f && d < 20; d++, f = f.return) {
        const p = f.memoizedProps;
        if (!p || typeof p !== "object") continue;
        for (const v of [p.uri, p.item?.uri, p.track?.uri, p.value?.item?.uri]) {
          if (typeof v === "string" && v.startsWith("spotify:track:")) return v;
        }
      }
      return null;
    }
    const nativeCells = (row) => [...row.children].filter((c) => !c.classList.contains("wayfinder-year") && NATIVE.some((n) => c.classList.contains(n)) && getComputedStyle(c).display !== "none");
    function templateFor(header) {
      const cells = nativeCells(header);
      if (cells.length < 3) return null;
      const w = cells.map((c) => c.getBoundingClientRect().width);
      const last = Math.max(w[w.length - 1], 1);
      const parts = [`[index] ${Math.round(w[0])}px`, `[first] ${(w[1] / last).toFixed(3)}fr`];
      for (let i = 2; i < cells.length - 1; i++) parts.push(`[var${i - 1}] ${(w[i] / last).toFixed(3)}fr`);
      parts.push(`[var${cells.length - 2}] ${YEAR_WIDTH}px`, "[last] minmax(120px,1fr)");
      return { key: cells.length, css: parts.join(" ") };
    }
    function addCell(row, isHeader) {
      const end = row.querySelector(":scope > .main-trackList-rowSectionEnd");
      if (!end) return null;
      const existing = row.querySelectorAll(":scope > .wayfinder-year");
      for (let i = 1; i < existing.length; i++) existing[i].remove();
      let cell = existing[0] || null;
      if (cell && cell.nextElementSibling !== end) row.insertBefore(cell, end);
      if (!cell) {
        cell = document.createElement("div");
        cell.className = "main-trackList-rowSectionVariable wayfinder-year";
        cell.setAttribute("role", isHeader ? "columnheader" : "gridcell");
        cell.style.cssText = "display:flex;align-items:center;";
        const span = document.createElement("span");
        span.className = isHeader ? "wayfinder-year-head" : "wayfinder-year-text";
        cell.appendChild(span);
        if (isHeader) {
          cell.style.cursor = "pointer";
          cell.title = "Sort this playlist by release year";
          cell.addEventListener("click", () => sortByYear(playlistUri()));
        }
        row.insertBefore(cell, end);
      }
      return cell;
    }
    const rules = /* @__PURE__ */ new Map();
    let gridSeq = 0;
    function writeRules() {
      sheet.textContent = BASE_CSS + [...rules].map(([id, css]) => `[data-wayfinder-grid="${id}"] :is(.main-trackList-trackListHeaderRow,.main-trackList-trackListRow){grid-template-columns:${css}!important}`).join("\n");
    }
    function apply(grid, force) {
      const header = grid.querySelector(".main-trackList-trackListHeaderRow");
      if (!header) return;
      const id = grid.dataset.wayfinderGrid || (grid.dataset.wayfinderGrid = String(++gridSeq));
      if (nativeCells(header).some((c) => /^year$/i.test(c.textContent?.trim() || ""))) {
        grid.querySelectorAll(".wayfinder-year").forEach((c) => c.remove());
        if (rules.delete(id)) writeRules();
        return;
      }
      const count = nativeCells(header).length;
      if (force || grid.dataset.wayfinderYearKey !== String(count) || !rules.has(id)) {
        const t = templateFor(header);
        if (!t) return;
        grid.dataset.wayfinderYearKey = String(t.key);
        if (rules.get(id) !== t.css) {
          rules.set(id, t.css);
          writeRules();
        }
      }
      const head = addCell(header, true);
      if (head && head.firstChild.textContent !== "Year") head.firstChild.textContent = "Year";
      let misses = 0;
      for (const row of grid.querySelectorAll(".main-trackList-trackListRow")) {
        const cell = addCell(row, false);
        if (!cell) continue;
        const uri = row.dataset.wayfinderUri || (row.dataset.wayfinderUri = rowTrackUri(row) || "");
        const y = uri ? years.map.get(uri) : null;
        if (!y && uri && !years.loading) misses++;
        if (cell.firstChild.textContent !== (y || "")) cell.firstChild.textContent = y || "";
      }
      for (const row of grid.querySelectorAll(".main-trackList-trackListRow[data-wayfinder-uri]")) {
        const now = rowTrackUri(row);
        if (now && now !== row.dataset.wayfinderUri) {
          row.dataset.wayfinderUri = now;
          const txt = row.querySelector(".wayfinder-year-text");
          if (txt) txt.textContent = years.map.get(now) || "";
        }
      }
      if (rules.size > 8) {
        let pruned = false;
        for (const gridId of rules.keys()) {
          if (!document.querySelector(`[data-wayfinder-grid="${gridId}"]`)) {
            rules.delete(gridId);
            pruned = true;
          }
        }
        if (pruned) writeRules();
      }
      const curUri = playlistUri();
      if (misses && curUri && Date.now() - years.missesAt > 1e4) {
        years.missesAt = Date.now();
        years.uri = null;
        ensureYears(curUri);
      }
    }
    const direction = /* @__PURE__ */ new Map();
    function sortByYear(uri) {
      if (!uri) return;
      return WayfinderPlaylist2.run(uri, async () => {
        const snapshot = await WayfinderPlaylist2.read(uri);
        const asc = direction.get(uri) !== "asc";
        const year = (it) => (it.release?.isoString || it.album?.releaseDate?.isoString || "").slice(0, 4);
        const target = snapshot.items.slice().sort((a, b) => {
          const x = year(a), y = year(b);
          if (!x || !y) return Number(!x) - Number(!y);
          return asc ? x.localeCompare(y) : y.localeCompare(x);
        });
        if (!await WayfinderUI2.confirm(snapshot.name, "Sort by year", target.length)) return;
        if (!await WayfinderPlaylist2.applyConfirmed(uri, snapshot, target)) return;
        direction.set(uri, asc ? "asc" : "desc");
        const L = Platform.LocalStorageAPI;
        const st = { ...L?.getItem("sortedState") || {} };
        if (st[uri]) {
          delete st[uri];
          L.setItem("sortedState", st);
        }
        Spicetify.showNotification(`Wayfinder: sorted by year, ${asc ? "oldest" : "newest"} first`);
      });
    }
    function clear() {
      document.querySelectorAll(".wayfinder-year").forEach((c) => c.remove());
      if (rules.size) {
        rules.clear();
        writeRules();
      }
    }
    let timer = null, refreshTimer = null, pendingForce = false, busy = false, observer = null;
    function refresh(force) {
      if (busy) return;
      busy = true;
      try {
        refreshNow(force);
      } finally {
        observer?.takeRecords?.();
        busy = false;
      }
    }
    function scheduleRefresh(force = false, delay = 100) {
      pendingForce = pendingForce || force;
      if (refreshTimer) return;
      refreshTimer = setTimeout(() => {
        const f = pendingForce;
        refreshTimer = null;
        pendingForce = false;
        refresh(f);
      }, delay);
    }
    function refreshNow(force) {
      const uri = playlistUri();
      if (!uri) return clear();
      ensureYears(uri);
      document.querySelectorAll(".main-trackList-trackListHeaderRow").forEach((h) => {
        const grid = h.closest('[role="grid"]') || h.parentElement?.parentElement;
        if (grid) apply(grid, force);
      });
    }
    const BASE_CSS = `.wayfinder-year-text{color:var(--text-subdued,#a7a7a7);font-size:.875rem;font-variant-numeric:tabular-nums}
.wayfinder-year-head{color:var(--text-subdued,#a7a7a7);font-size:.875rem}
.wayfinder-year[role="columnheader"]:hover .wayfinder-year-head{color:var(--text-base,#fff)}
.main-trackList-trackListRow:hover .wayfinder-year-text,.main-trackList-selected .wayfinder-year-text{color:var(--text-base,#fff)}
`;
    onReady?.({ sortByYear });
    if (skipMount) return { sortByYear };
    const sheet = document.createElement("style");
    sheet.textContent = BASE_CSS;
    document.head?.appendChild(sheet);
    const isYearNode = (n) => n?.nodeType === 1 && (n.classList?.contains("wayfinder-year") || Boolean(n.closest?.(".wayfinder-year")));
    observer = new MutationObserver((muts) => {
      if (busy || !playlistUri()) return;
      for (const m of muts) {
        const t = m.target;
        if (!(t instanceof Element) || isYearNode(t)) continue;
        const touched = [...m.addedNodes, ...m.removedNodes];
        if (touched.length && touched.every(isYearNode)) continue;
        if (t.closest('[role="grid"]') || [...m.addedNodes].some((n) => n instanceof Element && (n.matches('[role="grid"], .main-trackList-trackListRow, .main-trackList-trackListHeaderRow') || n.querySelector(".main-trackList-trackListHeaderRow")))) {
          scheduleRefresh(false, 100);
          return;
        }
      }
    });
    const obsRoot = document.querySelector(".Root__main-view") || document.body;
    if (obsRoot) observer.observe(obsRoot, { childList: true, subtree: true });
    window.addEventListener("resize", () => {
      clearTimeout(timer);
      timer = setTimeout(() => scheduleRefresh(true, 0), 200);
    });
    Platform.History.listen(() => scheduleRefresh(true, 300));
    scheduleRefresh(true, 0);
    return { sortByYear };
  }

  // src/index.js
  var WayfinderUI = createUI({
    Core: import_core2.default,
    Filter: import_filter2.default,
    Transitions: import_transitions2.default,
    Sort: import_sort2.default,
    Dedupe: import_dedupe2.default
  });
  var WayfinderPlaylist = createPlaylistManager(WayfinderUI);
  initExtension({
    WayfinderCore: import_core2.default,
    WayfinderCrawler: import_crawler.default,
    WayfinderCrawlerAdapter: import_crawler_adapter.default,
    WayfinderTransitions: import_transitions2.default,
    WayfinderFilter: import_filter2.default,
    WayfinderSort: import_sort2.default,
    WayfinderDedupe: import_dedupe2.default,
    WayfinderUI,
    WayfinderPlaylist
  });
  initYearColumn({ WayfinderPlaylist, WayfinderUI });
})();
