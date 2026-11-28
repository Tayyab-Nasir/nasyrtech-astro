# NT-ASTRO-1128 · inner visual interactions

**Source fixes; packaged browser acceptance belongs to the parent.** Based on `3c86c359a943b0aaedd5ce59b186818ca914fb12`; original `92e33375410cece68bb5a7cb776e7bf1292bd0d8`. No build, browser, socket, deployment, credential, CSS, editorial, index or sealed-reference change.

| Interaction | Diagnosis and discriminator | Fix |
|---|---|---|
| Concept wordmark | The frozen probe holds one `img` throughout its scroll. The real old `installInner` / `surface.ts` path removed its section during near-entry and installed a different, connected image with the same source. Offline baseline: `saved.isConnected=false`, `saved===current=false`, current connected. This proves staleness, **not** that the live replacement never animated. Historical VORA min/final opacity was `0/0`; the frozen original control was `0/1`. | Animate the published image itself on its first 70% intersection, using the original opacity `0→1`, authored translate `28px→0`, 1.4 s and cubic-bezier(.22,1,.36,1). No hidden SSR style, React replacement, or repeated reveal. Reduced/disabled motion or intro suppression leaves a visible still; cancellation restores it. Existing shell typography and case film are untouched. |
| Vancouver project | The strict result found 96 cells but no armed field at its 250 ms check. The published link starts with **zero** cells, outside a React island. In the real old native handler, the same connected link has 96 cells immediately; arm is false on gesture, false after one controlled animation frame, true after two. A populated-but-unarmed control stays unarmed indefinitely under the old early return. The receipt did not record frame delivery: it does not establish that the historical link was permanently inactive or that the grid was prepopulated. | Generate or adopt the grid on the first pointer entry / focus, resolve the existing CSS hidden state once, then add `is-armed` in the same task. No timer, duplicate cells, flat opacity override or link interception. Authored transition, incoming/outgoing diagonal delays and non-market two-frame scheduling remain. Active focus at module arrival is handled. |

## Reproduce (from `motion-integration`)

```sh
node --import tsx --test tests/astro/inner_visual_concept.test.mjs tests/astro/inner_visual_pixels.test.mjs
node --import tsx --import ../evidence/motion-release/fix-inner-visual/read-baseline.mjs --test tests/astro/inner_visual_concept.test.mjs tests/astro/inner_visual_pixels.test.mjs
node ./node_modules/typescript/bin/tsc --noEmit --incremental false -p tsconfig.json
```

Identical checks against the pinned baseline: **1 passed, 7 failed** (the unchanged case-index control passed). Fixed source: **8 passed, 0 failed**. `read-baseline.mjs` reads the two old production modules from pinned Git objects in memory, without checkout; non-market case focus is the shared positive control. `red.txt` / `green.txt` retain output and exit status. The tests run real SSR, registration, DOM events, authored pixel CSS, and a controlled observer/animation API; they do **not** claim browser-composited frames. TypeScript no-emit check passed.

## Parent package gate

Run the untouched `visitor-qa/probes_families.py` cases `case-concept` and `markets`. For VORA, sample `saved.isConnected`, `saved===document.querySelector('.concept-wordmark-panel img')`, and both computed opacities in the same frame: detached saved + animating current = stale measurement; same connected node and no opacity range = real inactivity. Require the unchanged opacity range/settled threshold; do not infer physical translation from keyframes alone. For Vancouver, sample the same anchor/effect before and after first focus/hover, `.is-armed`, number of cells, and first/last cell computed opacity during entry and after leaving. A populated but unarmed or permanently transparent grid is not a pass. Repeat Toronto including disclosure and film; keep case index and VORA film controls.

**Inputs:** `../evidence/motion-release/visitor-qa/runs/scratch-visitor-cc697aeb/result.json` (case-concept and markets), `reference-visitor-decf7b99/result.json` (wordmark) and `reference-visitor-38e15c42/result.json` (market). The inspected old VORA and Vancouver document SHA-256 values matched the strict receipt. **Owned application edits:** `src/astro/runtime/inner.ts` (only concept registration), `inner-concept.ts` (new), `inner-art.ts` (pixel preparation). Original `src/ConceptIdentity.tsx` is unchanged.
