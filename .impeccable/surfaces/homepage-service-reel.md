# Homepage service reel and withdrawn film — 2026-10-03

MODE: Experience. Ordinary extension of the existing Cinematic Editorial world.

THESIS: Give each of NasyrTech's seven service families a clear place in the homepage reel.

OWN-WORLD: Inherit the current Archivo typography, royal blue, paper, navy, generous gutters, sharp media frames and circular controls. No identity change.

STORY: Visitors can select branding, websites, apps, marketing, animation, games or AI, read a concise summary, explore the service and open a relevant original concept study.

FIRST VIEWPORT: Keep the two-line One studio / Endless possibilities heading and wide copy/artwork composition. Seven tabs precede the frame. The frame shows the selected service, key deliverables, a service-page link and existing relevant responsive concept artwork. On phones the artwork stays above the copy, tabs scroll horizontally, and progress markers occupy their own row above timer and controls.

FORM: Extend the existing carousel rather than introducing a new component language. Use the seven confirmed service families and original concept artwork already in the collection.

FINISH: Build and route checks, desktop/mobile/intermediate interaction evidence, one mechanical detector pass, independent finish review and incumbent system comparison precede publication.

PURPOSE: The user requests removal of the AI workflow explainer shown in their portfolio screenshot, plus a homepage slider that represents most of their services. Remove that film from every shared collection and from public delivery assets. The owner subsequently clarified that the entire video collection must disappear from the Motion & video portfolio tab. That filter must directly show the same project-card grid as the other discipline filters. Existing video usage on service pages and the All work overview is outside this clarification.

DIRECTION: Seven selectable slides with useful service-specific copy, concept attribution and correct service/concept destinations. Preserve the three-second timer, sliding transition, drag, arrows, pause, accessible controls and reduced-motion behavior. The Motion & video portfolio filter shows three original-concept project cards directly after its controls, with the same layout and pixel interaction as the other discipline filters and no film players. No new hero, receiving backend, social URLs or invented client proof.

SIGNATURE: The incumbent side-to-side slide and image zoom continue, paired with the pixel hover on the concept artwork. Selected tabs remain visible in the mobile scroll rail without moving the page.

TARGETS: src/CapabilityReel.tsx; src/motion.css; src/ShowcaseExperience.tsx; src/showcase.css. Related verification and provenance: scripts/verify-seo.mjs; MEDIA-SOURCES.md; PRODUCT.md.

SEED: Existing NasyrTech Cinematic Editorial system; no new random seed or comp round.

UNRESOLVED: None for this scope. Existing email and social-profile URLs remain pending as previously confirmed.

## System comparison and verification — 2026-10-03

The finished extension follows the incumbent Cinematic Editorial system. `DESIGN.md` and `.impeccable/design.json` remain unchanged: the seven-service coverage, selected concept mappings and card-only Motion & video filter are surface decisions, not a new visual world or normative token change.

| Reused primitive | Reconciliation with the finished source |
| --- | --- |
| Palette and material | The reel retains Royal Blue, Paper, Ink, muted copy and the Night stage from `DESIGN.md` Colors and the capability-stage token. `src/motion.css` uses the incumbent royal/navy variables; `src/showcase.css` retains paper portfolio controls, sharp media and unboxed captions. The Blue Roles and Media Depth rules continue to apply. |
| Archivo hierarchy and rolling headings | `src/CapabilityReel.tsx` retains the two-line heading with shared `AnimatedWords`. Its local capability title remains the recorded 46–70px clamp, weight 500, line height 1.02 and tracking −.04em, stepping to 48px and 42px at the existing breakpoints. Supporting copy retains 17px/1.65; `PortfolioCard` keeps its existing rolling caption. This matches Typography, Character Rolls and the Heading Floor rule. |
| Editorial frame and responsive spacing | The existing section gutters and 1700px cap remain. The reel keeps the 1fr / 1.08fr split, 560px minimum height and the existing 900px adjustment; at 650px artwork precedes copy in the 730px stack with a 275px media area. The seven progress marks use a separate full-width row at 760px, a local control arrangement rather than a new spacing scale. |
| Responsive concept artwork and native links | The selected artwork reuses the existing catalog, responsive source set, descriptive alt text and concept label. Each image is a native case-study link; each copy panel has its relevant service-family link. The seven mappings in `src/CapabilityReel.tsx` match `checks.json`'s `reelChecks`. Existing attribution distinguishes original concepts from client proof. |
| Diagonal pixel invitation | Reel artwork and filtered portfolio cards reuse `PixelReveal`: the incumbent 96-cell, 12-by-8 field, decorative invitation and SVG arrow. Source inspection confirms the same native link owns activation. The shared hover/focus and motion-off treatment remains the Cards / Containers pattern and sidecar `study-pixels` behavior. |
| Selection, clock, drag and circular controls | `src/CapabilityReel.tsx` matches the sidecar's capability transition, artwork settling, underline spring, autoplay and drag entries: full-opacity .65s horizontal slides, 1.16-to-1 artwork zoom, three-second shared progress/countdown clock, 45px or 250px/s drag threshold, arrows and explicit pause. Offscreen position, hidden tabs, focused slide content and global motion-off suspend autoplay; manual selection resets it. The 48px controls retain the recorded reel-arrow shape and royal-blue hover. |
| Native mobile rails and motion choice | The seven direct-selection buttons retain pressed states. Their horizontally scrollable native rail reveals the selected item without scrolling the page; vertical touch scrolling remains available on the stage. Motion-off keeps manual selection usable and disables autoplay, consistent with the Motion Choice rule. |
| Shared portfolio cards and discipline filtering | `ExpandedPortfolio` now renders its film feature only for All work. Motion & video reaches the same `PortfolioCard` grid as Branding and the other discipline filters: sharp responsive media, circular view arrow, external caption and pixel invitation. `src/showcase.css` retains two columns with 70px/30px gaps, then one column with 45px gaps below 760px and the existing media ratios. It introduces no replacement player or new card language. |

Inspected saved visual evidence in `.impeccable/review/service-reel-2026-10-03/`: `desktop.png` (1432×1055) shows all seven tabs and the AI copy/artwork split; `intermediate.png` (892×991) shows the Marketing slide retaining that split and readable copy. `mobile.png` (367×978) shows the selected Animation tab in the scroll rail and artwork above copy; `mobile-controls.png` (367×978) shows the AI copy, native service action and seven-marker row above timer/pause/arrows. `portfolio.png` (1432×1055) shows the selected Motion & video filter and three project cards directly beneath its controls; `portfolio-mobile.png` (367×978) shows the same filter and single-column card sequence. These are the existing inspected captures, not a new screenshot run.

Recorded technical evidence in that directory's `checks.json` confirms all seven manual selections and their service/concept destinations, three-second autoplay, keyboard and next-button wrap, drag and motion-off behavior. Its current Motion filter check records three projects—PLAY/SHIFT, NasyrTech and MAKE IT MOVE—with zero film blocks and zero video players; the Branding comparison records the same `portfolio-exhibition-grid` class. Mobile checks show no page overflow and selected tabs within their rail. The recorded build and SEO/link checks passed for 35 routes and 1,295 internal links; provenance reports 121 rasters with none missing. Withdrawn public delivery files are recorded absent, and the animation-service check retains the original VORA product and NasyrTech studio films while excluding the rejected explainer. Source inspection agrees: service placements retain `AnimationPortfolio`, All work retains its studio feature, and the removed explainer has no shared player branch.

The independent finish review supplied for this pass returned **ship**, with all five required review sections and no material fixes. It assessed the seven-service reel and the card-only Motion & video result against the latest direction, including the owner's rejection screenshot. The documentation comparison supports that scoped ship verdict; the earlier commercial QA recommendations remain outside this extension.

Pre-existing documentation drift is reported without repair or canonization: `DESIGN.md` still names three capability directions, while the current surface has seven; the sidecar's shared-player note says sources load only while visible, while `MotionFilm` attaches them once reached within a 200px margin. The sidecar also retains a random-study dialog description despite `src/App.tsx` navigating to a study page, and owner-private wording superseded by `PRODUCT.md`'s public-access commitment. These historical statements do not supply new rules for this extension. No scoped documentation omission remains.
