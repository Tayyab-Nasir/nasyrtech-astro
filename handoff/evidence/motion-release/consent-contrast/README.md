# NT-ASTRO-1128 — consent contrast

**Offline qualification passed; browser consent is not yet proved.** `qualification.json` records the sealed build, guard controls and the actual Worker/D1 responses. The original 14-journey result remains **12/14**: `assistant` and `consent` failed; the shared guard rejected the optional choice script 27 times across those journeys. Its original file path and digest are in the qualification record. No app, frozen harness, guard, pin or existing result was modified; no browser or shared listener was accessed by the preparer.

From the migration root (Git Bash, installed Python with Playwright 1.62.0):

```bash
python -B evidence/motion-release/consent-contrast/qualify.py
# Parent only: after other browser work releases the lab lock
python -B evidence/motion-release/consent-contrast/run.py --parent-browser
```

Use the printed `runs/<uuid>/result.json`; both cohorts, the released lock and the no-upstream NetLog audit must pass. The positive cohort invokes the original pinned `CASES['consent']`, adds legal/no-JS checks, and records actual browser headers, count body, private Worker response and reopened DB. The strict-restored cohort uses a fresh browser context and the unchanged shared `safe_path` deny rule; after explicit On it must still reject the actual choice module and see no POST. These are complementary results; neither replaces the original 14-journey result. No visitor settings are written by test code.

Only three HTML routes and their fixed 88-entry asset manifest can be fulfilled, from verified in-memory package bytes at `https://consent-contrast.invalid`. No rewrites, `continue`, public DNS, forwarding, shared APIs or provider bindings. The parent launcher uses the original lock and exclusive non-listening proxy guard, with **no bypass target**, adds restrictive CSP to fixture responses, and checks NetLog after shutdown. OS-only IPv6 route selection without datagrams is reported separately. The helper never relaxes the shared blocker on an actual origin.

For the count endpoint, Node invokes **`workerd test`**, not a server. Its test service dispatches to the unchanged package worker via an in-process binding; `sockets=[]`, global outbound is a rejecting Worker, and Cloudflare’s installed local D1 modules have only fresh private storage. The 11 sealed migrations and a second read-only SQLite observation verify before/after aggregates and zero leads, bookings and notifications. The offline GET returned **405**; a separately labeled synthetic GPC POST returned **204 without a stored event**. Neither is browser or affirmative evidence. Missing/opaque browser Origin is never repaired or replaced: preserve the observed rejection rather than claiming a pass.
