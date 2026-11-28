# NT-ASTRO-1128 · R5 worksheet independent re-review

**SPEC: REQUEST CHANGES for the offline decision.** The two R4 false positives from duplicate wire/finish observations are fixed on the pinned fixtures. A different timing case still publishes VERIFIED, both digests, and parent success despite a changed current history entry. **QUALITY: the single finalizer and parent projection improve on R4; their final navigation check is incomplete.** This is a synthetic evidence finding, not an observed application defect. Physical collection remains denied.

## Decisive experiment

`probe.py` uses only the pinned, audited replay helper, its timer-only loop, and in-memory fixtures. It drives `NavigationBodies.require`, the candidate's worksheet exception/finalization fragment, and the actual candidate parent projection and predicate over the JSON-round-tripped row. Expectations are declared by the reviewer, not taken from the candidate verdict. No provisional SHA was present at the detach hook; no socket/process attempts were recorded after audit calibration. `observed.json` is stdout from the isolated interpreter; **6/7 matched, exit 1**.

| Independent stimulus | Expected → actual serialized result |
|---|---|
| Same URL, second history entry becomes current **before the last history read** | UNVERIFIED → UNVERIFIED; both digests null, parent false |
| Identical history transition **during the later awaited native detach** | UNVERIFIED → **VERIFIED**; both digests `b41475985be0c5b54d0c6c10591242e482a7bd6bfd4a6c88e87cadcc7c09b5fd`, no reasons, parent **true** |
| Independently complete shorter body; detach raises | UNVERIFIED → UNVERIFIED; `detach_failed`, closure unacknowledged |
| Late main-frame request/503 response during detach | UNVERIFIED → UNVERIFIED; `late_navigation_conflict` |
| Functional error added during detach | UNVERIFIED → UNVERIFIED; `worksheet_errors` |
| Correct contact bytes; source unverified, note retained | Contact VERIFIED; parent false, as expected |
| Correct contact bytes; source verified, note not retained | Contact VERIFIED; parent false, as expected |

In both history cases the fixture ended with **two entries, a different current entry, the same URL, and one wire/finish**. No second HTTP body was asserted. The earlier case demonstrates that the witness itself disallows that state; it is not a new byte-equality requirement. In the later case the body hash is correct, but it cannot certify the required navigation stability. The fingerprint of the incorrectly accepted serialized row is `a74c28240488c02c25926e96d3aebb496adfefe7bc747893d4dcadf1e9463385`.

**Cause.** In the pinned `worksheet_first_browser.py:192–196,218–224`, the last current-entry and frame/loader queries precede tab-session detach. `offline_slice.py:46–47` installs a final callback that checks only `stable()==before` and `page.url==url`. `stable()` checks frame object, context pairs and collected callbacks (`worksheet_first_browser.py:132–148,205–210`), not the current history entry. The separate native channel closes later. `final_boundary.py:73–81,102–112` calls the limited check and issues the digest; `:114–123` and `offline_slice.py:59–65` faithfully serialize/accept it. This demonstrates a gap in the fixture decision; it does not establish how often a browser would exhibit this transition.

## What is qualified

R4 classified/had a digest before teardown and its parent trusted stale success (`stream_diagnostic.py:99–130`; `parent_canary.py:18,29–31`). R5 records selected wire/finish multiplicity at ingress, reconciles the closed ledger, derives both digests from one decision, distinguishes missing from duplicate trace stages, and compares independently established lengths before comparing bytes with the package (`final_boundary.py:22–50,83–111`). A fully identified different body, including a shorter body, merits MISMATCH; a delivery gap or contradictory observation does not. Source and note evidence are separate, not substitutes for first-response identity.

I checked the eight manifest payloads and read the archived case results and parent receipt; I did **not** rerun the old broad suites. The parent's record supports 11/11 fixed expectations and 12/12 additional schedules; the R4 comparison failed five expectations. It reports 28 unit methods, no skips, and 19 integrated controls (2 VERIFIED, 16 UNVERIFIED, 1 MISMATCH). These results qualify those specific fixtures only, and the prior leaf's time cap was not waived. Neither the partial author handoff nor the parent suite establishes a general release predicate.

**Next owner:** worksheet evidence maintainer owns a fail-closed offline correction for the interval where first-entry stability is currently unknown. Independent QA should repeat the paired timing case on newly pinned bytes before the parent revisits the offline verdict. There is no hard aggregate physical storage limit and no launch permission. No canary, launcher, real transport, performance result, Ctrl-click/middle-click, package or release is qualified. The historic retained edits are not native-response proof.

## Reproduction and byte identities

From this report's directory: `"C:/Users/Asus/AppData/Local/hermes/hermes-agent/venv/Scripts/python.exe" -I -B probe.py`. Supplied HEAD verified read-only: `048d12980ee8e27a6464d7ff27761f911294d46f`. SHA-256 values below are of actual file bytes, not normalized text. The manifest is 640 bytes with eight CRLF endings.

| Input | SHA-256 |
|---|---|
| R5 `SHA256SUMS.txt` (all eight entries matched) | `a7c2ae72393df1033f0e5613f8e74dfa06de7c601fbc817b7a8be64d44b6925a` |
| R5 `offline_slice.py` | `1a6a839fe22761b03d5aeba2eebdacdfe36194e8420bcb1a2fe7f4f4664b17c4` |
| R5 `final_boundary.py` | `630e57f007b6302045157c284bf027ce7851cfb2ac5389b0466c22040ef9b2f7` |
| R5 `replay.py` | `75d9e98b1d98820cce544c170344400c5d70c251139ed485592f6ed8e2c2a6dc` |
| R5 `HANDOFF.md` | `cb743cd37ffef5aa5854003f1580808b4126fd730134b8e847c4dadf8c09904d` |
| R4 `stream_diagnostic.py` | `b327760b0179f4003ad55af58527ed5b6a033229d32269b53e77676e50ba9bbc` |
| R4 `parent_canary.py` (text overlay only) | `a8555514fdf5a345e2654ba03801927364ab96442af288f2b5b7a766926b2bd0` |
| R4 independent `REVIEW.md` | `97522629881be6e1df3d1e9533803760468420f1fad3dc9f016abaf260125f36` |
| Parent receipt `86dd4a52-6d54-4b52-a4aa-7fdbc085024f` | `1cdcd564dcc837ada7ccea45e5b0bb29e3546fa5e8839fc29053042dd01696b7` |
| Independent output `probe.py` | `2c1bfa3218deeb507790a13cda9ad141c77a542963923e233ff52c5338dfe48d` |
| Independent output `observed.json` | `b60fda7236aedf7706b14c26e82da6dd01ff049d5338780e64c0ea8ed277423f` |
