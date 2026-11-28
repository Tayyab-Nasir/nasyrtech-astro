# Portfolio expansion media — 10 October 2026

## Scope and attribution

The owner confirmed personal work on FastestVPN, Zoox, Boddle, Cobra Kai and the Liquid Animations films. The portfolio retains original source brands and publishing credits. Scope beyond that confirmation, commercial results and exclusive brand ownership are not inferred. Cybertruck remains an independent vehicle showcase; CDRC is a completed branding, website and SEO project.

WhatsApp workflow and email outreach are original concept studies. Their messages, draft, contact and CRM examples are synthetic. No communication or external connection runs.

## Retained originals and source records

- `assets/portfolio-expansion/manifest.json`: source URLs, native dimensions, responsive delivery widths and capture statistics.
- `assets/portfolio-expansion/vimeo-metadata.json`: public titles, durations, author and poster URLs used for six films.
- `assets/project-captures/<project>/capture.json`: actual browser positions and incremental capture frames.
- `assets/project-captures/<project>/frames/`: editable original viewport frames.
- `assets/generated-concepts/`: original image-generation outputs and briefs.
- `assets/Archivo-OFL.txt`: retained font license.

Website sequences were captured through the browser while scrolling from the opening to the footer. They are sampled views, encoded at 24fps from an 8fps playback timeline. This is disclosed beside each player. The full-homepage image is a composite of overlapping views, with pinned scenes reflecting the captured positions. It is not a misleading single native browser screenshot.

| Website | Frames | Delivery | Duration | Size |
|---|---:|---|---:|---:|
| Cybertruck | 186 | 1280 × 720 | 23.25s | 2,416,940 bytes |
| CDRC | 140 | 1280 × 720 | 17.50s | 1,771,314 bytes |
| FastestVPN | 142 | 1280 × 720 | 17.75s | 2,254,433 bytes |
| Zoox | 106 | 1280 × 720 | 13.25s | 1,540,555 bytes |

Zoox's opening hold was recaptured after the cookie banner had fully closed. The FastestVPN visitor-IP strip was excluded from the capture. Portrait application screens keep their full aspect ratio. Native source resolution is honored: no 4K raster is manufactured by enlarging a small app image.

## Rebuild and regeneration

A regular `npm ci && npm run build` uses retained public files and does not fetch third-party imagery. `npm run verify:seo` checks all routes and associations.

For optional media regeneration, install Sharp and FFmpeg locally. Set `NASYR_SHARP_MODULE` to the installed Sharp module and `NASYR_FFMPEG` to an FFmpeg executable. Run:

```sh
python scripts/compose-homepage-captures.py
node scripts/prepare-expansion-media.cjs
# Only responsive images:
node scripts/prepare-expansion-media.cjs --images-only
# Re-encode just one walkthrough while retaining the others:
node scripts/prepare-expansion-media.cjs --walkthrough=zoox
```

The Python compositor uses Pillow. Concept logo regeneration additionally needs FontTools 4.66.1 and Brotli 1.2.0:

```sh
python scripts/prepare-concept-identities.py
```

See `assets/concept-identities.md` for the existing VORA, FORME and ORBIT wordmark system. NasyrTech and real completed-project marks were not redesigned.

## Original films

`motion/remotion/whatsapp-workflow.tsx` is a 15-second, 30fps native vector composition. Archivo is loaded before rendering. HD and 3840 × 2160 H.264 masters are retained in `public/videos`.

`motion/hyperframes-outreach` is an editable 15-second HD scene using local Archivo, GSAP, the supplied logo, authored SVG icons and original image-generation artwork. Revision 2 replaces the first basic diagram with blue-glass/chrome artwork and a perspective review interface. Its pinned Hyperframes CLI is 0.8.143. Five diagnostic PNGs and the source brief are retained. The obsolete `assets/hyperframes-draft` is an archived first attempt; `scripts/split-outreach-composition.cjs` only reconstructs that older draft, not revision 2.

The owner approved revision 2 and requested rendering. The final outreach export is `public/videos/email-outreach-hd.mp4`: H.264, 1920 × 1080, 30fps, 15 seconds and 2,224,424 bytes, with deliberate silence. The poster comes from the encoded film at 7.5 seconds. Four encoded frames are retained in `outreach-render-review.jpg`. No local customer data, tracking metrics or campaigns are used.

## Delivery behavior

Portfolio tabs use consistent pixel-hover cards. Films and walkthroughs play inside their case pages after explicit activation. Videos have posters and controls, stay playable with ambient motion off, and pause offscreen or in hidden documents. Switching view or closing media removes the active player. Vimeo and live-site frames load only after a request. An original-source link remains available when a provider's policy prevents embedding. No temporary signed playback URL is persisted.

Desktop QA uses a 1280px viewport. Mobile QA uses an actual 390px iframe viewport in an ignored local harness; the 382px content width accounts for the scrollbar. This is not a scaled desktop screenshot. The harness stays outside production.

