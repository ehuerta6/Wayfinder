---
name: verify-wayfinder
description: Verify Wayfinder changes before delivery or PR review, including bundle freshness, offline tests and selected Spotify Desktop journeys.
---

# Verify Wayfinder

Run from the repository root. Read [the feature map](features/README.md) and choose affected journeys only. Distinguish offline evidence, installation state and actual behavior.

## Offline

Use Node 22.18+ and Bun. Run `node -v`, `bun --version`, `git status --short` and `git rev-parse HEAD`. Run `bun run verify`. With Node alone use `node build.ts --check && node --check wayfinder.js` and report missing Bun tests. If the bundle is stale, inspect the diff first. For implementation regenerate with `bun run build` and verify again. For review report drift without rewriting files.

## Desktop doctor and launch

Use a signed-in, isolated Spotify Desktop test profile with Spicetify configured and a user-authorized installation. On macOS run these read-only checks before launch and after unexpected failures.

```sh
spicetify -v
cfg="$(spicetify -c)" && test -f "$cfg" &&
  grep -E '^extensions[[:space:]]*=' "$cfg" | grep -Eo '(wayfinder|dj-mix)\.js'
cmp wayfinder.js "$(dirname "$cfg")/Extensions/wayfinder.js"
pgrep -x Spotify
```

Expect Wayfinder alone among the two names and byte equality. A stopped client is normal before launch. If absent, follow README.md installation with the local bundle only in an approved test environment. Never apply over an unrelated profile. No server, port or migration is required.

Launch with `open -a Spotify` on macOS or start Spotify Desktop normally elsewhere. Confirm the signed-in library, exactly one Wayfinder menu and a working Discover tab. A matching file alone does not prove the loaded version. If blocked, report the exact failed prerequisite and continue offline.

## Evidence and cleanup

Keep redacted logs and before/action/after captures in `.scratch/verify/<run>/` with revision, dirty state, client versions, fixture, expected and observed outcomes. Omit account names, URIs, tokens and private tracks. Close only test dialogs and processes you started. Restore any authorized temporary installation from its backup. Preserve evidence locally. Report each journey as passed, failed or unverified and separate mocked results from desktop results.
