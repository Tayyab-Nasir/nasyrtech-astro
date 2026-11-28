# NT-ASTRO-1128 – worksheet controls and first-document evidence

**Offline controls passed. First physical input, first HTTP delivery in the actual new tab, file saving and decoded video are not verified by this worker.** No browser, gateway, listener, install, network submission, commit, shared build or original edit. Candidate base `06adced10e4757076c18c1a2188b5cf96fca56b5`; immutable original `92e33375410cece68bb5a7cb776e7bf1292bd0d8`.

## Fix and controls

- The parser handles the browser's button `click`, not pointerdown or keydown. Add/Remove update the actual rows, active editor and comparison while the leaf is held. The shared row rule uses IDs, not names or a captured index. Download activates the real local Blob link in the same click. Handled cold button clicks do not also reach React's delegated handler. A cold action does not queue telemetry.
- The island adopts current rows and native edits in place. Tests retain the same inputs, field focus and backward text selection, video, caption track and open disclosure; stale or duplicate draft names do not determine row identity. Relative contact address, filtered market/campaign, storage and openerless-channel transfer retain their original tests. Native and React comparison output share text/structure without parsing entered text as HTML.
- The original was actually rendered/exercised with two separate edited downloads. Original UTF-8 Blob bytes for `nasyrtech-workflow-worksheet.txt`: `(50,1)` = 993 bytes, SHA-256 `c48dd8117e8688cd1e9690bec724f4968c90ec4ad5078f874b575cdd92540ed3`; `(50,9)` = 999 bytes, `6ac058d6caa404485fddf19f38f55fc9f98f3e12d8e0ede576d2789774ef80b7`. Candidate cold and warm `(50,9)` checks assert the bytes; the physical `(50,1)` case checks the downloaded file itself. Initial comparison/decision DOM also matches the immutable original, ignoring React separator comments.

## Command receipts (from `motion-integration`)

| Command | Result / evidence |
|---|---|
| `node --test --test-concurrency=1 tests/astro/worksheet_first_action.test.mjs` | Initial red: 8 passed, Add 2 instead of 3, Remove 2 instead of 1, zero downloads: `controls-red.txt`. Green: 12 passed, `controls-green.txt`. |
| `node tests/astro/worksheet_first_action.test.mjs --reviewed` | Repeatable in-memory negative control for the reviewed worksheet: 8 passed, 4 failed (three controls and the compounded row/selection flow). No checkout. `reviewed-red.txt`. |
| `node --test --test-name-pattern="one cold (Add\|Remove)" tests/astro/worksheet_first_action.test.mjs` | Intermediate regression caught unchanged comparison rows before the leaf: `comparison-red.txt`. Included in the final green suite. |
| `node tests/astro/worksheet_first_action.test.mjs --reference=../reference/92e3337` | 13 passed including the actual original handlers, original download hashes and comparable SSR markup. `original-green.txt`. |
| `python -B tests/astro/worksheet_witness_test.py` | Pre-witness red, then 8 offline receipt/negative controls passed: `witness-red.txt`, `witness-green.txt`. The fixture is not browser or HTTP evidence. |
| `node --experimental-transform-types --import ./tests/assistant/register-types.mjs --test tests/assistant/workflow-worksheet.test.mjs` | All 5 calculation, campaign and in-memory route contracts passed. `existing-contracts-green.txt`. Raw Node without the project's registered TS resolver cannot resolve `server/runtime`. |
| Scoped `tsc --noEmit`, `git diff --check`, physical CLI `--help` | Exit 0. See `static-green.txt` for the exact commands. |

## Physical replay (parent only)

`python -B tests/astro/worksheet_first_browser.py --package <immutable-package> --port <authorized-loopback-port> --cases add remove download cold warm new-tab middle video`

The existing review/build receipt check, shared browser lock, exact-origin GET-only routing, redirect refusal, `/api/` and `/cdn-cgi/` block, blocked WebSockets and service workers remain. The route handler still byte-compares every encountered document. A separate context response observer is armed **before any navigation**. It immediately requests the body from the actual response object (no new HTTP request), binds the receipt to the exact main frame and full request URL, and compares the whole HTML body to the named package. Repeated navigations, redirected/non-200 responses, wrong tab, wrong query, wrong bytes and absent/unreadable bodies cannot satisfy the witness. Same-tab still requires both intercepted document checks. Ctrl and middle additionally require a distinct openerless tab, original source tab unchanged, and a single HTTP history entry; an intercepted contact document may be absent only when that real tab's exact response byte check passes independently. No reload, synthetic destination fetch, HEAD, DOM serialization or target substitution.

If Chromium doesn't expose that initial response/body, the case stays `ok:false` with an `UNVERIFIED` document receipt even if the editable handoff worked; do not call it a pass. The parent must run the eight physical cases on its own controlled mount. No review/promotion approval is implied.

Application files: `src/WorkflowWorksheet.tsx` (interaction only; shared optional-count import untouched), `src/astro/native/worksheet-start.ts`, `src/astro/native/worksheet-handoff.ts`. Test files: `tests/astro/worksheet_first_action.test.mjs`, `tests/astro/worksheet_first_browser.py`, new `tests/astro/worksheet_witness_test.py`.