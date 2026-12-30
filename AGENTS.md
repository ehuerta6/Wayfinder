# Wayfinder engineering

Wayfinder is a Spotify Desktop extension. Read the affected flow in docs/guide.md and the matching source and tests. Use docs/how-it-works.md for sequencing. Preserve upstream MIT attribution.

## Pick the workflow

Use the project copies in [.agents/skills](.agents/skills). Open only the relevant SKILL.md. If a global skill has the same name, follow the local copy and these project rules.

- Use [github-flow](.agents/skills/github-flow/SKILL.md) and the [GitHub rules](.agents/rules/github.md) for branches, commits and PRs. Use [review-pr](.agents/skills/review-pr/SKILL.md) to check the exact PR head against its requirements.
- Start a scoped issue with [implement-issue](.agents/skills/implement-issue/SKILL.md). For bugs, use [debug-with-evidence](.agents/skills/debug-with-evidence/SKILL.md) to reproduce the failure and add a regression test.
- Use [verify-change](.agents/skills/verify-change/SKILL.md) to choose checks and [verify-wayfinder](.agents/skills/verify-wayfinder/SKILL.md) to exercise the affected journeys. For ranking, sequencing or audio scoring add [wayfinder-quality](.agents/skills/wayfinder-quality/SKILL.md).
- When passing unfinished work to another agent or session, use [handoff](.agents/skills/handoff/SKILL.md) to record the revision, evidence and open questions.
- For requested independent review of playlist mutations use the read-only `playlist-integrity` agent in .codex/agents/playlist-integrity.toml. Otherwise apply its checklist directly.

## Change boundaries

Before editing, create a fresh branch from the latest `origin/main` for each independent change, including docs and configuration. Use `type/number-short-description` when an issue exists or `type/short-description` otherwise. Keep follow-ups on the same branch. Never commit directly to main or reuse a branch for unrelated work.

Keep one logical change per commit with `type(scope): description`. Check staged files and verification results before committing. Align PR titles with commits. Use squash merge only when authorized.

- Edit src/ and regenerate wayfinder.js with `bun run build`. Keep module order and standalone exports in sync with build.ts. Run `bun run verify` before delivering code. It checks the bundle without rewriting it.
- Keep pure scoring in core.js and crawler.js. Isolate Spotify requests in crawler-adapter.js and extension.js. Keep UI styles scoped to Wayfinder. Reuse assets/wayfinder.svg and Aurora variables in ui.js.
- Preserve occurrence IDs, duplicate tracks, collaborator metadata, unsupported entries and cancellation behavior. Recheck permissions and current state before writes. Never retry ambiguous writes blindly.
- Use synthetic fixtures by default. Keep personal data, access tokens and local Spotify configuration out of the repository. Changing a live installation or playlist requires authorization for that action.
- Report what changed, checks run, skipped live behavior and any remaining risks. Update user instructions when labels, permissions or recovery behavior change.

Keep project-specific procedures here. See [skill provenance and updates](.agents/README.md) before refreshing the shared skills.
