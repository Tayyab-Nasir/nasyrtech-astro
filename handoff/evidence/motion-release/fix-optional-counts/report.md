# NT-ASTRO-1128 — optional counts must not own the visitor UI

**Result: focused source/DOM checks pass; the mounted release has not been tested here.** Candidate working tree `motion-integration`, `build/motion-parity`, base `06adced10e4757076c18c1a2188b5cf96fca56b5`. Read-only reference `reference/92e3337` at `92e33375410cece68bb5a7cb776e7bf1292bd0d8`. No index changes, commit, app/package build, listener, browser, shared dist write, external API or paid operation by this task.

## Failure and repair

The frozen isolated run `ae983ff6-6eba-418a-830e-f0fc24417da3` recorded 14 failed journeys and 16 blocked requests for `/assets/analytics-choice.-R2Sj7hx.js`. The old boot statically depended on the choice reader, the launcher awaited the sender, and the worksheet imported the sender just to use a hook. Each was a separate dependency that could disable essential functionality.

- The existing launcher mounts independently of preferences or measurement. The early privacy-page parser remains authoritative and unchanged. Legal/error page kinds, including static aliases, do not request the sender. Saved Off, GPC and DNT short-circuit before even requesting the optional preference reader. The original default when there is no preference remains unchanged.
- `worksheet-events.ts` is an inert React subscription: no storage, network, dynamic import, replay or queue. The editor initially receives no-op callbacks. The optional `SiteAnalytics` module remains explicitly named, owns the only client `/api/site-count` sender and rechecks permission on each event. Events tried once are never replayed. After a rejected request or non-OK response, no subsequent event is sent in that document. No alternate transport, endpoint, tracker name or privacy-filter change.
- Failed local preference writes leave the existing document veto and attempt to store a tab veto separately from the legacy preference. On a fresh same-tab document, the veto takes precedence over stale local On. **If both writes fail**, the current document remains off but the next document cannot recover the refusal from storage. No cookie or substitute storage is used. A writeable session veto is not a browser-wide or permanent opt-out.

## Actual execution

| Stage | Observation | Transcript |
|---|---|---|
| Before source edits | Confirmed red on the pinned candidate: choice rejection stopped the actual boot; sender rejection stopped the actual launcher; sender evaluated for saved Off/GPC/DNT; failed Off followed by navigation sent one `page_open`. Both reference controls passed after pinning one React dispatcher in the in-memory fixture. | `02-red-confirmed.txt` (6 failures, 3 passes) |
| Secondary red | After isolating imports, rejecting the count POST still allowed distinct later worksheet events to probe the endpoint. | `05-red-transport.txt` (1 failure, 11 passes) |
| Final focused fixture | **18 passed, 0 failed.** Real boot, surface, launcher, panel composer, shell motion control and Astro worksheet component. Real module evaluation rejected separately at both optional boundaries. Add produced a third row, Download activated the actual download anchor once, panel opened, and no count was emitted. Static import closures for the boot, launcher, worksheet wrapper and editor contain neither optional module nor the network payload helper. | `10-final-astro-island.txt` |
| Regression | **27 passed, 0 failed.** Existing original/candidate SSR fallback, early privacy controls, recovery, worksheet hydration and cold-action tests. | `09-final-regressions.txt` |
| TypeScript | `tsc --noEmit -p tsconfig.json` exited 0. | `07-typescript-final.txt` |

The same in-memory sink captured the original and candidate's four allowed worksheet event bodies (correct page and LinkedIn channel, once each). The refused-POST path uses the real sender, with fetch rejected before any socket. Hidden documents, cross-tab storage changes, legacy/saved settings, legal/404 exclusions, and the session-write limit are covered across the listed tests. No provider response, physical download, decoded animation, or complete chat/booking journey is claimed. Earlier development logs are retained: `01` includes a fixture-only duplicate React dispatcher; `03` includes the pre-correction panel-title expectation when its config is denied and two tests while the other worksheet repair was in progress. Use `09` and `10` for final status.

## Files and replay

Source under `motion-integration`: `src/astro/runtime/assistant.ts`, `src/SiteAnalytics.tsx`, `src/analytics-choice.ts`, new `src/worksheet-events.ts`, and **only the hook import** in `src/WorkflowWorksheet.tsx` from this task. Other edits in that worksheet belong to its assigned engineer. Added `tests/astro/motion_assistant_optional_counts.test.mjs`. Transcripts and this report are the only writes outside that app. The source scan found `/api/site-count` and its `keepalive` only in `src/SiteAnalytics.tsx`; no `sendBeacon` in `src`.

Run from `motion-integration` in Git Bash:

```bash
export CI=1 ASTRO_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1 npm_config_offline=true npm_config_audit=false npm_config_fund=false npm_config_update_notifier=false
export NODE_OPTIONS='--require=C:/Users/Asus/NasyrTech/Astro-Migration/motion-integration/scripts/astro/loopback-only.cjs'
node --test --test-concurrency=1 tests/astro/motion_assistant_optional_counts.test.mjs
node --test --test-concurrency=1 tests/astro/{motion_assistant_ssr,privacy_first_choice,worksheet_first_action,surface_recovery}.test.mjs
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json
```

**Parent release gates:** rebuild/integrate in the authorized workflow. Check actual split asset requests and hydration on the mounted package with the unchanged privacy guard, including that a rejected optional chunk does not show a misleading generic Vite preload-recovery notice. Verify first visit/replay and moving sections, keyboard/open/minimize and focus, worksheet/download/native navigation, parser-time consent, all 14 isolated journeys and the seven isolated booking contracts. Do not treat this as mounted, visual, performance, provider, or release acceptance.
