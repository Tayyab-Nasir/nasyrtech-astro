# Matchday Pass

Matchday Pass is an independent concept by NasyrTech, with no affiliation to FC Barcelona or Real Madrid. The FC Barcelona v Real Madrid fixture, Camp Nou-inspired stadium layout, inventory and prices are simulated. All orders end in a local demonstration pass. The ticket flow sends no form, accepts no payment and stores no personal information.

## Build and preview

Use Node 24 and npm in the NasyrTech Astro checkout. The root lockfile contains the dependencies needed by both the host and the standalone demo.

```powershell
npm ci
npm run build
npm run preview
```

Open [the tunnel walkthrough](http://127.0.0.1:4871/labs/matchday-pass/) or [go straight to the seating map](http://127.0.0.1:4871/labs/matchday-pass/#ground). The Astro preview binds to loopback, uses a disposable local database and disables external providers. The demo itself is marked noindex.

![Six frames from the private preview, from the west tunnel to the seat rows behind North B12](matchday-pass-journey.webp)

| Review item | Local route |
| --- | --- |
| Portfolio card | [/portfolio/#matchday-pass](http://127.0.0.1:4871/portfolio/#matchday-pass) |
| Case studies directory | [/case-studies/](http://127.0.0.1:4871/case-studies/) |
| Designing a Mobile-First Football Ticketing Experience | [/case-studies/matchday-pass/](http://127.0.0.1:4871/case-studies/matchday-pass/) |
| Resources directory | [/resources/](http://127.0.0.1:4871/resources/) |
| Football Ticketing Website Design: A Matchday Checklist for Clubs | [/resources/football-ticketing-website-design/](http://127.0.0.1:4871/resources/football-ticketing-website-design/) |
| Related club guide | [/resources/sports-club-website-redesign/](http://127.0.0.1:4871/resources/sports-club-website-redesign/) |

## Stadium and booking

The opening view is inside the west tunnel. Scroll or swipe forward to pass the tunnel walls, come out at halfway, sweep across the turf and rise over the centre spot. Scrolling back retraces the shot. At the overhead view the stadium accepts block and seat selections. The keyboard-accessible **Skip to content** link reaches the map directly. When the system requests reduced motion, the camera follows the user's scroll directly without the eased movement or animated seat transitions. The `?motion=still` URL uses still views, and `?motion=full` explicitly enables the eased camera transitions.

The 8.4-second camera shot uses 504 model-rendered frames at 60 frames per second. Landscape and portrait each use a native camera composition. FFmpeg encodes a keyframe every five frames for faster seeking. A single-shot adaptation of Scroll World’s scrub engine loads the selected film into a seekable blob, coalesces seeks and eases the film and HUD together. Pointer gestures can unlock the mobile decoder. Both films and the interactive model share the flight path and final camera pose. [Scroll World source at the installed revision](https://github.com/oso95/scroll-world/tree/71cc36d3bb150248ae36a2c552f9cbf88802a79c) · [MIT license](../labs/matchday-pass/public/licenses/scroll-world.txt)

The header and footer use the circuit symbol and lettering from the [NasyrTech master artwork](../public/images/nasyrtech-logo.png), cropped to the same bounds as the main site lockup. The browser tab uses that same circuit symbol.

One client-side Three.js model provides the bowl, goals, roof, tunnel and seating. The Camp Nou-inspired revision has three tiers, two hospitality rings and 67,472 individually placed modeled seats; 21 places in three blocks are available in the demo. The 105 × 68 metre pitch is centered on the origin. The west tunnel opens at halfway toward the east side. North N12 looks down the pitch from behind the north goal. East E08 and West W04 look across the pitch from opposite sides. All three ticket blocks share row and seat codes with the text list. The remaining seats establish the building’s scale.

Hover a block to inspect its boundary and starting price. Select it to move into its rows. Select a chair, then drag or use arrow keys to look around from that seat. Use its booking button to open prices and recommendations. The simulated North B14 costs €22 with the front rail. North B12 costs €28 with a clear view. North P01 is €28 and the adjacent companion place P02 adds €0. The mock pass carries the gate and access note. The step-by-step links also work with scripting disabled.

The original model and dimensions live in `labs/matchday-pass/src/experience/`. The photographed material tiles and reflection light are self-hosted. Their sources and CC0 license are recorded in `labs/matchday-pass/public/licenses/materials.txt`. The overview, tunnel and seat fallback artwork is rendered from the same model. The editorial plates show the running app.

The interaction references are the [Halden Arena site](https://halden.ascentastudio.com/) and [the supplied walkthrough](https://www.loom.com/share/aede95c66bbf48ebbec7dc60cbbe07c0). The simulated venue draws architectural cues from the [future Spotify Camp Nou](https://espaibarca.fcbarcelona.com/en/spaces/future-spotify-camp-nou). The stadium, seat locations and sightlines are illustrative; they do not represent the actual venue or its inventory. The suggested Sketchfab stadium reports 6,182,237 faces and its official download endpoint requires authentication. The interactive model gives each ticketed chair an address and keeps the camera, sightline restriction and west entry route in one coordinate system. [Sketchfab stadium](https://sketchfab.com/3d-models/modern-stadium-21767e058e9e4df8a1c57352611756aa) · [CGTrader football stadium listings](https://www.cgtrader.com/free-3d-models/football-stadium)

One VOSU 3D World Pro generation was tested with the user's approval for 60 credits, before the Barcelona direction was specified. It produced an explorable generic stadium as a 70.95 MB SPZ Gaussian-splat scene, containing 4.32 million splats. It did not provide individually addressable chair meshes or the demo's mapped stadium layout, so it is retained as a visual study and is not used for the ticketing views. The original generation remains in the user's VOSU project.

## Reproduce the evidence

Run the host checks after `npm run build`. Keep the preview server running in a separate terminal for browser checks.

```powershell
npm run verify:seo
npm run verify:release
npm run test:astro
npm run test:assistant
npm run test:assistant:workerd
uv run --script design/matchday-pass/capture-editorial.py --channel chrome
```

Run the [browser QA commands](../qa/matchday-pass/README.md) for the stadium and booking journeys. The original full-suite results below were recorded against the earlier React host; the current Astro host has its own built-site checks. Refresh the site build after regenerating the editorial WebPs. The article treats “football ticketing website design” as a buyer-intent hypothesis. Its source links cover keyboard access, use of colour, changing availability and matchday accessibility.

To render the two camera films locally, put FFmpeg and FFprobe on PATH and run the following from the worktree. Use `--inspect-flight` in place of `--flight` to compare the encoded landmarks with the model without rendering the entire shot.

```powershell
uv run --with playwright --with pillow design/matchday-pass/render.py --flight
```

## Scroll smoothness checkpoint, 29 November 2026

The camera films were re-rendered from the same model at 60 fps, and seeking now starts in the camera's animation frame. In a controlled 70-wheel-input Chrome 158 run on the same computer, the desktop viewport presented 242 distinct frames, up from 198; phone viewport emulation presented 258, up from 201. The 90th-percentile gap between presented frames fell from 50.0 to 41.7 ms on desktop and from 49.9 to 41.6 ms in phone emulation. [Before](../qa/matchday-pass/smooth-scroll-before.json) · [After](../qa/matchday-pass/smooth-scroll-after.json). These are local measurements with wheel input, not a promise of a particular frame rate on a physical phone. The higher-frame-rate files are larger and can take longer to download.

The revised build passed [14 booking, scroll, media and accessibility checks](../qa/matchday-pass/smooth-scroll-demo-results.json) and [seven 3D stadium checks](../qa/matchday-pass/smooth-scroll-immersive-results.json), including touch emulation, reverse scrolling, reduced motion and the film-to-model transition.

## Astro integration checkpoint, 29 November 2026

The Astro build produced 180 host pages and 74 demo pages. The built-site and preview-preflight checks passed, as did SEO, release inspection, all 201 assistant unit tests and the synthetic-provider workerd integration. Chrome 158 passed [seven stadium checks](../qa/matchday-pass/astro-immersive-results.json) and [13 booking and media checks](../qa/matchday-pass/astro-demo-results.json). The latter included axe 4.14.0 scans on desktop and emulated-phone states with no reported violations; the report identifies incomplete rules that require human review. Phone tests use emulation, not a physical device. The demo documents carry noindex metadata. The local preview also sends a noindex HTTP header; the public hosting layer did not emit that header when checked.

## Barcelona variation review checkpoint, 29 November 2026

The combined build completed with 180 host pages and 74 standalone pages. Chrome 158 passed all 28 browser checks, including the scroll film, section and chair selection, 360° look, prices, keyboard and emulated-phone journeys, reduced motion, unavailable images and no-JavaScript booking. Axe 4.14.0 reported no violations across 26 tested states; its incomplete rules, including some contrast and ARIA checks, still need human review. The SEO and release-secret checks passed, as did the synthetic-provider workerd check. The existing assistant unit suite again passed 200 of 201 tests; its buyer-questions test expects eight groups while the unchanged data contains nine. The [browser results](../qa/matchday-pass/results.json), [scroll recording](../qa/matchday-pass/captures/scroll-preview.mp4), [screenshots](../qa/matchday-pass/captures/) and [editorial images](../public/images/matchday-pass/) show this variation. Mobile checks use emulation, not a physical device.

## Saved-version review checkpoint, 29 November 2026

The following results apply to saved checkpoint `1fbfee0`, before the FC Barcelona v Real Madrid variation. Re-run the checks for the current working tree; see the latest browser results for its evidence.

| Check | Observed result |
| --- | --- |
| Combined production build | 180 prerendered host pages and a 404 document, plus 74 standalone Astro pages |
| SEO and release checks | 10,856 internal links, canonical routes, three sitemap sets, structured data and release-secret checks passed |
| Stadium | 31,354 modeled seats, 21 bookable places in three blocks, and 21 distinct model-rendered seat posters |
| Browser and media checks | All 28 passed in Chrome 158 using Playwright 1.58.0 and FFmpeg. Both films decoded to 252 distinct frames. Wheel positions, reversing, a stationary hold, the film-to-map handoff, 21 chair cameras, touch booking, 320px reflow, keyboard, reduced motion and no-JavaScript booking were verified. |
| Automated accessibility | Axe found zero tested A/AA rule violations across 26 desktop and emulated-phone states. The browser report lists the checks that still require human judgment. |
| Local worker integration | Synthetic-provider workerd checks passed, including enquiry and notification recovery |
| Existing assistant unit suite | 200 of 201 passed. The buyer-questions assertion expects eight groups and v94 contains nine. The source data and test are identical to v94. |

The browser recording shows a wheel-driven trip out of the tunnel, a reversal and the handoff to a highlighted block. The results include decoded frame times, visible pixel comparisons and the chair camera measurements. Mobile coverage uses Chromium touch emulation. [Scroll recording](../qa/matchday-pass/captures/scroll-preview.mp4) · [Browser results](../qa/matchday-pass/results.json) · [Screenshots](../qa/matchday-pass/captures/) · [Editorial images](../public/images/matchday-pass/)

## Release and rollback

1. Verify the active Sites version and source commit before a release. The Astro build mounts the standalone output at `/labs/matchday-pass/` on the same origin.
2. Review the stadium at desktop and phone sizes, turn around in a seat, check the West tunnel exit, then repeat the booking with the seat list. Check the editorial pages, demo noindex, sitemaps and the project-enquiry link.
3. If rollback is needed, restore the last verified working Sites version and verify its Portfolio, Resources, enquiry route and sitemaps. Keep the standalone and editorial placements together when reverting.
