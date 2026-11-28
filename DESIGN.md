---
name: NasyrTech
description: Cinematic motion and oversized editorial typography for a creative technology agency.
colors:
  accent: "#2447ff"
  accent-control: "#2447ff"
  royal-dark: "#1532d8"
  accent-light: "#a9beff"
  night: "#0b1026"
  faq-answer: "#50504e"
  social-border: "#c9ccd8"
  social-note: "#515664"
  paper: "#fcfcfa"
  ink: "#151515"
  muted: "#62625e"
  line: "#deded9"
  soft-ink: "#777772"
  white: "#ffffff"
  film-background: "#03060c"
  process-background: "#efefec"
  service-media: "#111726"
  service-caption: "#ffffffef"
  process-border: "#d7d9df"
  footer-film: "#143bea"
  footer-panel: "#f0f1f5"
  footer-link: "#303642"
  footer-script: "#646974"
typography:
  inner-display:
    fontFamily: '"Archivo Variable", sans-serif'
    fontSize: "clamp(60px, 7.2vw, 112px)"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.04em"
  display:
    fontFamily: '"Archivo Variable", sans-serif'
    fontSize: "clamp(80px, 8.4vw, 136px)"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.04em"
  headline:
    fontFamily: '"Archivo Variable", sans-serif'
    fontSize: "clamp(40px, 5.1vw, 80px)"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.04em"
  title:
    fontFamily: '"Archivo Variable", sans-serif'
    fontSize: "clamp(26px, 2.6vw, 39px)"
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: "-0.03em"
  body:
    fontFamily: '"Archivo Variable", sans-serif'
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.65
  service-group:
    fontFamily: '"Archivo Variable", sans-serif'
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.4
  label:
    fontFamily: '"Archivo Variable", sans-serif'
    fontSize: "13px"
    fontWeight: 400
  ticker:
    fontFamily: '"Archivo Variable", sans-serif'
    fontSize: "clamp(64px, 8.7vw, 138px)"
    fontWeight: 650
    lineHeight: 1.05
    letterSpacing: "-0.04em"
  capability:
    fontFamily: '"Archivo Variable", sans-serif'
    fontSize: "clamp(46px, 4.5vw, 70px)"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.04em"
  handwritten:
    fontFamily: '"Caveat Variable", cursive'
    fontSize: "26px"
    fontWeight: 500
    letterSpacing: "0"
  menu-link:
    fontFamily: '"Archivo Variable", sans-serif'
    fontSize: "clamp(32px, 5.5vw, 72px)"
  faq-headline:
    fontFamily: '"Archivo Variable", sans-serif'
    fontSize: "clamp(40px, 4.5vw, 76px)"
    fontWeight: 500
    lineHeight: 1.06
    letterSpacing: "-0.04em"
  faq-question:
    fontFamily: '"Archivo Variable", sans-serif'
    fontSize: "clamp(18px, 1.45vw, 24px)"
    fontWeight: 450
    lineHeight: 1.4
    letterSpacing: "-0.02em"
rounded:
  sharp: "0"
  service-panel: "14px"
  dialog: "16px"
  process-card: "16px"
  footer-card: "28px"
  footer-plate: "18px"
  brand-cube: "20px"
  choice: "40px"
  pill: "50px"
  cinematic-pill: "999px"
  circle: "50%"
spacing:
  gutter: "4vw"
  gutter-tablet: "24px"
  gutter-mobile: "22px"
  gutter-wide: "68px"
  section: "110px"
  section-tablet: "75px"
  section-mobile: "62px"
  gap-small: "8px"
  gap-medium: "24px"
  gap-large: "40px"
components:
  service-capability:
    backgroundColor: "{colors.footer-panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.service-panel}"
    padding: "34px"
  service-capability-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.paper}"
    rounded: "{rounded.service-panel}"
    padding: "34px"
  motion-film-control:
    textColor: "{colors.paper}"
    rounded: "{rounded.circle}"
    width: "44px"
    height: "44px"
  button-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "17px 24px"
  button-outline:
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "17px 24px"
  button-hover:
    backgroundColor: "{colors.accent-control}"
    textColor: "{colors.white}"
  button-glass:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "17px 24px"
  button-cinematic:
    textColor: "{colors.white}"
    rounded: "{rounded.cinematic-pill}"
    padding: "19px 30px"
  input:
    textColor: "{colors.ink}"
    rounded: "{rounded.sharp}"
    padding: "16px 0"
  choice:
    textColor: "{colors.ink}"
    rounded: "{rounded.choice}"
    padding: "10px 14px"
  choice-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
  study-card:
    textColor: "{colors.ink}"
    rounded: "{rounded.sharp}"
    padding: "0"
  study-info:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sharp}"
    padding: "14px 21px 16px"
  study-open:
    textColor: "{colors.white}"
    rounded: "{rounded.sharp}"
    width: "34px"
    height: "34px"
  brand-symbol:
    width: "48px"
    height: "48px"
  brand-lettering:
    width: "178px"
    height: "36px"
  capability-stage:
    backgroundColor: "{colors.night}"
    textColor: "{colors.white}"
    rounded: "{rounded.sharp}"
  reel-arrow:
    textColor: "{colors.ink}"
    rounded: "{rounded.circle}"
    width: "48px"
    height: "48px"
  reel-arrow-hover:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.white}"
  detail-dialog:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.dialog}"
    padding: "50px"
  service-rail:
    textColor: "{colors.ink}"
    rounded: "{rounded.sharp}"
    padding: "22px 0"
    width: "76px"
  service-rail-active:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.white}"
  service-caption:
    backgroundColor: "{colors.service-caption}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sharp}"
    padding: "18px 22px"
  process-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.process-card}"
    padding: "24px"
  footer-film:
    backgroundColor: "{colors.footer-film}"
    textColor: "{colors.white}"
    rounded: "{rounded.footer-card}"
  footer-navigation:
    backgroundColor: "{colors.footer-panel}"
    textColor: "{colors.footer-link}"
    rounded: "{rounded.footer-card}"
    padding: "40px"
  footer-action-plate:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.footer-plate}"
    padding: "15px 18px 8px"
  footer-handwritten:
    textColor: "{colors.accent}"
    typography: "{typography.handwritten}"
  brand-cube:
    rounded: "{rounded.brand-cube}"
    width: "86px"
    height: "86px"
  faq-question:
    textColor: "{colors.ink}"
    typography: "{typography.faq-question}"
    padding: "25px 0"
  faq-toggle:
    textColor: "{colors.ink}"
    rounded: "{rounded.circle}"
    width: "32px"
    height: "32px"
  social-icon:
    textColor: "{colors.ink}"
    rounded: "{rounded.circle}"
    width: "44px"
    height: "44px"
---

# Design System: NasyrTech

## Overview

**Creative North Star: "Cinematic Editorial"**

NasyrTech combines a spacious white, black and royal-blue agency identity with a dark, immersive film surface. The supplied circuit-N logo and custom lettering anchor the identity; oversized Archivo type, sharp photographic crops and open editorial layouts carry it across both environments. The user-selected Buzz direction remains visible in scale, editorial layout and movement, with the subsequently requested blue palette; the supplied cinematic hero adds a distinct material treatment without changing the type family or scrollable page.

Motion gives the page a continuous rhythm: fully opaque character rolls, a repeating type-and-delete hero, scroll depth, opposing tickers and a draggable capability reel. A logo introduction on every load, diagonal pixel reveals and the supplied scroll-drawn path extend this same visual world. The user-pinned extension adds sideways photographic services, four dimensional process cards and paired rounded footer cards with Caveat accents and an actual-logo cube. The hero film creates atmosphere while navigation and content remain usable with motion paused. A remembered visitor choice controls the experience; the first visit respects the system's reduced-motion preference.

**Key Characteristics:**

- Large neutral grotesk typography with compact heading tracking.
- Paper, ink and royal-blue accents with restrained rules and photographic depth.
- Sharp media, pill controls and a limited glass treatment over motion.
- Four equal portfolio tiles, sharp white information plates and a clear mobile sequence.
- Sideways service photography, rounded process instruments and an unfiltered blue footer film with a solid action plate.
- Pointer-aware feedback, explicit motion controls, keyboard states and static media fallbacks.

## Colors

The palette uses royal blue against warm near-white paper and dense ink. The film and capability stage supply two dark media fields.

### Primary

- **Royal Blue** (`accent`, `accent-control`): large emphasis, SVG accents, focus indicators, control fills and selection. The motion layer's `--royal` variable uses this same value.
- **Deep Royal** (`royal-dark`): the darker cinematic action hover and translucent motion-control fill.
- **Film Blue** (`accent-light`): hero punctuation, underline, caret, service separators and the navigation accent over dark film.
- **FAQ Answer** (`faq-answer`), **Social Border** (`social-border`) and **Social Note** (`social-note`): local neutrals for expanded answer copy, circular footer controls and their pending-profile status.

### Neutral

- **Paper** (`paper`) and **Ink** (`ink`): the default canvas, typography, selected choices and solid actions.
- **Muted Ink** (`muted`): supporting copy and metadata. **Soft Ink** (`soft-ink`) is reserved for large heading fragments.
- **Rule** (`line`): fine separators and light borders.
- **White** (`white`) and **Film Background** (`film-background`): the cinematic surface. A stronger localized veil and layered text shadows support legibility over the supplied footage; hero text remains fully opaque.
- **Night** (`night`): the capability stage, with white headings and cool muted supporting text.
- **Process Paper** (`process-background`): a quiet tonal band within the editorial page.
- **Service Night** (`service-media`) and **Caption White** (`service-caption`): photographic loading field and nearly opaque inset caption plates, respectively. Service item lists below the gallery remain plain ink text.
- **Process Rule** (`process-border`): the fine edge of rounded process cards; royal blue supplies their hover edge and diagrams.
- **Footer Paper** (`footer-panel`), **Footer Ink** (`footer-link`) and **Footer Script** (`footer-script`): the navigation card, its links and its handwritten group headings. The footer film action has a fully opaque White plate with Royal Blue handwriting and Ink action text.

The footer's **Film Fallback Blue** (`footer-film`) fills the rounded media card while its exact supplied blue video loads. It does not tint or overlay the footage.

**The Blue Roles Rule.** Use royal blue consistently across identity, typography and controls; reserve deep royal for darker action states and pale blues for highlights on dark or blue fields.

## Typography

**Display Font:** Archivo Variable, with sans-serif fallback.  
**Body Font:** Archivo Variable, with sans-serif fallback.
**Handwritten Accent:** Caveat Variable, with cursive fallback; locally bundled through Fontsource.

**Character:** Archivo spans expressive headlines, measured body copy and compact controls. Weight and scale establish hierarchy; headings use sentence case. The large ticker uses uppercase as an intentional typographic display. Caveat is the user-pinned footer accent for handwritten invitations and navigation-group labels; it does not replace the main heading family.

### Hierarchy

- **Display:** The frontmatter role describes the current cinematic headline. At widths up to 650px its size is `clamp(39px, 10.65vw, 60px)`; the narrowest cinematic layout uses a line height of 1.06.
- **Headline:** Section titles use the frontmatter role; larger statement and inquiry variants reach `clamp(45px, 6.4vw, 102px)` and `clamp(50px, 7.2vw, 112px)`.
- **Title:** Study names use the recorded title role inside white information plates; the phone layout uses 28px. Related list and principle titles retain medium weight and less compressed tracking.
- **Body:** Longer explanations use the body role. Supporting copy commonly steps down to 15–16px; dialog paragraphs use a 1.7 line height and a 65ch maximum measure.
- **Service groups:** Purpose-led deliverable headings use the service-group role in royal blue. Their unboxed list items use muted 13px type with a 1.6 line height and 8px bottom spacing.
- **Label:** Metadata and field labels use the compact label role. Control copy commonly uses 12–14px; cinematic action copy is 16px.
- **Ticker:** Heavy uppercase words form opposing solid and royal-outlined lanes; the narrow layout uses 65px type.
- **Capability:** Medium display headings sit within the dark slider, stepping to 48px at 900px and 42px at 650px.
- **Handwritten:** The frontmatter role describes the film-card invitation. Footer navigation-group headings use 27px, reducing to 24px at 500px; the cube invitation uses 23px. Small rotations of -4, -3 and 8 degrees make these accents feel handwritten.
- **FAQ:** The recorded headline and question roles retain Archivo and the heading floor. At 760px the headline becomes `clamp(36px, 8.7vw, 54px)`; answers use 16px type, 1.75 line height and 66ch maximum measure.
- **Menu:** The menu-link role enlarges the existing rolling dialog navigation without changing its animation.
- **Logo lettering:** Use the supplied image geometry. It is custom artwork, not an Archivo text treatment or a typed wordmark.

**The Heading Floor Rule.** Heading tracking never tightens beyond -0.04em. Large scale supplies the force; letter collisions do not.

The inner-display role carries index and detail page headings, with muted second lines and the existing character rolls. Below 520px it uses clamp(40px, 10.6vw, 55px).

## Layout

The principal header, sections and footer share a centered maximum width of 1700px. The cinematic media field is full width. Gutters use the recorded responsive values: fluid on desktop, fixed at the 1700px cap, 24px at widths up to 800px, and 22px up to 520px. Standard section padding is 110px vertically, then 75px and 62px at those smaller breakpoints; individual transitions intentionally use less.

The homepage portfolio uses four equal 4:3 tiles in a two-column grid, capped at 1440px with an 18px gap. Its white section uses max(24px, 4vw) side padding; at 600px it becomes one column with a 26px gap and 22px gutters. The fourth tile is the in-house NasyrTech identity, alongside three original concepts. The menu trigger remains visible at every width; at 800px inline navigation hides and the contact region becomes a single-column layout. Inquiry fields become single-column at 520px.

Services use seven side-by-side rails in a 530px-high gallery. Each rail occupies 76px while the selected panel receives the remaining width; at 1150px these values become 480px and 62px. The detail area below uses a .85fr / 1.4fr split, a 6% gap and a 310px minimum height. At 1000px the details become one column with a 26px gap. Each category has three purpose-led deliverable groups, arranged in three columns with a 24px gap, increasing to 30px at 1000px. At 500px the groups use two columns with a 22px row gap and 18px column gap. At 760px the gallery becomes stacked accordion rows with 72px horizontal controls and a 320px selected image; the image becomes 280px at 500px. Preserve all seven categories, their complete descriptions and 80 offerings.

The process section pairs a sticky introduction with a two-column card grid, using a .9fr / 1.3fr split and a 6vw gap. Even cards offset downward by 48px. At 1150px the introduction becomes static above the cards; at 760px the offset becomes 24px; at 500px the cards become a single column with no offset. The footer's paired cards have a 1350px maximum width, a 380px / 1fr split and a 16px gap, reducing the film column to 320px at 1150px. At 860px they stack; the navigation card retains its two link columns and makes room for the floating cube. At 500px the brief action stacks vertically inside its rounded container.

The current opening sequence is cinematic hero, opposing ticker lanes, then the capability slider immediately before concept work. The slider uses a 1fr / 1.08fr copy-and-image split with a 560px minimum height. At 900px its padding contracts and minimum height becomes 510px; at 650px the image moves above the copy in a 730px minimum-height stack with a 275px media area.

The connection section before process uses two equal columns within 1600px, a 7% gap and a 1250px minimum height. Copy and path artwork remain sticky on desktop; at 600px they stack, lose sticky positioning and use a 670px artwork area. This gives the exact tall path room to draw without disrupting the mobile reading sequence.

The FAQ replaces the former Ideas list before the inquiry. Its introduction and nine-row accordion use a 1fr / 1.13fr split with `clamp(40px, 7vw, 130px)` gap; the introduction is sticky at 60px. At 1000px the split becomes .9fr / 1.1fr with a 35px gap. At 760px it stacks with a 36px gap and static introduction.

Keep generous separation between major ideas and tighter grouping within each one. Headings precede their metadata in reading order. Do not derive a universal spacing scale from isolated offsets.

Inner pages keep the established gutters and generous spacing. Service pages pair wide media with grouped deliverables; study pages use brief, direction and application narratives with a blue takeaway. Indexes use ruled image/text rows or the established project grid. At 1050px, narrower compositions reflow; phones stack media and reading columns.

The portfolio index and related-work sections share linked media cards with captions below the artwork. The index uses two equal columns with 70px row gaps and 30px column gaps; related work keeps the same two-column structure with a 30px gap. At 760px both become one column with 45px gaps. Media uses a 1.5 aspect ratio, reducing to 1.4 at 760px and 1.3 at 420px. The portfolio's discipline controls form a horizontally scrollable row on phones.

Service-family and specialty pages share three capability links, a two-column application selector, a process rail and related concepts. Capability links use a 1.2fr / 1fr / 1fr desktop grid with 20px gaps and successive 55px offsets; at 1100px the columns become equal, and at 760px they stack without offsets. Process steps use four columns, two at 1100px and one at 420px. The application selector, specialty introduction and service FAQ become single-column at 760px.

## Elevation & Depth

Most editorial surfaces are flat: whitespace, tonal fields, fine rules and media scale establish structure. The supplied film and cinematic translucent actions supply media depth. The user-pinned process cards and footer logo cube explicitly extend this vocabulary: process cards tilt gently with the pointer and gain a soft blue shadow on hover or focus; the cube uses perspective, a blue gradient and inset edges. These are component-specific exceptions, not a new default for study or content containers.

### Shadow Vocabulary

- **Cinematic glass:** subtle warm/cool outer light and an inset upper highlight, paired with blur and a masked luminous border. Hover adds a royal-blue glow.
- **Dialog backdrop:** translucent ink and background blur separate the modal from the document.
- **Process interaction:** a soft blue shadow and blue border reinforce hover or focus; the four diagrams use CSS geometry for scan, composition, stack and orbit depth.
- **Footer cube:** inset highlights and a lower edge give the actual brand symbol a dimensional blue carrier, with a soft ambient shadow.

Exact shadow and motion values live in the sidecar.

**The Media Depth Rule.** Keep editorial content flat by default. Reserve glass and reflected light for media contexts, and keep the user-pinned dimensional exceptions specific to the four process cards and footer brand cube.

## Shapes

Service photographs, study tiles, their white information plates and their small action controls have sharp corners. The diagonal reveal uses a 12-by-8 field of square cells; small royal-blue squares echo this geometry. Pills identify actions and selectable choices; service item lists are plain, unboxed text. Circular controls contain SVG icons. Privacy and project details have dedicated pages. The pinned extension adds gently rounded process cards (16px), paired footer cards (28px), a white footer action plate (18px), and the logo cube (20px, reducing to 18px on phones). Fine one-pixel rules separate lists and underline inputs.

Inner-service capability links and selectable process steps share the service-panel radius. Their flat pale fill reuses Footer Paper; Royal Blue identifies the lead capability and selected process step. Portfolio-index media remains sharp, with a circular arrow control and an unboxed caption below it.

## Components

### Logo and Introduction

Reuse the exact original `public/images/nasyrtech-logo.png` throughout. Its native alpha supplies both symbol and lettering through cropped SVG image viewports and SourceAlpha color treatment. The default dark placement uses a royal-blue symbol with white lettering; the blue variant uses royal blue for both, and the footer film and cube use the white variant. Do not redraw the mark, typeset its custom lettering or ship a derived logo file. The default lockup pairs a 48px symbol and 178-by-36px lettering with a 10px gap; header and footer sizes reduce responsively. Symbol-only variants connect the study invitation, scroll-draw section and footer cube to the same identity.

The opening displays the original full artwork with a clip reveal, light sweep, orbit lines and progress indicator. It runs on every page load for 2.6 seconds before its exit; visitors can skip immediately, press Escape or replay from the footer. Focus moves to the skip action and returns afterward. With motion disabled, the introduction is briefly static for 1 second. Animated section symbols breathe only while visible and motion is enabled.

**The Source Artwork Rule.** Preserve the supplied logo's native alpha and exact geometry. Color variants may change its ink, never its lettering or silhouette.

### Buttons

Solid ink and outlined pills share 14px text, a 52px minimum height and the recorded padding. Hover uses control blue with white content; the arrow translates slightly outward. Keyboard focus uses a three-pixel royal-blue outline with a five-pixel offset.

The cinematic action uses layered warm/cool transparency, a bright border, a four-pixel hover lift and a 1.04 hover scale. Its reduced-transparency state is a solid dark fill. Glass is a contextual variant, not the default button material.

Shared spring controls attract mouse pointers within ±9px horizontally and ±7px vertically, using stiffness 260, damping 16 and mass .55. Press scales to .94 with stiffness 360 and damping 19; pointer exit, cancellation and blur recenter. Motion-off jumps translation to zero and removes spring press feedback. CTA and social controls use this interaction; rolling navigation retains its existing text behavior.

### Chips

The inquiry offers seven service-category checkboxes. Form choices are native checkbox or radio inputs presented as pills; selected choices become ink with white text, and keyboard focus outlines the visible pill. On the smallest layout, choices have at least 44px height. The service-detail item list uses plain 13px text, with no border, fill, rounding or chip padding.

### Cards / Containers

Each study is a full-image link with a white information plate inset at bottom left and a small square plus control at top right. Title, category and year remain visible. Hover or keyboard focus activates 96 dark cells in a diagonal sequence, exposes the concept invitation and six magnetic royal-blue squares, and gently scales the image. Pointer movement moves the squares; touch input does not drive that effect. Clicking or activating the card navigates to its dedicated case-study page. Keep concept attribution explicit, including the in-house identity study.

The section heading has a separate group of small blue squares with scroll drift and gentle bobbing. Its companion marquee lists agency capabilities with SVG icons; it pauses on hover, offscreen and global motion-off. These labels describe services and must not imply client relationships.

Linked portfolio media, case-index images, next-study media, service-gallery images, capability panels and service directories reuse the same diagonal pixel language. The shared overlay contains 96 cells in a 12-by-8 field, with Paper invitation text and a pale-blue SVG arrow. Hover-capable pointers and keyboard focus reveal it; the overlay is decorative and never owns the link action. Compact links use smaller invitation copy. Motion-off removes transition time and stagger while preserving the focus state and native destination. Portfolio captions remain outside the image, and service panels retain their existing radius rather than adopting a new card shape.

### Inputs / Fields

Fields are transparent, square and underlined. Focus changes the underline to blue and adds a one-pixel focus edge. Textareas remain vertically resizable. Labels stay visible above entries; placeholder text is supplemental. Errors and successful brief creation use explicit text feedback.

### FAQ

Nine ruled questions, including AI automation, replace the former Ideas list. The first answer starts open; native buttons toggle one answer at a time or close it, exposing expanded state and the associated answer region. Closed answers are inert and hidden from assistive technology. The outlined 32px plus becomes a blue-filled white cross when open. Answers expand over .35s and the plus rotates 45 degrees over .25s; motion-off is immediate. Visible copy and FAQPage structured data share the same source. Pricing remains scope-dependent, and the starting action downloads a local brief without sending an inquiry. The legacy Ideas anchor remains for old links.

### Navigation

The header overlays film in white. Desktop navigation keeps its fine underline and adds center-staggered character rolls on hover and keyboard focus; the contact action uses restrained glass. The always-visible desktop and mobile menu trigger opens the same full-screen paper dialog, with large ruled links, the same roll interaction and a close control. Menu type uses the recorded menu-link role, with a 72px minimum row height and a blue dot on hover or keyboard focus. Footer exploration anchors and its Start a project anchor also use rolls. Preserve native link destinations, dialog focus and dismissal behavior.

### Character Rolls

Every section h2 uses clipped, duplicated character rows; the same component also appears in selected hero words, article titles, studio principles, service details and process titles. Each character travels from 0 to -50% over 0.65 seconds, revealing its identical second row within a 1.13em window. Delay increases outward from the center by 0.018 seconds per character, capped at 0.24 seconds. Words remain grouped for wrapping. Viewport entry retriggers the heading roll with an -8% bottom margin, and pointer entry restarts it. Navigation rolls on hover and keyboard focus. One screen-reader-only string supplies the accessible text; both visual rows are hidden from assistive technology. Motion-off sets zero translation and duration, leaving a single readable static line.

### Service Gallery

The Skiper35-inspired gallery opens one of seven photographic panels at a time: Branding & design, Websites & e-commerce, Web & mobile apps, Digital marketing, Animation & video, Games & experiences, and AI & automation. Hover-capable non-touch pointers select after a 100ms intent delay; native button focus and click also select. Royal-blue rails identify the selected service, and the plus rotates 45 degrees. Framer Motion expands the selected flex panel with a spring; the image settles from 1.12 to 1 scale and an inset caption enters. At the mobile breakpoint the same controls expose the selected image as an accordion, without depending on hover.

The gallery now uses the original generated concept collection for brand materials, commerce, mobile products, campaigns, animation, games and AI. Local 720, 1440, 2560 and 3840px WebP variants, descriptive alt text and responsive image selection retain the established delivery pattern. Follow the original-media provenance below; the larger generated still-image variants are upscaled delivery assets, not native 4K photographs. The selected media remains a native service-page link and uses the shared pixel invitation.

A polite live detail region keeps the selected service's full description, three groups of deliverables and project action available below. The heading starts the detail without an index above it; numbered gallery rails remain. The action reads Plan a project, or Plan a smarter workflow for AI, and opens the Contact page with that category preselected. All seven detail sections remain in the document; the built homepage initially presents every description and all 80 offerings, then browser enhancement shows the selected detail. The same initial HTML includes nine FAQ entries in FAQPage structured data and an Organization OfferCatalog; the inner-page extension adds dedicated routes while preserving the owner-private audience and makes no indexing or ranking promise. Inactive image regions are inert and hidden from assistive technology. Motion-off makes selection immediate and keeps all seven controls functional.

### Process Cards

Four rounded cards represent Discover, Create, Build and Evolve. Each has a native expandable button, a stage number, a CSS diagram, title and summary, followed by additional detail. Scan rings, nine-piece composition, layered build planes and orbital geometry supply distinct stage illustrations; all are decorative. Non-touch pointer movement tilts cards by up to four degrees around each axis using springs, while pointer exit recenters them. Diagrams animate only while the card is in view and site motion is enabled. Click or keyboard activation reveals detail; hidden detail stays inert. Motion-off removes tilt and continuous diagram animation and opens details immediately.

### Paired Studio Footer

Preserve the supplied blue film at its exact remote URL from `StudioFooter.tsx`, with no overlay, tint, veil or filter. The rounded film card carries the actual white brand artwork, a rolling Archivo heading and an opaque white action plate. The plate's handwritten invitation is royal blue, the Start a project label is ink, and its separating rule uses the shared line color; this provides stable action contrast across bright video frames. The footage loads near the viewport and plays only while visible, the document is active and motion is enabled. A paused first frame and the blue loading field keep the composition usable without playback.

The adjacent Footer Paper card contains two link groups, local site actions and a white brief-action pill. Caveat supplies the group headings, invitation and Feeling lucky? annotation. The perspective cube carries the exact white logo symbol and navigates to a random existing concept-study page; its hover/focus rotation is a functional invitation. The oversized royal wordmark beneath both cards uses the actual lettering artwork at 0.055 opacity and is decorative. Replay intro, motion preference, privacy, back-to-top and the Skiper UI attribution remain available. Inquiry links lead to the existing local brief flow because email and newsletter delivery are unconfigured. LinkedIn, Facebook and Instagram use 44px circular SVG-icon buttons with spring feedback and royal-blue hover/focus fill. Their URLs are pending: activation updates a polite coming-soon status without navigating. Add real destinations when the user supplies them.

### Ticker and Capability Reel

The two ticker lanes repeat BRAND, BUILD, MOVE and PLAY, separated by SVG asterisks. A solid lane moves forward while a royal-blue outlined lane moves in reverse; hover and global motion pause stop both. They are decorative repetitions with a concise accessible section label.

The three capability directions are Brand, Digital, and Motion & play. Direct-selection buttons carry an animated three-pixel underline; the dark stage pairs copy with concept artwork. Preserve concept attribution with the image. Previous/next controls, arrow keys and horizontal drag select slides, while vertical touch scrolling stays available. Autoplay uses a shared three-second clock for slide changes, the filling progress mark and the numeric countdown. Manual selection resets that clock; explicit pause, focus inside slide content, hidden tabs, offscreen position and global motion-off suspend it. Hover alone does not stop this clock. Slides travel one full stage width horizontally at full opacity over 0.65 seconds; paused motion makes selection immediate.

### Scroll-Draw Signature

Use the exact supplied Skiper 19 path geometry in the connection section before process. The royal-blue drawing uses a 20-unit round stroke on the original 1278-by-2700 viewBox, over a permanent guide at 0.08 opacity. Scroll progress draws the live path through a damped spring; motion-off displays the complete path. Keep the desktop sticky composition, the stacked phone layout and the Skiper UI footer attribution.

### Cinematic Media

Keep the exact remote video supplied in the user's latest RIVR background reference. The surreal landscape, reflective water, chrome column, pale chair and blue objects sit beneath NasyrTech's existing dark veil and white typography. Center the footage on desktop and crop at 65% below 1024px. No poster was supplied for this replacement; decode its first frame without playing when motion is disabled, with the dark hero field as the network fallback. No meaningful content depends on the media. Generated concept imagery follows the blue direction, including the cobalt VORA artwork.

The existing hero layout is retained; its supporting copy begins “Branding, development, marketing and AI.” The hero repeatedly types and deletes matter, inspire, connect and perform. Space reserved for the longest word prevents layout shifts; paused or offscreen typing returns to matter, and the visible string is excluded from repetitive screen-reader announcements. The four hero discipline labels—Branding, Digital, Motion and AI—roll after the logo introduction exits. The underline draws from the left. Hero movement and editorial character rolls remain opaque; their movement does not control readability.

Framer Motion owns character rolls, hero depth, cursor springs, capability transitions, study entrances, magnetic squares, service expansion, process tilt/details, bounded control springs and the scroll-drawn signature. The responsive hero travels up to 220px and scales from 1.04 to 1.2. Study imagery uses the local hover scale and pixel-reveal pattern. GSAP handles initial hero movement, supporting entrances, underline drawing and scroll-linked studio text color. Lenis smooths wheel input with 0.09 interpolation, synchronizes ScrollTrigger and pauses for open dialogs; touch and designated native-scroll areas remain native.

The decorative cursor responds to actual pointer capability, not viewport width. A spring-following 34px ring expands to 68px for interactive targets, showing contextual labels such as DRAG or a bold 24px Phosphor ArrowUpRight SVG. Touch movement does not activate it, and pointer exit or window blur hides it. A three-pixel top bar tracks reading progress.

**The Motion Choice Rule.** On a first visit, use the system motion preference. Persist explicit on/off selection under `nasyrtech-motion` and let it override later system settings across JavaScript and CSS; storage failure must not block the page. Pause disables continuous animation and smoothing while keeping manual slider controls, content and native scrolling usable. Pause offscreen and hidden-tab media. Form entries are never stored.

### Social video exports

Keep mouse pointers out of motion graphics. When recording a screen, disable cursor capture, pointer highlights and click indicators. Take covers and preview stills directly from the exported video. Before publishing, watch the final export with the pointer outside the picture and check the top edge and titles for stray cursors.

### Inner-page navigation and collections

The inner header is an in-flow paper navigation with royal-blue branding, dark text and active-page emphasis. Native links connect indexes, details, related services and calls to action. Portfolio filters the existing concept grid by discipline. Service project links preselect their category on Contact. Contact offers a local brief download and a consent-based enquiry form. The privacy notice has its own page with optional analytics controls. The mobile navigation uses a dialog.

### Portfolio media and motion study

The portfolio index and service-related work use the same native linked card. Its title, discipline and original-concept or in-house attribution sit below the image and remain available independently of motion. A circular arrow sits at the upper right; hover scales the artwork, and hover or keyboard focus activates the shared diagonal pixel invitation. Pointer tilt is limited to mouse input with motion enabled; departure recenters the image. The homepage preserves its white information plates and magnetic squares while the shared inner-page overlay carries the same pixel language.

The reusable motion study uses a sharp 16:9 Night field and a solid Night control strip. Its circular controls provide pause and optional 4K selection, with pressed state on the quality choice. The local muted loop loads when visible and plays only while site motion is enabled, at least 20% of the player is in view, the document is active and the visitor has not paused it. Poster artwork provides the initial frame and a fallback if loading fails; media loading failure also exposes a text explanation. Site motion-off disables playback while preserving artwork and navigation.

### Original media and image depth

Product scenes, tactile print materials, device compositions and sculptural motion images extend the existing media vocabulary without changing the palette or typography. Generated concepts remain visibly distinct from commissioned client work, real premises and measured product data. Generated applications may explore the supplied identity, but the standalone logo and wordmark always use the original artwork. Source dimensions, delivery transformations, prompts and rights belong in `MEDIA-SOURCES.md`, the generation manifest and per-file provenance records.

Responsive artwork uses 720, 1440, 2560 and 3840px WebP sources with a 1440px default, meaningful alternative text and lazy loading except for deliberately eager lead images. The collection's retained originals are 1672 × 941px; 2560px and 3840px versions are upscaled. Native-resolution type and composition make the Remotion studio and Hyperframes product films native 4K renders; this does not change the source resolution of embedded generated artwork. Licensed material footage remains separately credited beside its player.

Shared scroll artwork clips media within a sharp frame, normally 16:9, against Night. With motion enabled, the image is scaled to 1.12 and moves from -5% to 5% vertically as the frame crosses the viewport; motion-off sets scale to 1 and displacement to zero. Treat this as bounded image depth, keeping captions, links and the actual logo readable outside the moving crop. About's four identity applications and staggered presentation are recorded in its surface brief, not imposed as a layout for every page.

### Service chapters

Capability panels are native links with a heading, supporting copy, a contextual light-weight SVG discipline icon and an arrow. They lead to the relevant specialty or to a service-preselected project brief; their accessible label states which action will occur. The lead panel uses Royal Blue with Paper text; adjacent panels use the existing pale Footer Paper. Hover lifts the panel with a spring, and keyboard focus retains the shared visible outline. The shared pixel invitation follows the destination: project planning for a brief, service exploration for a specialty. Process steps use contextual SVG icons beside their numbers; deliverable groups use royal-blue SVG icons with a restrained scroll-entry rotation and scale, disabled with site motion off. These icons support the existing text rather than replacing it.

Application choices are native pressed-state buttons on Night. Pale blue marks inactive choices and supporting copy; the selected choice becomes Paper, and its detail enters through vertical movement when motion is enabled. The process rail fills with scroll progress and is complete with motion off. Process buttons retain every stage's copy; selection changes the panel fill to Royal Blue. Specialist directories and related-work cards remain native links, while service FAQs use native expanded-state buttons and hidden answer regions.

## Do's and Don'ts

### Do:

- **Do** carry the same Archivo family, heading rhythm and blue identity across light and cinematic surfaces.
- **Do** reuse the supplied logo artwork, exact scroll-path geometry and visible concept-study attribution.
- **Do** use the shared royal blue for small white content on filled interactive controls.
- **Do** keep metadata after headings and distinguish concept work from commissioned work.
- **Do** preserve visible focus, media fallbacks, responsive reading order and the visitor's remembered motion choice.
- **Do** describe the inquiry action as a local brief download while no receiving email is configured.
- **Do** keep the service gallery usable through focus and tap, with complete service detail and inquiry preselection.
- **Do** preserve the pinned footer film without an overlay and keep its action copy on the opaque white plate.

### Don't:

- **Don't** tighten heading tracking below -0.04em.
- **Don't** add decorative eyebrows or evidence-like badges to compensate for weak hierarchy.
- **Don't** apply the cinematic glass treatment or shadows to every editorial container.
- **Don't** fade hero words, editorial character rolls or capability-slide content; use movement for those transitions.
- **Don't** make essential copy depend on animation, WebGL, video playback or hover.
- **Don't** let system reduced-motion CSS suppress a visitor's explicit Enable motion choice.
- **Don't** introduce client, award or submission-success claims unsupported by the product.
- **Don't** rebuild the supplied logo from a font or replace its original geometry.

## Services and packages — October 2026

Retain the royal-blue editorial agency direction, Archivo scale, paper surfaces and pixel interactions. The main new anchors are the scroll-controlled seven-service gallery and the two-level package selector. DFII: impact 4, context 5, feasibility 4, performance 4, consistency risk 3 = 14.

A homepage visit has a short, skippable intro once per browser session; inner routes never start it automatically. The service sequence uses natural scroll and sticky positioning, compact tabs on mobile, and manual controls when motion is disabled. Pricing uses the same spacing and heading rolls, with one royal-blue Complete card framed by paper cards. Category, service and package choices remain visible and keyboard accessible.

### Numeric package pricing — 10 October 2026

Keep the existing two-level tabs and three-card layout. A 39–62px Archivo price with tabular numerals replaces the quote placeholder; a small USD billing label distinguishes monthly work, projects and setup. Each package shows its deliverable limit, delivery window, revision rounds and expandable inclusions. Scope notes remain visible outside the cards. One royal-blue Complete card stays between paper Focused and Connected cards, with the existing springs and pixel invitation. Mobile stacks the cards and horizontally scrolls the selected service tabs. Keyboard arrows, Home and End preserve tab focus. The project brief repeats the actual service, package, amount and scope.

## Services and project refinement — 2026-10-10

Editorial service discovery; DFII 14 (impact 4, fit 5, feasibility 5, performance 4, consistency risk 4). Royal-blue rails, paper fields and Archivo retain the visual identity. Critical links are part of the pinned story, rather than following it: artwork uses 34svh capped at 320px, while the description and three deliverable groups sit directly below. All actions remain in the frame. Short/narrow views keep ordinary scrolling and touch tabs. Detail changes use a 12px GSAP lift; visible text keeps full opacity.

This earlier revision used a dimensional circuit frame. The owner subsequently rejected that frame; the current identity treatment is specified below. Client attribution labels remain removed from card captions and homepage overlays; names, disciplines and concept disclosures remain.

## Sculptural identity and service bento — 2026-10-10

Design intent: make the supplied NasyrTech identity tactile and the full service catalog engaging to browse. Preserve the editorial agency composition, royal-blue paper contrast and Archivo hierarchy. Differentiators are the actual extruded custom logo and the asymmetric, complete service bento. DFII 14: impact 4 + fit 5 + feasibility 4 + performance 4 - consistency risk 3. No replacement film, generic decorative frame or new page is introduced.

Trace the source PNG's native alpha into simplified outer contours and holes. Extrude the supplied N and wordmark, with beveled blue faces, darker sidewalls and procedural studio reflections. GSAP handles entrance and a user-triggered 1.35-second turn; damped pointer/drag and scroll response provide depth. Keyboard arrows rotate, Home resets and Enter spins. A focus outline appears only for keyboard use. Full-logo camera distance adapts to aspect ratio so lettering remains inside mobile frames. Near-view lazy loading, capped DPR, demand rendering, disposal and the original DOM fallback limit the cost. Primary geometry and event references: [Three.js](https://threejs.org/docs/#api/en/geometries/ExtrudeGeometry), [React Three Fiber events](https://r3f.docs.pmnd.rs/api/events).

The pinned gallery uses the actual remaining screen height after measuring its active copy and status. Keep 28px breathing room at the bottom; reserve every sub-service link and action before expanding artwork, up to 720px. Selection and natural scroll share Lenis rather than competing smooth-scroll systems. The Services index uses a 600–760px unpinned gallery on desktop and a 280–440px image below 1000px.

The landing intro uses the same beveled logo, with an intro-specific 1.25-second GSAP turn and scale from 0.68 to 1. Paper, blue orbital linework, a fading pixel burst and staggered Ideas/Identity/Impact text retain the site's editorial identity. DFII 14: impact 4 + fit 5 + feasibility 5 + performance 4 - consistency risk 4. The interaction is playful but bounded: pointer and keyboard controls remain available, entry occurs 1.7 seconds after readiness or by a 2.6-second deadline, and the 0.34-second curtain exit reveals the homepage. Skip and Escape work throughout. A real two-control focus loop replaces the old one-button trap, with focus returned on exit. No simulated download progress or repeated navigation loader is introduced.

## Performance refinement — 2026-10-13

The latest owner override extends the enabled intro to five seconds plus its curtain exit. Keep the scene, typography, interaction and once-per-session behavior. Ambient films wait until it finishes. WhatsApp/email closing local-film sections are removed; workflow controls remain.

Preserve supplied hero/footer scenes using local adaptive H.264 delivery and actual first-frame posters. Mobile uses the 1280px hero and 640px footer; desktop uses 1920px and 960px. Visibility, hidden-tab, data-saving and motion checks govern playback. A 1024px alpha-preserving WebP supplies the cropped SVG logos without replacing original artwork.

Retain the initial DOM through React hydration and deterministic state; fetch the relevant page family. CSS transitions retain character-roll timing/stagger without per-character Motion controllers. Prepare shared pixel grids on first interaction, pause the ticker offscreen, and reduce procedural 3D environment resolution/DPR while retaining demand rendering and fallback. Primary references: [React hydration](https://react.dev/reference/react-dom/client/hydrateRoot), [Vite dynamic imports](https://vite.dev/guide/features.html#dynamic-import), [R3F performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance), [video preload](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video).

The root catalog uses a 12-column asymmetric bento, with seven family panels. Each contains relevant existing 4K-source artwork, a numbered image, a discipline icon, a rolling heading, overview link and individual offering tiles. The last AI panel spans the full row with a split image/content layout. Hover/focus text rolls, restrained image zoom and the existing pixel invitation connect it to Portfolio. Filters and search retain all 85 real routes; no nested links. At tablet size panels equalize; mobile stacks them and keeps offering targets at least 52px high. Individual service pages retain their compact related-service directories.
