# Wayfinder skills

[AGENTS.md](../AGENTS.md) maps tasks to the local skills. A checkout includes five skills from the emiStack core profile and two Wayfinder skills. You can read the Markdown directly without installing anything globally.

## Source and updates

The five shared skill directories and [GitHub rules](rules/github.md) come from [emiStack at e62c54b](https://github.com/ehuerta6/emiStack/tree/e62c54b5a472b3638c0f758f3d62d980fc622b30). They are tracked copies. Updates to emiStack do not change Wayfinder automatically.

1. Compare the pinned revision with the proposed revision in emiStack. Check for renamed skills, new dependencies and attribution changes.
2. Copy the selected directories from upstream `skills/` into `.agents/skills/`, including licenses and supporting files. Update `.agents/rules/github.md` from upstream `rules/github.md` when applicable.
3. Keep `verify-wayfinder`, `wayfinder-quality` and the playlist integrity agent local. Review the diff for unexpected changes, update the revision above and check the links in AGENTS.md.
4. In a fresh Codex session opened at the repository root, confirm that the skills list includes the project copies of `github-flow` and `review-pr`. Run `bun run verify` before opening a PR.
