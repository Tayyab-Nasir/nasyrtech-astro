# NasyrTech interactive identity and service discovery QA

Completed locally on 2026-10-10. Publication evidence and the final source commit are recorded in the accompanying Obsidian release handoff, avoiding a self-referencing commit in this document.

## Delivered changes

- The Studio full logo and homepage connection N are the actual supplied artwork, traced from its alpha contours and extruded with beveled royal-blue faces and darker sides. The rejected circuit frame is removed.
- The landing intro now reuses this actual 3D logo. Its GSAP reveal, orbital lines, pixel burst and staggered statement replace the old raster scan. Pointer and keyboard interaction, Skip, Escape and a two-control focus loop remain available. It plays once per homepage session, with a dedicated new intro key so visitors who saw the older loader can see this replacement once.
- GSAP entrance and click-to-spin, damped pointer tilt, drag rotation, arrow-key rotation and Home reset. The original supplied DOM artwork is the motion-off and WebGL-error fallback.
- The scene loads near the viewport, renders on demand, caps DPR at 1.5, fits the mobile camera, and releases resources outside view or in a hidden tab.
- The homepage gallery measures active copy, deliverable groups and actions before filling the remaining viewport with artwork. Direct selection uses the same Lenis controller as smooth scrolling.
- The unpinned Services gallery is 600–760px on desktop. Seven image-led, asymmetric bento panels replace the basic offering index, preserving all 85 service links, category filters and search.
- The Find your next direction section is removed. The existing homepage projects, pricing, playback and footer Contact destination are retained.

## Build and route checks

`npm run build` passed TypeScript, Vite production bundling and prerendering: 123 pages plus a 404 document. `npm run verify:seo` passed 6,039 internal links, canonical/H1 coverage, sitemap, structured data, responsive media, 85 specific service routes, 24 case studies and 255 numeric USD packages. The new check verifies seven service bento families, 85 offering anchors and removal of the obsolete section.

Vite reports its existing advisory for large chunks: the lazy Three.js/R3F scene is approximately 243KB gzip, and the main script approximately 166KB gzip. The 3D scene is not an eager homepage dependency. This is a production build check, not a claim that live Core Web Vitals were measured.

## Rendered browser checks

| View | Observed result |
| --- | --- |
| Homepage 1280×720 | All seven stages kept their description, sub-services and all three actions in view. Sticky top 16px; action bottom approximately 692px. Artwork grew to 361–391px, compared with the earlier approximately 244px image. |
| Homepage 1024×650 | The app-services stage held at sticky top 16px, with actions ending at approximately 622px. The measured sticky composition fit the short viewport. Direct selection was retested with the shared Lenis controller. |
| Homepage 1920×1080 | AI artwork reached the 720px cap; actions ended at approximately 1021px, with no horizontal overflow. |
| Services 1440×900 | Unpinned gallery measured 600px. Seven bento families and 85 offering links were present; the obsolete section was absent and there was no horizontal overflow. |
| Services 375×812 | WhatsApp search showed two relevant offerings with 52px targets in the AI panel. Animation filtering showed 14 offerings. A 2D animation link navigated to its dedicated service page. No horizontal overflow; mobile used natural scrolling. |
| Studio 375×812 | The 323px-wide full-logo scene rendered inside its 200px control with the complete wordmark visible. |
| Studio desktop | Actual extruded logo rendered successfully; pointer drag and arrow keys visibly changed orientation. Click-to-spin was visible. |
| Homepage connection mark | The actual extruded N rendered and spun on activation. |
| Landing intro desktop | The new scene mounted a canvas, reached its ready state and displayed the actual 3D wordmark. Tab moved focus from the interactive mark to Enter the studio. |
| Landing intro 375px | The 330px logo control fitted the viewport, rendered WebGL and accepted arrow-key input. Escape closed the overlay and restored focus to Replay intro. |
| Fresh homepage tab | The 3D loader appeared automatically with a ready canvas. Enter the studio closed it; a subsequent reload did not repeat it. No warning or error was captured in this fresh-tab check. |
| Motion disabled | No logo canvas was mounted, the rotation button was disabled, and the exact supplied DOM mark remained fully visible. |

The motion preference was exercised through the public control. Browser DOM inspection, screenshots and actual navigation supplemented the build checks; no test form submission or external message was sent. Desktop service panels animate while moving, so scripted interactions were checked individually after settling rather than rapidly clicking targets during a spring transition. Intro timers are configured for entry 1.7 seconds after readiness or a 2.6-second hard deadline, plus a 0.34-second exit; this is not a claim that wall-clock timing under throttled/background tabs was benchmarked.

## Evidence

Screenshots are retained in `qa/interactive-services/`: desktop bento, mobile filters, short and large homepage service galleries, Studio desktop/mobile/logo drag, homepage N spin, motion-off fallback, and desktop/mobile/first-visit 3D intros. The desktop bento capture also demonstrates visible keyboard focus. These are raw browser captures, not generated design mockups.

Contact still exports a project brief locally because a receiving email is not configured. Social profile URLs remain pending, as requested previously; the UI does not invent destinations.
