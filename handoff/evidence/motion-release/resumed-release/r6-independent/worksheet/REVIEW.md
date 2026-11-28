# NT-ASTRO-1128 — independent R6 worksheet review

**SPEC: accept the demonstrated limitation under corrective contract 2. Worksheet acceptance stays BLOCKED. QUALITY: accept the R6 negative experiment for this interface, not as a collector. Stop retries on this interface; do not build another wrapper. Physical collection remains DENIED.**

## What separates the cases

The endpoint is completion of the last awaited observer close, including the **native detach acknowledgement**. It is not the last history query, the body read, or tab detach. A failed native close records an error, not an acknowledgement. The only delivered current-entry identity is the tab's `Page.getNavigationHistory` reply. No independent source covers that identity from its last reply through close. [R5 disposition, item 2; R6 `boundary_proof.py:50–74,111–158`.]

| Schedule | Last public history reply: `currentIndex`, IDs, current ID | End ID (fixture oracle only) | Frozen R5 row / actual parent | R6 reason / actual parent |
|---|---|---:|---|---|
| Ordinary | 0, `[2]`, 2 | 2 | VERIFIED / true | `history_interval_uncovered` / false |
| Change before last history reply | 1, `[2,3]`, 3 | 3 | UNVERIFIED / false | `history_identity_conflict` / false |
| Change inside native detach | 0, `[2]`, 2 | 3 | VERIFIED / true | `history_interval_uncovered` / false |
| Change inside tab detach | 0, `[2]`, 2 | 3 | VERIFIED / true | `history_interval_uncovered` / false |

`score.cjs` compared all ordered event names and nested values, not just hashes. Ordinary, native-detach and tab-detach resolve to the identical **63-record** stream. The artifact stores equal streams once; these are three schedule references, not three independent physical recordings. The producer compared the actual per-run R5/R6 tape bytes and checked full values on insertion into that dictionary (`boundary_proof.py:200–206,217–224`). The before-read control has **57 records**: its first 50 are identical, but record **50** changes `currentIndex` and adds ID 3 with the **same URL and `link` transition**. It then takes the shorter failure path. Canonical stream SHA-256: shared `2719c3ee484144664e1f3bbaa3cd60923cd27c7eb090a0f58de049e264a9fb8e`; before-read `f994ca9286487bba967e1d6eff87aea17501eaedf0e0bff2dbadb6637f5928b5`.

In the shared stream (zero-based), replies **38 and 50** both say `currentIndex:0`, entry 2. Trace detach is **44**. The single bound read at **46–47** returns the same 29 bytes as the delivered native data: frame `main`, loader/request `first`, wire status 200, one finish. The frame-tree reply at **52** repeats frame, loader, MIME type and URL, not entry identity. Tab closes **53→54**, native **57→58**; both acknowledgements carry JSON `null`. Records **59–62** report frame, URL, worksheet errors and the native journal, not history. The earlier-change control closes tab **51→52**, native **53→54**. There is no post-detach tab command. Equal bytes, identical URLs and an acknowledged close do not distinguish the two end identities. [R6 `observations.json`, `observableTranscripts`; independent `receipt.json`.]

## Decision and oracle separation

- `Tape.add` snapshots delivered values as bytes. `World.advance` arranges the stimulus and affects a history reply only if that source is still sampled. `boundary(tape)` reads public history snapshots and terminal records; it cannot read `World`, the schedule name, `injectedAt`, the seam, expected outcome, or end ID. The ordinary/control distinction that reaches the decision is the **observed** conflicting reply, not the hidden transition. The independent source/note flags are public inputs; the frozen package hash is a byte reference, not an oracle for history. [`boundary_proof.py:48–86,88–103,116–152,170–191`.]
- The experiment inserts the refusal before the frozen finalizer's first possible response hash; its hash tripwire raises if attempted. The existing projection and parent predicate are then invoked on the result. `negativeParent` stores the returned `rep['pass']`, **not** a reviewer inference from `state`. `world.score()` and the returned seam are test-only; schedule matching and historic expectations are downstream of row/parent production. The independent scorer first inspects delivered tapes and actual serialized fields and only separately checks the supplied fixture oracle. [`boundary_proof.py:76–86,178–191,200–219`; R5 independent `probe.py:57–72`.]
- **All 10 retained R6 rows:** `state="UNVERIFIED"`, `sha256=null`, `diagnostic.bodySha256=null`, `firstResponseVerified=false`, `gestureRunnerOK=false`, and actual **`negativeParent=false`**. These are present typed JSON values. The three indistinguishable runs have equal *entire* negative rows. For comparison, the frozen ordinary and both late rows have the adverse R5 fingerprint `a74c28240488c02c25926e96d3aebb496adfefe7bc747893d4dcadf1e9463385`, with both response digests `b41475985be0c5b54d0c6c10591242e482a7bd6bfd4a6c88e87cadcc7c09b5fd` and parent true. For native and before-read I also compared the actual fields to the R5 parent adverse receipt, not to author verdict text.

## What remains unchanged

All seven original R5 row fingerprints and field projections match the prior independent record. Against its unchanged full expectations, frozen R5 matches **6/7**, missing native-detach; R6 matches **5/7**, not 7/7. The two original contact-positive controls — source absent/note retained `(false,true)` and source verified/note absent `(true,false)` — retain those exact independent flags and parent false in both versions. R6 cannot certify the contact even in those controls. `detach_failed` (no native ack), `late_navigation_conflict`, `worksheet_errors`, and the early history's original observation-failure reasons survive. The identified 27-byte control is frozen MISMATCH/parent false, R6 UNVERIFIED/parent false: without identity, the shorter bytes cannot be attributed. All ten retain one read, one wire, one finish and no provisional digest at the native seam. Neither the earlier 11 unchanged expectations nor the 12 additional schedules were rerun or requalified. [R5 independent `observed.json`; parent adverse receipt `worksheet`; R6 `schedules`; `score.cjs`.]

**Scope:** The same permitted observation can accompany either endpoint in this timer-only model. Any decision using just that observation must answer both the same way; accepting the ordinary one would also accept a changed one. Ten refusals are therefore not ten successful collections, and a guard with no positive branch is not evidence of a working positive verifier. This says nothing about what every browser or another interface could observe, how often such a change happens, lost edits, a second HTTP response, or an application fault. Close this investigation only; no canary, package, site, release, or physical permission follows.

## Independent execution and custody

The R6 manifest matched the supplied `1f6735d04d1b009f6b6258930922e2ae7d6f0f246ffeb9e7466d8da796bc2049`; all three manifest payloads matched. Parent adverse receipt SHA-256 `4a3259231575bf1ff08f371ab7ab733b9b21270784b06b9db6509e993a6474a5` records exit 1 and a byte-equal independent worksheet stdout (`b60fda7236aedf7706b14c26e82da6dd01ff049d5338780e64c0ea8ed277423f`). I read the named sources and independently scored the three pinned JSONs; I did not execute either producer or access their transitive inputs. No Python, browser, driver, native collector, network, install, site or external spend.

The final scorer ran twice under installed Node v24.18.0; exit 0, deterministic 808-byte stdout, eight unique public streams. Five in-memory checks rejected a forged outer digest, diagnostic digest, first-response boolean, parent boolean, or identity-bearing acknowledgement. These test the reviewer, not the browser. `score.cjs` SHA-256 `d2ee2e20e8b24354914c767c912998e4f9ff1d454a965cff340343553656bfa4`; `receipt.json` SHA-256 `014d386674f2748324ce46efafaacdff2998d914d910a93c9b2be9e164a8a392`.

Scope accounting: first clock 16:25:21 UTC; report, scorer and receipt were on disk by 16:31:48 UTC (387 seconds). Private cwd/home/temp contained zero file bytes. Outputs are confined to this review directory, below the 256 KiB cap.

Recheck without writing evidence (Git Bash, existing private directories):

```bash
set -euo pipefail
D='C:/Users/Asus/NasyrTech/Astro-Migration/evidence/motion-release/resumed-release'
O="$D/r6-independent/worksheet"; H="$O/private/home"; T="$O/private/temp"; cd "$O/private/cwd"
env -i SystemRoot="$SYSTEMROOT" SystemDrive="$SYSTEMDRIVE" WINDIR="$WINDIR" \
 HOME="$H" USERPROFILE="$H" APPDATA="$H" LOCALAPPDATA="$H" TMP="$T" TEMP="$T" TMPDIR="$T" NODE_DISABLE_COMPILE_CACHE=1 \
 'C:/Program Files/nodejs/node.exe' --permission --no-addons \
 --allow-fs-read="$D/r6-worksheet/observations.json" --allow-fs-read="$D/r5-independent/worksheet/observed.json" \
 --allow-fs-read="$D/r5-parent/review-runs/03f5adf5-10c2-4e15-9151-1e21f23acdf1/receipt.json" \
 --input-type=commonjs - < "$O/score.cjs" | cmp - "$O/receipt.json"
```
