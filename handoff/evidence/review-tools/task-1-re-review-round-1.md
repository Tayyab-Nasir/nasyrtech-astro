# NT-ASTRO-1128 — independent Task 1 re-review, round 1

| Original finding | Verdict | Decisive observation |
|---|---|---|
| 1. First actionable pricing link could quote the wrong service and drop Toronto | **ADDRESSED** | With React held, the first visible, focusable Complete link quoted website design at **$2,499** and preserved Toronto for mouse, Enter and a real new tab. |
| 2. A rejected build could still be served by standalone preview | **ADDRESSED** | The assembled marker-bearing package and standalone preview both exited **1**, with no ready receipt, listener attempt, Wrangler start or SQLite database. A marker added *only to the frozen copy* was also rejected before bind. |

**Ready for local Task 1 integration by Hermes.** No new blocking defect from this one-commit diff was reproduced. I verified clean `fix/task-1-round-1` at `89bd1e255c9c5facbb2c38ce4e4913ccc60421e6`, immediate parent `162a9163f7181f2ea6a29932fec8a533fda6e2de`; `git diff --check` passed. I independently recomputed build `edc2795e21f30c48277ef49c553c922e037cb23e1ca3205ccbf3bd968bb0d635` from the frozen mount’s 846 client files, Worker, 11 migrations and Wrangler config. The accepted editorial advance from `7c330cf` was not re-reviewed.

## 1. Native pricing and handoff

The synchronous gate precedes the fallback anchor (`src/pages/[...path].astro:17–27`). The directive selects a catalog-backed, integrity-checked view and sets literal hrefs before lifting the gate (`src/astro/pricing-native.ts:8–46`). React adopts that selection, or unlocks after committing the requested selection if the asset failed (`src/astro/PricingConfigurator.tsx:26–41`).

I served the existing immutable client read-only on a vacant `127.0.0.1:58319`, under the existing browser-lab lock. The browser response hash matched the frozen pricing HTML. **Eight independent Chromium contexts passed**:

- From the Toronto guide through website design, the stale fallback was hidden, inert and refused focus. Releasing only the native fragment showed **Custom website design & development → Complete → $2,499**, “Up to 10 pages with CMS or blog”. Before focus or pointer activation, the raw href was `/contact/?service=websites-ecommerce&offering=website-design&package=Complete&market=toronto#project-brief`. Mouse, Tab/Enter and Ctrl-click reached that destination; the new tab left pricing open.
- A market-only Brand Strategy visit kept its distinct **$999** price and Toronto without fetching a fragment. Hydration preserved the already-focused Complete anchor itself and enabled the comparison toggle. A controlled **503** and a **200 with mismatched integrity** both kept the stale choice inert; React recovered the correct quote and link.
- With JavaScript disabled, the same website-design query retained the canonical $999 Brand Strategy link without a city. The original and candidate frozen pricing sections are exactly **20,000 identical bytes**. There were no application page errors or off-origin/API requests; the listener was confirmed closed.

## 2. Release gate, mounted bindings and one-lead proof

`build.mjs:8–13,25–38` invalidates the prior receipt before rewriting output and scans the assembled `dist` before writing a new one. `preview.mjs:14–33,40–54` scans the input, verifies the actual copy/config/digests, scans that copy, then probes the port and launches local Wrangler. Both paths are under `scripts/astro/`.

The independent assembly fixture used the exact production entry scripts, installed dependencies, genuine Worker source and migrations, and a one-page Astro input outside the checkout. Clean assembly produced a receipt. With a harmless filename marker, rebuild and preview rejected the package; removing just the marker did **not** resurrect the old receipt. Clean reassembly restored readiness. Injecting a harmless sidecar after copying the config exercised the *second* scan specifically. Only the clean positive control reached the pre-bind tripwire, where I deliberately stopped it. Separately, the full-site rejected build log ends at `build.mjs:36`; the exact-head clean full-site log and recorded successful Wrangler mount corroborate the positive path.

I checked the **actual mounted** `.astro-local/cb9a12fc-d3fd-4eee-8c97-0b7c55a9715d/package/server/wrangler.json`, byte-identical to the built config. `ASSETS → ../client`, one `DB → astro-review-disposable` with `remote:false`; local lead capture on, calendar/Gmail/Zoho/relay off, no public preview. The recorded runtime advertised AI/calendar/email unavailable. I reopened that run’s SQLite with `mode=ro` and `PRAGMA query_only=ON`: the recorded single **201** and idempotency key identified exactly one Website Design / Complete / Toronto lead, receipt `NT-bc2410e3-e819-4323-a337-fc5837804340`. The stored before-capture was zero; current totals are **1 lead, 0 bookings, 0 notifications**. Both DB and WAL digests were unchanged. No new submission was made.

## Commands and evidence

From `fix-task-1-round-1/`; `QA=../evidence/review-tools/task-1-independent-r1-qa`:

| Independent command | Evidence / result |
|---|---|
| `python -B "$QA/browser_review.py"` | `$QA/browser-20261128T065512431079Z/result.json` — 8/8 |
| `python -B "$QA/assembly_review.py"` | `$QA/assembly-20261128T065620367146Z/result.json` and `logs/` — clean/rejected inputs, post-copy rejection and positive control |
| `python -B "$QA/verify_package.py"` | `$QA/identity-db-20261128T065402511826Z.json` — recomputed build, actual config, JS-off bytes and read-only D1 |
| `python -B tests/astro/built_site.py`; `node --test tests/astro/preview-preflight.test.mjs`; `node --experimental-transform-types --import ./tests/assistant/register-types.mjs --test tests/assistant/contact-form.test.mjs` | **9/9**, **2/2**, **4/4** passed independently |

Full-site corroboration: `.astro-evidence/rejected-build-0c287321-f400-4e8d-93d6-789eb4799950/{build.log,result.json}`, `.astro-evidence/round1/final-build.log`, `.astro-evidence/round1-review-20261128T061725675056Z/{preview.log,browser.json,independent-readback.json}`.

**Limits:** An unresolved optional view is gated; its fetch has a four-second timeout. If both the view and React are unavailable, the contextual choice stays unavailable rather than offering the wrong package. No benchmark, site-wide motion/visual/SEO acceptance, shared-preview change, provider call, deployment or publication. The fix worktree remained clean. Hermes owns any integration and subsequent gates.
