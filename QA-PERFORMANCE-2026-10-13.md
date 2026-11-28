# NasyrTech loading, motion and content QA

## Delivered

Removed the closing local-film sections and captions from WhatsApp Workflow and Email Outreach; interactive workflow stages remain. The homepage intro runs for five seconds plus its 0.34-second exit, once per session, with immediate Skip/Escape and the short motion-off fallback. A fresh mobile-context observation measured approximately 5.42 seconds from overlay insertion to removal.

The app hydrates existing readable HTML instead of replacing it. Home/Inner page code is split; deterministic initial state avoids hydration mismatch for motion, service panels, pricing and contact preselection. Text rolls use CSS transitions rather than per-letter JavaScript animation controllers. Shared pixel grids prepare on hover/focus. The ticker pauses offscreen and during the intro. The 3D environment resolution and maximum DPR are reduced, retaining the same geometry, demand rendering and fallback.

Same supplied ambient footage is served locally in adaptive H.264 variants with real first-frame posters. Hero video source is absent during the intro. Films pause offscreen/hidden-tab and with motion off; data saving retains the poster without a video request. The original logo stays archived; UI uses a smaller alpha-preserving WebP.

## Controlled lab comparison

Raw results: `qa/performance-2026-10-13/before.json` and `after.json`. Version 22's exact release archive was served on port 4174; the revised build on 4173. Each ran in a fresh Chromium context with a 390×844 touch viewport, DPR 2, disabled cache and 4× CPU slowdown. The session flag deliberately excluded the presentation intro. Data was collected once the hero's first frames played. Vite preview serves uncompressed local JavaScript; the baseline ambient movie still uses its original remote host. These are single lab samples, not field Core Web Vitals or a guarantee for every device/network.

| Measure | Before | After |
| --- | ---: | ---: |
| Largest observed main-thread task | 1,119ms | 340ms |
| Total observed long-task time | 3,097ms | 1,712ms |
| Transferred bytes by measurement point | 11,526,242 | 1,274,630 |
| Decoded JavaScript loaded | 849,092 bytes | 752,787 bytes |
| DOM nodes | 5,562 | 4,898 |
| Initially constructed pixel cells | 1,056 | 384 |
| Initial H1 DOM node retained | No | Yes |
| Horizontal overflow | No | No |
| Layout shift sample | 0 | 0.000052 |

Media sizes are deterministic: hero source 10,911,314 bytes becomes 550,626 mobile / 1,117,544 desktop; footer source 3,734,799 becomes 116,177 / 281,750. UI logo falls from 1,147,920 to 130,228 bytes. The movie content and original logo source are preserved.

## Regression checks

- Build/TypeScript/prerender passed, with 123 pages plus a 404 document. SEO verification passed 6,039 internal links, 85 specific services, 24 cases and unchanged 255 numeric USD packages.
- No application warnings/errors in the sampled hydration and navigation checks. Fresh contexts tested homepage, Studio, Services, Portfolio, WhatsApp/email cases, animation pricing and a package-preselected contact brief.
- Relevant route CSS, page-code preloads and the primary font preload ship in the initial document. The email case also retained its grid layout, one H1 and no overflow in a JavaScript-disabled mobile context.
- Both workflow pages have zero local-film sections and zero Play the film controls. Human review/simulated schedule stages work on mobile with no horizontal overflow.
- All seven homepage service states kept their actions within a 1280×720 viewport. AI's actions also fitted at 1280×900.
- Services WhatsApp search finds two offerings on mobile. Animation pricing preselects 2D animation and shows three plans/one H1. Complete/$999 preselection appears in Contact and exports a local sample brief without sending.
- Shared portfolio hover creates its 96-cell pixel effect on demand. Motion & video remains ten project cards. Studio renders its actual 3D logo and accepts keyboard rotation; motion-off removes the canvas and disables rotation.
- The intro loads no hero movie behind it; Skip/Escape close it. Data-saving simulation shows its poster with no MP4 request.

Raw screenshots include the dimensional loader and retained email workflow. Fresh production checks and the exact published commit are stored in the release handoff after deployment.
