# NT-ASTRO-1128 · current paired-lab admission

**Identity check passed; sampling is not authorized. Zero current Chrome launches, timing visits, or visual captures.** The original is the independently sealed React/Vite package on **4873**; **4870 is never a live target**. The current Astro on **4871** is an interim editorial build, not the future UI-accepted candidate. The older R2 evidence and blocked 45-second cohort remain unchanged and are not comparison samples.

| Live role | Source | Mounted identity | Actual GETs in the positive check |
|---|---|---|---|
| Original `127.0.0.1:4873` | `92e33375410cece68bb5a7cb776e7bf1292bd0d8` | package `71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5` | 6 documents + 7 distinct directly linked JS/CSS = 13 |
| Interim `127.0.0.1:4871` | `162a9163f7181f2ea6a29932fec8a533fda6e2de` | build `ee0fa7a8d2dd91c23850164f792c9f8e9758ce33cd40991f9155dba3950cf57a`; review `656fd9cc-ab91-42aa-98fb-dfa07f65c707` | 6 documents + 6 distinct directly linked JS/CSS = 12 |

The **25 GETs per complete positive check** were ordinary loopback, GET-only, no redirects, no public/provider/API/analytics reads. All bodies matched their mounted files after transport decoding. Route per side: home `/`, workflow `/services/workflow-automation/`, `/pricing/`, `/contact/`, `/case-studies/cdrc/`, `/service-areas/toronto/`. The scanner follows HTML script/stylesheet/preload/modulepreload and Astro island component/renderer URL declarations. It does not call every lazy import a browser download. Off-origin declarations/hints are recorded by hostname only, never requested. In particular all six original documents declare the CloudFront preconnect. It is **not** evidence of a connection.

`check-only.json` records endpoint, source/tree, workerd PID, launcher and exact mounted path; hashes/decoded sizes, status, encoding and encoded body bytes for each actual GET; route→asset links and inline executable script counts/UTF-8 source bytes. Original ID is recomputed over all 802 files with the independent sealer, checking the saved manifest and read-only bits, and verifying the clean independent source checkout. Candidate ID is independently recomputed from the entire mounted client tree (762 files), real Worker, all 11 migrations and Wrangler config using the release's serialization. Three identities agree: integration preview, mounted review/build receipts, and live workerd/`--local --config` process ancestry. The committed Worker blob is verified including the checkout's possible LF/CRLF representation. A newer dirty workspace is not a substitute for a frozen build; the mounted release/clean-at-build/commit object are authoritative.

## Reproduce the admission now

```powershell
Set-Location 'C:\Users\Asus\NasyrTech\Astro-Migration\evidence\current-pair'
.\pair.cmd --check-only
$py = "$env:LOCALAPPDATA\hermes\hermes-agent\venv\Scripts\python.exe"
& $py -B .\test_admission.py
& $py -B .\qualify.py
.\pair.cmd --collect                                  # expected refusal, exit 3; no browser
.\pair.cmd --collect --ready .\controls\interim-not-ready.json  # likewise refused
```

The folder discovers its project by location; no historical checkout/port, mutable `site/dist`, network package resolver or Git remote is used. The Windows launcher selects the already-installed Python/Playwright/psutil environment; alternatively run `python -B pair.py ...` in that environment. Expected success code = 0; refused = 3. The canonical capture/scorer/visual/lock scripts and local Lighthouse 13.6.0 are reused in place, SHA-pinned. A stale PID/mount/build or unavailable port fails; this command never starts or stops a listener. On a moved/restarted deployment obtain new truthful mount/process receipts; do not edit a receipt to force a pass.

**Executable evidence:** `qualification.json`: 30 distinct refusals with zero negative network calls (including swapped endpoints/bodies, stale revision/UUID/build/Worker/PID, one-byte asset corruption, analytics, double encoding, foreign socket, missing/interim ready), plus four offline regressions on saved R2 traces. At the original 18-second window the observed and genuinely censored home and a non-home route reproduced recorded values. A 14-second negative control on a real observed trace returned null TTI/TBT rather than taking quiet time from the tail. Input trace/log/snapshot/metrics checksums were unchanged before/after. Those historical values are **not** current-benchmark results.

## Later collection, not executable for the interim

1. Have the UI owner accept all six routes, including normal motion and intro, on a **later** mounted candidate. Keep the original sealed on 4873. The later candidate must be a descendant of the interim source, with a different source, build ID and review UUID. Obtain its own current local integration preview receipt with the same identity/mount schema, and a separate owner-approved UI decision. The implementation never manufactures either approval. See `READY-CONTRACT.md`.
2. Place the operator's matching ready receipt in this directory and use **both commands** below. There is no accepted receipt in this delivery. This task's **20 MiB preparation allowance does not authorize collection**. Larger future output allowance and collection approval have to be explicit in that receipt.

```powershell
.\pair.cmd --protocol-hash
.\pair.cmd --check-only --ready .\ready.json
.\pair.cmd --collect --ready .\ready.json
```

3. A new `cohorts/<reviewId>-<unique-id>/` is created per authorized run. Primary: six routes × five cold 18-second mobile visits **on each side** (30+30, deterministic alternating order). If either side lacks a home TBT, start matched, fresh 45-second home pilots; only if both pilots give a real TBT, run five new 45-second home visits **per side**. Pilots are excluded; never mix windows. Unavailable TTI/TBT stays null. Visual: six routes × three sizes (390×844@2, 768×1024@2, 1440×900@1) per side; R2's live first view/natural intro, settled hero, and two native-scroll section phases. Missing a landmark is a failure, not a synthetic screenshot.
4. Applied, not simulated: Chrome 158.0.8127.88, Playwright 1.62.0, fresh process/profile, normal motion, no input/storage skip/intro or loading-delay adjustment; primary/long 390×844@2, 4× CPU, latency 100 ms, down/up 350,000/100,000 B/s. Visuals are unthrottled and kept apart. The exact R2 global Windows byte-0 lock serializes each capture; pre-admission 3-second external CPU probe, ≥25% backs off for 10 seconds (four probes maximum); a contaminated capture is retained on disk but may be replaced once. Never reacquire a measurement for a preferable value. No OS/server cache flush.
5. Result: `result.json` stores per-visit and per-metric n/missing/not-collected, min/median/type-7 quartiles/IQR/max. ResourceTiming compressed external JS entity bytes, actual CDP finished JS transfer bytes, and inline executable source bytes are separate. Inline is already in HTML; never add it to compressed transfer as if it were separately gzipped. Incomplete JS accounting is null. LCP/CLS are trace observations; LCP past cutoff is unavailable, CLS uses the same Lighthouse computation on shifts inside the window. TBT is Lighthouse navigation-mode FCP→TTI only, with a witnessed pre-cutoff quiet interval. No fixed-window blocking proxy is calculated or exported.
6. Raw per attempt: `trace.json.gz`, `devtoolslog.json.gz`, `raw.json`, `metrics.json`; independent actual Chromium document digest, raw compressed Chrome NetLog and audited socket endpoints, lock/CPU receipts and image phase JSON/PNG. Before each visit the pinned document and declared JS/CSS are checked again; whole-package identities recheck after primary and after visuals. A safety, timing or visual failure quarantines/incompletes the cohort without publishing a winner.

**Untested boundary:** neither authorized/full collector nor its live Chrome socket policy was exercised. The future collector forces non-target traffic (including preconnect) to an exclusively bound **non-listening** loopback sink; disables implicit loopback bypass except the exact visitor origin; uses R2's resolver, QUIC/WebRTC and background-network guards; and restricts requests to existing mounted static assets/canonical test paths, no tracking/API/query/mutation or WebSockets. Each browser must produce a NetLog showing its actual target socket and no other socket except the closed sink, otherwise no sample is retained. Offline simulations test the fail-closed reducer, not real browser egress. If installed Chrome does not emit the audited events or a document cannot be rehashed, stop and investigate; do not disable a guard. Checkout custody and the human UI decisions are external to this tool. No speed, parity, deployment, or release approval is implied.
