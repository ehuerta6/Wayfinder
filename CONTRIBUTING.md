# Contributing to Wayfinder

## Report a bug or suggest a feature

[Search existing issues](https://github.com/ehuerta6/Wayfinder/issues) first. If yours is new, [open an issue](https://github.com/ehuerta6/Wayfinder/issues/new/choose).

- **Bug** — Include the steps to reproduce it, what you expected and what happened. Add your Spotify and Spicetify versions.
- **Feature** — Describe what you want to do and give an example of how it should work.

Remove personal details and access tokens from screenshots and logs.

## Submit a change

1. Fork the repository and create a branch from the latest `main`. Keep each pull request focused on one change.
2. For code changes, install [Bun](https://bun.sh/) and [Node.js](https://nodejs.org/) 22.18 or later. Run `bun install` in the repository root.
3. Edit `src/` and add a test for any behavior change. Run `bun run build` to regenerate `wayfinder.js`, then `bun run verify`. Include the updated bundle if it changed.
4. Open a pull request against `main`. Link the relevant issue and explain what changed and how you tested it.

For documentation edits, skip steps 2 and 3. Preview the Markdown and check the links.

See [Development and testing](docs/development.md) for focused tests and Spotify Desktop setup.
