# NT-ASTRO-1128 — optional import recovery

**Application fix verified offline; mounted pointer and release acceptance remain with the coordinator.** Base: `build/motion-parity` at `be024942aa141f687fb58a009dd363ff05c3a5de`.

## Restricted changes

- `src/astro/runtime/assistant.ts` — only the two existing optional imports (permission reader and sender) attach the rejection handler. Both remain dynamic, in the original permission order; their promises still reject. Storage, permission, sender installation and launcher errors are not classified as optional import failures by this handler.
- `src/astro/runtime/surface-recovery.ts` — retain each Vite event only until the existing next-task recovery check. The optional import catch removes **one pending event with the same payload**, then rethrows the original value. Unknown events remain reportable and tracked surface retry is unchanged. No `preventDefault`, filename/message matching, permanent error whitelist, timeout change, CSS change or reload.
- `tests/astro/motion_assistant_preload_recovery.test.mjs` — new in-memory integration regression using the locally installed Vite 7.3.7 client build, its actual generated preload wrapper, native ESM imports and JSDOM. The fixture identifies real application boundaries from Rollup module metadata, not output filenames. Only module delivery/timing is fault-injected. No test manufactures a Vite event.
- External to the worktree: this report. No other files owned by this task; concurrent contributors' changes were not touched. No index, commit, shared build or `dist` operation.

## Decisive checks (Node v24.18.0)

| Check | Observed result |
|---|---|
| RED — `node --test tests/astro/motion_assistant_preload_recovery.test.mjs`, before changing runtime | **0 passed, 2 failed.** Independently denying the permission reader and the sender each left a real launcher **and** the pointer-intercepting recovery aside. Each produced one cancelable, uncanceled Vite event carrying the exact rejection, no count request, and no reload. Both failed specifically at `optional import raised the pointer-intercepting recovery notice`. |
| GREEN — same focused suite, extended with concurrency and retry controls | **6 passed, 0 failed.** Neither optional refusal inserted even a transient notice; the launcher was enabled outside hidden/inert markup; no retries on pageshow, storage or preference events, no count, reload or loss of the draft. An independent unowned import still announced in either dispatch order, including a control in which both imports rejected with the **same error object**. A simultaneous actual launcher/reader failure offered a visible retry; removing only the launcher fault restored it and cleared the notice without losing the draft. |
| Negative control — in-memory Vite transform replaced deletion of one matched event with clearing the whole pending set; no worktree change | **4 passed, 2 failed**: both unrelated-first collision tests lost the genuine notice, for independent same-message errors and a shared payload. The two optional-only checks still passed. |
| Final guarded run: new suite plus `motion_assistant_optional_counts`, `surface_recovery`, `privacy_first_choice`, `motion_assistant_ssr` | **40 passed, 0 failed, 0 skipped.** Command below. Project TypeScript `--noEmit --incremental false` and scoped `git diff --check` passed; Git printed only its Windows newline-conversion advisory. |

```sh
node --require ./scripts/astro/loopback-only.cjs --test --test-concurrency=1 tests/astro/motion_assistant_preload_recovery.test.mjs tests/astro/motion_assistant_optional_counts.test.mjs tests/astro/surface_recovery.test.mjs tests/astro/privacy_first_choice.test.mjs tests/astro/motion_assistant_ssr.test.mjs
node node_modules/typescript/bin/tsc --project tsconfig.json --noEmit --incremental false --pretty false
```

## Limits and handoff

The fixture compiles only the assistant and test entry in memory; it is not the packaged Astro site. JSDOM observes DOM insertion and navigation attempts, not physical hit-testing, CSS layout, or the browser's failed-chunk cache. No browser, listener, external service, network request, shared build, or paid operation was used. Parent must replay the original unforced homepage pointer journey against its package. The separate strict-admission consent timeout has **not** been fixed or reclassified; no positive HTTP result is claimed here.

**Privacy design proposal only — not implemented:** Make the authoritative permission decision available locally in a small, documented page prelude compiled from the same policy as the privacy controls. Do not add an eager dependency from the assistant to a separately fetched measurement asset. On eligible pages, request the existing, visibly separate sender only on a live `on` decision. Have its install/send path call that same live decision rather than statically importing a separately fetched reader or trusting a startup boolean. If the policy is absent, blocked or throws, send nothing. Preserve the original default, GPC/DNT, Off, failed-write/session veto, legacy preference behavior and recheck after loading and before each transmission. The sender, endpoint and opt-out must remain independently blockable; no chunk aliasing, disguised sender, inlined transport or alternate path. This changes the request graph and needs explicit privacy/QA review and separate blocked/allowed controls; it is not evidence for, or a way to waive, the current admission gate.
