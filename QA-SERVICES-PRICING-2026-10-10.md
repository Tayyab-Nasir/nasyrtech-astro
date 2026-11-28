# NasyrTech service catalog and pricing QA

## Scope and retained decisions

- Preserve Archivo, royal blue, editorial spacing, rolling headings, pixel reveals and existing project media.
- Present owner-confirmed client projects as NasyrTech work. Remove personal-work labels, publisher credits and outward video-platform watch links. Keep embedded client films on case-study pages after the owner's final clarification.
- Remove the Portfolio closing studio reel. Keep Motion & video as the same project-card collection used by other filters.
- Add a short first-homepage-visit intro, scroll-driven homepage services, dedicated offerings and custom-quote packages.
- Keep original generated concepts labeled as concepts. No invented rates, results or rankings.

## Production build and static verification

- TypeScript, Vite and prerender completed successfully on 10 October 2026.
- 123 indexable documents: seven main pages, seven service-family pages, 85 specific service pages and 24 cases.
- 81 existing listed offerings, including Flutter, point to dedicated service destinations. Four retained specialty choices also appear in pricing, making 85 selectable services.
- 5,911 internal links resolve to generated routes or page anchors.
- Unique page titles and canonical URLs, one H1 per document, JSON-LD, service questions, sitemap and a 404 document pass the repository verifier.
- Responsive media files exist. Six client film launch controls are present without preloaded iframes or external watch links.
- Whitespace verification passed. The existing main JavaScript bundle remains approximately 154 kB gzipped; Vite emits its advisory for the uncompressed chunk size.

## Browser verification

- Desktop: all seven pricing categories select the appropriate service and three packages. Expanded inclusions show 3/6/6 entries. A Complete Google Ads package opens the contact brief with the correct service, package and selected category.
- The local brief form reaches its download-ready state. No inquiry is sent; package details are included by the export implementation.
- Mobile at an actual 390px iframe viewport: no horizontal document overflow; the selected AI category and WhatsApp service stay visible in the horizontal tabs; packages stack vertically. Arrow-key selection was observed advancing WhatsApp automation to WhatsApp bots.
- Desktop homepage services progress through the seven-stage sticky sequence, and direct panel selection reaches the chosen stage. On mobile, native downward scrolling advances Branding → Websites → Marketing → Games → AI; upward scrolling returns to Games. The current compact tab scrolls into view.
- Pausing site motion removes the scroll sequence class and retains manual service navigation. Motion was restored after testing.
- First homepage visit shows the short intro. A repeat homepage load and inner-page navigation have no automatic intro.
- All six client films were activated and actual video playback observed: Cashopera, Petlea, Philips, Quality Homes, MediaOne and StraightSource. Playback time advanced with readyState 4. Philips decoded at 1920×1080. Player title/byline/portrait parameters are disabled, and no outward video-platform anchors occur on the case page.

## Evidence and deployment

Browser evidence is retained in the dated Obsidian release snapshot. Exact source commit, saved version, deployment and archive checksums are recorded there after publication. Static tests cover every route; browser checks cover representative service, package, media, navigation and responsive interactions.
