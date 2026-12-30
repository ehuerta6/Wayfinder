# Development and testing

Use [Bun](https://bun.sh/) and Node.js 22.18 or later. Run commands from the repository root. Read [AGENTS.md](../AGENTS.md) for project conventions.

## Build and verify

Edit [the source modules](../src/). The [build script](../build.ts) bundles `src/index.js` with `esbuild` into a single IIFE file (`wayfinder.js`), inlining the SVG mark, package metadata and license. UI modules live under `src/ui/` and runtime/Spotify orchestration under `src/extension/`.

```sh
bun install
bun run build
bun run verify
```

GitHub Actions runs `bun install` and `bun run verify` on branch pushes and pull requests. When reviewing a change locally, run `bun run verify` first. It compares the checked-in bundle with a fresh build in memory, checks JavaScript syntax, runs Biome lint and TypeScript typecheck (`tsc --noEmit`), and executes the offline test suite (including `happy-dom` UI tests). If the bundle is stale, inspect the source changes before rebuilding. Include the updated bundle with changes that affect it.

With Node alone you can install dev dependencies with `npm install`, build using `node build.ts`, and check bundle/lint/types using `node build.ts --check && node --check wayfinder.js && npx biome lint src tests build.ts && npx tsc --noEmit`. The test suite uses `bun:test`.

## Pick a focused test

| Change | Run |
| --- | --- |
| Ranking, discovery modes or Spotify catalog responses | `bun test tests/crawler*.test.js` |
| Sequencing, tempo, keys or energy | `bun test tests/core*.test.js tests/optimizer-deltas.test.js` |
| Copies, filters, year sorting or recovery | `bun test tests/playlist.test.js tests/filter.test.js` |
| Hub drawer, progress HUD, banners or modals | `bun test tests/ui.test.js` |
| Transition timing or saves | `bun test tests/transitions.test.js` |

The [offline tests](../tests/) use fixtures and mocked Spotify responses. For a detailed comparison of ranking changes, see the [quality evaluation procedure](../.agents/skills/wayfinder-quality/SKILL.md).

## Check Spotify Desktop

Use a test profile. Back up the installed extension before replacing it. Copy the local `wayfinder.js` into Spicetify’s `Extensions` folder, then run `spicetify config extensions wayfinder.js` and `spicetify apply`. Keep only one copy enabled. The download commands in the [installation guide](../README.md#install) install the version on `main`.

Check the [affected user journeys](../.agents/skills/verify-wayfinder/features/README.md) and record what you observed. A passing test suite can’t tell you which version Spotify loaded or whether the client exposes its internal Mix editor.

For a specific energy curve, run `Wayfinder.run(playlistUri, false, { preset: "peak" })` in DevTools with a test playlist URI. This opens the mixed-copy preview. Cancel to avoid creating a playlist. Available presets are `auto`, `journey`, `warmup`, `peak`, `cooldown` and `chill`.

[User guide](guide.md) · [How mixing works](how-it-works.md)
