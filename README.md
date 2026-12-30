<img src="assets/wayfinder.svg" width="172" alt="Wayfinder">

# Wayfinder

*Find your way through music.*

Wayfinder is a [Spicetify](https://spicetify.app/) extension for Spotify Desktop. Give it a favorite track, artist or playlist and it searches for related music. You can also filter an existing playlist, try a different track order or listen to transitions before you save them.

[Install](#install) · [User guide](docs/guide.md) · [How mixing works](docs/how-it-works.md) · [Changelog](CHANGELOG.md)

## Discover music

Looking for songs that fit a playlist you already have? Right-click it and choose **Wayfinder → Find matching tracks**. Open **Advanced options** and turn off **Include seed tracks** to leave every song on the original playlist out of the results.

Choose a discovery mode and a target size before you start. Wayfinder creates a new playlist automatically if it finds enough tracks. If it finds fewer, you can review the count before saving. [Explore discovery modes and combine sources](docs/discovery.md).

## Shape a playlist

| I want to… | Where to start |
| --- | --- |
| Keep only tracks that fit a mood, tempo or year range | [Filter playlist](docs/filtering.md) |
| Try a new order without changing the original | [Create mixed copy](docs/mixing.md) |
| Put older releases first | [Sort by year](docs/mixing.md#sort-by-release-year) |
| Hear how two songs overlap | [Tune transitions](docs/transitions.md) |

Edits to a shared playlist affect everyone. [Undo last reorder](docs/mixing.md#undo-or-recover-an-order) can restore track order only. It cannot restore removed songs or transition edits.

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

### Check the installation

After Spotify reopens, check the playlist **⋯** menu for **Wayfinder**. If it appears twice, check for a second installation before using it.

To uninstall, run `spicetify config extensions wayfinder.js-`, then `spicetify apply` and delete `wayfinder.js` from the Extensions folder.

## Development

Edit `src/`, then run these commands from the repository root with [Bun](https://bun.sh/) and Node.js installed.

```sh
bun run build
bun run verify
```

The build writes `wayfinder.js`. Verification checks that the bundle matches the source, checks JavaScript syntax and runs the [offline tests](tests/). See [Development and testing](docs/development.md) for local installation, focused tests and desktop checks.
