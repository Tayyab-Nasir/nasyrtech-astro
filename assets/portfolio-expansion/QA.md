# Portfolio expansion — final local verification

Verified 10 October 2026. The accepted design remains in `.impeccable/surfaces/portfolio-expansion/DESIGN.md`. Production publication and repository receipts belong in the dated Obsidian handoff, rather than embedding changing deployment identifiers in source.

## Build and crawlable content

- Production build passes TypeScript, Vite and pre-rendering: 49 complete documents plus the 404 page.
- SEO verifier passes: 24 case studies, 12 service specialties, 7 service families, 80 crawlable offerings, 9 homepage FAQs, 1,742 valid internal links, unique H1/title/canonical, valid JSON-LD, sitemap and asset destinations.
- No new provider iframe or active video source exists in initial HTML. Source thumbnails/posters are local.
- Production dependency audit reports zero vulnerabilities.
- Git whitespace check passes. Delivery assets total 89 added files and 19,190,062 bytes (18.30 MiB), below the 60 MiB expansion budget. The largest addition is 2,416,940 bytes; each walkthrough is below 8 MiB. The largest existing published file is 19,903,967 bytes, below 20 MiB.

## Browser behavior

- Actual 1280 × 720 desktop viewport and an actual 390px mobile iframe viewport were inspected. Mobile content is 382px when the scrollbar is present; no horizontal overflow on portfolio, Cybertruck or outreach pages.
- Portfolio filters show the accepted associations: completed website/app projects, Games (Boddle/Cobra Kai/PLAY), AI (RELAY/WhatsApp/email), and 10 Motion & video cards. The Motion & video collection has no inline players; a dormant footer video element belongs to the existing global footer.
- The shared 12 × 8 pixel effect appears on cards and keyboard focus. Actual focus produced visible pixels on the Cybertruck card; the same component is reused by inner case, service and related-project links.
- Mobile menu opens/closes, including Escape, and links remain readable. Landing-page logo intro appears on fresh navigation.
- Cybertruck walkthrough plays at 1280 × 720; the full-homepage view removes the active video. Complete images open natively. Cybertruck and CDRC live embeds were observed rendering actual source content. Other provider frames retain the original-site and local-capture fallback; no framing/security policy is bypassed.
- Cashopera and Quality Homes Vimeo players were observed playing the original films, with native controls and source credits. Closing removes the iframe.
- WhatsApp workflow supports selecting stages, keyboard Next and Replay. Native 3840 × 2160 playback works with ambient motion off; changing quality removes the prior video.
- The approved outreach MP4 plays at 1920 × 1080 for 15 seconds on desktop and mobile. Scrolling offscreen pauses it; Close removes it. The interactive workflow remains independent of playback.
- Existing studio-film manual Play works while ambient motion is disabled. Source artwork keeps `object-fit: contain` and no scaling/parallax crop.

## Video verification

All seven new local MP4 delivery files decoded without errors. Codec, native output dimensions, frame rates, durations and byte sizes are retained in `media-verification.json`.

Approved outreach revision 2 passes Hyperframes lint/runtime/layout/motion with no findings and 90/90 WCAG AA text checks. Five composition snapshots were reviewed. The export is 450 frames at 30fps, H.264, deliberately silent. Actual encoded opening, UI, transition and closing frames were visually inspected in `outreach-render-review.jpg`. Render used screenshot capture with the hardware GPU on Windows; the working system Chrome replaced the unavailable bundled headless binary.

## Evidence and boundaries

Selected browser evidence is retained in `qa/`; render evidence and source capture contact sheets are separate. Screenshots record viewport state, so the entire video composition can extend beyond a screenshot when the page is scrolled. The encoded review sheet verifies every frame edge.

Website walkthroughs are genuine incremental source captures replayed from an 8fps sample timeline in 24fps files, with visible disclosure. They are not native 4K continuous screen recordings. Source application screenshots retain their native resolution. The generated outreach artwork is native 1672 × 941; the HD composition preserves crisp vector type and icons without claiming a native 4K background.

Live third-party websites and Vimeo remain subject to their providers' availability and framing policies. Authorship is owner-confirmed; no sole team role or business-result metrics are invented. Contact email and social profile URLs remain unset, as requested earlier; inquiry briefs still export locally.
