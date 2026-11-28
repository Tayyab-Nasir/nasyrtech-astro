# NT-ASTRO-1128 — Task 1 fix round 1

**Both independent-review blockers are fixed on a separate local branch and ready for scoped re-review.** No merge, remote, deployment, or change to the shared candidate. This is not Task 2 or full-migration acceptance.

| Identity | Verified value |
|---|---|
| Fix worktree (`WT`, the base for evidence paths below) | `C:/Users/Asus/NasyrTech/Astro-Migration/fix-task-1-round-1` |
| Branch and exact tested commit | `fix/task-1-round-1` • `89bd1e255c9c5facbb2c38ce4e4913ccc60421e6` |
| Parent commit; shared `site` branch stayed here | `162a9163f7181f2ea6a29932fec8a533fda6e2de` |
| Clean production build (`sourceDirtyAtBuild: false`) | `edc2795e21f30c48277ef49c553c922e037cb23e1ca3205ccbf3bd968bb0d635` |
| Mounted Worker SHA-256 | `49a0fc1b01eb64b058c21dbadb22382a3b3bb5c9a2ae40dc926aa4eddcfe54ce` |
| Runtime | Node `24.18.0`, Astro `6.4.6`, `@astrojs/react` `5.0.7`; offline lockfile install in `WT`, no new dependencies |

## 1. The first actionable package link

**Red on the requested base:** With the actual pricing module held in Chromium at `?category=websites-ecommerce&service=website-design&market=toronto#packages`, the first available Complete link was for **Brand strategy & positioning, $999**. Its literal href was `/contact/?service=branding-design&offering=brand-strategy&package=Complete#project-brief`. It had no city. The test observed the SSR island, no page error and no denied request. Evidence: `.astro-evidence/first-action-20261128T060310681562Z.json` and `.astro-evidence/round1/red-pricing.log`.

**Change:** On a query-selected visit a parser-synchronous gate makes the pricing region inert before the first fallback link exists. An Astro pricing directive prepares the requested native view while React downloads in parallel. The view is built from the **same** `PricingIsland`/`PricingConfigurator`, offering and plan data as the hydrated UI. Only a catalog-approved offering can select a fragment; the browser verifies its build-specific SHA-256 before insertion. The existing market/campaign rules set the actual anchor attributes before the section becomes actionable. The canonical default offer does not need a fragment. Compare/tabs are natively disabled until React takes ownership; the plan links use ordinary browser navigation. If the optional fragment fails, the generic fallback cannot take an enquiry; the gate opens only after React commits the requested offer. Without JavaScript the gate never runs.

**Green on the committed, mounted build:** `.astro-evidence/first-action-20261128T061747283226Z.json` (SHA-256 `601e8e578e173afaf405d019a4ef7d322bc360594fcb1ba0848b0a3909afe9b2`). Six independent browser contexts passed:

| Probe | Observed result |
|---|---|
| Mouse, both fragment and module initially held | Stale fallback was hidden, inert and could not take focus. Releasing only the native fragment exposed **Custom website design & development → Complete → $2,499**, “Up to 10 pages with CMS or blog”. A real click navigated correctly with the pricing module still held. |
| Keyboard, module held | Tab from the preceding tier focused Complete; Enter navigated to the same correct native destination. The raw href was checked before any focus/click handler; the island was still SSR. |
| New tab, module held | On an explicitly selected **Brand Strategy** visit, Ctrl-click opened its distinct **$999** Complete offer with `market=toronto`, and kept the pricing tab open. This covers the city-only error even when the default offering is correct. |
| Hydration handoff | After releasing the module, compare expanded and the actual enquiry href remained correct. |
| Optional fragment unavailable | A controlled 503 left the default links inert. React recovered the correct website-design Complete selection and city before the first actionable link; native navigation passed. |
| JavaScript disabled | On the same website-design query the original canonical Brand Strategy, $999 and unmodified no-JS native destination remained available. No tracking or synthetic selection was added. |

**Actual raw href for both the pre-hydration mouse and keyboard website-design checks:**

```text
/contact/?service=websites-ecommerce&offering=website-design&package=Complete&market=toronto#project-brief
```

The six cases reported no page errors or external attempts. The independent source comparison rendered the two commits' canonical JS-off pricing sections from Git blobs: **20,000 identical bytes**, SHA-256 `59ff7980dee6d45f74c0fbc6da53b04407e4fb4c66f97b8c5571149adb1f9dcc`; that exact section occurs in the built `dist/client/pricing/index.html`. See `.astro-evidence/round1/canonical-fallback.json` and its sibling `compare-canonical.mjs`. Both original compiled CSS digest checks also passed.

## 2. Reject unapproved packages before preview

**Red on the base:** Two synthetic, internally hash-consistent packages carried only harmless marker content. Cases covered a forbidden client filename and an otherwise-unmounted server sidecar. Both reached a *test tripwire in place of actual network/process I/O* instead of failing the release inspection. No protected port was bound; no Wrangler ran. Evidence: `.astro-evidence/round1/red-preflight.log`.

**Change:** `scripts/astro/build.mjs` invalidates the old receipt before Astro rewrites output and scans the assembled `dist` before publishing `local-preview.json`. `scripts/astro/preview.mjs` independently scans the input (including extra sidecars), freezes the selected package, verifies the Wrangler config and package digest, then scans the actual frozen copy **before** probing a port, starting Wrangler or applying D1 migrations. The default remains loopback `:4871`; the only optional CLI override is a high loopback port for isolated reviews. Hosts, remote flags and external configs cannot be supplied.

**Green on the tested commit:** Both tripwire regressions passed. A separate actual `npm run build` containing a newly created harmless marker **exited 1 and left no ready receipt**. Standalone preview of that rejected tree also **exited 1** on the release scan. The fixture removed its marker; a clean build subsequently passed. Evidence: `.astro-evidence/rejected-build-0c287321-f400-4e8d-93d6-789eb4799950/{build.log,result.json}`, `.astro-evidence/round1/final-negative.log`, `final-build.log` and `final-tests.log`.

Assertions read **`dist/server/wrangler.json` itself**, and the mounted copy matched it byte-for-byte. `ASSETS → ../client`; exactly one `DB → astro-review-disposable`, inert fixture ID `11111111-1111-4111-8111-111111111111`, `remote:false`, migrations `drizzle`; `workers_dev:false` and `preview_urls:false`. Lead capture is explicitly on; calendar, Gmail, Zoho and relay are explicitly off. The test used a separate `127.0.0.1:49984` with local Wrangler, `--no-tunnel` and `--no-live-reload`; its per-run D1 started empty.

## Hydrated one-row proof

The browser followed **Toronto → Website Design → pricing → Complete → contact**, using the *hydrated* comparison toggle before choosing the plan. Missing consent and an unchecked service family produced no POST. With those restored, the genuine Worker received one synthetic `@example.invalid` enquiry and returned **HTTP 201**. After the owned preview stopped, a fresh Python process reopened just that worktree's SQLite database in `mode=ro` and matched the browser receipt and idempotency key, Website Design, Complete, Toronto and consent. **0 → 1 scoped lead; totals: 1 lead, 0 bookings, 0 notifications.**

- Receipt: `NT-bc2410e3-e819-4323-a337-fc5837804340`; submission ID: `bb3eaeba-bb22-4e81-9e37-9f8fe413982a`.
- Run directory: `.astro-evidence/round1-review-20261128T061725675056Z/`. `browser.json`, `first-action.log`, `preview.log` and `independent-readback.json` are the primary receipts. Independent readback SHA-256: `2562f0686411b0188315f168198bbab421c895f453f4be372dca652d87001a9b`.
- The readback identifies the exact persisted SQLite file in `.astro-local/cb9a12fc-d3fd-4eee-8c97-0b7c55a9715d/d1/`. Runtime public capabilities: lead capture **true**; AI, calendar and email **false**. No API tokens, session cookies or CSRF values are in the report.

## Reproduce

From the fix worktree, not the shared `site` checkout. The integrated browser test checks the build/commit, actual listener ancestry, package and empty D1 before allowing a synthetic POST, and stops its own process tree. Browser runs acquire the pre-existing R2 lock; it is used for coordination only.

```sh
cd 'C:/Users/Asus/NasyrTech/Astro-Migration/fix-task-1-round-1'
git rev-parse HEAD                       # 89bd1e255c9c5facbb2c38ce4e4913ccc60421e6
npm ci --offline --no-audit --no-fund
# Optional real rejection exercise; intentionally leaves this worktree's build unready.
python -B tests/astro/rejected_build_fixture.py --isolated-worktree
npm run build
npm run test:astro                       # 9/9 built-site checks + 2/2 rejection checks
node --experimental-transform-types --import ./tests/assistant/register-types.mjs --test tests/assistant/contact-form.test.mjs  # 4/4
python -B tests/astro/hydrated_fix_lead.py --port 49984 --lock ../evidence/astra-r2/browser-lab.lock
# Repeat the original read-only check without creating another lead:
python -B tests/astro/verify_fix_lead.py .astro-evidence/round1-review-20261128T061725675056Z
```

The final clean production build produced **178 published documents plus the standalone 404**, 11 migrations and 846 client files. All **84** optional assets were checked against their exact digests, service/family and three tier links. They total **1,740,771 raw bytes on disk**, not per page: a non-default deep link requests only its chosen fragment (website design: **22,019 raw bytes**). No performance improvement is claimed. If both the native fragment and React are unavailable on a JS-enabled deep link, the contextual choice remains unavailable instead of opening a wrong enquiry; the JS-disabled fallback is unchanged.

## Scope and handoff

`git diff --check` passed. No dependency/lockfile, Worker, server, migrations, public artwork, catalog/prices, published route source or editorial changes in the fix. Browser/SQLite fixtures and the release scanner used only this worktree's own files and temporary harmless markers. The dedicated preview was stopped and port **49984** released. Original `:4870` and shared candidate `:4871` retained their original PIDs, `:4872` was not used, and the existing `:4873` listener was not touched. No Git remote, notification, analytics call, real provider use, upload or deployment. The pre-existing full-backend buyer-catalog mismatch was outside this scoped re-run; only the four relevant contact tests were rerun. Integration and independent scoped re-review belong to the parent.
