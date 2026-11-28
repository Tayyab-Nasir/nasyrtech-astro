# Homepage and Studio QA — 10 October 2026

This refinement keeps the existing royal-blue/Archivo visual system, pixel interactions, motion toggle and numeric package pricing.

## Changes checked

- Active service descriptions, sub-services and actions now sit inside the sticky service frame. A compact image leaves room for all seven service families; shorter/narrower views use manual tabs and natural page scrolling.
- The One studio / Endless possibilities capability carousel is removed. Hero discovery opens the featured work; the existing ticker remains.
- Homepage work is exactly CDRC, Zoox, Boddle and Philips, in that order, with working case-study destinations and actual project imagery.
- Client project / NasyrTech and Client animation / NasyrTech labels are removed from all project cards, including homepage overlays, the portfolio, case-study index and related-service collections. Original concept disclosures remain.
- The Studio Movement is a material / Mixkit video section is removed. Existing branding images and the decorative footer remain.
- The Studio signature has a lazy React Three Fiber / Three.js circuit frame with pointer damping, demand rendering and DPR capped at 1.25. The original DOM logo remains when motion is paused or WebGL is unavailable.
- The floating footer N is a Contact link on every route, with “Let’s connect.” copy. It no longer chooses a random project.

## Automated validation

`npm run build`: TypeScript, Vite production build and prerender passed. Generated 123 pages plus a 404 document.

`npm run verify:seo`: passed. Checked 123 unique titles/canonicals and readable documents, 6,032 internal links, 85 specific service pages, 81 linked offerings, 255 numeric USD packages, 24 case studies, the sitemap, structured data and retained media. Checks also cover four featured projects in order, removed sections/thumbnail labels, the sticky detail hierarchy and a Contact-linked footer cube on every document.

The optional lazy 3D chunk is 881.95 kB minified / 237.89 kB gzip. It loads only when the Studio signature approaches view with motion enabled. Vite still reports its large-chunk advisory; there are no build failures. No image/video assets were regenerated in this refinement.

## Browser validation

Local production preview at `http://127.0.0.1:4173/`:

- 1280 × 720: all seven scroll-selected service families showed their complete link/action rows in the viewport. Direct selection of Digital marketing also kept all links visible.
- 1024 × 650: the longest Digital marketing group remained visible, including all 16 links/actions, with no horizontal overflow.
- 375 × 812: all seven tabs selected the correct service. Link counts were 13, 15, 14, 16, 15, 14 and 15 respectively; service links use 44px touch targets. No sticky trap or document overflow.
- 768 × 1024: manual tabs and normal scrolling; AI chatbots clicked through to its dedicated service page without another logo intro. Portfolio Motion & video stays an image-card grid without inline collection videos or a closing reel.
- 1440 × 900: the four homepage cards were CDRC, Zoox, Boddle and Philips, with loaded media and pixel-reveal elements. Keyboard focus visibly activates the CDRC pixel effect. All rendered cards were free of the removed attribution labels.
- Studio: material section absent; the 290 × 140 brand signature loaded its canvas in view. Pause motion removed the canvas while preserving the original logo, and Enable motion restored normal behavior.
- Floating N: clicked from Studio and reached `/contact/`; it exposes a normal `/contact/` anchor instead of JavaScript random navigation.

Publication status and final public checks are recorded in the release handoff and Obsidian snapshot after deployment. Runtime screenshots are retained separately from project source.
