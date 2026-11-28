# QA-LONG-HOME · NT-ASTRO-1128

**Result: blocked by a changed reference package, not by TTI censoring.** The approved original did not reach the 45-second feasibility visit. All five numbered visits are **not run**; observed TBT n=0, minimum/median/Q1/Q3/IQR are **unavailable**. The existing 18-second series remains 3/5; its missing visits (4 and 5, `NO_TTI_CPU_IDLE_PERIOD`) have not been replaced or imputed.

## What the local Worker actually served

The same live loopback Wrangler/workerd listener (PID 28420) returned HTTP 200, but its document was not the R2 original. On November 28, 2026 UTC:

| Evidence | Source HEAD | Decoded homepage SHA-256 |
|---|---|---|
| Frozen R2 `../astra-r2/lab/original/origin.json` | `489e9e5a6b215e46681e12291896b157466498cf` | `5a77cc110189a448941d921b448a95a11e48851207cfbbb05a178be4833f87e6` |
| Live preflight, 04:24:57, `identity/initial.json` | `b0c6b8070d63e6e92921d2ac035dc451ddb98636` (dirty) | `f97de03b2a1ac3f475b329c57930b48e4bb881b3451972a35047838eb4d0db71` |
| Live recheck, 04:28:46, `identity/recheck.json` | `6037e8d3c18ea9f8b9ae4306e6c6385c57e12729` (clean, different commit) | `a5fab9645762e33b93f2fccfe7eb86efd5d27bd115082d1276beea67d4abd8a4` |
| Chrome document receipt, 04:31:14, `identity/browser-rejection/receipt.json` | `6037e8d3c18ea9f8b9ae4306e6c6385c57e12729` at preflight | `a5fab9645762e33b93f2fccfe7eb86efd5d27bd115082d1276beea67d4abd8a4` |

The first pilot preflight was already refused at 04:21:41. The served file matched the changed file on disk; at the first formal check both frozen `index-Duf16p08.js` and `HomePage-y6zD0RVR.js` were absent and new hashed entry/home bundles were linked. Matching route, HTTP status, byte length, or PID is insufficient. No worktree, build, application file, port or baseline artifact was changed to manufacture a match.

**New raw evidence:** `identity/browser-rejection/trace.json.gz` and `identity/browser-rejection/devtoolslog.json.gz` record only the Chrome document identity check. It was stopped when the document hash was read: **not a 45-second performance trace**, not a censored observation, and not scored. It contains one allowed loopback document reply, no cache hit, 9,562 trace events, 25 CDP log events. `identity/browser-rejection/admission/lock-1.json` shows the original R2 byte-0 lock covered it. The abandoned initial checks (`original/pilot/attempt-1/` and `identity/unmatched-origin-probe/`) did not produce a timed trace. There are **no** original 45-second raw traces, candidate data, or TBT proxies.

**Shared host:** the initial and recheck CPU receipts measured 22.13% and 37.47% persistent external machine CPU, respectively. The latter exceeds the 25% admission threshold; 11.125% of machine capacity was attributed heuristically to migration-workspace Node tooling in that interval. The original package actually changed twice; timing impact cannot be quantified and these CPU probes are not performance samples. `workerd` and harness descendants are excluded from the aggregate, short-lived processes may be missed, and attribution is not proof of causation.

## Replay once the builds are available

The server owner must make a packaged, byte-matching original from **clean** `489e9e5a6b215e46681e12291896b157466498cf` available on `127.0.0.1:4870`. Prefer an isolated immutable worktree/package rather than resetting someone else's checkout. The default path is the R2 original `dist/client`; `--dist` may identify an independently staged clean checkout if its served/disk bytes match the frozen R2 digests. The candidate requires its own packaged local Wrangler/workerd on `127.0.0.1:4871` and its own client, default `site/dist/client`. Nothing here builds or starts a server. Do not compare variants until both have usable observations.

From PowerShell:

```powershell
Set-Location 'C:\Users\Asus\NasyrTech\Astro-Migration\evidence\home-tbt-supplement'
.\replay-original.cmd --check-only
.\replay-original.cmd
.\replay-candidate.cmd --check-only
.\replay-candidate.cmd
```

`--check-only` does not start Chrome or write a cohort. The first candidate preflight refused missing `site/dist/client` without a request; a later preflight found that output had appeared but still refused because no eligible loopback Worker was listening on `:4871`. Construction was active during review. `--report-only` rebuilds the variant summary/manifest from saved observations, offline. Exit 0 = complete five/appropriate preflight; 2 = finished with incomplete measurement; 3 = blocked. `--budget-seconds N` may shorten, not extend, the 900-second invocation limit. Do not delete a checkpoint to obtain preferred results.

## Measurement contract

- `protocol.json` was written before the first attempted pilot. One excluded fresh cold pilot, then five fresh numbered cold home visits if the pilot produces real observed TBT. Same gate, timing and exclusions on both variants. No pilot, old R2 visit, changed build, contaminated attempt or fixed-window total enters the cohort.
- Pinned original `lab.perf_run`/`device`/network guard, Chrome 158.0.8127.88, Playwright 1.62.0, local Lighthouse 13.6.0. Mobile 390×844 CSS at DPR 2, applied CPU 4×, 100 ms/350,000 down/100,000 up B/s, normal motion and untouched intro/loading delay. Fresh process, blank profile, HTTP cache off, service workers bypassed/blocked, no input. OS/server caches not flushed. Only loopback same-origin GET/HEAD allowed outside protected/API paths; no external fetch or successful analytics permitted.
- 45,000 ms from navigation time origin, fixed before pilot. Scoring calls Lighthouse `FirstContentfulPaint`, `Interactive`, and `TotalBlockingTime` in observed navigation mode, never simulated. It checks the selected TTI against a CPU/network quiet overlap of at least 5 seconds demonstrably inside cutoff using the library's own finder and a cutoff-limited CDP log. Acquisition tail cannot turn an unobserved result into a TBT. No proxy is computed. Type-7 quartiles from measurable clean observations only; nulls are never zeros.
- Each Chrome capture takes the actual `../astra-r2/browser-lab.lock`, byte zero. Three-second preflight CPU sampling, at least 10 s backoff when the R2 ≥25% external-machine threshold is crossed, maximum four probes. Each slot permits at most two fresh attempts for instrumentation/CPU contamination, never a retry for a clean censored result. Superseded and failed artifacts are preserved. No other browser/process is stopped. A differing build, cache or egress violation is not accepted.
- Results: `original/summary.md`, `original/summary.json`, `original/samples.csv`; a successful future run also populates `<variant>/series/{pilot,visit-01..visit-05}/attempt-N/{trace.json.gz,devtoolslog.json.gz,raw.json,metrics.json}` plus lock/server receipts and `<variant>/raw-manifest.json`.
- `verification.json` and `verify_blocked_result.py` verify this **blocked delivery**, not future successful runs. Offline regression (`test_scorer.py`) validates the actual R2 observed result, genuine missing result, and a forced-shorter-cutoff control. Paths and hashes to all five unchanged original 18-second trace/log pairs are in `verification.json`, separate from new measurements.
