# NT-ASTRO-1128 · Homepage motion and interactions

**Ready for the parent’s integrated build, not release acceptance.** The original passed the 11 initial home interactions; the unchanged Astro interim passed none. The home fixture using real shared state, provider and shell passed **12/12** default browser checks with no page errors. Its original project form and Astro island remained the same DOM nodes.

## Candidate files

`motion-integration` on `build/motion-parity`, base `89bd1e255c9c5facbb2c38ce4e4913ccc60421e6`. Original behavior: `reference/92e3337` (`92e33375410cece68bb5a7cb776e7bf1292bd0d8`).

| File | Responsibility |
|---|---|
| `src/HomePage.tsx` | Build-time composition in the original order; never imported as a browser page. |
| `src/astro/runtime/home.ts` | Idempotent `installHome()`: hero now; independent ticker, case studies, services, about, signature, process, FAQ and contact-heading word groups near viewport/on intent. |
| `src/astro/runtime/home-hero.tsx` | Shared original hero markup, backdrop, film, typewriter, physics links and motion button. |
| `src/astro/runtime/home-ticker.tsx` | Original two-lane ticker isolated from the unused reel and its route/project catalogues. |
| `src/astro/runtime/home-gallery-layout.ts` | Original sticky geometry and selected detail before the gallery component loads; restores static details if that import fails. |
| `src/astro/runtime/home-motion-control.ts` | Makes the server button’s label, glyph and first activation follow current motion state during the hero import. |
| `tests/astro/motion_home_contract.test.mjs` | Fallback/render tree, protected widget slot, off-route dormancy and actual split dependency graph. |
| `tests/astro/motion_home_browser.py` | Lock-guarded loopback interactions, native links, resource requests and screenshots. |
| `tests/astro/motion_home_fixture.mjs` | Split ESM in memory over genuine interim HTML, CSS, media and form; no fixture server or dist writes. |

No source CSS, asset, price or editorial copy changed. Home does not instantiate global timelines, Lenis, cursor, intro or footer; those remain shell-owned. Below-fold component imports are deferred. The contact heading is enhanced without replacing its surrounding grid or form.

## Evidence

Paths below are relative to `evidence/motion-release/home/`.

| Check | Result and receipt |
|---|---|
| Before and after | `original/`: **11/11**; `interim/`: **0/11**. The additional cold layout check passed on the original and failed on the interim (`original-first-layout/`, `interim-first-layout/`). `contract-before.tap` records the missing installer; `contract-final.tap` passed **2/2**, including exact base-rendered HTML with one project-widget slot. |
| Final home fixture | `home-final/result.json`: **12/12**. `matter` became `inspire`; the desktop film’s decoded time advanced and the backdrop transformed on scroll. Pause stopped the movie/reset the word; resume restarted playback. The ticker moved; all four case links remained native; focus/hover armed 96 cells and moving the pointer changed the magnet transform. |
| Seven services | All **14/14** desktop scroll samples were structurally identical to the original records: sticky top **16 px**, active slug, live count, visible copy, non-inert panel, rail/button selection and three action URLs. **42/42** actions were visible and passed center hit-testing. Keyboard rail selection scrolled and retained focus. The independent cold jump landed on service six at scrollY **4966** on both (`original-cold-jump/`, `shared-cold-jump/`). |
| Wheel and manifesto | `original-wheel-scrub/`: **2/2**; `interim-wheel-scrub/`: **0/2**; `shared-wheel-scrub/`: **2/2**. Real wheel input advanced to service two and back. All 12 manifesto words scrubbed between the same computed colors on the original and on the replaced home nodes using the shell’s timeline. |
| Signature, disclosures and contact | The actual WebGL canvas rendered; keyboard rotation/spin changed its captured raster and scrolling changed the signature stroke. Enter/Space toggled process and FAQ state. The contact heading rolled while the original form and island retained identity. |
| Reduced motion and first input | At 390 px, system-reduced motion kept the poster, static word, seven operable choices and artwork fallback without a canvas. A live OS preference change selected/paused the mobile film. With the real hero module deliberately held, first Enter failed before the fix (`shared-first-input-before/`); after it, one Enter persisted `off` and retained focus **after mount** (`shared-first-input-focused/`). |
| Loading and three widths | `original-responsive/` and `shared-responsive/`: **4/4** each. At y=0 the fixture requested no case/services/about/signature/process/FAQ entry, service photo or footer film. At **390×844, 768×1024 and 1440×900**, hero, headline, case-grid and services bounding boxes matched at 0.1-px precision. Phone/tablet used the mobile film and gallery buttons; desktop used the desktop film and sticky scroll. Three native clicks reached the original service, pricing and contact path/query/hash respectively, each **HTTP 200**. |
| Matched capture state | `original-responsive-settled/` and `shared-responsive-settled/`: **3/3** each. Captures wait for the same real typed word and move the pointer off the selected service; effects are not disabled. `responsive-pairs-settled.jpg` is the side-by-side sheet; full-size JPEGs and their hashes are in each result directory. These are home samples, not a pixel-equality verdict. |

`home-source-receipt.json` fingerprints the nine owned files, final browser result and a check-time in-memory fixture. An earlier 11/12 run (`shared-trace/`) measured a detached gallery node with zero height. The probe now locates, measures and scrolls in one browser task; no sticky-position, hit-test or visibility threshold was relaxed. `fixture-standin/` and `fixture-interop/` were isolated diagnostics, not integration evidence.

## Replay and limits

From `motion-integration`, use a fresh output directory:

```sh
node --test tests/astro/motion_home_contract.test.mjs
python -B tests/astro/motion_home_browser.py --port 4871 --fixture --shell --out ../evidence/motion-release/home/replay
```

Original: `--port 4873` without fixture flags. Unchanged interim: `--port 4871` without fixture flags. For width probes add `--case responsive-home-390 --case responsive-home-768 --case responsive-home-1440`. Run `--case cold-sixth-panel-direct-jump` and `--case first-hero-control-during-load` independently from a fresh page.

Browser: Chrome `158.0.8127.88`, existing one-byte R2 lock, offset zero. Foreign origins, all `/api/` paths, non-GET/HEAD requests and WebSockets were blocked. No production requests, form submissions, installs, commits, server changes or shared dist writes. The fixture omits the assistant installer; the original chat launcher visible in the reference screenshots is out of this comparison. Esbuild also showed that dynamic React imports can expose `createElement` only via the default export; Home uses the verified form. The compiled Astro/Vite package, first-visit shell and chatbot journeys, sitewide visual acceptance and five-run mobile performance remain parent-owned and unverified here. No review link.
