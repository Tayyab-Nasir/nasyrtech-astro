# NT-ASTRO-1128 — pricing independent QA: REQUEST CHANGES

**Release blocker: the first Websites selection changes the URL, but does not immediately provide a Website quote.** The frozen physical original (`visitor-qa/runs/first-native-quote-88abdf57/result.json`, `cases.original.afterFirstEnter` and `actualTarget`) selected Websites, showed **$2,499**, and opened `/contact/?service=websites-ecommerce&offering=website-design&package=Complete#project-brief`. With React held, this patch leaves Websites `aria-selected=false`, with the **$999 Branding** panel and its old contact link still in the DOM but inert/hidden. There is **no actionable Complete link**, not an incorrect navigation. This reproduced for parser-time Enter, primary click with the view delayed, and Enter with the view rejected. Its own 41 tests pass because the first-input assertion accepts a hidden old link and only checks the selected quote after explicitly resolving the asset (`tests/astro/pricing_cold.test.mjs:277–282`).

- **A second choice is also lost while waiting.** The service tabs still say “Branding & design services” and Explore still points to `/services/branding-design/`; Websites’ `ui-ux-design` tab is absent. The parser only hides the old plan panel and replaces history (`src/pages/[...path].astro:59–67`); the directive cannot swap the service panel or mark the selected category until `await view(slug)` finishes (`src/astro/pricing-native.ts:43–59`).
- **One transient rejection is sticky.** With React still held: Websites → failed fetch → Branding → Websites, this time with the transport ready. The test observed **one** request across both Website selections and still no quote. `pricing-native.ts:21–22,37,61` caches the rejected promise and never evicts it. Retrying alone would not solve the first-input blocker.
- **What did pass:** Once valid view bytes arrived, Enter on Complete, Ctrl-click and middle `auxclick` reached the uncancelled default with the exact original href. A subsequent selection during hydration survived; an older response did not overwrite a later live selection. Three explicit selections made three history replacements with no hydration duplicate. Unknown market/campaign/canary parameters were not propagated; the supplied valid campaign/market tests also passed. These are DOM/default-target observations, not claims of real browser navigation or popup creation.
- **Frozen byte contract passes:** The actual pricing endpoint’s `getStaticPaths()` and `GET()` produced exactly the 84 filenames in `evidence/motion-release/publication/pricing-fixture.json`. All **84/84** response-body SHA-256 hashes and **84/84** advertised SRI digests matched (1,740,771 response bytes, examined in memory). Fixture SHA-256 `5d1f506f98b60616bbd09f7e376ed38ea745ecc5b3ef8faabb00a6e5e8845f09`.

**Reproduce from this folder** (Node 24.18.0, existing dependencies only):

```sh
node prepare.mjs
node --test --test-name-pattern='^independent immediate held Enter rejected$' mini/tests/astro/independent.test.mjs
# Full supplied + independent suite:
node --test --test-reporter=spec mini/tests/astro/independent.test.mjs
```

Observed full run: **49 tests, 44 passed, 5 failed, exit 1**. The eight independent tests are in `independent.inc`; raw output is in `run.log`. `prepare.mjs` reads base `6725852be1d5f5a761d16ecd5f57b5129a60dfad` with `git show`, checks the immutable patch SHA-256 **`450ae11bc39c1bf4c4d1052b12c339062d3e4e4258bf584e4ab180362f6ba93f`**, and checks/applies the four-file diff only inside `mini/`. No full build, browser, network, deployment, or shared source changes. Only the pricing fragment was compiled; the temporary dependency junction was removed after the run. Recreate it with `node prepare.mjs`.

**Acceptance:** On the first activation, before either optional response or React arrives, the selected service controls, displayed price and real native package targets must agree with the original. Do not release on the absence of a wrong link alone.
