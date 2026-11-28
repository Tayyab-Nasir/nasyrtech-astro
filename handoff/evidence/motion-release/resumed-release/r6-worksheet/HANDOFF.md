# NT-ASTRO-1128 · R6 worksheet closure capability

**STOP — first-entry identity is not provable through close on this interface.** An ordinary run and a run that changed the current entry during the awaited native detach produced the same 63 observable records, byte for byte. The former ended on entry `2`; the latter ended on entry `3`, at the same URL. Only the external fixture scorer could tell. This is an offline evidence limitation, not an application fault, a second HTTP response, or a release gate that passed.

## What was observed

End of observation means completion of the last awaited observer close, including the native detach acknowledgement. A failed close never supplies an acknowledgement. In the ordinary transcript (zero-based), the tab reported one link entry, ID `2`, at records **38** and **50**. The trace had detached at 44; the one request-bound read returned 29 bytes at 47. A frame/loader reply followed the last history reply, not another history sample. Tab detach ran at 53→54; native detach at **57→58**. Neither acknowledgement contained an entry ID. The remaining public URL, frame, context and network observations were identical. Wire and finish counts were each one.

| Actual stimulus | External end state | Frozen R5 row / parent | R6 required disposition |
|---|---|---|---|
| Ordinary, no change | `[2]`, current 2 | VERIFIED / true | UNVERIFIED: interval uncovered |
| Append identical-URL entry before last history reply | `[2,3]`, current 3 | UNVERIFIED / false | UNVERIFIED: observed history conflict |
| Same append inside awaited native detach | `[2,3]`, current 3 | **VERIFIED / true** | UNVERIFIED: interval uncovered |
| Same append inside awaited tab detach | `[2,3]`, current 3 | **VERIFIED / true** | UNVERIFIED: interval uncovered |

Full transcripts are in `observations.json`. Ordinary and **both** during-close runs used the same canonical transcript, SHA-256 `2719c3ee484144664e1f3bbaa3cd60923cd27c7eb090a0f58de049e264a9fb8e`. The before-read transcript was `f994ca9286487bba967e1d6eff87aea17501eaedf0e0bff2dbadb6637f5928b5`. Equality is checked on the values, not assumed from hashes. Replies are copied at delivery; a later fixture mutation cannot alter an earlier snapshot. The wrongly accepted frozen row still fingerprints as `a74c28240488c02c25926e96d3aebb496adfefe7bc747893d4dcadf1e9463385`.

No observation boundary was moved. The independent earlier and native-detach transitions both fired; the tab-detach injection is an **additional** reachable cut, not a renamed replacement. Reordering a snapshot to catch the old native-detach schedule does not make it atomic with the history observer's own close. A change can still occur after that source's final sample and before its acknowledgement, with no required change to frame, loader, request, bytes, URL or delivered callbacks. Declaring the sample itself the end would answer a different question. Continuous stability would need independently complete entry-change evidence through the endpoint, or an equivalent atomic identity-and-closure guarantee excluding changes in the gap. Neither exists in the permitted observations.

## Guard and unchanged oracles

`boundary_proof.py` is an executable **negative test**, not a collector. Its guard receives copied public observations only. It distinguishes a conflicting last history reply from a clean reply followed by an uncovered interval. It inserts that reason into the in-memory frozen finalizer **after** raw-stage reconciliation and **before** the first possible response hash. A local tripwire fails the test if that hash is attempted. The existing projection and parent predicate consume the serialized row unchanged. The external scorer alone reads final simulated history, injected phase and the detach seam; these never enter the decision. No case name or success flag grants evidence.

- The unmodified independent R5 probe exited **1**, matching **6/7** old expectations. The instrumented R5 comparison reproduced all seven serialized fingerprints, including the false positive. Its six matches: failed detach on an independently complete short body, late 503 pair, late worksheet error, early history change, source absent, and note absent. Its sole miss: the history change during native detach.
- Ten named schedules ran under both frozen R5 and the negative test. R6 withheld both response digests and parent success in **10/10**; this is **not** ten successful collections. Against the unchanged seven full original expectations R6 matches **5/7**, not seven. The two historical contact-positive expectations with source or note absent cannot prove through-close identity either. Their separate source/note booleans and parent denials remain intact.
- All ten attempted exactly one native byte read, with no provisional digest at the native-detach seam. `detach_failed`, `late_navigation_conflict`, `worksheet_errors`, and earlier observation failures survived. A fully identified shorter body is still **MISMATCH** in the frozen conditional control; with the interval uncovered R6 cannot attribute even those wrong bytes and returns UNVERIFIED. Earlier archived positive/negative suites remain qualified only for their tested assumptions; no broad suite or physical collection was claimed here.

## Reproduction and custody

Git Bash, using the existing Windows venv. The checker defaults to a **read-only** byte comparison with the retained artifact; `--record` was used once and refuses to replace it.

```bash
D='C:/Users/Asus/NasyrTech/Astro-Migration/evidence/motion-release/resumed-release'
O="$D/r6-worksheet"; H="$O/private/home"; T="$O/private/temp"
PY='C:/Users/Asus/AppData/Local/hermes/hermes-agent/venv/Scripts/python.exe'
mkdir -p "$O/private/cwd" "$H" "$T" && cd "$O/private/cwd" || exit 1
iso() { env -i SystemRoot="$SYSTEMROOT" SystemDrive="$SYSTEMDRIVE" WINDIR="$WINDIR" HOME="$H" USERPROFILE="$H" APPDATA="$H" LOCALAPPDATA="$H" TMP="$T" TEMP="$T" TMPDIR="$T" "$PY" -I -B "$@"; }
iso "$D/r5-independent/worksheet/probe.py"   # expected exit 1, original red 6/7
iso "$O/boundary_proof.py"                   # expected exit 0: limitation reproduced, no collector
```

The pinned socket/process audit calibrated using synthetic audit events; no denied attempts followed. The executable asserted the timer-only selector, in-memory transport, isolated interpreter, real SystemRoot/SystemDrive, and private cwd/home/temp. Native child commands stayed exactly `Network.enable`, `Network.streamResourceContent`. All other replayed tab/trace operations were existing in-memory observations; no detached-session command or extra body read. No worktree traversal, site edit, browser/driver run, socket, launcher, build, account, or remote action.

| Byte identity | SHA-256 |
|---|---|
| R5 disposition | `2c9241ac20366a1ab9416ee6abf70772198f2c35b3cbb251fd08aa1eab8f1e41` |
| R5 parent adverse receipt | `4a3259231575bf1ff08f371ab7ab733b9b21270784b06b9db6509e993a6474a5` |
| R5 independent review / probe / observed | `9b7721a6ea7cc472c25c78aaff0cd057354946be29d02f387a679fe9b573ad1c` / `2c1bfa3218deeb507790a13cda9ad141c77a542963923e233ff52c5338dfe48d` / `b60fda7236aedf7706b14c26e82da6dd01ff049d5338780e64c0ea8ed277423f` |
| R5 manifest; all eight payloads checked before and after | `a7c2ae72393df1033f0e5613f8e74dfa06de7c601fbc817b7a8be64d44b6925a` |
| R6 `boundary_proof.py` | `c3298b053a99be7d234760450aafbdf85c7fd72aea8e59ea7aa56fb075edb936` |
| R6 `observations.json`, 80,727 bytes | `402892eb5756b4f4c166c18badc481e5dba6ab49ddcfa57c897e05439311584f` |

All per-input hashes, including `final_boundary.py`, `offline_slice.py`, and `replay.py`, are in `observations.json:inputSHA256`. The output manifest pins the handoff separately. On November 28, 2026 UTC, the first clock was 16:07:18; write-once proof took 0.652 s, independent process byte-replay 0.662 s (exit 0). Final verification/report figures at 16:12:56: 5m39s from first clock, within the 8m30 technical stop. This handoff was on disk by 16:14:12 UTC, including reporting; only output-manifest custody followed. External spend **$0**.

**Next owner:** independent worksheet reviewer can reproduce this negative certificate; Hermes retains evidence design and release authority. Without a separately authorized independent endpoint witness or a deliberately narrower requirement, leave the worksheet gate blocked. No canary, packaging, or release is authorized.
