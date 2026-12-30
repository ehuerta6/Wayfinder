# Wayfinder engineering

Wayfinder is a Spotify Desktop extension. Read the affected flow in docs/guide.md and the matching source and tests. Use docs/how-it-works.md for sequencing. Dated audits are historical evidence. Preserve upstream MIT attribution.

## Pick the workflow

- For a bug, reproduce the failure first, then add the smallest regression test that would catch it. Use emiStack's global `debug-with-evidence` when available.
- For ranking, sequencing or audio scoring use [wayfinder-quality](.agents/skills/wayfinder-quality/SKILL.md).
- For implementation and review use [verify-wayfinder](.agents/skills/verify-wayfinder/SKILL.md) for the affected journeys. Global emiStack skills `verify-change` and `review-pr` can call this workflow. Local instructions work independently.
- For requested independent review of playlist mutations use the read-only `playlist-integrity` agent in .codex/agents/playlist-integrity.toml. Otherwise apply its checklist directly.

## Change boundaries

Use emiStack github-flow when available. Keep one logical change per commit with `type(scope): description`. Check staged files and verification results before committing. Use short-lived branches for collaboration and keep PR titles aligned with commits.

- Edit src/ and regenerate wayfinder.js with `bun run build`. Keep module order and standalone exports in sync with build.ts. Run `bun run verify` before delivering code. It checks the bundle without rewriting it.
- Keep pure scoring in core.js and crawler.js. Isolate Spotify requests in crawler-adapter.js and extension.js. Keep UI styles scoped to Wayfinder. Reuse assets/wayfinder.svg and Aurora variables in ui.js.
- Preserve occurrence IDs, duplicate tracks, collaborator metadata, unsupported entries and cancellation behavior. Recheck permissions and current state before writes. Never retry ambiguous writes blindly.
- Use synthetic fixtures by default. Keep personal data, access tokens and local Spotify configuration out of the repository. Changing a live installation or playlist requires authorization for that action.
- Report what changed, checks run, skipped live behavior and any remaining risks. Update user instructions when labels, permissions or recovery behavior change.

Local workflows are in testing. Keep reusable emiStack guidance upstream and project-specific procedures here.
