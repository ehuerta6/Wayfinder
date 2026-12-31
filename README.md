<img src="assets/wayfinder.svg" width="172" alt="Wayfinder">

# Wayfinder

*Find your way through music.*

Wayfinder is a [Spicetify](https://spicetify.app/) extension for Spotify Desktop. Sort, smart-shuffle, deduplicate, and filter playlists without losing `Date added` or `Added by`, discover related tracks with explainable match reasons, sequence harmonic + BPM DJ mixes in a background Web Worker, and tune Spotify Mix transitions by ear.

[Install](#install) · [User guide](docs/guide.md) · [How mixing works](docs/how-it-works.md) · [DJ mixing techniques](docs/mixing-techniques.md) · [Changelog](CHANGELOG.md)

## Features

- **Wayfinder Hub**: Quick right-side drawer from the playlist action bar or top bar with Order, Tune, and Discover tabs, plus persisted recovery and undo banners across Spotify reloads.
- **Sort & Smart Shuffle**: Sort playlists by 20+ metrics (Global Play Count, Popularity, Monthly Listeners, Release Date, BPM, Camelot Key, Energy Wave, Album Color, Liked Status, Duration, and more) or run **Artist-Spaced** and **Vibe & Flow** Smart Shuffle. In-place reorders preserve `Date added` and `Added by`.
- **Duplicate Tracks Manager**: Detect Exact and Possible duplicates using URI, ISRC, and normalized title/artist matching. Compare play counts, release year, and duration, swap which copy to keep, export/archive duplicates, create a clean copy, or remove duplicates in place.
- **Genre, Vibe & Custom Filters**:
  - **Genre Filter**: Left-click to include and right-click to exclude artist genres with live track counts and sort order.
  - **Vibe Filter**: One-click mood and energy presets powered by audio features.
  - **Custom Filter**: Combine keyword groups, track versions (Live, Remix, Acoustic, Instrumental), liked/explicit/followed status, release types, language, exclusion playlists, Camelot keys, and editable slider + text ranges (Plays, Popularity, Duration, Release Date, Date Added, BPM, and audio traits).
- **Harmonic + BPM Ordering**: Sequences playlists by Camelot key, tempo flow, groove family, vocal-clash avoidance, and energy arcs. Large playlists (`>= 150` tracks) run in an inline Blob Web Worker with cancelable progress and automatic main-thread fallback.
- **Tune Transitions by Ear & Auto-Tune**: Compare Spotify Auto vs. custom transitions with A/B playback, 2-lane overlap timeline, 1-click DJ presets (Bass Swap, EQ Swap, Filter Out, Echo/Cut), automatic style suggestions, bar-aligned boundary nudges, and fast parallel saving.
- **Explainable Seed Crawler**: Right-click any track, artist, or playlist and choose **Wayfinder → Find matching tracks**. Inspect why each track matched (shared producer, same scene, vibe compatibility), toggle tracks, rename the playlist, or retry **Balanced** before writing anything to Spotify.

| I want to… | Where to start |
| --- | --- |
| Sort or smart-shuffle a playlist in place | Right-click playlist → **Wayfinder → Sort & Smart Shuffle** |
| Find and remove duplicate tracks safely | Right-click playlist → **Wayfinder → Duplicate Tracks Manager** |
| Filter by genre, vibe, plays, BPM, or keywords | [Filter playlist](docs/filtering.md) |
| Discover new tracks with match explanations | [Seed Crawler](docs/discovery.md) |
| Try a harmonic DJ order without changing the original | [Create mixed copy](docs/mixing.md) |
| Hear and tune how two songs overlap | [Tune transitions](docs/transitions.md) |
| Learn practical DJ mixing techniques | [DJ mixing techniques](docs/mixing-techniques.md) |

Edits to a shared playlist affect everyone. [Undo last reorder](docs/mixing.md#undo-or-recover-an-order) restores track order only; it cannot restore removed songs or transition edits.

## Install

Set up [Spicetify](https://spicetify.app/) first. If you previously used DJ Mix, remove it before installing Wayfinder so controls do not duplicate (`spicetify config extensions dj-mix.js-` and remove any Marketplace entry).

### Spicetify Marketplace (Recommended)

Open **Marketplace** in Spotify, switch to the **Extensions** tab, search for **Wayfinder**, and click **Install**.

### Manual — macOS and Linux

```sh
curl -fsSL https://raw.githubusercontent.com/ehuerta6/Wayfinder/main/wayfinder.js -o "$(dirname "$(spicetify -c)")/Extensions/wayfinder.js"
spicetify config extensions wayfinder.js
spicetify apply
```

### Manual — Windows PowerShell

```powershell
Invoke-WebRequest https://raw.githubusercontent.com/ehuerta6/Wayfinder/main/wayfinder.js -OutFile "$(Split-Path (spicetify -c))\Extensions\wayfinder.js"
spicetify config extensions wayfinder.js
spicetify apply
```

### Check the installation

After Spotify reopens, check the playlist **⋯** menu for **Wayfinder** and the top bar for **Wayfinder Hub**. To uninstall manually, run `spicetify config extensions wayfinder.js-`, then `spicetify apply` and delete `wayfinder.js` from the Extensions folder.

## Development & Releases

Edit `src/`, then run these commands from the repository root with [Bun](https://bun.sh/) and Node.js installed:

```sh
bun install
bun run build
bun run verify
```

`bun run build` bundles `src/index.js` into `wayfinder.js` via `esbuild`. `bun run verify` checks bundle freshness, syntax, Biome lint, TypeScript `tsc --noEmit`, and the full offline test suite. Pushing a `v*` tag matching `package.json` triggers `.github/workflows/release.yml` to verify and publish `wayfinder.js` with its SHA-256 checksum on GitHub Releases. See [Development and testing](docs/development.md) for details.
