# NT-ASTRO-1128 — parent-only mounted probes

## Integrated `be02494` (separate, explicit selection)

Read-only offline checks compare the two real receipt hashes, homepage and Worker, recompute the 949-file client and 11-file migration trees and build ID, and identify four separately hashed production leaves. No duplicate package. Git tree `4a6f684f43d41f6ea1d4212de55513bd736c3dc1` and parent `826acdd0baefc580e609e4efe16ee81e2fe95537` are supplied pins, not facts asserted from the build receipt: actual worktree registration, HEAD/tree/parent/ancestry and tracked/untracked cleanliness are mandatory in both parent-operated runners. The original and both historical selectors are unchanged. The profile is never inferred from HEAD, port or a receipt.

PowerShell, from the migration root, using the existing venv. **Parent only** for the three mounted commands; separate allocations, one at a time. Collection budgets are not hard wall clocks.

```powershell
$root='C:/Users/Asus/NasyrTech/Astro-Migration'
$qa="$root/evidence/motion-release"; $src="$root/motion-integration"
$py="$env:LOCALAPPDATA/hermes/hermes-agent/venv/Scripts/python.exe"
$integrated=@('--qualification','integrated-be02494','--source',$src,'--package',"$src/.astro-local/fb5048d8-74b8-4a38-80c5-c60488a936b1/package",'--revision','be024942aa141f687fb58a009dd363ff05c3a5de','--build-id','06c99d24dded96b8c0f1c8b4d92790d744851f364b6488f59247dd568e3100bd','--port','52984','--lock-wait','5')
& $py -B -u "$qa/acceptance-extra/mounted.py" @integrated --suite atlas --budget-seconds 45
& $py -B -u "$qa/acceptance-extra/mounted.py" @integrated --suite recovery --budget-seconds 90
& $py -B -u "$qa/side-by-side/replay.py" @integrated --budget-seconds 300
```

**Restricted offline replay (no Git, browser, ports, shared source or dist):** Actual commands, working directories, output, negative CLI exit codes and independently recomputed hashes are recorded in `../side-by-side/offline-be02494.json`.

```powershell
Push-Location "$qa/side-by-side"
& $py -B -m unittest -v test_integrated test_pair test_offline.Controls.test_image_substitution_and_geometry test_offline.Controls.test_refusals_before_target_or_browser test_offline.Controls.test_incomplete_guard_never_accepted
Pop-Location
Push-Location "$qa/acceptance-extra"
& $py -B -m unittest -v test_first_tab
Pop-Location
```

For native Ctrl-click, only the actual new tab is eligible. Prefer the observed initial response; an invalid response is a failure. Only if absent, enable CDP Page and read the already-loaded main-frame resource at its actual URL. Both branches require the exact destination, first navigation, HTTP 200, zero redirects/service-worker activity, and the exact package bytes and length. Raw request events remain distinguishable from CDP evidence. No retry, reload, substitute GET or anchor-only proof. The offline protocol tests use synthetic observations with real package bytes; they do not claim browser coverage or change any declared atlas/recovery or visual outcome.

## Historical `06adced` qualification

Offline preparation, **not** release acceptance. The declared pin is the clean registered `motion-integration` worktree at `06adced10e4757076c18c1a2188b5cf96fca56b5` (tree `4bef6173028cfe004a786d3c32b680c91cc31fdc`, direct child of reviewed `3c86c35`). The independently selected scratch copy is `.astro-local/834c0a8a-fbac-48f8-b380-0e217a361808/package`, not `dist`. The preserved `review.json`, `local-preview.json`, worker, build and homepage are pinned in `../side-by-side/repair_pin.py`. The frozen `review.json` assigns `127.0.0.1:52983`; refuse any replacement revision/build/mount unless separately attested. Historical qualification remains the default of `replay.py`; it does not acquire permission to run the older candidate against today's checkout. The sealed reference is unchanged.

**PowerShell, parent only.** Use the existing authorized mount/guard. No server setup, installation, performances or submissions. Run these one at a time, not in parallel with other Chromium jobs. The scripts acquire the existing lab lock themselves (do not hold a second outer byte lock).

```powershell
$root='C:/Users/Asus/NasyrTech/Astro-Migration'
$qa="$root/evidence/motion-release"
$py="$env:LOCALAPPDATA/hermes/hermes-agent/venv/Scripts/python.exe"
$src="$root/motion-integration"
$common=@('--source',$src,'--package',"$src/.astro-local/834c0a8a-fbac-48f8-b380-0e217a361808/package",'--revision','06adced10e4757076c18c1a2188b5cf96fca56b5','--build-id','4754a9456e98c28536b01c52044164f9bce073157badc1d85c64abbc0b090af2','--port','52983','--lock-wait','5')
# Offline: the Node grammar test must resolve the existing localhost-only preload from either CWD.
$env:NODE_OPTIONS="--require=$src/scripts/astro/loopback-only.cjs"
& $py -B -m unittest discover -v -s "$qa/side-by-side"
& $py -B -m unittest discover -v -s "$qa/acceptance-extra"
# Live, operator only. Prioritize atlas and the same-build comparison.
& $py -B -u "$qa/acceptance-extra/mounted.py" @common --suite atlas --budget-seconds 45
& $py -B -u "$qa/side-by-side/replay.py" @common --qualification repair-06adced --budget-seconds 400
# Optional separate allocation, not within the preceding 445 s collection allocation:
& $py -B -u "$qa/acceptance-extra/mounted.py" @common --suite recovery --budget-seconds 90
```

Budgets bound entry to a new case/visit, **not hard wall time**: allow additional time for in-flight Playwright waits, lock, comparison and end seals. Pair maximum 460 s, extras 10–150 s. If the operator's real wall budget expires, stop without claiming a complete series. Visits use G.Target identity/disk hashing, guard, real byte lock and socket audit. New evidence lives in UUID subdirectories of each harness's `runs/`; nothing is promoted. Exit 3 = refused/quarantined; extra exit 2 = missing/failed observations; extra 0 means all specified observations only. Pair exit 2 = unmatched/diagnostic, 1 = aligned but differences, 0 = no detected difference. None are UI approval.

**Atlas:** exact hashed local production atlas leaf, not the globe renderer; no mocks or fulfilled responses. Cold fresh context: physical keyboard selection, right-click context target, real Control-click first tab response bytes and Dubai heading (no retry/reload or substituting the href). Compares accessible name, visible copy and destination to sealed original. Release exact leaf, verify response SHA, first mounted Dubai guide, focus, 41 directory destinations, physical Enter follows actual guide. Ordinary Flat map ArrowDown must advance actual viewport scroll (>0 CSS px) cold and warm. Separate JS-disabled fresh context activates the real Dubai directory link. No context-menu OS commands are inferred from the DOM event.

**Recovery:** independent fresh desktop contexts reject only shared renderer vs only gallery leaf on returning home; require all seven original native service link sets, no sticky sequence. Contact separately rejects renderer vs launcher after editing the message field, then requires visible notice, studio email, preserved focus/node/draft, successful manual retry with mounted launcher and no reload. A failed dynamic import may remain cached in a real browser even if fixture retry succeeded: record the failure, do not add a cache buster or reload. Hard failures, blocked documents, missing actual response bytes, unexpected nav/reload, or missing lock/socket/end proof are never passes.

**Unexecuted by preparer:** actual mounted interactions, screenshots, browser network audits and visual comparison. No claim about real delivery, database writes, performance, other route families or human parity.