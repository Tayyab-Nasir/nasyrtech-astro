# Later readiness contract (not an approval)

There is deliberately no positive `ready.json` and no positive UI-acceptance fixture. CLI arguments cannot override the origins or promote the interim review. The existing `controls/interim-not-ready.json` is an intentionally rejected test. The future operator supplies two separate local JSON records; this is a human trust boundary, not cryptographic authentication of an approver.

## UI owner's record (outside this directory, under `evidence/integration/`)

`decision` exactly `UI_ACCEPTED`; `approvedBy` nonempty; timezone-aware `acceptedAtUTC`; `allSixRoutesAccepted: true`; `normalMotionAndIntroAccepted: true`; the **later** `sourceRevision`, `reviewId`, `buildId`, `workerSha256` verbatim. Retain the human-reviewed UI details alongside that file. The separate real preview receipt must use the existing `refreshed-preview.json` shape, including `origin`, `cleanBuild`, exact `mountedPackage`, `workerdPid` and `localWranglerPids`.

## Operator's `ready.json` (inside `evidence/current-pair/`)

- `schema`: integer 1; `decision`: `authorize-paired-collection`; `approvedBy`: named authorizer.
- `original`: exact object with `sourceRevision: 92e33375410cece68bb5a7cb776e7bf1292bd0d8`, `packageSha256: 71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5`, `origin: http://127.0.0.1:4873` (no trailing slash).
- `candidate`: `origin: http://127.0.0.1:4871`; later full `sourceRevision`, `buildId`, `workerSha256` and canonical lowercase `reviewId`; `previewReceipt` relative to `evidence/` inside `integration/`; `previewReceiptSha256` of that file. Review/mount and derived artifact are independently checked rather than trusted from this document alone.
- `uiAcceptance`: object with `path` relative to `evidence/` inside `integration/`, and `sha256` of that separate UI-owner decision. It cannot be the preview receipt.
- `protocolSha256`: output of `pair.cmd --protocol-hash`; pins the four local controller/scorer files. Upstream protocol script SHA-256 pins are enforced separately.
- `futureOutputBudgetBytes`: explicit authorized integer (512 MiB–5 GiB). Raw traces/images cannot be safely collected with the preparation cap. The owner must approve sufficient disk/time separately; collector stops for low headroom. Do not create this decision or spend this budget as part of check-only preparation.

The operator runs `pair.cmd --check-only --ready ready.json`, then (only when a real run is authorized) `pair.cmd --collect --ready ready.json`. A new cohort is created without overwriting a prior run. Refusals do not start Chrome. The Windows process/mount checks and locally installed dependency versions are intentional portability prerequisites.
