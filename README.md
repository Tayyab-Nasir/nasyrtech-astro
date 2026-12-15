# NasyrTech — Astro website source and product studies

NasyrTech is a US-based creative and digital agency working across branding, web and e-commerce development, web and mobile apps, animation, marketing and AI automation. This repository contains the Astro website source and interactive product studies. Explore the public site at [nasyrtech.com](https://www.nasyrtech.com/).

[Services](https://www.nasyrtech.com/services/) · [Portfolio](https://www.nasyrtech.com/portfolio/) · [Case studies](https://www.nasyrtech.com/case-studies/) · [Discuss a project](https://www.nasyrtech.com/contact/)

## Explore the interactive demos

| Demo | What you can inspect | Scope |
| --- | --- | --- |
| [Burger Lab](https://www.nasyrtech.com/labs/burger-lab/) | A mobile-first menu, custom burger builder, optional 3D view, itemized bag and pickup/delivery checkout. | Independent restaurant-ordering prototype; the public demo uses sample data and simulated orders. |
| [Matchday Pass](https://www.nasyrtech.com/labs/matchday-pass/) | Stand and seat selection, pitch views, restricted-view information and a demo pass carrying the gate and access note. | Independent ticketing study; no club affiliation, payment or admission credential. |
| [Cabin Atlas](https://www.nasyrtech.com/labs/emirates-seat-experience/) | A representative A380 cutaway, cabin and seat comparison, seated views and a simulated boarding pass. | Independent design study, not an airline commission; geometry and fees are illustrative and the pass is not valid for travel. |

[![Actual Burger Lab interface screens showing the menu, custom builder and sample delivery checkout](public/images/burger-lab/cover.webp)](https://www.nasyrtech.com/labs/burger-lab/)

Project pages explain NasyrTech’s contribution and distinguish client projects from original studio studies. The demos demonstrate a journey; they do not establish client sales or conversion results.

## Resources for scoping a project

- [Workflow automation quote checklist](https://www.nasyrtech.com/resources/workflow-automation-quote-checklist/): compare integrations, usage fees, review points, acceptance tests and handover with an editable supplier-comparison worksheet.
- [Game HUD handoff checklist](https://www.nasyrtech.com/resources/game-hud-handoff/): document states, input changes and acceptance checks alongside the interface design.
- [Animated explainer brief](https://www.nasyrtech.com/resources/animated-explainer-brief/): agree the audience, message, production reviews, versions and usage rights before animation.

For a project discussion, share the user journey, current tools, intended channels and launch constraints through [NasyrTech’s project brief](https://www.nasyrtech.com/contact/). The live service and pricing pages describe the currently offered scope.

## About this source

Astro builds the configured canonical routes and the 404 from native templates. Browser modules provide the introduction, scroll and pointer interactions, maps and studio assistant; the Worker and D1 schema support the enquiry and assistant APIs. Source changes and public website releases are reviewed separately. This documentation change does not deploy the website.

Read the [AI source guide](public/llms.txt), [speed and search findings](qa/astro-search/README.md), and [migration review](docs/ASTRO-DELIVERY.md) for the technical background. To run a local preview, use the commands below; a localhost URL is not a public demo.

## Build and review locally

Use the Node version in `.nvmrc` if present, or Node 24.18.0 (the tested version), npm, Git and Python. No production `.env`, mail, calendar, model credentials or Cloudflare account are required.

```sh
npm ci
npm run build
npm run test:astro
npm run verify:seo
npm run verify:release
npm run test:assistant
npm run preview
```

The preview prints its IPv4-loopback URL and immutable package path. It pairs `dist/client` with the compiled Worker and eleven migrations in a new local D1. Ctrl+C stops it. If the normal review port is occupied, use `npm run preview -- --port 52982` with an unused high port. Rebuilding does not silently switch a running preview. Do not use live credentials or turn on a deployment to review it.

See [migration boundaries](docs/ASTRO-MIGRATION.md) for publication and cutover rules. What follows is the design and content team's **historical source-site documentation**. Counts, routes, deployment instructions and framework descriptions below apply to earlier source-site revisions, not to this Astro package.

## Original project history

The [official Locations page](https://www.nasyrtech.com/locations/) lists the four published studio addresses with permanent city anchors and street maps. The contact page, footer, assistant and search markup share those details from `shared/studio-locations.ts`. The [Service areas directory](https://www.nasyrtech.com/service-areas/) uses an interactive globe to link to 41 city guides in 16 countries for websites, automation, marketing and animation. The [launch guide](docs/locations-launch.md) covers market selection, social drafts and search measurement.

The production build pre-renders 168 pages as readable HTML before React adds interactions. These comprise 11 main pages, 41 city guides, seven service families, 85 specific service pages and 24 project studies. The collection includes six completed website, app and game projects, six client animation films, original concepts and the in-house identity. Run `npm run verify:seo` after building to check catalog coverage, prices, metadata, structured data and responsive image availability. The production output is `dist`. Sites deployment identity and static-directory configuration live in `.openai/hosting.json`.

The October portfolio expansion includes real scrolling homepage walkthroughs, full-homepage capture composites, on-demand live embeds, actual app/game imagery, six credited Vimeo films and two interactive original automation concepts. Portfolio tabs retain consistent project cards; video playback belongs on the corresponding case page. Retained source records and regeneration instructions are in [the media guide](assets/portfolio-expansion/README.md). Existing concept logo masters and usage rules are in [the identity guide](assets/concept-identities.md).

The pricing page provides 255 numeric USD packages across all 85 specific services. `src/pricing-data.ts` keeps the UI, service FAQs, brief selection/export and structured Offers consistent, distinguishing monthly programs, one-time projects and setup. The reference research and current package inventory are in [the pricing guide](docs/PRICING-BENCHMARKS-2026-10-10.md). See [the package QA report](QA-PRICED-PACKAGES-2026-10-10.md) for current verification. Earlier experience and expansion notes below describe the site's iteration history.

The current refinement uses the actual supplied logo as an interactive, beveled Three.js object in Studio, the homepage connection section and the landing intro. GSAP handles entrance and click-to-spin; pointer, drag, keyboard and scroll inputs rotate it. The Astro edition loads Three.js for the visible logo and renders on demand. It uses the original studio lighting, responsive camera fit and supplied motion-off fallback. Regenerate the geometry data with `scripts/trace-brand.py` using Python and Pillow; it reads the existing PNG without altering the artwork.

The intro reveals the same dimensional logo with a GSAP turn and scale, orbital lines, resolving blue pixels and staggered typography. The October 13 revision keeps it visible for five seconds plus a 0.34-second exit. Enter the studio and Escape skip immediately. It plays only on the first homepage visit in a browser session; footer replay remains explicit. Motion-off uses the original logo and a 0.15-second entry, without mounting WebGL.

Homepage service artwork now fills the viewport space remaining above its active copy and linked deliverables; direct panel selection uses the shared Lenis controller. The Services index has a larger desktop gallery and seven animated image-led bento panels, including all 85 searchable/filterable offering links. The obsolete Find your next direction section is removed. The homepage still features exactly CDRC, Zoox, Boddle and Philips. The previous capability carousel and Studio material video remain removed, and the floating footer N opens Contact. See [the current refinement QA](QA-INTERACTIVE-SERVICES-2026-10-10.md).

## Loading and runtime refinement — 2026-10-13

WhatsApp and email case studies retain their interactive workflows but no longer render closing local-film sections or captions. Editable film files remain archived in source.

The browser hydrates the pre-rendered document instead of replacing it, with deterministic initial state for motion, service panels, pricing and contact preselection. It loads the Home or Inner page family as needed. Native links and static SEO content remain readable while route code arrives. Character rolls use CSS transitions instead of a JavaScript animation controller for every letter. Shared pixel matrices mount on first hover/focus; the ticker pauses offscreen and during the intro.

Hero and footer use the same supplied footage through small local H.264 copies, with actual first-frame WebP posters, mobile/desktop sources, visibility and motion controls. No video starts behind the intro or in a hidden document; data-saving connections keep the poster. The alpha-preserving UI logo is 130KB instead of the original 1.15MB raster. Original artwork is retained. `scripts/prepare-ambient-media.cjs` and `assets/ambient-media.json` document sources, checksums and regeneration; set `NASYR_FFMPEG` and `NASYR_SHARP_MODULE` to your local tools if needed.

See [performance and regression QA](QA-PERFORMANCE-2026-10-13.md) and the raw comparison in `qa/performance-2026-10-13/`. The lab excludes the intentional introduction delay; it is not a field Core Web Vitals or search-ranking guarantee.

## Experience

- Cinematic remote-video hero with a glass CTA and looping type-and-delete text: matter, inspire, connect, perform. Text stays fully opaque and the changing word has reserved space to prevent layout shifts.
- Royal blue #2447ff anchors the controls, cursor and ticker accents. Light blue #a9beff keeps hero punctuation readable against the film.
- Framer Motion drives repeatable character rolls, spring cursor feedback, hero depth and image motion. GSAP handles supporting entrances and the scroll-lit studio statement. Lenis smooths wheel input and preserves native touch scrolling; dialogs temporarily stop page smoothing.
- The four hero service labels roll into view after the logo introduction. Two opposing typographic tickers follow the hero directly. The superseded capability carousel is retained as source history but is not rendered.
- A short logo introduction plays once per homepage session using the supplied NasyrTech artwork; inner routes do not automatically start a loader. Skip, Escape and footer replay remain. The supplied artwork's transparency preserves the logo in the header, menu, footer and animated section marks.
- The homepage features CDRC, Zoox, Boddle and Philips in that order. Its responsive grid shares diagonal 12-by-8 pixel reveals, pointer-responsive squares and dedicated, accessible case-study pages with the inner collections.
- The exact supplied Skiper 19 SVG path draws on scroll in royal blue beside the connection section, with a complete static path when motion is off. Skiper UI is credited in the footer. The case-study marquee lists actual capabilities rather than unverified clients.
- Seven expanding service panels use responsive 720/1440/2560/3840px artwork. On the homepage, scrolling keeps the active description, sub-service links and actions inside the pinned story. Mobile uses direct-selection tabs and natural content flow. The Services index adds seven animated bento panels covering all 85 offerings; service selection preselects the project brief.
- Four process cards combine Framer Motion pointer tilt, animated geometric stage diagrams, and expandable explanations. Their animations pause offscreen and with motion disabled.
- Section headings roll duplicated character rows on viewport entry and hover. Header, menu, and footer navigation use center-staggered rolls on hover and keyboard focus with one accessible label.
- The supplied footer composition becomes NasyrTech video and navigation cards, a spring-responsive N opening Contact, real site actions, and the original oversized wordmark. It uses the exact supplied remote footer film without an overlay, self-hosted Caveat accents, and no invented social or newsletter endpoints.
- Nine service and project FAQs replace the editorial articles, with keyboard-accessible disclosure controls and matching FAQPage structured data.
- CTA buttons and social icons use Framer Motion springs. LinkedIn, Facebook and Instagram profiles are pending; their buttons show an honest coming-soon status.
- The navigation menu icon is visible on desktop and mobile; its links roll on hover and keyboard focus.
- Responsive navigation and native dialogs, explicit motion control and system reduced-motion support. A visitor's motion selection is remembered locally and overrides the system default consistently; reduced-motion CSS no longer suppresses explicitly enabled animation.
- The hero uses the exact remote CloudFront video supplied in the user's RIVR reference: a surreal landscape with reflective water, chrome, pale upholstery and blue sculptural objects. Desktop centers the footage; smaller screens crop at 65%. Video pauses off-screen, in hidden tabs and with reduced motion. The new clip has no supplied poster, so a paused visit decodes its first frame without playing. The asset remains remotely hosted.
- The contact form submits consented enquiries to the same protected studio inbox as the assistant. Email notifications remain separate and require an authorized business mailbox; until connected, the team reviews requests in the inbox.

Portfolio concepts are demonstrations, not claims about completed client work. Cybertruck 3D and CDRC are separately labeled completed projects, confirmed by the owner. No client metrics, testimonials or awards have been invented. Artwork prompts are in `.openai/asset-provenance.txt`.

## References and implementation choices

Primary reference: [Buzz Interactive](https://www.buzzinteractive.co/). The broad composition, white/black/magenta palette, giant typography, showcase, service rows and agency pacing informed this build. Content and assets are original NasyrTech adaptations. The reference exposes Webflow/GSAP/Lenis; this project uses React/Vite, GSAP and native document scrolling, so it is not an identical stack or pixel-for-pixel reproduction.

The user's later video-hero reference takes precedence for the first screen. Its dark atmosphere and glass CTA are expressed in Archivo and the existing NasyrTech spacing, with original agency copy. Its standalone one-screen specification is adapted to a hero section within this full scrollable website. The latest request adds royal blue, a repeating typewriter, stronger scroll depth and the capability reel.

Motion implementation references: [Framer Motion scroll and parallax](https://motion.dev/docs/react-scroll-animations), [gesture animations](https://motion.dev/docs/react-gestures), and [Lenis](https://github.com/darkroomengineering/lenis). No paid Motion+ components are required.

Motion/component research: [AnimMaster](https://animmasterlib.dev/), [Skiper UI](https://skiper-ui.com/), [Vengence UI](https://www.vengenceui.com/), including its flip-text and image-trail examples. Custom GSAP/CSS interactions were implemented; no paid component package was copied.

Visual research: [MotionSites](https://motionsites.ai/), [Scene](https://sceneai.art/), [Layers](https://www.getlayers.ai/), and [Awwwards agency gallery](https://www.awwwards.com/websites/agency/).

Requested global skills installed: `taste-skill`, `impeccable`, and `img2threejs` under the user's `.codex/skills`. Their relevant design and review guidance informed the build.

## Launch configuration

The Sites deployment is public at `https://www.nasyrtech.com`; preserve that audience. Canonical URLs, Open Graph metadata, structured data, robots.txt and the generated sitemap use the custom domain. The contact form and assistant save consented requests to the protected studio inbox. A business email and calendar must be authorized and verified separately before email notifications or confirmed bookings can operate.

The current generated-media sources, dimensions and prompts are documented in `MEDIA-SOURCES.md` and `assets/generation-manifest.json`. Earlier stock manifests are retained as historical source records; their images have been replaced in the active service gallery.


## Expanded portfolio and services — September 2026

The portfolio includes VORA, FORME, PLAY/SHIFT, the NasyrTech identity, ORBIT (commerce), PULSE (mobile app), RELAY (AI), SIGNAL (campaign), LUMEN (SaaS UI), and MAKE IT MOVE (motion). Every item links to a dedicated concept study; nine filters expose the collection by discipline. No commissioned work or commercial outcomes are claimed.

`src/showcase-content.ts` holds the specialist pages and service stories. `src/ShowcaseExperience.tsx` provides the portfolio, media controls, application selector, capability cards, process rail, tool marquee and FAQs. The existing homepage remains unchanged.

The current collection uses sixteen ChatGPT-generated scenes, with retained 1672x941 originals and responsive 720/1440/2560/3840px WebP files. The two larger sizes are upscaled. Four logo-referenced NasyrTech applications appear on About: studio, stationery, merchandise and packaging. The active videos are a twelve-second Remotion reel, an eight-second Hyperframes product film, and licensed Mixkit material footage; all have native 3840x2160 delivery and default HD playback. Original video source is in `motion/`. The older vector artwork and four-second film remain archived assets and are no longer active page media. Exact prompts and licensed origins are recorded in the asset manifest and sidecars.

Build checks verify 35 unique pre-rendered documents, one H1/canonical per page, schema parsing, all internal links, service-preselected contact destinations, sitemap coverage, 404 noindex, all responsive media and the original concept disclosure. Browser checks cover mobile and desktop filters, film play/pause/4K, application selection, FAQs, contact preselection and console errors.

## Shared visual interactions

`src/PixelReveal.tsx` shares the homepage 12x8 diagonal pixel transition across linked portfolio, case-study, service and related-project cards, including keyboard focus. `VisualMedia.tsx` provides responsive artwork and bounded scroll parallax. All effects honor the site motion setting; native video controls pause when offscreen or in hidden tabs.

## Completed project additions — 2026-10-06

Cybertruck 3D and CDRC lead the Portfolio and Case Studies collections and appear in the homepage's four featured projects. Their dedicated routes are `/case-studies/tesla-cybertruck/` and `/case-studies/cdrc/`. Actual website screenshots, source imagery, live links, delivered-scope narratives and website footage distinguish them from the ten original concepts/in-house studies. Cybertruck is explicitly an independent showcase; no Tesla commission is implied. CDRC presents the owner's confirmed branding, website and SEO scope without invented ranking or conversion results.

`src/completed-projects.ts` holds the narratives and filter categories. `src/completed-media.ts` and `assets/completed-projects/manifest.json` record actual media dimensions and responsive variants. `scripts/prepare-completed-projects.cjs` preserves the gathered source material and creates WebP delivery and HD/4K footage. Tesla footage is native 1920x1080; CDRC's supplied website sequence is native 3840x2160 with an optimized HD default. Screenshots and images are never enlarged beyond their actual source dimensions. Media origins are in `MEDIA-SOURCES.md` and adjacent JSON sidecars.

The Motion & video portfolio filter remains the same image/project-card grid as other filters, with no video-player block. Actual completed-project films live on their case-study pages. All work presents the project grid before the existing original studio reel. Rolling headings, focus/hover pixel reveals, image parallax and spring controls use the incumbent components and honor the motion preference.
The preparation script can regenerate image delivery from the tracked originals and manifest, without relying on temporary browser bundles. `NASYR_SHARP_MODULE` and `NASYR_FFMPEG` may override the local tool paths. Normal `npm run build` uses the retained assets and does not run the media pipeline. If raster files are regenerated, re-embed their recorded origins with Impeccable before publishing.

## Earlier homepage and Studio refinement — 2026-10-10

The featured homepage projects are CDRC, Zoox, Boddle and Philips, in that order. The capability carousel is removed; the existing ticker remains, and the hero discovery link opens the featured work. Client attribution labels are removed from project cards throughout Home, Portfolio, Case Studies and related-service collections. Case-study narratives retain the delivered scope; original concepts remain identified.

The seven-stage services sequence pins a compact image gallery together with its active service description, all sub-service links and three project/package actions. Small screens use manual service tabs and ordinary page scrolling, with 44px touch links. GSAP provides the detail transition; existing Lenis smoothing and motion controls remain.

The Studio material/Mixkit film section is removed. This earlier release added a dimensional circuit frame, subsequently replaced with the actual extruded source logo in the current refinement described above. Numeric USD packages, case-study playback and website walkthroughs remain available.

The floating footer N now links directly to Contact on every route, with the accessible label “Contact NasyrTech” and visible “Let’s connect.” copy. Its spring interaction remains; random project navigation is removed.
