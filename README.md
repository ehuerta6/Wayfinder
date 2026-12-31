<h1 align="center">
  <img src="https://raw.githubusercontent.com/ehuerta6/Wayfinder/main/assets/cover.png" width="180" alt="Wayfinder">
</h1>

<p align="center"><strong>Find your way through music.</strong></p>

<p align="center">
  <img src="https://img.shields.io/badge/Spotify-Desktop-22D3EE?style=flat-square&amp;labelColor=334155" alt="Spotify Desktop">
  <img src="https://img.shields.io/badge/Spicetify-Extension-536BB4?style=flat-square&amp;labelColor=334155" alt="Spicetify extension">
  <a href="https://github.com/ehuerta6/Wayfinder"><img src="https://img.shields.io/badge/GitHub-Wayfinder-536BB4?style=flat-square&amp;logo=github&amp;logoColor=white&amp;labelColor=334155" alt="View Wayfinder on GitHub"></a>
</p>

## Features

- **[Mixer](docs/mixing.md)** — Order tracks by key and tempo, and choose how the energy builds.
- **[Music Crawler](docs/discovery.md)** — Find new music from songs, artists or playlists and see why each track matched.
- **[Auto-Tune Transitions](docs/transitions.md)** — Automatically time the overlap between songs in Spotify Mix.
- **[Sort & Smart Shuffle](docs/guide.md#sort-shuffle-and-review-duplicates)** — Sort by plays, release date or BPM, or shuffle to space out repeat artists.
- **[Custom Filter](docs/filtering.md)** — Combine tempo, energy and release year to narrow down a playlist.
- **[Dedupe](docs/guide.md#sort-shuffle-and-review-duplicates)** — Compare duplicate tracks and choose which copy to keep.

Save the new order as a separate playlist, or reorder the original without losing who added each song or when.

## See it in Spotify

Click the waveform in Spotify’s top bar to open **Wayfinder Hub**.

<p align="center">
  <img src="assets/screenshots/hub.png" align="middle" width="26%" alt="Wayfinder Hub with the Order tab open">
  <img src="assets/screenshots/smart-shuffle.png" align="middle" width="71%" alt="Smart Shuffle preview showing track order, tempo and key">
</p>

*Open Shuffle from the Order tab and preview the new track order before saving.*

![Custom Filter with live recordings excluded and tempo and energy ranges visible](assets/screenshots/custom-filter.png)

*Custom Filter updates the song count as you change the rules.*

## Install

Set up [Spicetify](https://spicetify.app/) for Spotify Desktop.

**Spicetify Marketplace**<br>
Open **Marketplace → Extensions**, search for **Wayfinder** and click **Install**.

<details>
<summary>Manual install with the Spicetify CLI</summary>

These commands download Wayfinder from `main`.

**macOS and Linux**

```sh
curl -fsSL https://raw.githubusercontent.com/ehuerta6/Wayfinder/main/wayfinder.js -o "$(dirname "$(spicetify -c)")/Extensions/wayfinder.js"
spicetify config extensions wayfinder.js
spicetify apply
```

**Windows PowerShell**

```powershell
Invoke-WebRequest https://raw.githubusercontent.com/ehuerta6/Wayfinder/main/wayfinder.js -OutFile "$(Split-Path (spicetify -c))\Extensions\wayfinder.js"
spicetify config extensions wayfinder.js
spicetify apply
```

To uninstall manually, run `spicetify config extensions wayfinder.js-`, then `spicetify apply`. Delete `wayfinder.js` from the Extensions folder.

</details>

When Spotify reopens, look for **Wayfinder** in a playlist’s **⋯** menu.

## Before you save

You need edit access to change a shared playlist, and everyone sees the changes.

[Undo last reorder](docs/mixing.md#undo-or-recover-an-order) restores the song order. It can’t recover deleted tracks or reverse transition edits. To edit transitions, you need a playlist you own and access to Spotify’s Mix editor.

[User guide](docs/guide.md) · [Mixing techniques](docs/mixing-techniques.md) · [How ordering works](docs/how-it-works.md) · [Development](docs/development.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)
