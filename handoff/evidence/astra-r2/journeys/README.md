# NT-ASTRO-1128 / ASTRA-R2 — interaction and conversion QA

**Scope:** local public-site interaction contracts and one synthetic pricing-to-enquiry submission. `report.md` and `receipt.json` identify the counted run. Reference is the immutable checkout `489e9e5a6b215e46681e12291896b157466498cf`, not an Astro acceptance. No installation, source edits, remote deployment, sign-in, or live provider is needed.

## Replay

Use Git Bash from the founder's PC with the existing Python/Playwright/Chromium, Node and Miniflare packages. These commands contain no secrets:

```bash
cd 'C:/Users/Asus/NasyrTech/Astro-Migration/evidence/astra-r2/journeys'
REFERENCE='C:/Users/Asus/.codex/worktrees/nasyrtech-city-services/Brand Website'
CANDIDATE='C:/Users/Asus/NasyrTech/Astro-Migration/site'
# Frozen reference pages/assets; never write to the reference API:
python -B run.py --base http://127.0.0.1:4870 --source "$REFERENCE"
# Later: serve the built candidate's pages at :4871 FIRST. Its own built Worker and migrations are required:
python -B run.py --base http://127.0.0.1:4871 --source "$CANDIDATE" --worker "$CANDIDATE/dist/server/index.js" --dependencies "$REFERENCE"
# Optional, if the candidate's packaged Worker is elsewhere, point --worker at THAT candidate artifact.
# --dependencies supplies only the installed Miniflare library; it does not supply an application Worker or migrations.
# Inspect/pin just the sticky regression without creating an enquiry:
python -B run.py --base http://127.0.0.1:4870 --only desktop-sticky
# Additional booking state-machine contracts (Node's in-memory SQLite + injected fake calendar, no sockets/fetch):
python -B booking_contract.py --source "$REFERENCE"
# Reopen the persisted D1 file read-only. Use a run directory UUID printed by run.py:
python -B verify_run.py RUN_UUID
```

New run, new UUID, test IDs, email and D1 store every time. The runner waits a bounded `--lock-wait` (seconds) for `../browser-lab.lock`; a Windows `msvcrt.locking(..., LK_NBLCK, 1)` lock at byte 0 encloses Chromium creation, testing and shutdown. Never start a parallel timed browser manually. `--chrome` can point to a locally installed browser; no downloads. Failures preserve progress, screenshots, a nonzero exit and diagnostics. Leave previous runs intact.

## Isolation and what the checks mean

* The browser sees one gateway bound to `127.0.0.1:4872` (an OS-assigned loopback port is used if busy). Browser HTTP is restricted to exactly that origin; WebSockets and service workers are closed/blocked. Non-API upstream traffic is GET/HEAD only, without cookies; redirects never follow an external origin. API paths never proxy to either frontend server.
* A separately instantiated local workerd loads the explicit packaged Worker, with a clean allowlisted environment, a new D1 ID/root under `runs/<uuid>/d1`, source `.sql` migrations, only lead capture enabled, and no AI, calendar, mail or owner credentials. Worker's outbound service and Node non-loopback socket guard block external calls. The counted runner disables Miniflare edge-metadata fetch (`cf:false`) and telemetry; its `resourcePersistencePath` is explicit. The live reference configuration/database is never used for API tests.
* Pricing case clicks Toronto → website-design offering → pricing category/service → **Choose complete** → prefilled form. It compares the actual tab, card price/fit, selected link/query, visible family/tier, submitted payload, on-screen receipt and stored row. Consent missing and family removed both prevent POST. The only permitted lead is the current `@example.invalid` identity with a fictional fixture phone and both optional provider consents false.
* Database scope is **the browser-generated idempotency UUID plus this run's exact synthetic email**, not a global last row. The gateway reads those rows before dispatch of the one guarded POST, then queries the same pair after browser shutdown. The runner reopens the actual persisted SQLite file using `mode=ro` and compares the receipt ID, service line, offering, tier, market and flags. Totals are secondary cross-checks only for this freshly created DB.
* Booking layers are separate: UI/manual preference and authenticated fail-closed APIs on the real isolated packaged Worker; success/overlap/retry/reconciliation are executed against the source booking implementation with an injected local calendar double in a separate transient database. No production booking, invite, customer mailbox or real calendar can be inferred. External embeds and live-site launch buttons are deliberately not followed.
* Evidence: `runs/<uuid>/result.json`, `sticky-geometry.json`, screenshots, and the owned D1; `contracts/<uuid>/result.json` is separate. The new test code lives here only; the older `evidence/journeys` is read-only and its results are not counted.
