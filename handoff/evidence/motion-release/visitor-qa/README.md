# Visitor QA replay · NT-ASTRO-1128

**Results:** `report.md`. **Per canonical:** `route-coverage.json`. **Raw observations:** `results-index.json` → `runs/<role>-visitor-*/result.json`; private Worker/D1 and seven booking contracts → `isolated-index.json`. These scripts do not build, install, deploy, promote, restart the shared listeners, or run a benchmark.

Run from `C:\Users\Asus\NasyrTech\Astro-Migration\evidence\motion-release\visitor-qa` using the existing Windows Python with Playwright 1.62.0, Pillow, lxml and psutil; `-B` prevents imported frozen modules from creating caches in their directories. No installation/network needed. The two original test directories and all historical results are read-only inputs. Every browser launch acquires the existing Windows byte-0 `evidence/astra-r2/browser-lab.lock`; a failed acquisition launches **no browser**. Each batch has at most three named cases (some cases involve multiple route states). No running browser session or test ID is reused.

## Reproduce without an integrated build

```powershell
Set-Location 'C:\Users\Asus\NasyrTech\Astro-Migration\evidence\motion-release\visitor-qa'
python -B qualify.py
python -B -u oracle.py --target reference --lock-wait 60 --cases hero hover triggers sticky studio-atlas launcher letters pricing services-index resources-article
python -B -u oracle.py --target interim --lock-wait 60 --cases hero hover triggers sticky studio-atlas launcher letters pricing services-index resources-article
# Interim refusal of behavior is expected: exit 2. Check result.json's completed, guardPassed, per-case observations and fatal separately.
python -B -u oracle.py --target reference --lock-wait 60 --cases brand no-webgl-brand world-atlas no-webgl-atlas reduced-mobile ticker-signature-replay
python -B -u oracle.py --target reference --paths /services/ui-ux-design/ /case-studies/forme/ /resources/website-redesign-handover/
python -B collect.py
```

`qualify.py` re-admits BOTH mounts against the initial full-package/source/listener receipt, validates the Chrome hash, the six frozen R2 test-source hashes, schema and canonical set, checks representative direct body hashes, and exercises refusal controls. It does not refresh or replace the original receipt. If a legitimate listener has been restarted, the old PID/creation-time receipt is stale: stop and obtain a new independent admission, do not remove the check. Do not substitute the historical port. No URLs of a production service are inputs.

`oracle.py` defaults to all named *behavior* probes for the selected target. `--paths` accepts only exact canonical paths in the current original. It does not trim, repair or guess them. This is a representative family action per supplied path, not a full interaction audit on each path. `--all-paths` runs this route-specific visitor sweep for all 178; it is opt-in and was **not** run as a duplicate original baseline. `--cases visual-390 visual-768 visual-1440` captures matched cues; visual cases' pass **only means capture completed**. A case containing an actually unavailable WebGL capability is marked `partial`, not a rendered-3D pass. The separately *forced* denial controls can pass their fallback assertions, never the Three render assertion. Numeric failures and timeouts are not release verdicts by themselves.

## Identified integrated scratch build (parent-owned preparation)

The parent first provides a clean committed integrated source, its separately mounted local production-format package (`client/` plus `server/index.js`, `server/drizzle/`, `server/wrangler.json`, `server/local-preview.json`), its expected 40-character revision and 64-character build ID, and its distinct private IPv4-loopback workerd port. The preview must not be on `4870`–`4873`. Both source and package must be under this migration workspace, not the shared incumbent package. The visitor workerd must have that exact package's `server/` as its cwd. `--package` names the **outer** package directory, not `server/`. Treat `buildId` and revision as independent expected pins, not strings inferred from a responding URL. No integrated artifact was supplied or silently substituted for this delivery.

```powershell
# Set these from the parent’s independently identified integration receipt.
$port = [int](Read-Host 'Private mounted scratch port')
$pkg = Read-Host 'Absolute mounted package directory'
$src = Read-Host 'Absolute clean integrated source directory'
$rev = Read-Host 'Expected full source revision'
$build = Read-Host 'Expected full build ID'
$pin = @('--target','scratch','--port',"$port",'--package',$pkg,'--source',$src,'--revision',$rev,'--build-id',$build,'--lock-wait','80')
python -B -u oracle.py @pin --cases hero hover triggers sticky studio-atlas launcher letters
python -B -u oracle.py @pin                              # All named behavior cases
python -B -u oracle.py @pin --all-paths                  # Optional canonical-by-canonical family action
python -B -u oracle.py @pin --cases visual-390 visual-768 visual-1440
python -B -u isolated.py @pin --booking                  # All 14 frozen journeys + 7 booking contracts
python -B collect.py                                    # Re-index runs; reference/interim sheets remain labelled as such
```

Fail closed on a mismatched checkout, dirty tracked source, reused interim pins, malformed IDs, client tree/Worker/config/migration hash, source `worker/index.ts` hash, mismatched listener or served HTML/entry JS/CSS. The scratch positive path must actually be exercised by the parent against that build. A sealed source package on disk but not at the supplied visitor port is not enough.

## Where the chatbot, booking and submission go

`isolated.py` imports the actual 14 `CASES` from the hash-pinned historical runner; only the assistant case adds a second home/mobile visitor flow **after** the frozen inner-route contract. No reference backend substitution for a candidate: the adapter loads the selected package's Worker entry **first**, followed by its own hashed modules; it uses the selected package's exact 11 migrations. The original’s packaged migration directory is `.openai/drizzle`; Astro's is `server/drizzle`. For scratch, the source booking contracts and already-installed Wrangler-nested Miniflare come from the supplied integrated source. The private gateway is copied and adapted via exact-count substitutions in a new run directory; no frozen test/input/output path is rewritten. Gateway registration validates the effective Miniflare options before startup and the actual ephemeral port owner before opening Chrome. Control-plane fetch/telemetry are disabled, bindings are non-provider flags + a new local D1, and the Worker outbound binding denies rather than forwards requests.

* Browsing shared origins directly: permit only GETs to known published documents/assets, with a small set of query names on canonicals. Deny `/api/*` **including config**, analytics, other methods, other ports/hosts and WebSockets; service workers blocked. No shared lead, analytics event or chat POST.
* On the **private gateway origin only**, allow only each selected journey's business methods/routes. The gateway forwards static GETs only, stripping cookies/authorization, never forwards `/api/` or foreign redirects. Use real session/CSRF and actual Worker replies. Default home starter inquiry uses deterministic guide mode with AI unavailable. `offline-booking` obtains actual disconnected responses from that Worker. Source-level booking success, replay and reconciliation use a fake calendar and memory SQLite, not the network.
* Fresh output `isolated-runs/<UUID>/` holds exact module/schema hashes, browser interaction and console logs, final Worker reads and independent read-only SQLite verification. The conversion case permits only one exact `@example.invalid` fixture with both provider consents off; verify one positive post, matching receipt/idempotency key, and `assistant_leads=1`, `assistant_bookings=0`, `assistant_notifications=0` for the same new database. Guard or SQL failure leaves the whole result red even if a UI assertion passed.
* Targeted *read/guide* replay: `python -B -u isolated.py --target reference --only assistant offline-booking consent --booking --lock-wait 60`. `--booking-only` runs the seven source contracts without Chrome after admission. Do not repeat conversion merely to obtain a second fixture. `--target interim --booking` is deliberately refused: a checkout at another HEAD is not the mounted interim’s booking source.

Static and isolated runs record the actual browser version, shared lock intervals, socket audit, accepted methods, blocked requests, and start/end mounted-byte checks. Raw temporary Chrome profiles/NetLogs are not shipped. Chromium can call UDP `connect()` to select an IPv6 source address: the guard retains the complete source-event sequence for the recognized lookup, requires close and **no UDP sends/receives or QUIC packets**, and rejects other endpoints. This is a Chrome NetLog audit, not OS-wide packet capture or a claim that source-address selection was disabled.
