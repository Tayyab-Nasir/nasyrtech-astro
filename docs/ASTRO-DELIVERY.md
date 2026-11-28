# NasyrTech Astro review

Open [the Astro homepage](http://127.0.0.1:4871/) or [the branding package selector](http://127.0.0.1:4871/pricing/?category=branding-design#packages). The approved site remains on ChatGPT Sites v94. This branch keeps the site's established React interactions and serves its public pages as Astro-generated HTML.

## Source

Sites reported a successful production deployment of commit `92e33375410cece68bb5a7cb776e7bf1292bd0d8`. Its tree is recorded in this repository at `de16b7c`. The original application's React 19, Vite 7, custom prerenderer and Cloudflare Worker with D1 were confirmed from source. The original GitHub master and the founder's edited checkout had different revisions. The separate migration worktree combines the verified production tree with Hermes's source and handoff at `aa4a34a`.

The three public sitemaps, robots file, main JavaScript and main stylesheet matched the sealed v94 build byte for byte. A direct public HTML request received HTTP 403. Full document comparisons use the two locally running Workers. Hermes's earlier direct HTML readbacks cover 98 of the 178 pages. The new sports-club redesign article accounts for the increase from the brief's 177 URLs. [Source receipt](../qa/astro-v94/source.json)

## What to review

| Visitor experience | Evidence |
|---|---|
| Choose Brand strategy & positioning, then Focused. The enquiry shows the selected service, package and $499 USD price. | One isolated submission returned HTTP 201 and a receipt. Local D1 went from zero to one lead, with zero bookings and zero notifications. Both native keyboard selection and prefill were checked again after optimization. [Focused receipt](../qa/astro-v94/focused.json) |
| First-visit logo, hero pause and replay, typewriter, word rollovers, magnetic links, seven service panels and workflow rings | Browser checks include keyboard focus, reduced motion, desktop scrolling, touch layouts, ring identity and animation time. [Journey results](../qa/astro-v94/journeys.json) |
| Portfolio filters, case-study media, location globe and map, worksheet transfer, assistant and privacy | The two modifier-opened worksheet tabs retained the edit. A unique timing header linked each Chrome navigation with the first Worker response and its exact body digest. The assistant used isolated transports. [Journey results](../qa/astro-v94/journeys.json) |
| Text, prices, assets and search contracts | All 178 canonical pages and the 404 document matched in 25 content and markup checks. Comparisons covered 12,360 internal link occurrences, 617 fragment targets, 398 redirects, nine missing URLs per build, and 575 protected files. [Route report](../qa/astro-v94/routes.json) |
| Visuals and accessibility | [Responsive screenshot gallery](../qa/astro-v94/visuals/index.html) · [Uncompressed pixel measurements](../qa/astro-v94/visuals/comparisons.json) · [Paired axe findings](../qa/astro-v94/accessibility.json) |

The SEO verifier independently found 85 service pages, 255 numeric USD packages, 24 case studies and 41 city guides. Eight downloadable resources, the verification files, robots and the three sitemaps were checked against the original Worker responses. Nine optional wording edits across seven URLs are in the [separate editorial review list](../handoff/editorial/organic-enquiry-copy-v1.md).

The two builds had the same document dimensions and heading geometry in every screenshot. Across the 105 pairs, the median share of pixels differing by more than 16 levels in any RGB channel was 0.33%. The largest difference was 4.50%, on the services page during a heading roll. Frame sampling confirmed intermediate glyph positions on both builds at all three widths. The CSS duration, delay and easing matched. Astro reached the settled position 161–332 ms earlier in those visits. The 30 reduced-motion pairs had zero pixels above the comparison threshold. [Heading animation measurements](../qa/astro-v94/heading-motion.json)

The axe 4.14 audit covered nine mobile pages and four desktop pages. Every affected selector and rule matched v94. Existing findings included 75 visible-label and accessible-name mismatches, six contrast findings and two prohibited ARIA attributes counted across those views. The browser tests recorded three expected 503 diagnostics from deliberately probing disconnected booking endpoints. All normal journeys completed without unexpected browser errors. [Build and check totals](../qa/astro-v94/checks.json)

## Mobile performance

Median largest contentful paint improved on all six routes. Home went from 3.49 to 2.56 seconds, workflow automation from 5.83 to 3.26 seconds and the CDRC case study from 4.93 to 2.68 seconds. External JavaScript fell by 38–55% on the five inner pages and by 0.9% on the homepage with its first-visit 3D intro enabled.

Astro's homepage transferred 0.7% more HTML and JavaScript combined. Its median layout shift moved from 0.0108 to 0.0118. Median total blocking time increased on home, workflow automation and contact. Home had the widest spread, from 1.44 to 3.62 seconds on Astro. The [full performance report](../qa/astro-v94/PERFORMANCE.md) includes all four requested metrics, document overhead, sample ranges and the individual measurements.

## Build and review

Use Node 24.18.0, npm and Python 3. Put the Python executable on PATH for the Astro checks. The lockfile pins Astro 6.4.6. These commands run from the migration checkout.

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

The preview freezes the built client and Worker together on loopback. It applies the eleven existing migrations to disposable local D1 and disables external providers. Each fresh review starts with its own data. To resume a previous test database, stop that local preview, then run `npm run preview -- --reuse-data <review-uuid>` on the same port. An open preview continues serving its original immutable build across rebuilds.

The final phone-width check opened the Focused package through the pricing page on port 4871, verified the $499 prefill and reopened the original receipt in read-only SQLite. The lead count was one before and after. The running preview matched the clean rebuild by its complete artifact fingerprint. [Final preview check](../qa/astro-v94/preview.json)

The delivery build was reproduced from a clean Git worktree. The first build and the clean rebuild had the same client, Worker, migration and configuration fingerprint. This Windows machine reused verified locked dependencies through NTFS hardlinks. A separate offline `npm ci --dry-run` validated the install plan. The validation results include 10 built-site tests, two preview preflight tests, 148 Astro interaction and ownership tests, 201 assistant tests, and the native workerd integration suite.

The additional interaction tests compare against the original source checkout at `../reference/92e3337`. With that checkout in place, run `node --import tsx --test --test-concurrency=1 tests/astro/*.test.mjs tests/astro/use_case_ownership.test.cjs`.

To reproduce the browser comparisons, start the verified v94 package with `node tests/astro/reference-preview.mjs "<original-dist>" 4873` and the Astro preview on port 4871. Both use isolated D1. The reference package receipt lives in `C:\Users\Asus\NasyrTech\Astro-Migration\evidence\current-reference\package.json` on this machine. The original wrapper applies the migrations before printing its ready message. The visual and accessibility tools accept `REFERENCE_PORT` and `ASTRO_PORT` to run against fresh local databases. For the performance run, set `LIGHTHOUSE_DIR` to the installed Lighthouse package directory and `CHROME_PATH` to the Chrome executable, then run `node tests/astro/benchmark.mjs <output.json>`.

`npm run package:sites` prepares a private release archive locally. It includes only the client files, the Worker and its deployment configuration, the existing Sites project identity, and the Drizzle migrations and metadata. The production configuration retains the original Worker-first paths, DB binding, compatibility flags and observability. Sites supplies provider configuration when a release is deployed.

## Rollback

1. Before an approved cutover, record the successful production version and deployment ID shown by the existing NasyrTech Sites project. The reviewed fallback is v94, version `appgver_1dbd5291c500819193382522c7af12ab`, deployment `appgdep_6b0a5b7f1bec8191b8d59f91cd98a225`. If another approved release goes live first, use that release as the fallback.
2. For an approved production rollback, redeploy that saved version on the same Sites project. The existing DNS, D1 and provider bindings carry over. This migration requires no production schema change.
3. Confirm the successful Sites deployment and compare the homepage entry asset, all three sitemaps, the workflow alias, the noindex inbox shell and a genuine 404. For v94 the entry is `/assets/index-MktSy_r5.js`. Check the contact prefill without sending another enquiry.

The rehearsal verified every file in the Astro archive and ran it against local D1. It then stopped the Astro process, booted the sealed v94 package on that same port, and checked each release's exact homepage digest, redirect, inbox headers, unauthorized data response, true 404 and assistant configuration. [Archive and rollback receipt](../qa/astro-v94/rollback.json)
