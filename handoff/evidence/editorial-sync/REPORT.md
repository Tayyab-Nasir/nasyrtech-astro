# NT-ASTRO-1128 · Sports-club editorial sync

**Passed for the editorial slice.** Local `migration/astro-local` commit `162a9163f7181f2ea6a29932fec8a533fda6e2de`, parent `4ca40cc900064cb37c0099019a4a0911023de3d6`. Clean production build `ee0fa7a8d2dd91c23850164f792c9f8e9758ce33cd40991f9155dba3950cf57a`. This is not approval of the rest of the migration or a release.

**Oracle:** independent original Git commit `92e33375410cece68bb5a7cb776e7bf1292bd0d8`, sealed original package `71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5`. Prior public observations were read from `../../preflight/editorial-source-live-witness.json` and `../../preflight/editorial-delta-red-before-adoption.json`; this assignment sent no requests to production. Neither the independent original nor `../astra-r2/` was edited.

| Gate | Result / receipt |
|---|---|
| Negative control, before adoption | **6 expected assertion failures** on the immutable old Astro package: missing manifest path, hub link, article, cover, workbook and dated sitemap entry. `red-immutable-old.txt` includes the rerunnable command. Old package build `932a241173b8026f7dac9577f9415b5f979073be67785c1e4bdb10d2e3ff28f8` was untouched. |
| Original and source | `sealed-reference-check.log`, `positive-final-sealed-original.txt`: final reference seal verified, both focused acceptance tests pass. Seven site blobs match the source Git IDs exactly. The eighth site file preserves the Astro prerender model byte-for-byte except for one lastmod row. Three test paths were committed; no receipts/logs were committed. |
| Committed production build | `build-committed.log`, `candidate-package.json`, `astro-committed.log`: clean source revision confirmed; **8/8 Astro tests pass**. |
| Route inventory | The explicit 178-path fixture matches the sealed current original's manifest and published sitemap. Removing only `/resources/sports-club-website-redesign/` reproduces the 177 sealed historical paths in their original order. A same-count wrong-path substitution is rejected: `fixture-same-count-negative.json`. |
| Served editorial parity | `green-loopback.json`: **9/9 HTTP 200 on each side**, sequentially on loopback `:4874`: immutable original assets vs actual packaged candidate Wrangler/workerd, isolated HOME and temporary state. The resources hub and article match all 23 public semantic fields checked, normalized verbatim text and image/font hints. H1, byline, dates, all link labels, image alt, canonical, full Article JSON-LD and the real `download` attribute are included. The complete article subtree is byte-identical (4,706 bytes; SHA-256 `fc1e13d77a3ba5487b1d1eb51edb264ff2d89d57354a170afa630feb1636e91d`). The outer original/Astro HTML documents are **not** byte-identical. |
| Browser-visible text | `green-visible-browser.json`: Chrome, JS disabled, fresh contexts, only local GETs. At 390×844 and 1440×900 the article's actual `innerText` (3,535 UTF-8 bytes) and the resource directory's `innerText` (505 bytes) match the current original exactly. The correct accessible hub and Excel links are visible; the cover decoded at 1440×960. This is not a full visual/interactive test. |
| Files and discovery | The original and candidate workbook (5,475 bytes; `54e7adcbda427c125a1de8d23d6a008d85a9e38738a4f185c8909542ec1438d6`) and cover (83,378 bytes; `3a8bac074195401977f86c738c8cc64f93a5b22525972b4316883106586295ab`) match each other and the existing live witness. All three sitemaps, robots and the complete manifest match the original bytes. The guide's sitemap lastmod is `2026-11-28`. |
| Scope check | Of 759 old Astro client files, 756 are byte-identical; only `resources/index.html`, `route-manifest.json` and `sitemap.xml` changed. Exactly the article HTML and two binaries were added; none removed. No stylesheet, font, client JS or Worker source changed. The compiled Worker differs only by the added shared route-table row. |

## Known red gates and handoff

- `tests/astro/compare_public.py` **still exits 1** against the original frozen 177-route R2 baseline. The only contractual HTML differences affect `/resources/`; the manifest and main sitemap changed, and the route set is intentionally larger. Rights documents, robots and font/image preloads showed no historical mismatches. See `frozen-r2-committed.log` and `frozen-r2-details.json`. The historical check was **not** suppressed, modified or treated as green.
- `npm run verify:seo` validates 178 documents and 10,760 internal links, **then exits 1**: its legacy WhatsApp case-study assertion requires a Vite `/assets/InnerPages-…` CSS filename. The old verifier was run against the immutable old Astro package and fails identically. The case-study HTML and both real linked stylesheets are byte-identical before/after. `seo-committed.log`, `legacy-seo-control.json`. The broad check remains unchanged except for the exact upstream editorial diff.
- **Owner: parent integration/review.** The temporary `:4874` listener was stopped. `:4870`–`:4873` were not used or restarted by this assignment. The milestone `:4871` was **not** updated. The parent owns its restart, `review_http.py` against that actual refreshed mount, the separate legacy/UI gate and any later release decisions. No deployment, GitHub operation or live write was performed.

## Reproduce on the local Windows QA host

From `site/` at the commit above, using the installed modules (no install):

```bash
export CI=true ASTRO_TELEMETRY_DISABLED=1 NO_UPDATE_NOTIFIER=1 NPM_CONFIG_OFFLINE=true WRANGLER_SEND_METRICS=false
export NODE_OPTIONS='--require "C:/Users/Asus/NasyrTech/Astro-Migration/site/scripts/astro/loopback-only.cjs"'
npm run build
npm run test:astro
python -B ../evidence/current-reference/seal_package.py verify
python -B ../evidence/editorial-sync/prove_editorial.py
python -B ../evidence/editorial-sync/rendered_editorial.py
python -B ../evidence/editorial-sync/verify_previous_seo.py
```

The two loopback checks must run **sequentially**, with `:4874` free. `prove_editorial.py` asserts the source/commit and actual build receipt, uses only sealed local inputs and compares bytes returned by the running candidate to `dist/client` before comparing the two implementations. The browser proof does not submit forms, follow off-site links, or execute page scripts. Historical logs named `attempt-*` and `loopback-diagnostics.log` are superseded setup diagnostics; neither is counted as a passing run.
