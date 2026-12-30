# Changelog

## Unreleased

- DJ Mix is now Wayfinder. Replace `dj-mix.js` with `wayfinder.js` and use `window.Wayfinder` in DevTools. The audio cache and seed tray still use the same storage keys.
- [Discover music](docs/discovery.md) from tracks, artists and playlists. The crawler checks more releases before allowing repeats, excludes whole seed playlists on request and asks before saving a short result.
- [Filter playlists](docs/filtering.md) by vibe, artist genre, tempo, energy or year. Preview matches before copying tracks or removing individual entries.
- [Preview a mix](docs/mixing.md) with different energy curves, compare the results and save a copy or reorder an editable playlist. The optimizer accounts for tempo, key, vocals, repeated artists and missing audio data.
- [Tune transitions](docs/transitions.md) in Spotify Mix. Compare edits by ear, adjust overlap and save selected pairs.
- Verify copies and check shared playlists for concurrent edits. [Resume or restore an interrupted reorder](docs/mixing.md#undo-or-recover-an-order) during the same session.
- Run `bun run verify` to check bundle freshness, syntax and offline tests. GitHub Actions runs the same checks on pushes and pull requests.

## 1.2.0 — 2026-10-04

- Click the "Year" header to sort your playlist by release year: first click oldest first, second click newest first. Spotify has no year sort for playlists, so DJ Mix reorders the playlist itself, one block per year; added dates and the order inside each year are kept. The view switches to Custom order. Only playlists you can edit.

## 1.1.2 — 2026-10-04

- Year column stays in its place in Mix-mode playlists: when Spotify re-renders a row and inserts its cells after the year cell, the year cell moves back right before the duration.

## 1.1.1 — 2026-10-04

- Year column no longer jitters: the column layout is a stylesheet rule that survives Spotify re-rendering rows, and missing cells are restored before the next frame is painted.

## 1.1.0 — 2026-10-04

- "Year" column in every playlist: the release year of each track, right before the duration. Tracks from Spotify's "Recommended" block under a playlist have no year, because they are not in the playlist.

## 1.0.0 — 2026-10-04

- "DJ Mix" in the playlist context menu.
- Key and BPM from Spotify's own Mix data (the same Camelot keys Spotify shows), energy from Spotify audio features.
- Ordering: Camelot-wheel transitions, a two-wave energy arc, BPM steps of 2 or less, no two versions of one track side by side, no artist twice in a row.
- Result saved as a new playlist "DJ Mix — <name>"; the original is never changed.
