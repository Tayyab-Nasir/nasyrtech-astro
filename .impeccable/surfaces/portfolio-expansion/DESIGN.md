# Portfolio expansion — design and decision log

## Understanding lock

The owner confirmed this scope on 2026-10-10: rework Cybertruck and CDRC with uncropped previews, complete homepage captures and homepage walkthroughs; add FastestVPN, Zoox, Boddle and Cobra Kai to portfolio and case studies with real source media; author original WhatsApp workflow and email outreach automation concepts; feature the owner's Liquid Animations Vimeo work; preserve the existing NasyrTech theme and motion system; verify, publish and save GitHub, Obsidian and memory backups.

The owner separately confirmed personal authorship of all four added projects and the supplied animation work. Specific production roles not supplied should not be invented. Do not claim measured commercial results or ownership of third-party brands. The AI projects are clearly identified as original concept demonstrations.

## Assumptions

- Existing static hosting remains the delivery platform and must accommodate campaign traffic through cached assets.
- Media loads on demand. Video has posters, controls and reduced-motion support; no unsolicited audio.
- Website screenshots retain their full width and native aspect ratio. No artificial upscaling is described as native 4K.
- Complete homepage captures require scrolling through lazy and animated sections before capture. Any source capture limitation is disclosed rather than hidden.
- The automation demonstrations use synthetic data and never send WhatsApp or email messages.
- Sources, capture records and media provenance remain editable and reproducible in the repository.
- The ChatCut connector is currently unavailable; plugin discovery returned no matching plugin and no callable ChatCut tools exist. Remotion and Hyperframes remain available.

## Proposed design

Accepted: retain the existing portfolio grid and case-study routes. Use a shared website-preview treatment with an understated browser frame, full-width uncropped screenshot, existing pixel hover overlay and motion on the frame rather than on the screenshot. Case studies contain a clear delivered-scope narrative, an actual homepage walkthrough with controls, a complete homepage image that can be enlarged, and relevant product or game images. FastestVPN and Zoox appear under Apps, Websites and UI/UX; Boddle and Cobra Kai under Games and Apps. Original AI projects present specific workflow stages with synthetic examples and clear concept labels. Animation cards use real Vimeo thumbnails and load the player only on request, with a source link fallback.

The owner accepted this design and additionally required live website embeds. Provide a clearly labeled live view that mounts its iframe only after the visitor requests it. Keep an external live-site link and a visible framing-restriction explanation; an iframe load event is not proof that a third-party site rendered successfully. Local captured visuals and videos must remain usable independently of the embed. Never weaken source-site security headers to force framing. Use no credentials, visitor identity or real automation data in embeds.

Alternative: separate full-screen showcase routes for each media collection. This allows more immersive layouts but adds another navigation layer and more maintenance.

Alternative: live website embeds with locally captured fallbacks. They preserve interactivity but depend on third-party framing permissions, changing site content and loading performance.

## Risk and validation

Moderate risk: source media availability, long-page capture reliability, category/index coupling and large video delivery. Run sequential design review before implementation. Validate uncropped framing at desktop and mobile sizes; every project route, category, media load and playback; reduced motion; semantic metadata and internal links; source and archive consistency; native deployment success and backup checksums.

## Decision log

1. Preserve the existing theme and routes. User explicitly requests consistency; no visual redesign is proposed.
2. Treat the added supplied work as completed, owner-confirmed work. Authorship was explicitly confirmed.
3. Treat the two newly authored AI projects as concepts. They cannot imply deployed client automation.
4. Use captured local visuals plus on-demand live embeds. The owner accepted the recommended design with this addition. Local media avoids dependency on third-party availability; embeds preserve access to the actual interactive work where source policies allow framing.
5. Apply one shared uncropped preview instead of per-project CSS patches. Source inspection shows cropping in portfolio cards and parallax gallery wrappers.
6. Native Sites publication keeps the current public audience. Save exact pushed source and an archive built from that state.

## Current disposition

Final review disposition: APPROVED. Skeptic, Constraint Guardian, User Advocate and Integrator/Arbiter were invoked sequentially; all objections were accepted and resolved as recorded acceptance criteria. Proceed to implementation planning and implementation.

The owner subsequently clarified that a video captured while scrolling the websites from top to bottom should replace the static image as the main project-page presentation. Apply this as the primary website case-study media, preserving the complete homepage image as a secondary view and the accepted on-demand live embed.

## Skeptic review and resolutions

All seven objections are accepted and become implementation checks within the locked scope:

1. Parallel index coupling: keep retained indices stable, append new entries, and make new media/category/narrative metadata belong to each project. Verify every project's slug, image, categories, service links and next-case link together.
2. Multiple cropping paths: use the same uncropped treatment for website cards, homepage studies, case index, covers, gallery and next-case previews. Animate the outer frame, not an enlarged screenshot. Inspect every path on desktop and mobile.
3. Misidentified films: create genuine opening-to-footer homepage walkthroughs from actual captured website views; retain any existing vehicle or architecture clip only as separately identified source footage.
4. Long-page capture reliability: retain viewport captures and positions, compare all page chapters, check complete-image enlargement, and disclose scroll-sequence composites when a single native full-page capture cannot accurately represent pinned scenes. Never call a partial capture complete.
5. Production roles: use owner-confirmed personal project contribution, describe the visible product/game experience, and preserve published brand/studio context. Do not invent sole development, commission, measured results or brand ownership. Actual app/game visuals are required alongside website captures.
6. Embed restrictions: always show source links and the restriction explanation; no iframe-success claim based on load. Test locally usable media independently and inspect actual source framing behavior.
7. Controlled media: walkthrough and Vimeo playback mounts on a visitor's request. Reduced motion stops ambient motion but never disables explicit user playback. Posters and fallback source links remain available.

## Constraint review and resolutions

All four objections are accepted:

1. Delivery budget: measure the current portfolio baseline and retain its result. New initially visible image bytes may add at most 1 MiB; full homepage originals never load before enlargement. Each new walkthrough must be at most 8 MiB and each published file below 20 MiB; cap the added delivery assets at 60 MiB. Record image dimensions, initial transfer, video sizes and total release size. Verify live cache headers and byte-range seeking. Planning assumption: 10,000 monthly portfolio visits, 10% starting one 6 MiB film, about 6 GiB of additional film transfer. This is a planning scenario, not a traffic or platform-capacity claim.
2. Third-party boundary: thumbnails and posters are local. No new provider request occurs before activation. Embed URLs come only from the project catalog and use no host-side identifiers or credentials; referrer policy is no-referrer. Explain that activation loads the external site's content and its privacy policy applies; do not promise anonymity or prevention of provider cookies.
3. Resource cleanup: a project media panel has one active view. Switching or closing removes its iframe/video; route navigation unmounts the panel. Local video pauses when hidden or offscreen. Explicit playback remains available with reduced motion. Test repeated switching and navigation, including mobile.
4. Reproducibility: retained native source captures, positions, source URLs and transformation settings are authoritative. Record Sharp, FFmpeg, Remotion and Hyperframes versions and document environment overrides. Website builds use checked-in delivery assets and never require machine caches or a still-live remote source. Media regeneration requires documented tool inputs, not unexplained local defaults.

Native full-page captures are rejected when they distort pinned content. Full-width, overlapping viewport captures will be inspected and joined into a disclosed scroll-sequence composite for the complete homepage image. Captures with unresolved entering-text opacity must be retaken before adoption.

## User advocate resolution

The accessibility objection is accepted. Media view buttons, playback, enlargement and close controls require accessible names, visible focus and keyboard operation. Switching retains focus on the selected control and removes the prior active media. Prefer the native image-opening behavior for full-resolution captures; if a modal is used, it must use dialog semantics, Escape handling, focus containment and focus return. Captures, walkthrough and external source links remain keyboard reachable even when an embed is restricted.
