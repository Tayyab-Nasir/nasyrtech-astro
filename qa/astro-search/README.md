# NasyrTech speed and search review

November 29, 2026 · [Astro preview](http://127.0.0.1:4871/) · [Copy proposals](../../handoff/editorial/search-copy-review-2026-11-29.md)

This review compares the first delivered Astro build, Git revision `4d5e5ce`, with the follow-up now on `main`. Both versions use the same Cloudflare Worker, D1 schema, design assets, prices and visible copy. The original migration comparison against production Sites v94 is in the [migration report](../astro-site/PERFORMANCE.md).

The current preview uses clean source `2f9a190` and includes the [AI reading guide](http://127.0.0.1:4871/llms.txt). All 1,019 client files used for the performance measurements are byte-identical to the final preview, with the guide added as the 1,020th file. The guide returns HTTP 200 for GET and HEAD, and all 26 of its local target paths returned HTTP 200. The original isolated Focused enquiry remains the only lead. [Build comparison](build.json) · [Guide checks](llms.json) · [Preview and lead recheck](preview.json)

## Changes a visitor receives

- Astro now generates five 960 × 540 WebP covers from the approved PNG originals. Ten specialty pages use the new size alongside their existing image URLs. The image and its preload share the same size information. On phones it accounts for the sides cropped by the 7:5 frame. Chrome made one cover request per visit.
- All pages share four handwritten footer labels. Their original Caveat font included a much larger set of characters. A 15,496-byte subset replaces the 74,932-byte Latin download for those labels. The remaining characters use the original font files. The four text samples and a fallback glyph had identical widths and pixel hashes in both builds at each of four tested viewport sizes. [Font and image measurements](responsive-assets.json)
- On 73 offering pages and 12 specialty pages, the structured breadcrumb now uses the same names, parents and destinations as the visible navigation. For example, the brand-strategy trail includes Branding & design between Services and Brand strategy & positioning. [Google’s breadcrumb guidance](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb)

| Workflow page test | Previous cover | New cover | Cover bytes saved |
|---|---:|---:|---:|
| 390 px at 2× | 1,440 px | 960 px | 93,114 |
| 412 px at 1.75× | 1,440 px | 960 px | 93,114 |
| 768 px at 2× | 2,560 px | 1,440 px | 277,032 |
| 1,440 px at 1× | 1,440 px | 1,440 px | 0 |

The cover kept its exact layout box at all four sizes. The phone and tablet selections contain enough physical pixels for both dimensions of the frame. The desktop crop produced an identical screenshot. The mobile pair below shows the original on the left and the optimized image on the right. [Responsive asset test](../../tests/astro/responsive_assets.py)

![Original and optimized workflow automation cover at 412 CSS pixels](workflow-cover.webp)

## Paired mobile measurements

Each cell shows the previous Astro build followed by the optimized build. Values are medians of five cold local visits to each version. Both versions used the same Worker-first preview and normal motion. Requests to external hosts were blocked. [All visits, ranges and lab settings](performance.json)

| Page | Total transferred (KiB) | Initial JS (KiB) | LCP (s) | CLS | Total blocking time (ms) |
|---|---:|---:|---:|---:|---:|
| Home | 1400.4 → 1342.5 | 379.6 → 379.6 | 3.20 → 3.65 | 0.0118 → 0.0118 | 2,302 → 3,292 |
| Workflow automation | 475.2 → 326.5 | 31.2 → 31.2 | 3.38 → 3.55 | 0.0714 → 0.0714 | 1,282 → 1,206 |
| Pricing | 461.3 → 403.4 | 208.5 → 208.5 | 2.12 → 2.12 | 0.0714 → 0.0714 | 702 → 521 |
| Contact | 422.1 → 364.2 | 42.2 → 42.2 | 2.31 → 2.28 | 0.0000 → 0.0000 | 664 → 834 |
| CDRC case study | 612.4 → 554.5 | 158.1 → 158.1 | 3.19 → 3.26 | 0.0714 → 0.0714 | 851 → 833 |
| Toronto service area | 274.5 → 216.6 | 26.5 → 26.5 | 2.82 → 3.03 | 0.0714 → 0.0714 | 175 → 260 |

The WebGL intro rendered on 5 of five home visits on the previous build and 5 of five on the optimized build. The harness recorded 0 incomplete traces. External traffic and search rankings were outside this measurement.

The homepage’s median LCP and blocking time were higher in this follow-up, despite the smaller transfer. The two homepage samples have wide timing ranges, including an 8.25-second blocking-time visit in the previous build and a 5.57-second visit in the optimized build. Host scheduling varied during collection. Collection resumed between visits after interruptions, and one Chrome trace failed before the last valid result was collected. That failed navigation is excluded because Lighthouse returned no usable trace. The 60 completed visits remain in the report. The data supports the transfer-size savings and does not establish a consistent loading-time improvement for this follow-up.

## Search and copy

Astro writes the content and search metadata into each page’s HTML during the build. A crawler can follow links and read the service, package and project information on its first request. The previous site already prerendered HTML. The improvement in this pass is the more accurate service hierarchy and the smaller visual assets. Search Console impressions, clicks and organic enquiries would measure the effect of an approved release on actual visitors. [Astro rendering](https://docs.astro.build/en/basics/rendering-modes/) · [Google’s JavaScript SEO guidance](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)

A browser crawl with JavaScript disabled confirmed a visible H1, a canonical URL, a unique title and a unique description on all 178 pages. The 103 first-level and 74 second-level pages were reachable from visible links. [Crawl results](crawl.json)

The workflow calculator, downloadable website brief and sports-club checklist give buyers specific answers. Two different services use “Interactive prototypes” as their H1. Thirty-nine city titles repeat the same four services, and twelve completed-project descriptions share a closing sentence. The studio’s own identity page also describes itself as a concept in its search description. The [founder review](../../handoff/editorial/search-copy-review-2026-11-29.md) contains proposed text for six fields. Google can choose snippets from the visible page according to the query. [Google’s snippet guidance](https://developers.google.com/search/docs/appearance/snippet)

## Conventional search, answer engines and local discovery

| Area | Comparison with production v94 |
|---|---|
| Technical SEO | Both sites prerender the public pages. Astro delivers smaller assets and its 85 service-detail breadcrumbs now accurately describe the category a visitor used. The existing canonical URLs and three sitemaps carry over. |
| Answer engine optimization (AEO) | The underlying answers are equally available. Both sites have 96 pages with FAQ markup containing 499 question-and-answer entries, including repeated questions. All 85 detailed services expose three numeric USD offers. For “How much is brand strategy?”, both builds supply $499, $999 and $1,799 and name each tier. |
| Generative engine optimization (GEO) | Both sites identify the author, publisher and publication date on nine resource articles. Their structured case-study records distinguish 12 completed projects, 11 concepts and one in-house identity. The corrected breadcrumbs add context. The preview has no live AI citation history. |
| Local SEO | Both sites describe four studio addresses and 41 city service areas. A city service page identifies a market served. Maps and local visibility also depend on relevance, distance and the business’s prominence. |

The figures come from comparing the public HTML and JSON-LD of all 178 canonical routes in the sealed v94 package, first Astro review and optimized build. [Answer and location comparison](answers.json) · [Google local ranking guidance](https://support.google.com/business/answer/7091)

The new [llms.txt guide](../../public/llms.txt) gives tools that read this proposed convention a curated entry point. Its 26 absolute links go to public service and pricing pages, credited project examples, buyer guides, studio addresses, service areas, the enquiry page and the existing sitemap. The regular public pages carry the detailed answers and the current prices. [llms.txt proposal](https://llmstxt.org/)

Google applies its ordinary indexing and snippet requirements to AI Overviews and AI Mode. After an approved release, compare query-level search impressions and clicks on these URLs in Search Console and track cited URLs in Bing Webmaster Tools’ AI Performance report for its supported surfaces. Keep the deployment and any later copy approvals as separate dates. Neither measurement is available from a local preview. [Google AI features](https://developers.google.com/search/docs/appearance/ai-features) · [Bing AI Performance](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/)

## Reproduce the checks

The [paired Lighthouse test](../../tests/astro/benchmark.mjs) uses five cold mobile visits per route per build, the approved first-visit 3D intro, a foreground Chrome tab, a 4× CPU slowdown and a 15-second observation after load. Set `REFERENCE_PORT` to the previous Astro review and `ASTRO_PORT` to the optimized review. The original and Astro keys in this run’s JSON mean previous Astro and optimized Astro respectively. The [no-JavaScript crawl](../../tests/astro/crawl_preview.py) reads the optimized preview. The [v94 comparison](../../tests/astro/compare_workers.py) accepts `--search-tuning` to check the two specific markup changes against the original visible navigation and art candidates.

The follow-up preview passed all 17 browser journeys. The offline scheduling checks intentionally return three 503 responses, which are recorded in the browser console. No page errors occurred. [Journey results](journeys.json)

The footer font came from `@fontsource-variable/caveat` in the locked dependencies. FontTools 4.60.1 with Brotli 1.2.1 generated the subset once. The site builds it as a normal versioned asset. Its original license is [included](../../public/licenses/caveat-ofl.txt).

```sh
pyftsubset node_modules/@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2 --text="Let’s make it happen. Let’s connect. Explore Make a connection" --flavor=woff2 --layout-features="*" --name-IDs="*" --name-languages="*" --no-recalc-timestamp --output-file=src/astro/caveat-footer.woff2
```
