# NasyrTech visual collection

## Generated artwork

Sixteen original concept images were generated with the ChatGPT image tool for this site: VORA audio, FORME skincare, PLAY/SHIFT gaming, ORBIT commerce, PULSE mobile product, RELAY AI, SIGNAL campaign, LUMEN SaaS, MAKE IT MOVE motion, branding materials, animation production a conceptual studio workspace, plus four NasyrTech logo-based brand applications: stationery, merchandise, packaging and an architectural identity scene.

The tool does not expose a model selector. Its returned originals are 1672 × 941 pixels, retained in `assets/generated/`. The 2560px and 3840px delivery files are upscaled, not native 4K generations. Responsive WebP files at 720, 1440, 2560 and 3840 pixels prevent mobile visitors downloading desktop-size media. Exact prompts, actual dimensions and output paths are recorded in `assets/generation-manifest.json` and per-file provenance sidecars. Supplied NasyrTech branding is rendered separately as the original logo; generated stationery is not a replacement wordmark.

The generated portfolio artwork above represents original visual concepts, not completed client engagements. Generated workspace imagery is an art-direction study, not a photograph of NasyrTech's premises. Product interfaces and their displayed data are illustrative. Owner-confirmed completed work is documented separately below.

## Motion

- **Studio reel:** original 12-second, 30fps composition rendered at 3840 × 2160 with Remotion. Source: `motion/remotion/index.tsx`. Generated artwork is combined with native-resolution type, transitions and camera motion. An optimized 1920 × 1080 version is the default playback source.
- **VORA product film:** original 8-second, 30fps composition rendered at 3840 × 2160 with Hyperframes and GSAP. Source: `motion/hyperframes-product/index.html`. HD and 4K versions use the same composition.
- **Material study:** an edited 12-second excerpt of [Ink swirling in blue tones underwater](https://mixkit.co/free-stock-video/ink-swirling-in-blue-tones-underwater-229/), downloaded from the source page's 4K endpoint. The page identifies the [Mixkit Video Free License](https://mixkit.co/license/#videoFree). Its source is 4096 × 2160 and the site version is cropped to 3840 × 2160, with HD delivery and an extracted poster. The About page credits Mixkit beside the player.

Motion players load when visible, pause offscreen and in hidden tabs, respect the site's motion preference, and provide pause and optional 4K controls. Remotion and Hyperframes are production tools; their rendering runtimes are not shipped to site visitors.

## References

Buzz Interactive, 10Pearls and Pixel Studios informed the portfolio hierarchy, service storytelling and product-media presentation. Their client work is not represented as NasyrTech work. The existing user-selected hero footage and supplied NasyrTech logo are preserved.
# AI workflow explainer — 2026-10-03

`nasyrtech-explainer-{hd,4k}.mp4` is an original 18-second NasyrTech composition rendered with Remotion from `motion/remotion/ai-explainer.tsx`. The master is native 3840 × 2160 at 30 fps. It uses the supplied logo, self-hosted Archivo, original vector diagrams and kinetic typography. HD is a downsample of that master. There is no audio or third-party footage. The poster is frame 365, delivered at 1920 × 1080. Sidecar files record provenance.

The sample illustrates a customer request, AI assistant, human approval and CRM update. It is labeled as a motion concept; it is not a functioning AI system, a commissioned client project or a claim of measured commercial results. It accompanies the existing original VORA product concept (Hyperframes) and studio reel (Remotion) in the animation service portfolio and the portfolio's Motion & video filter. Downloaded competitor client work is not used as NasyrTech work.

`nasyrtech-explainer-mobile-{hd,4k}.mp4` is an original portrait edit of the same story, authored in the same source at native 2160 × 3840 / 30fps. HD is 1080 × 1920. The mobile poster is frame 365, downsampled to 1080 × 1920. Larger typography and a vertical four-step diagram preserve readability on phones; the player selects it at widths of 760px or less. It is not a crop or an upscaled landscape generation.

## User-requested withdrawal — 2026-10-03

The owner requested removal of the AI workflow explainer shown in the Motion & video portfolio. That sample has been removed from the shared portfolio/service collection, along with all of its public HD/4K exports, portrait exports, posters and delivery sidecars. The earlier section above is a historical production record, not the current site inventory. The unpublished Remotion composition remains in source history. The original VORA product film, NasyrTech studio reel and credited Mixkit material study remain in use.

The homepage service reel now uses existing responsive generated concept artwork for all seven service families: VORA for branding, ORBIT for websites, PULSE for apps, SIGNAL for marketing, MAKE IT MOVE for animation, PLAY/SHIFT for games and RELAY for AI. Existing resolution and provenance disclosures apply.

The owner then clarified that Motion & video should match the other portfolio discipline tabs. Its entire film collection is removed from that filter; it now shows the shared project-card grid directly. The product/studio delivery files are still required by animation services and their established placements, so they are retained.

## Completed websites — 2026-10-06

The owner confirms Cybertruck 3D and CDRC as completed projects. Two new studies use actual media from the supplied live websites. Existing concepts retain their original labels. No third-party commission, original architectural photography, rankings or measured business results are implied.

- [Cybertruck independent showcase](https://tesla-3d.framer.website/): actual home and scroll-driven 3D-scene captures at 1265x712; vehicle photography from the site's Framer asset at 2752x1536; native 1920x1080 / 24fps / 10.03s vehicle footage. The live site's footer identifies an independent Cybertruck concept. The rendered 3D scene is demonstrated in screenshots and via a live link; the locally hosted video is the source site's vehicle footage, not a screen recording of WebGL.
- [CDRC](https://cdrc-design-studio.netlify.app/): actual home and selected-work captures at 1265x712; original site logo at 400x188; project interior photograph at 1500x1000; source film poster and sequence at 3840x2160 / 25fps / 24.36s. The film combines user-supplied architecture clips and CDRC logo animation. Architecture content belongs to CDRC's portfolio; NasyrTech's scope is branding, web design/development and SEO foundations.

Original rasters and source URLs are retained in `assets/completed-projects/manifest.json`. Responsive WebP variants in `public/images/projects/` are resized only at or below native resolution, with origin sidecars. `project-cybertruck-hd.mp4` is the actual HD clip; `project-cdrc-hd.mp4` is an optimized HD version and `project-cdrc-4k.mp4` retains the actual site's 4K source. Adjacent video JSON records attribution and playback dimensions. Films load near the viewport, play only while visible with motion enabled, pause offscreen/hidden-tab, and provide manual controls. CDRC has an optional 4K switch; Tesla is accurately labeled HD.

Portfolio Motion & video remains a card collection; the new films are confined to their dedicated case pages. Homepage features the two completed sites, VORA and NasyrTech identity. The source-gathering reference captures and media records are saved with the October 6 review evidence.

## Ambient delivery and withdrawn sections — 2026-10-13

`assets/ambient-media.json` records the exact supplied hero/footer URLs, downloaded source hashes and local delivery files. `scripts/prepare-ambient-media.cjs` creates H.264 mobile/desktop copies and actual first-frame WebP posters without changing scene content. The hero is 551KB at 1280px and 1.12MB at 1920px; the footer is 116KB at 640px and 282KB at 960px. Poster-first playback waits for the intro, visibility and motion, and honors data saving.

The original PNG logo remains preserved; `nasyrtech-logo-ui.webp` is a 1024px alpha-preserving UI delivery copy. WhatsApp/email closing film sections and captions are withdrawn from their pages. Original render files remain in the editable source archive. Current homepage projects remain CDRC, Zoox, Boddle and Philips.

## Gap, Microsoft OneNote and Beautyline · December 2026

The studio supplied both film masters for publication. The full Gap retail film follows a Banana Republic shopping journey and runs 4 minutes 52 seconds. The OneNote explainer combines 2D and 3D animation, runs 60 seconds and retains the visible PREVIEW watermark on the supplied cut. The locally hosted files use H.264 video and AAC audio with selectable English captions. The stills use frames from those same cuts.

The Gap storefront screenshot shows the public US homepage. Wappalyzer 6.12.9 detected Next.js 16.4.1, React, Tailwind CSS, Akamai, Optimizely and New Relic on December 3, 2026. That observation describes the public site on that date. [Gap](https://www.gap.com/)

Beautyline’s storefront, category tiles and Lalisse product page were captured from its Australian store. Responsive images use the published screenshots and film frames. [Beautyline](https://beautyline.com.au/)
