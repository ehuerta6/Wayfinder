<img src="assets/wayfinder.svg" width="172" alt="Wayfinder">

# Wayfinder

*Find your way through music.*

Wayfinder is a [Spicetify](https://spicetify.app/) extension for Spotify Desktop. Start with a few songs, artists or playlists, discover related tracks, then shape the results into a set you can play from start to finish.

[Install](#install) · [User guide](docs/guide.md) · [How mixing works](docs/how-it-works.md) · [Changelog](CHANGELOG.md)

## Discover music

Open the Wayfinder waveform icon in Spotify’s top bar and choose **Discover → Open seed tray**. Search for a track, add an artist and bring in a playlist. You can also right-click any of them and choose **Wayfinder → Add to seed tray**.

The **Seed Crawler** explores related artists and their catalogs over multiple rounds. Choose how closely the results should follow your starting tracks.

| Mode | When to use it |
| --- | --- |
| **Tight Mix** | You want similar tempos and compatible keys. |
| **Balanced Vibe** | You want more variety while keeping a familiar sound. |
| **Deep Cuts** | You want to hear less popular tracks. |

For a playlist of fresh finds, turn off **Include seed tracks**. Leave **Order result with Wayfinder** on to sequence the new playlist automatically. If Spotify returns too few matches, you can review the count before saving.

## Shape a playlist

Open **Wayfinder** on a playlist or use its **⋯** menu.

- **Organize** with **Filter playlist**. Combine genre, vibe, BPM, energy and release year. Preview matches before copying or removing tracks. Click the **Year** column to sort an editable playlist by release year.
- **Mix** from the **Order** tab. Compare the original order with a sequence based on tempo, Camelot key, energy and artist variety. Try **Create mixed copy** first to keep the original intact.
- **Tune** transitions on a playlist you own. Compare Spotify Auto with your edits by ear and adjust timing and overlap. This requires Spotify Mix and a desktop client with the native editor.

**Shared playlists:** In-place edits affect everyone. **Undo last reorder** can restore the most recent mix or year sort during the session. It cannot restore removed tracks or transition edits. See the [guide to editing and recovery](docs/guide.md).

## Install

Set up [Spicetify](https://spicetify.app/) first. If you used DJ Mix, disable its Marketplace entry or run `spicetify config extensions dj-mix.js-` before installing Wayfinder. Running both versions can duplicate controls.

### macOS and Linux

```sh
curl -fsSL https://raw.githubusercontent.com/ehuerta6/Wayfinder/main/wayfinder.js -o "$(dirname "$(spicetify -c)")/Extensions/wayfinder.js"
spicetify config extensions wayfinder.js
spicetify apply
```

### Windows PowerShell

```powershell
Invoke-WebRequest https://raw.githubusercontent.com/ehuerta6/Wayfinder/main/wayfinder.js -OutFile "$(Split-Path (spicetify -c))\Extensions\wayfinder.js"
spicetify config extensions wayfinder.js
spicetify apply
```

To uninstall, run `spicetify config extensions wayfinder.js-`, then `spicetify apply` and delete `wayfinder.js` from the Extensions folder.

## Development

Edit `src/`, then run the following from the repository root with [Bun](https://bun.sh/).

```sh
bun run build
bun run verify
```

Verification checks bundle freshness, JavaScript syntax and the Bun test suite. See [AGENTS.md](AGENTS.md) for focused checks and desktop workflows.

The build bundles the extension into `wayfinder.js`. You can also build with `node build.ts` on Node 22.18 or later. For local testing, copy the bundle into Spicetify’s Extensions folder and apply the configuration above.

See the [sequencing algorithm](docs/how-it-works.md), [crawler evaluation](docs/audit-2026-12-13/crawler-update.md) and [offline tests](tests/). Spotify’s internal APIs vary by client version and can limit catalog results.
