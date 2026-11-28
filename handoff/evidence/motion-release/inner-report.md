# NT-ASTRO-1128 · Inner routes · implementation and proof

**Result: inner fixture passes; integrated release not accepted.** The same 23 browser checks passed on the sealed original and on the final candidate feature fixture. The untouched interim passed only four static/no-JS checks and failed the other 19. The exact non-home inventory is 177 canonical URLs plus the real 404 (178 canonical including home). Inventory is not a claim that a browser visited all 178 non-home documents.

| Check | Verified result | Receipt relative to this report |
|---|---|---|
| Type check | `node node_modules/typescript/bin/tsc -p tsconfig.json --noEmit` exited 0 after the final film/media extraction. The obsolete `FilmKind`/`MotionFilm` runtime imports are gone. The case route still calls its original server adapter; both it and the client loader supply the chosen artwork to the presentation. | `inner/typecheck.json` |
| Incumbent | 23/23 in one locked Chrome run, including reduced-motion and JavaScript-disabled contexts. | `inner/reference-verified.json` |
| Old Astro | 4/23 in the identical final suite; only `article`, `region`, `nojs-studio`, and `nojs-areas` passed. The initial 15/15 interaction negatives are retained: no globe, inert portfolio controls, worksheet unchanged, no native walkthrough playback or focus pixels. | `inner/interim-verified.json`, `inner/interim.json` |
| Feature candidate | 23/23 in a single run; no page errors or blocked disallowed requests in these cases. | `inner/candidate-verified.json` |
| Source preservation | 17 sampled inner paths compared against an independent SSR of `reference/92e3337`; 0 differences in 102 comparisons across six fields: normalized text, 800 ordered link/control records, 103 responsive images, five media/track records, semantic elements/roles, six parsed JSON-LD records. Contact comparison covers its inner-owned FAQ, not the Task 1 form. This is not a screenshot or a raw HTML identity claim. | `inner/sampled-source-semantics.json` |
| Bundle isolation | 58 fixture JS chunks across all lazy features, not 58 per reader. No emitted chunk contains the full route graph, `App`, `InnerPages`, `CatalogPages`, `content`, `showcase-content`, `project-expansion`, `media-catalog`, pricing/services catalogs or market briefs. Entry imports only shared state/utility chunks synchronously. | `inner/fixture-build.json`, `inner/fixture/chunks.json.gz` |

`inner/verification.json` ties the three final browser receipts, semantic comparison, TypeScript result, route inventory and active fixture inputs to their SHA-256 hashes. Only modules in `inner/fixture/chunks.json.gz` belong to the final fixture; previously generated hashed blobs may remain beside them for debugging. Every module requested in the final feature run is in the active manifest.

## What actually ran

Pinned source: `motion-integration` on `build/motion-parity` from `89bd1e255c9c5facbb2c38ce4e4913ccc60421e6`; incumbent `reference/92e3337`, sealed package `71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5` (independent `../current-reference/build-proof.json`). The fixture compares the complete **ordered** current route path/kind/index manifest to the incumbent. `inner/routes.json` is its non-home slice. No existing goldens are inputs to the interaction checks.

Browser evidence uses Chrome at 1280×900, software WebGL, and the existing Windows one-byte lock, offset 0, length 1. The candidate uses original route SSR and the **real candidate** state/surface/inner installer; Playwright replaces the test response only, using existing loopback assets/CSS. The old and incumbent runs do not intercept their HTML. The harness denies third-party traffic, API calls and non-GET/HEAD requests, blocks service workers and closes websockets. The incumbent launcher’s denied `/api/assistant/config` probe is recorded separately; it was never forwarded. No public request, login, chat, email, calendar, form submission, dependency install, listener, whole-site build, deploy, commit or shared `dist` write by this owner.

- **Atlas:** the studio and service-area views drew actual WebGL frames. After the entry tween settled, a keyboard turn and a held pointer drag each changed the selected pin's projected coordinates. Switching modes produced a populated Fabric 2D canvas whose pixel sample changed on selecting Dubai. Forced WebGL failure disabled the globe option and the flat map remained usable. With JavaScript disabled, four studio addresses and 41 city guide links remained available; native fragment navigation was exercised.
- **Selection and keyboard:** portfolio Games filter changed 24 cards to 3, updated its live count, showed 96 focus pixels and restored All work. The service rails selected Games & Experiences; Shopify search narrowed the directory. Service use cases, method steps, both FAQ implementations, the About process disclosure, and the email workflow stage/replay responded. `?market=vancouver` moved Vancouver first ahead of Austin and London; the remaining-list disclosure opened.
- **Media and calculations:** the selected local walkthrough actually advanced with controls and closed; selecting Live did **not** contact the external site. HD product footage paused, switched to a decoded 3840-pixel 4K file and resumed. The game, worksheet and Toronto films all decoded and advanced. An edited worksheet produced `3 h 30 min released / week` and a native worksheet brief URL. The reduced-motion film stayed paused until explicit Play; Austin artwork did not move under OS Reduce, moved after the OS switched, and stopped after switching back.
- **Static reading:** the exercised sports-club article and regional-launch article fetched no feature module beyond entry/shared state. Austin added only native artwork; Toronto added native artwork and its own local-film handler. For all five stationary/city test variants the observed request graph contained no React, ReactDOM, Framer Motion, GSAP, Three or Fabric module. This statement is about the **inner fixture**, not the complete shell/assistant bundle or field performance.

## Source-to-route coverage

`F` = functional stateful enhancement; `N` = native HTML/CSS/DOM enhancement; `E` = existing island or common owner; `FB` = fallback. All names in the source column are relative to `src/`; the rightmost column in the inventory below gives every exact path, including every member of the large families. A behavior listed for a family is only installed where its source renders the corresponding surface.

| Route kind | Published source → candidate behavior | Native, existing or fallback boundary |
|---|---|---|
| `locations` | `LocationsPage.tsx` / `StudioAtlas.tsx` / `AtlasViewport.tsx` → **F** original atlas, separate Three and Fabric engines; **N** GSAP address reveal/ticker and postcard pixels. | **FB** original poster/SVG, four native address anchors, real addresses and directions; only the atlas section is replaced. |
| `service-areas` | `ServiceAreasPage.tsx` → **F** separate `inner-area-atlas` and `inner-city-directory`: globe/map, select, coordinates, live selected city, accessible grouped alias search/no-match reset. | **FB** original poster, country fragment nav, all 41 real city links and attribution. No market detail article is hydrated. |
| `portfolio` | `ShowcaseExperience.tsx` → **F** `inner-exhibition` / `inner-portfolio-piece`: original filters/count, pointer tilt, clip reveal, text roll, focus/hover pixel field. | **N** every project link/image/caption is initially present; only the exhibition, not heading, invitation or page, is mounted. Cards receive their own displayed image attributes and minimal metadata. |
| `cases` | `InnerPages.tsx::CasesPage` / `PixelReveal.tsx` → **N** native links and 96-pixel focus/hover reveal. | All case names, image captions, disclosures, reading links and destination URLs remain real SSR content. |
| `case` | `InnerPages.tsx::CasePage`, `ProjectMedia.tsx`, `ConceptIdentity.tsx`, `ShowcaseExperience.tsx` → **F** selected project tabs/film, identity or workflow **only if emitted**; **N** artwork, next/related pixels. See exact variant list below. | Full homepage images, source links, original aspect ratios, screenshots, stills/posters remain. External media requires an explicit second click; original privacy/unavailable messaging retained; no external playback tested. |
| `services` | `InnerPages.tsx::ServicesPage`, `ServicesGallery.tsx`, `ServicesBento.tsx`, `CatalogPages.tsx`, `FAQSection.tsx` → **N** seven hover/focus/keyboard/mobile panel selectors, spring/detail transition, search/family/count/empty UI and FAQ toggle. | This is the published `heading=false` selectable layout, **not** the homepage's pinned scroll choreography. All copy, link groups and FAQ JSON-LD are emitted before JS. |
| `service` | `InnerPages.tsx::ServicePage`, `ShowcaseExperience.tsx::ServiceExperience`, `ServiceMarketExamples.tsx` → **F** capability hover, use-case selection, process, selected portfolio cards, specific FAQ; **N** ImageStage, pixels and preferred-city briefs. | Service lists, scope, portfolio destinations, market/project/package and enquiry links are native. No client `services`/`offerings` lookup. |
| `specialty` | `ShowcaseExperience.tsx::SpecialtyPage` → same local story controls as service; selected film on `/services/motion-graphics/` and `/services/3d-product-animation/`; `WorkflowWorksheet.tsx` only at `/services/workflow-automation/`. | **FB/N** original hero picture/poster, HTML story links, pricing destination, worksheet inputs/link/download/video disclosure; calculations and interactive film controls require JS. |
| `offering` | `CatalogPages.tsx::OfferingPage`, `ShowcaseExperience.tsx` → **F** local method/cards; **N** scope springs, conditional market ranking, family directory filter; `GameInterfaceBrief.tsx` → Footbridge playback only on `/services/game-ui-ux/`. | **N** source scope, prices, native FAQ/details, portfolio links/captions, downloadable Game UI/UX brief and website redesign materials on `/services/website-design/` (`WebsiteRedesignBrief.tsx`). No pricer mounted here. |
| `market` | `MarketPage.tsx` → **N** scroll-responsive case image/focus pixels and service disclosures. `TorontoReconciliation.tsx` → local native player/English captions on `/service-areas/toronto/` only. | The city-specific hero, article, credits, examples, market-scoped package/enquiry links and contact directions remain SSR. Toronto retains its direct MP4/new-tab fallback. No atlas engines in city guides. |
| `about` | `InnerPages.tsx::AboutPage`, `InteractiveBrand.tsx`, `ProcessSection.tsx` → **F** original nearby brand control/depth renderer and process disclosures; **N** scroll artwork and hero logo. | Static brand fallback, headings and narrative retained. Generic manifesto/heading choreography belongs to the shell, not another page-level root. |
| `contact` | `InnerPages.tsx`, `LocationsPage.tsx::ContactLocations`, `FAQSection.tsx` → **N** local contact artwork/FAQ. | **E** `astro/ContactIsland.tsx` / `astro/ContactForm.tsx`: unchanged. No ancestor or child of an `astro-island` is mounted. Address, phone, email and native brief anchors are not intercepted. |
| `pricing` | `CatalogPages.tsx::PricingPage` → **E** existing Task 1 pricer (`astro/PricingIsland.tsx`, `astro/PricingConfigurator.tsx`). | No inner registration for pricing. Native FAQs/links and shell letters remain; pricing, market/package filters and form contracts require the parent’s independent integrated suite. |
| `resources` | `ResourcesPage.tsx` → **N** index links, original visible hero brand animation when enabled; **E** shell letters/links. | No resource-index React mount, no client service catalog. |
| `resource-article` | `ResourcesPage.tsx` and seven dedicated source articles listed below → **N** content, citations, downloads and links. | No inner component mount or motion/atlas library merely to read an article. Contextual project links are common navigation. |
| `privacy`, `terms` | `LegalPage.tsx` → **N** native TOC fragments, legal copy and related/contact links; **E** shared heading roll. | No local React section or legal-document loader. |
| `not-found` | `InnerPages.tsx` fallback → **N** original heading logo and recovery links; **E** shared letters/magnetic controls. | The actual 404 remains separate from canonical totals. Response status is an integrated routing check. |

### Case variants from the incumbent project records

| Surface | Exact paths |
|---|---|
| Decoded local walkthrough / full screenshot | `/case-studies/tesla-cybertruck/`, `/case-studies/cdrc/`, `/case-studies/fastestvpn/`, `/case-studies/zoox/` |
| Explicit-load external film (not fetched in proof) | `/case-studies/animation-cashopera/`, `/case-studies/animation-petlea/`, `/case-studies/animation-philips/`, `/case-studies/animation-quality-homes/`, `/case-studies/animation-mediaone/`, `/case-studies/animation-straightsource/` |
| Local motion reel | `/case-studies/vora/`, `/case-studies/play-shift/`, `/case-studies/kinetic/`, `/case-studies/tesla-cybertruck/`, `/case-studies/cdrc/` |
| Concept identity animation | `/case-studies/vora/`, `/case-studies/forme/`, `/case-studies/orbit/` |
| Original completed-project gallery | `/case-studies/tesla-cybertruck/`, `/case-studies/cdrc/`, `/case-studies/fastestvpn/`, `/case-studies/zoox/`, `/case-studies/boddle/`, `/case-studies/cobra-kai/` |
| Interactive workflow narrative | `/case-studies/whatsapp-workflow/`, `/case-studies/email-outreach/` |

### Article sources

| Native path | Source |
|---|---|
| `/resources/regional-launch-checklist/` | `RegionalLaunchArticle.tsx` |
| `/resources/game-hud-handoff/` | `GameHudHandoffArticle.tsx` |
| `/resources/gtm-engineering-sales-sequences/` | `GtmEngineeringArticle.tsx` |
| `/resources/website-redesign-handover/` | `WebsiteRedesignHandoverArticle.tsx` |
| `/resources/tourism-website-redesign/` | `TourismWebsiteArticle.tsx` |
| `/resources/sports-club-website-redesign/` | `SportsClubWebsiteArticle.tsx` |
| `/resources/website-enquiry-handoff/` | `ResourcesPage.tsx::EnquiryHandoffArticle` |
| `/resources/choose-first-workflow-automation/` | `FirstWorkflowArticle.tsx` |
| `/resources/animated-explainer-brief/` | `ResourcesPage.tsx::ExplainerBriefArticle` |

### Exact route inventory (source mapping is the table above)

| Kind | Number in group | Exact paths (literal, canonical unless 404) |
|---|---:|---|
| `about` | 1 | `/about/` |
| `services` | 1 | `/services/` |
| `pricing` | 1 | `/pricing/` |
| `portfolio` | 1 | `/portfolio/` |
| `cases` | 1 | `/case-studies/` |
| `contact` | 1 | `/contact/` |
| `privacy` | 1 | `/privacy-policy/` |
| `terms` | 1 | `/terms-and-conditions/` |
| `locations` | 1 | `/locations/` |
| `service-areas` | 1 | `/service-areas/` |
| `resources` | 1 | `/resources/` |
| `resource-article` | 9 | `/resources/regional-launch-checklist/`, `/resources/game-hud-handoff/`, `/resources/gtm-engineering-sales-sequences/`, `/resources/website-redesign-handover/`, `/resources/tourism-website-redesign/`, `/resources/sports-club-website-redesign/`, `/resources/website-enquiry-handoff/`, `/resources/choose-first-workflow-automation/`, `/resources/animated-explainer-brief/` |
| `market` | 41 | `/service-areas/toronto/`, `/service-areas/vancouver/`, `/service-areas/austin/`, `/service-areas/boston/`, `/service-areas/chicago/`, `/service-areas/dallas/`, `/service-areas/denver/`, `/service-areas/houston/`, `/service-areas/los-angeles/`, `/service-areas/miami/`, `/service-areas/new-york/`, `/service-areas/san-francisco/`, `/service-areas/seattle/`, `/service-areas/sheridan/`, `/service-areas/washington-dc/`, `/service-areas/london/`, `/service-areas/dubai/`, `/service-areas/sydney/`, `/service-areas/montreal/`, `/service-areas/calgary/`, `/service-areas/ottawa/`, `/service-areas/manchester/`, `/service-areas/birmingham/`, `/service-areas/edinburgh/`, `/service-areas/melbourne/`, `/service-areas/brisbane/`, `/service-areas/perth/`, `/service-areas/riyadh/`, `/service-areas/jeddah/`, `/service-areas/doha/`, `/service-areas/kuwait-city/`, `/service-areas/manama/`, `/service-areas/muscat/`, `/service-areas/abu-dhabi/`, `/service-areas/singapore/`, `/service-areas/kuala-lumpur/`, `/service-areas/george-town/`, `/service-areas/jakarta/`, `/service-areas/manila/`, `/service-areas/bangkok/`, `/service-areas/ho-chi-minh-city/` |
| `service` | 7 | `/services/branding-design/`, `/services/websites-ecommerce/`, `/services/apps-products/`, `/services/marketing-growth/`, `/services/animation-video/`, `/services/games-experiences/`, `/services/ai-automation/` |
| `specialty` | 12 | `/services/ui-ux-design/`, `/services/mobile-app-development/`, `/services/social-media-marketing/`, `/services/custom-ai-solutions/`, `/services/generative-ai-development/`, `/services/ai-chatbots-voice-agents/`, `/services/workflow-automation/`, `/services/animated-explainer-videos/`, `/services/whiteboard-animation/`, `/services/3d-product-animation/`, `/services/animated-commercials/`, `/services/motion-graphics/` |
| `offering` | 73 | `/services/brand-strategy/`, `/services/brand-identity/`, `/services/logo-design/`, `/services/brand-guidelines/`, `/services/packaging-design/`, `/services/print-stationery/`, `/services/brochure-design/`, `/services/merchandise-design/`, `/services/social-media-brand-assets/`, `/services/art-direction/`, `/services/website-design/`, `/services/landing-page-design/`, `/services/wordpress-webflow/`, `/services/shopify-development/`, `/services/walmart-store-design/`, `/services/ebay-store-design/`, `/services/ecommerce-product-pages/`, `/services/content-management/`, `/services/website-performance/`, `/services/technical-seo/`, `/services/store-integrations/`, `/services/product-discovery/`, `/services/interactive-prototypes/`, `/services/design-systems/`, `/services/web-app-development/`, `/services/ios-android-apps/`, `/services/saas-development/`, `/services/api-integrations/`, `/services/dashboard-development/`, `/services/app-testing/`, `/services/flutter-app-development/`, `/services/seo/`, `/services/social-media-management/`, `/services/content-strategy/`, `/services/google-ads-ppc/`, `/services/paid-social/`, `/services/ad-creative/`, `/services/campaign-optimization/`, `/services/email-marketing/`, `/services/cold-outreach/`, `/services/go-to-market/`, `/services/lead-generation/`, `/services/conversion-optimization/`, `/services/2d-animation/`, `/services/whiteboard-explainer-videos/`, `/services/3d-explainer-videos/`, `/services/saas-product-videos/`, `/services/product-demo-videos/`, `/services/promotional-videos/`, `/services/ugc-ad-creative/`, `/services/ai-avatar-videos/`, `/services/social-video-ads/`, `/services/game-concepts/`, `/services/gameplay-design/`, `/services/game-ui-ux/`, `/services/game-prototypes/`, `/services/game-development/`, `/services/browser-games/`, `/services/mobile-games/`, `/services/game-testing/`, `/services/playable-brand-experiences/`, `/services/webgl-threejs/`, `/services/gamification/`, `/services/ai-chatbots/`, `/services/ai-voice-agents/`, `/services/ai-assistants/`, `/services/business-process-automation/`, `/services/whatsapp-automation/`, `/services/whatsapp-bots/`, `/services/inventory-automation/`, `/services/ecommerce-automation/`, `/services/customer-support-workflows/`, `/services/data-synchronization/` |
| `case` | 24 | `/case-studies/vora/`, `/case-studies/forme/`, `/case-studies/play-shift/`, `/case-studies/nasyrtech/`, `/case-studies/orbit/`, `/case-studies/pulse/`, `/case-studies/relay/`, `/case-studies/signal/`, `/case-studies/lumen/`, `/case-studies/kinetic/`, `/case-studies/tesla-cybertruck/`, `/case-studies/cdrc/`, `/case-studies/fastestvpn/`, `/case-studies/zoox/`, `/case-studies/boddle/`, `/case-studies/cobra-kai/`, `/case-studies/whatsapp-workflow/`, `/case-studies/email-outreach/`, `/case-studies/animation-cashopera/`, `/case-studies/animation-petlea/`, `/case-studies/animation-philips/`, `/case-studies/animation-quality-homes/`, `/case-studies/animation-mediaone/`, `/case-studies/animation-straightsource/` |
| `not-found` | 1 | `/404/` |

## Implementation and reproduction

Changed source adapters: `src/CatalogPages.tsx`, `src/GameInterfaceBrief.tsx`, `src/ProjectMedia.tsx`, `src/ServiceAreasPage.tsx`, `src/ServiceMarketExamples.tsx`, `src/ShowcaseExperience.tsx`, `src/WorkflowWorksheet.tsx`. New owner modules are `src/astro/runtime/inner.ts` and `inner-*` beside it. The two `.server.ts` adapters resolve selected image/film data during SSR; browser loaders receive the displayed record instead of importing the media catalog. The plain FAQ works on rendered rows, so toggling contact FAQs does not load service/price data. Independent source and mounted components keep the same published copy, links, media, accessibility semantics and no-JS content. Shell owns common static heading roll, magnetic controls/manifesto, global pointer, scroll and intro; components inside an enhanced boundary own their original local behavior. No independent global motion instance or analytics provider added.

From `motion-integration` with the agreed offline dependencies and existing loopback mounts:

```sh
node node_modules/typescript/bin/tsc -p tsconfig.json --noEmit
node tests/astro/motion_inner_fixture.mjs
node tests/astro/motion_inner_semantics.mjs
P=tests/astro/motion_inner_browser.py
L=../evidence/astra-r2/browser-lab.lock
E=../evidence/motion-release/inner
# Use a fresh receipt name to keep historical evidence.
python -B "$P" --port 4873 --lock "$L" --evidence "$E/replay-reference.json"
python -B "$P" --port 4871 --lock "$L" --fixture "$E/fixture" --evidence "$E/replay-feature.json"
# Negative control: omit --fixture on the unchanged interim 4871; interactive cases should fail.
```

Historical corrections are visible, not overwritten: `fixture-first.json` caught twelve swallowed/failed React control tests. Correcting React default-module interop and reading original props at the live swap repaired those. The chunk guards also rejected FAQ service/price catalog coupling, and later the media/project catalog. `fixture-extended.json` exposed a test scroll racing a swap; the final test scrolls the stable parent, then checks the actual video. Reduced motion is not required to prefetch bytes before explicit play (`preload=none`). Source package/CSS is not replaced by a screenshot or a generated imitation.

## Remaining integrated acceptance (Hermes)

- Run the real final Astro package and Worker with boot, shell, existing pricer/contact islands and assistant together. Verify every canonical response and actual 404, invalid queries and preserved source assets, no extra eager libraries on *real Vite chunk requests*, plus bfcache/deep links, early focus/click and native form draft preservation. The feature fixture strips other installers and is **not** a substitute.
- Execute all 14 release journeys and 7 isolated booking contracts; test original guard/consent behavior without any public submissions, external iframe loads or assistant backend calls. Contact FAQ success is not a pass for enquiry submission or booking, and no separate Task 1 pricing acceptance is claimed.
- Controlled before/after captures at 390/768/1440 including mobile rails, filters, map pins/address selection, 3D/fallback, intro and article; compare normal/reduced motion, keyboard focus, control position and scroll/resize across integrated owners. Brand depth device rendering, real external film providers and all 177 routes were **not** independently exercised end to end by this fixture.
- Complete agreed five-run motion-on mobile measurements, release secret/asset gates and parent technical acceptance **before any review URL, publication or cutover**. No performance or visual parity claim is made from a feature bundle or software-rendered desktop tests.
