# NasyrTech Astro delivery

The November 29 [speed and search review](../qa/astro-search/README.md) covers the latest preview, its comparison with the first Astro build and the [six proposed copy edits](../handoff/editorial/search-copy-review-2026-11-29.md). The migration evidence below records the original v94 comparison.

[Open the review site](http://127.0.0.1:4871/) · [Choose a branding package](http://127.0.0.1:4871/pricing/?category=branding-design#packages) · [Compare screenshots](../qa/astro-site/visuals/index.html) · [Read the performance results](../qa/astro-site/PERFORMANCE.md)

All 178 canonical pages and the 404 render through Astro 6.4.6. The homepage, services and offerings, pricing, portfolio, case studies, locations, regional pages, resources, contact and legal pages share the native [site layout](../src/layouts/Site.astro). The [route templates](../src/templates/) generate readable HTML at build time. Client code enhances the pricing selector, media, maps, assistant and other individual controls. The existing Worker handles requests, forms, private inbox, analytics and D1.

The enquiry form fetches options for the selected offering. The worksheet handles edits, downloads and transfer to the form with native browser controls. The 3D opening keeps its original geometry, materials and camera and uses a 68,658-byte lossless copy of the studio lighting. The scroll driver requests frames during smooth scrolling, and below-fold titles create their animated letters as they enter view.

The updated site is on GitHub’s default branch, `main`. The first migration review used application source `62cac962f4dba74eae9eb7d820f45c10d2f38cc9` and package fingerprint `ea286b7236328011166f42f4d7b31fd96a1d7696b250c039656fad3cb955b819`. The November 29 follow-up is documented above. Production cutover awaits founder approval.

## Production source

The existing Sites project identified v94 as its successful public release, with source `92e33375410cece68bb5a7cb776e7bf1292bd0d8`. The verified source used React 19, Vite 7, custom prerendering, and a Cloudflare Worker with D1. Its Git tree matches `de16b7c` in the migration repository. This separate worktree incorporates Hermes’s handoff at `aa4a34a`. The founder’s checkout had 36 existing status entries when inspected.

All 178 current public HTML documents matched the sealed v94 reference. Some edge responses add an inline script. The three sitemaps, robots file and original main script and stylesheet matched byte for byte. The published sports-club website redesign article accounts for the increase from the brief’s 177 URLs. [Production receipt](../qa/astro-site/source.json) · [Public document comparison](../qa/astro-site/public.json)

## Acceptance

| Check | Outcome |
|---|---|
| Focused brand-strategy enquiry | The original isolated POST returned HTTP 201. The current phone preview retained the $499 USD package, one lead, zero bookings and zero notifications. Local retry, validation and receipt checks used an intercepted transport. [First submission](../qa/astro-v94/focused.json) · [Current preview](../qa/astro-search/preview.json) · [Form tests](../qa/astro-site/native-enquiry.json) |
| Visitor interactions | 17 additional journeys passed, covering keyboard and pointer input, hero motion, workflow rings, quotes, case media, assistants, maps and private worksheet handoff across tabs. The worksheet also calculated an edited estimate, downloaded the edited data, and respected optional-count choices. [Journeys](../qa/astro-site/journeys.json) · [Native worksheet](../qa/astro-site/native-worksheet.json) |
| Published content and navigation | The two Workers matched 25 document checks on all 179 documents, 12,360 internal link occurrences, 617 fragment targets, 398 redirects and nine missing URL cases per build. The comparison verified 575 protected files. [Route, link, response and file checks](../qa/astro-site/routes.json) |
| Search and AI discovery | All 178 public pages expose a visible H1, canonical, title, description and links with JavaScript disabled. The existing robots policy permits Googlebot, Bingbot, OAI-SearchBot, GPTBot and PerplexityBot on those URLs. The private inbox and APIs remain excluded. The generated pages preserve structured data, social previews, verification files and all three sitemaps. [Browser crawl](../qa/astro-site/crawl.json) · [Robots matching rules](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.2) |
| Visuals and motion | 105 original/Astro screenshot pairs span 390, 768 and 1440 px, including 30 reduced-motion pairs. Document dimensions and headline boxes match in all 105 captures. The median share of pixels differing by more than 16 of 255 in an RGB channel was 0.33%. 15 of the 30 reduced-motion pairs had zero pixels above that threshold. The largest reduced-motion difference was 0.29%. Normal-motion screenshots sample independent visits. The largest difference was 5.65% on the 768 px Locations view. Frame sampling confirmed the original heading duration, easing and stagger at all three widths. [Gallery](../qa/astro-site/visuals/index.html) · [Uncompressed pixel measurements](../qa/astro-site/visuals/comparisons.json) · [Heading motion](../qa/astro-site/heading-motion.json) |
| Studio logo | The production light map’s 196,608 neutral half-float values survive the browser decode exactly. The settled WebGL canvas has the same dimensions on both builds. Keyboard rotation moves both logos. [Rendered comparison](../qa/astro-site/brand-scene.webp) · [Pixel and decode results](../qa/astro-site/brand-scene.json) · [Skip and replay during shader compilation](../qa/astro-site/intro-cancellation.json) |
| Accessibility | Paired WCAG A/AA axe checks covered nine mobile pages and four desktop pages. 13 of 13 pairs had identical rule/selector sets. Total additional rule occurrences on Astro were 0. Counts across the compared Astro views were 2 for `aria-prohibited-attr`, 75 for `label-content-name-mismatch`, 6 for `color-contrast`. The journey tests separately exercised focus, native controls, error feedback and reduced motion. [Affected selectors](../qa/astro-site/accessibility.json) |
| Build and backend | A clean build generated 1,012 client files. Ten built-site checks, two preview preflight tests, 148 interaction/ownership tests, 201 assistant tests, workerd integration, SEO verification and release inspection passed. Disconnected booking probes produced their expected local 503 responses. [Checks](../qa/astro-site/checks.json) |

On the original Focused submission, an optional-count assertion fired after the Worker had returned HTTP 201. The local Worker log and an independent read-only D1 check identified the receipt. All later visits checked this existing record.

The public catalog retains 85 priced services and 255 numeric USD packages. Optional SEO wording changes remain in the [separate editorial review list](../handoff/editorial/organic-enquiry-copy-v1.md).

## Performance

Median mobile TBT changed from 3,466 to 2,975 ms on home, 1,987 to 958 ms on workflow automation, and 1,099 to 556 ms on contact. Homepage initial JS changed from 499.0 to 379.6 KiB. Its HTML plus JS changed from 526.6 to 406.1 KiB and all transferred resources from 1,453.6 to 1,400.4 KiB.

The [performance report](../qa/astro-site/PERFORMANCE.md) includes JS, HTML, total transferred bytes, LCP, CLS, TBT, sample ranges and test conditions for all six routes. [Individual visits](../qa/astro-site/performance.json)

## Reproduce the review

Use the pinned lockfile, Node 24 and Python 3. The same local package serves the static pages and the existing Worker.

```sh
npm ci
npm run build
npm run test:astro
npm run verify:seo
npm run test:assistant
npm run test:assistant:workerd
npm run verify:release
npm run preview
```

The preview listens at `127.0.0.1:4871`. The [sealed v94 reference](http://127.0.0.1:4873/) is available alongside the Astro review. Each fresh preview creates a disposable local D1 and applies the eleven existing migrations. Provider transports are disabled. The currently served review uses UUID `0c483ec1-e8af-4c8a-a38b-a0cb5e493fad`. After stopping this listener, resume its single-lead database with `npm run preview -- --reuse-data 0c483ec1-e8af-4c8a-a38b-a0cb5e493fad`. A running preview continues serving its immutable package across rebuilds.

A second clean build at `e8b1fc74f4528999c9a93bf13e1f7863f5743062` reproduced every client file, the Worker, the eleven migrations and the configuration fingerprint of the first migration preview. Both builds used the same installed lockfile dependencies and Node v24.18.0. [First rebuild evidence](../qa/astro-site/rebuild.json)

The current preview was built from clean source `2f9a19084df822611f85013773f7287b26866ebc` with package fingerprint `3f856b0674618624205583df54b570c67ae741edaf6d5380fd11bfb3f4cd9b85`. All 1,019 measured client files match the follow-up benchmark build byte for byte, and the single addition is `llms.txt`. The Worker, migrations and configuration also match. The homepage, pricing and contact response digests on port 4871 match this package. [Current build verification](../qa/astro-search/build.json) · [Current preview verification](../qa/astro-search/preview.json)

The supplementary command is `node --import tsx --test --test-concurrency=1 tests/astro/*.test.mjs tests/astro/use_case_ownership.test.cjs`. Its original-source fixtures use the verified `../reference/92e3337` checkout. For paired browser checks, boot the sealed original package with `node tests/astro/reference-preview.mjs "<original-dist>" 4873`. The reference package receipt on this machine is `C:\Users\Asus\NasyrTech\Astro-Migration\evidence\current-reference\package.json`. The visual, crawler, accessibility and benchmark scripts in [tests/astro](../tests/astro/) accept `ASTRO_PORT` and `REFERENCE_PORT`. Set `LIGHTHOUSE_DIR` to the installed Lighthouse package directory for the crawler and benchmark. Pass Chrome to the Python checks with `--chrome` and set `CHROME_PATH` for the benchmark. Run `node tests/astro/benchmark.mjs <new-results.json>` to take all 60 measurements.

## Rollback

1. Immediately before an approved cutover, record the active successful version and deployment ID in the existing NasyrTech ChatGPT Sites project. The reviewed fallback is v94, version `appgprj_6ab9ffb129bc81918ade9ca3f962cf9d~appgver_1dbd5291c500819193382522c7af12ab`, deployment `appgdep_6b0a5b7f1bec8191b8d59f91cd98a225`.
2. If a rollback is authorized, redeploy that recorded version on the same project with its existing DNS, D1 and provider bindings. The Astro release uses the same Worker contracts and schema.
3. Confirm the successful deployment, homepage asset, three sitemaps, workflow redirect, noindex inbox, unauthorized inbox API and genuine 404. For v94 the main script is `/assets/index-MktSy_r5.js`. Open the Focused pricing link and verify the $499 enquiry prefill.

`npm run package:sites` creates the candidate archive offline. The current archive SHA-256 is `31413eee463d806f6ae1ce81c2b21776d47f148f19b2b1b39a3dda3683ed8bbf`. The rehearsal checked 1,046 files and ten deployment settings, booted the Astro package with local D1, then restored v94 on the same loopback port and verified the response contracts and both homepage digests. [Rollback receipt](../qa/astro-search/rollback.json)
