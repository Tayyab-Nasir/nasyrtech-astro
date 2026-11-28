# NT-ASTRO-1128 — CDRC first media action

**Result:** Fixed in `motion-integration`, against `be024942aa141f687fb58a009dd363ff05c3a5de`. The first **Full homepage** activation now exposes the original native `/images/projects/cdrc-full-homepage.webp` link without a second click. The new mounted release check is pending; this report does not claim a rebuilt package or a browser pass.

**Evidence and isolation.** `../visitor-qa/runs/scratch-visitor-b3df5b3f/result.json` timed out waiting for `.full-homepage-view a`; `../visitor-qa/runs/reference-visitor-8cbff209/result.json` passed the image/live opt-in/walkthrough and HD/4K checks. The historical trace does not timestamp owner attachment. The offline regression uses the real CDRC route SSR, original buttons, inline prelude, installer and React component. Before the change the **preboot** click failed (`undefined` instead of the image URL); the identical action **after registration with the component held** passed. The former was not in the parser's explicit button list. Two other reds isolated separate handoff issues: the generic remount disconnected the original button between Space down/up; replaying Live selection then a still-visible *local* playback action could activate an external frame. A Space begun on a local launch could also finish on a reused button with a different meaning.

**Repair.** Only authored project-presentation buttons are added to early capture. The case presentation hydrates its existing section rather than replacing its SSR controls. Queued native clicks commit in order against their original node and action; a changed launch mode gets a distinct button. Selecting Live does not create an iframe. Native anchors, text, styles, posters, local playback and the separate HD/4K film component are unchanged. No changes to `Site.astro` or `surface.ts` required.

**Changed paths** (relative to `motion-integration/`):
- `src/astro/native/cold-buttons.ts`
- `src/astro/runtime/inner.ts` (case registration only), `inner-case-arrival.ts` (new), `inner-project-media-client.tsx` (new), `inner-project-media.tsx` (all under `src/astro/runtime/`)
- `tests/astro/inner_cold_controls.test.mjs`, `tests/astro/arrival_interactions.py`

**Green, executed:** `node --test --test-reporter=spec tests/astro/inner_cold_controls.test.mjs`: **16/16**. `NODE_ENV=production node --test --test-name-pattern=CDRC tests/astro/inner_cold_controls.test.mjs`: **6/6**. Tests cover the separate arrival windows, actual source/image hrefs, independent repeated activations, Enter/Space, focus, modified/middle navigation, explicit embed and close, local native video, and stale consent. `node node_modules/typescript/bin/tsc --noEmit --incremental false -p tsconfig.json` passed. `python -B tests/astro/arrival_interactions.py --help` parsed all three new cases. JSDOM models the browser-generated keyboard click; it does not prove physical activation, network delivery or playback time.

**Mounted handoff (parent only).** From `motion-integration/`, set `PACKAGE` and `PORT` to the parent's newly built, identity-verified loopback review, then run:

```bash
python -B tests/astro/arrival_interactions.py --package "$PACKAGE" --port "$PORT" --lock ../evidence/astra-r2/browser-lab.lock --output ../evidence/motion-release/fix-case-arrival/mounted.json --cases case-media-preboot case-media-leaf case-media-space
```

The checks independently hold the boot script, the real project component, and the component across physical Space down/up; each requires the named request to have been held. Then rerun the unchanged `case-media` visitor oracle for actual video-clock/HD/4K behavior. No browser, server, ports, public network, shared site build, Git index or protected reference was used or modified by this repair.
