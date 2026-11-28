# QA motion portfolio extension — 2026-10-03

MODE: Experience. Ordinary addition inside the established Cinematic Editorial world.

## Direction contract

THESIS: Let original films prove the advertised animation craft, led by a useful AI workflow story.

OWN-WORLD: Archivo on royal blue, paper and navy; supplied lettering, large uncropped films, ruled control strips and editorial captions.

STORY: Visitors watch a clear synthetic workflow and distinguish original motion samples from live product or client claims. They can then explore the relevant concept or service.

FIRST VIEWPORT: The existing selected-work heading leads into one wide 16:9 explainer. At 760px or less, it uses an authored 9:16 portrait edit with larger supporting type and a vertical diagram. Pause and quality controls remain beneath it. Two smaller films form a second row, then stack on phones.

FORM: A local extension of the incumbent media composition; no new world, comp round, random seed or system primitives. Frame-driven typography and workflow geometry provide the authored motion moment.

FINISH: Unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, the incumbent DESIGN.md comparison and every reused primitive reconciled.

PURPOSE: Make original video work visible in the animation portfolio while producing an evidence-based website audit. The user confirmed a broad US, UK, Australia and GCC audience and previously authorized original concepts. Do not present downloaded reference client videos as NasyrTech work.

DIRECTION: Keep Archivo, royal blue #2447ff, paper, navy, rolling headings, shared video controls, HD default and deliberate 4K selection. A wide AI workflow explainer leads, followed by two smaller original films. Captions explain the actual technique and concept status. Mobile stacks all films and selects the portrait explainer edit. Caption glyph windows use explicit paint clipping to contain the existing rolling letters. No redesign of homepage or receiving-form changes belongs to this pass.

SIGNATURE: Original native-4K Remotion typography and vector flow diagram shows request, assistant, human approval and CRM update. Frame-driven vertical wipes connect the four timed scenes. Existing VORA Hyperframes composition and studio Remotion reel supply a second row. All clips remain silent with visible text.

FIRST VIEW: In the selected-work section, the large 16:9 explainer sits above an editorial caption and native film link. Controls flow beneath the frame. Two 16:9 films follow with typography matching adjacent captions; no invented proof metrics, badges or client claims.

TARGETS: src/ShowcaseExperience.tsx; src/showcase.css; src/MotionExperience.tsx; motion/remotion/ai-explainer.tsx. Related evidence: MEDIA-SOURCES.md, docs/QA-2026-10-03.md and docs/keyword-page-map-2026-10-03.csv.

CAPTION REFINEMENT: Only the three collection titles opt into AnimatedWords.singleVisibleRow. Each outgoing character hides at the start of its stagger while the incoming row rolls into the clipped window. This prevents residual outgoing glyph fragments above the incoming caption. The default rolling behavior elsewhere is preserved.

DFII: Impact 4, fit 5, feasibility 5, performance 4, consistency risk 3: 15, excellent. The small MP4 exports and reused player keep browser rendering work bounded.

VERIFICATION: Build, media presence, SEO/link checks, desktop/mobile/intermediate rendered views, motion pause and quality switching, truthful source disclosure, independent finish review and system comparison before publication.

## System comparison and verification — 2026-10-03

Documentation complete for this ordinary extension. The finished collection follows the incumbent Cinematic Editorial world; `DESIGN.md` and `.impeccable/design.json` remain unchanged. Collection composition, portrait typography and the caption correction stay surface decisions rather than new normative tokens.

| Reused primitive | Source reconciliation |
| --- | --- |
| Royal blue, Paper, Ink, muted copy and Night | `DESIGN.md:5–16` matches `src/styles.css:2–12`, `src/motion.css:3–5` and the film palette at `motion/remotion/ai-explainer.tsx:4`. |
| Archivo and heading hierarchy | The incumbent section role at `src/styles.css:357–361` is retained. Collection captions use local 24–40px / 24–32px clamps, weight 500, tracking −.03em; supporting copy is 16px/1.65 (`src/showcase.css:27–33`), consistent with `DESIGN.md:320–323` and its heading floor at line 331. |
| Supplied lettering | The film uses the original PNG and SourceAlpha treatment, with the incumbent lettering viewport (`src/BrandLogo.tsx:20`; `motion/remotion/ai-explainer.tsx:8–12`), preserving the Source Artwork Rule (`DESIGN.md:388`). |
| Sharp film frame and circular controls | The existing player CSS remains 16:9 with contained media, a solid Night strip and 44px controls (`src/showcase.css:16–21`; `DESIGN.md:474`). Only the explainer selects an authored 9:16 edit at ≤760px (`src/ShowcaseExperience.tsx:30–36`; `src/showcase.css:34`). |
| Shared playback and quality choice | HD default, explicit pressed-state 4K selection, 20% visibility playback, active-document/global-motion/manual-pause gating and poster/error fallback remain shared (`src/ShowcaseExperience.tsx:27–48`; `src/MotionExperience.tsx:25–40`; `DESIGN.md:464,474`). |
| Accessible rolling letters | The same 1.13em windows, duplicated rows, .65s center stagger and single accessible string are reused (`src/interactive-sections.css:2–5`; `src/MotionExperience.tsx:84–111`). Only the three collection captions opt into an instantaneous outgoing-row hide and local paint clipping (`src/ShowcaseExperience.tsx:54–57`; `src/showcase.css:27–28`); the default roll remains unchanged. |
| Editorial spacing and native links | Existing section gutters/1700px cap and underlined links are retained (`src/styles.css:140–159,345–349,1170–1171,1416–1417`). The local pair uses a 30px gap and stacks below 760px (`src/showcase.css:31–34`), matching the incumbent collection rhythm (`DESIGN.md:355`). |
| Truthful concept attribution | Collection copy explicitly identifies original creative samples and excludes client/live-system claims (`src/ShowcaseExperience.tsx:59`; `PRODUCT.md:73`; `MEDIA-SOURCES.md:24,28`). |

Verification evidence: `motion-lead-1280.jpeg` and `motion-pair-1280.jpeg` show uncropped desktop films, controls below their frames and editorial captions. `portfolio-caption-roll-1440.jpeg` and `portfolio-caption-settled-1440.jpeg` show contained rolling/settled captions. `motion-mobile-workflow-375.jpeg` shows all four vertical workflow steps, readable supporting text and both controls. These screenshots are in `.impeccable/review/qa-2026-10-03/` and were inspected for this comparison.

Recorded technical evidence in that directory's `checks.json` covers the passing build/SEO checks (35 routes, 1,301 internal links), HD/4K decoding, pause/global-motion behavior, mobile overflow and 123 rasters with no missing provenance. Composition registration independently confirms 540 frames at 30fps, landscape 3840×2160 and portrait 2160×3840 (`motion/remotion/ai-explainer.tsx:86`); delivered file sizes match the recorded checks. The independent **ship** verdict covers the caption containment and mobile legibility fixes only (`docs/QA-2026-10-03.md:165`).

Pre-existing drift reported, not repaired or canonized: the sidecar says film sources load only while visible (`.impeccable/design.json:640`), while the incumbent source attaches them once within a 200px margin (`src/ShowcaseExperience.tsx:28`); it still describes a random-study dialog (line 595) and owner-private access (line 801), superseded by page navigation (`src/App.tsx:85`) and the public-access commitment (`PRODUCT.md:68`). No scoped documentation omission remains; broader audit recommendations and missing motion formats remain in `docs/QA-2026-10-03.md:145`, outside this two-fix verdict.

## Superseding owner direction — 2026-10-03

The owner rejected the lead AI workflow explainer in the published Motion & video filter and requested its removal. Its lead figure, public delivery assets and portrait-player branch are withdrawn; the two existing original films remain with their rolling captions, shared controls and concept attribution. The preceding build/review record is historical. Current scope and evidence are recorded in homepage-service-reel.md.

## Latest portfolio clarification — 2026-10-03

The owner subsequently clarified that Motion & video must use only the same filtered project-card grid as the other discipline tabs. Its current result is three cards—PLAY/SHIFT, NasyrTech and MAKE IT MOVE—with no film block or video player. This supersedes the retained-films portfolio description immediately above. The original VORA and studio films remain in their established animation-service placements, and All work retains its studio overview feature. The rejected AI workflow explainer remains removed from the shared collection and public delivery assets. Current screenshots, checks, incumbent-system comparison and scoped **ship** verdict are recorded in [homepage-service-reel.md](homepage-service-reel.md#system-comparison-and-verification--2026-10-03); all preceding explainer composition and review evidence is historical.
