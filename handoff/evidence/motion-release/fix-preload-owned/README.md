# NT-ASTRO-1128 — optional preload ownership

Base `be024942aa141f687fb58a009dd363ff05c3a5de`. Apply `NT-ASTRO-1128.diff` only in an authorized integration checkout. The shared `motion-integration` checkout was read-only throughout.

The two existing, explicitly named measurement imports attach a rejection handler that removes **only its own error object** from pending Vite recovery, then rethrows that same object to the existing optional owner. The existing deferred recovery check still reports unmatched failures. No event cancellation, filename or message filtering, permanent error registry, retry, new transport, or change to consent, sender, service or CSS. The installed Vite helper (`node_modules/vite/dist/node/chunks/config.js`, `handlePreloadError`) dispatches a cancelable ordinary Event with `.payload`, then throws the payload unless canceled.

| Evidence | Observed result |
|---|---|
| `RED.txt` | 26 passed, 2 failed on unchanged runtime: refusing either the choice reader or sender put an `aside.preload-recovery` over a mounted launcher. |
| `GREEN.txt` | 28 passed, 0 failed. No recovery aside for either refusal. The real launcher, chat panel, worksheet and motion controls remained usable. Independent, same-message error objects in both dispatch orders still produced the generic notice. Existing missing-assistant retry/rollback checks passed. |
| `collision-negative-control.txt` | Replacing deletion of one payload with clearing the entire batch made **both** concurrency tests fail. This mutation is not in the patch. |
| `typescript.txt`, `verification.json` | No TypeScript diagnostics; exit 0. `git apply --check --whitespace=error-all` passed against the pinned checkout. A separate scratch application reproduced the four tested files byte for byte (`core.autocrlf=false`). |

Tests used Node v24.18.0, repository loopback guard, offline environment, local dependencies, tiny source-only fixture, in-memory esbuild/JSDOM and a simulated Vite dispatch. No install, full worktree, app build, dist, listener, browser or service access. This is not packaged browser/visual acceptance. Parent should replay the original blocked-import visitor journey when authorized.

## Replay (Git Bash)

Start at the root of a **separate, authorized clean integration checkout** of the base, with the project's dependencies installed and the existing `../reference/92e3337` available. Do not run the applying steps in a checkout reserved for same-revision QA.

```bash
PATCH=C:/Users/Asus/NasyrTech/Astro-Migration/evidence/motion-release/fix-preload-owned/NT-ASTRO-1128.diff
BASE=be024942aa141f687fb58a009dd363ff05c3a5de
test "$(git rev-parse HEAD)" = "$BASE" && test -z "$(git --no-optional-locks status --porcelain)" || exit 1
git apply --check --whitespace=error-all "$PATCH" || exit 1
export CI=1 ASTRO_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1 npm_config_offline=true npm_config_audit=false npm_config_fund=false npm_config_update_notifier=false
export NODE_OPTIONS="--require=\"$(pwd -W)/scripts/astro/loopback-only.cjs\""
unset SURFACE_RECOVERY_BASELINE
checks=(tests/astro/surface_recovery.test.mjs tests/astro/motion_assistant_optional_counts.test.mjs)
# RED: test changes only; expect the two optional-refusal assertions to fail.
git apply --include='tests/astro/*' "$PATCH" || exit 1
node --test --test-concurrency=1 "${checks[@]}"
# GREEN: apply remaining runtime hunks; expect exit 0 for both commands.
git apply --include='src/astro/runtime/*' "$PATCH" || exit 1
node --test --test-concurrency=1 "${checks[@]}" && node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json
```

To integrate in one step instead of replaying RED, run `git apply --whitespace=error-all "$PATCH"` after the clean-base check, then run the same GREEN verification commands. Neither route stages or commits the patch.
