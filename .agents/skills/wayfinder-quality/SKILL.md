---
name: wayfinder-quality
description: Compare Wayfinder crawler ranking, seed expansion, harmonic sequencing or transition quality against a baseline using offline fixtures.
---

# Evaluate a music change

Work from the repo root with Bun and Node. Choose the affected branch. Record the baseline revision, fixture, preset and seed before changing scoring. When changes already exist use a temporary export of the agreed base, preserving the working tree. Use identical inputs on both sides.

| Change | Command | Compare |
| --- | --- | --- |
| Discovery | `bun test tests/crawler*.test.js` | Returned count vs target, seed leaks, artist/album repeats, audio coverage, extra rounds and calls |
| Sequencing | `bun test tests/core*.test.js tests/optimizer-deltas.test.js` | Permutation, tempo outliers, key coverage, repeats, arc fit and runtime |
| Cue timing | `bun test tests/transitions.test.js` | Boundary violations, unknown vocals, final pair, overlapping edits and readback |

Run `node docs/audit-2026-12-13/probes.cjs` for synthetic edge cases when applicable. Read the printed observations, since a zero exit alone does not score quality. For new behavior add a deterministic example to the affected suite. Include a sparse-data case and a difficult input such as a crowded artist frontier or mixed tempo groups. Keep failed and missing observations in the denominator.

Report before/after values for the affected metric and a countermetric, e.g. fill rate against artist diversity. If fixtures only prove invariants, report that limit. Reject gains produced by losing tracks, including excluded seeds, treating missing data as perfect or silently relaxing Tight. Separate offline results from listening impressions and live availability. Never fetch personal listening data for this workflow.
