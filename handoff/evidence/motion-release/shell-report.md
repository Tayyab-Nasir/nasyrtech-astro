# NT-ASTRO-1128 / Task 2 — shell

Scope: the shell in `motion-integration`, based on `89bd1e255c9c5facbb2c38ce4e4913ccc60421e6`. The shell-only fixture uses the real common state, real shared React surface and original components against the immutable interim's SSR/CSS, not a fake successful mount. This is not a claim about a combined Astro release build.

## Source and tests (all paths relative to `motion-integration/`)

- `src/astro/runtime/shell.ts`: sitewide installer; session-based first home visit, footer replay, native modal, focus/overflow/fragment restoration and bounded fail-open. Page motion and inert state stay in the shared state. Owns no page root.
- `src/astro/runtime/shell-intro.tsx`: narrow adapter for the **original** live `BrandIntro` and its lazy `InteractiveBrand`/`BrandDepthScene`, through the shared React provider.
- `src/astro/runtime/shell-still.ts`, `src/astro/runtime/shell-still-markup.ts`: exact original motion-off rendered frame without downloading a React scene or renderer; original 150 ms presentation + 100 ms exit, session mark, skip, and keyboard containment.
- `src/astro/runtime/shell-engine.ts`, `src/astro/runtime/shell-timeline.ts`: one actual Lenis instance, shared scroll driver, native dialog stop/resume, original hero transforms, one-shot reveals and scrubbed manifesto. Timeline nodes rebind on section takeover; inactive/intro states revert and detach.
- `src/astro/runtime/shell-pointer.ts`: pointer-intent cursor and original-parameter motion springs for still-native magnetic controls, with keyboard/touch handling. Component-owned controls remain independent.
- `src/astro/runtime/shell-static.ts`: native reading progress, original-poster footer film, visible static word groups/letter stagger and animated header/menu/footer logos. Respects `astro-island` and `[data-astro-surface="ready"]`. Links, addresses, social attributes, footer and nav remain the prerendered originals, not React replacements.
- `tests/astro/motion_shell_browser.py`: differential keyboard, navigation, timing, animation, asset and failure-path checks. Only the original exclusive one-byte lock; GET/HEAD only to the selected loopback origin, `/api/`, WebSockets and all other origins denied. Contact and social links were inspected, not followed.
- `tests/astro/motion_shell_fixture.mjs`: esbuild only the isolated shell entry and retain its chunk provenance. No listener, Astro build or shared `dist`.
- `tests/astro/motion_shell_still.test.mjs`: deterministic original-component SSR comparison, including namespaced IDs and references; `--print-source` regenerates its TS snapshot.

## Real pre-implementation RED

From `C:/Users/Asus/NasyrTech/Astro-Migration/motion-integration`:

```sh
python -B tests/astro/motion_shell_browser.py interim --case intro --case menu
python -B tests/astro/motion_shell_browser.py reference --case intro --case menu
python -B tests/astro/motion_shell_browser.py interim --case motion --case deadline
python -B tests/astro/motion_shell_browser.py reference --case motion --case deadline
```

The first pair ran with the then-default case set (`intro,menu`); the second used the explicit flags above. Both printed `interim=1 reference=0`. At `:4871`, no focused Enter button/intro existed, the modal did not open, root motion stayed `off`, and the natural deadline observer expired after 13 s: 0/4. The sealed original on `:4873` passed 4/4, including 102 distinct hero transforms, 18 reveal transforms, a 5,424 ms live opening, and `#about` at y=32. These are historical control observations, not claims that either mounted site was changed. The generated still-frame test also went RED on missing `shell-still-markup.ts` before the actual original render was checked in.

## Reproduction / focused verification

```sh
node --test tests/astro/motion_shell_still.test.mjs
node tests/astro/motion_shell_fixture.mjs real
python -B tests/astro/motion_shell_browser.py fixture --fixture-dir ../evidence/motion-release/shell/fixture-real --receipt
python -B tests/astro/motion_shell_browser.py reference --receipt
```

Offline transitive type check used the project config, only the eight shell roots, no emit and no writes (not the full build):

```sh
node --input-type=module -e 'import ts from "typescript"; const c=ts.readConfigFile("tsconfig.json",ts.sys.readFile);const cfg=ts.parseJsonConfigFileContent(c.config,ts.sys,".");const files=ts.sys.readDirectory("src/astro/runtime",[".tsx",".ts"],undefined,["shell*"]);const p=ts.createProgram(files,cfg.options);const ds=ts.getPreEmitDiagnostics(p);console.log(files.length+" shell roots; "+ds.length+" transitive diagnostics");for(const d of ds)console.log(ts.flattenDiagnosticMessageText(d.messageText," "));process.exitCode=ds.length?1:0'
```

### Final measurements

**12/12 real-provider fixture; 9/9 current-reference cases; 1/1 still-tree test; 8 shell roots, 0 transitive TypeScript diagnostics.** The three fixture-only cases deliberately held or denied actual chunks (intro module, shared renderer and a stalled import without input). The reference has no shell-fixture chunks to sabotage. Browser commands exited `focusedFixture=0 currentReference=0`.

| Observation | Isolated candidate | Immutable original |
| --- | ---: | ---: |
| Live intro, mount to actual removal | 5376 ms | 5431 ms |
| Real WebGL draw calls to the displayed intro canvas | 3328 | 2938 |
| OS reduced-motion intro, actual removal | 281 ms | 309 ms |
| Paused-motion footer replay | 308 ms | 288 ms |
| Distinct hero / reveal transforms | 167 / 33 | 111 / 35 |
| Deep-link `#about` top after exit | 32 px | 32 px |

- Both targets passed actual keyboard skip/tab wrapping, focus restoration on fresh entry and replay, native modal navigation, and switching the OS to reduced motion **during** a live opening. On scroll the manifesto colors changed, progress advanced, the footer film played then paused, and hover produced real cursor and button spring movement.
- The fixture's shared `scrollToY(1050)` produced 71 distinct scroll positions; with motion paused it returned immediately at y=400. Lenis stopped while a real menu was open and resumed on Escape. The intact legal-page title rolled without a hydrated section; before pointer intent **Lenis alone** was fetched among measured heavy libraries. The reduced opening fetched none of them. These are shell-only measurements, not aggregate release budgets.
- On `/contact/?market=toronto` all 46 header/menu/footer anchors matched in destination, target, rel and accessible label, before/after the motion control; SHA-256 `f519e19b29536f2baabc9a5aa85103adc1024f697fb575e5950c8d6097aeec3d`. Four studio locations, five social profiles and the native FAQ, mail and telephone links were checked without contacting them.
- Blocking the shared renderer was independently RED with the page still inert at 1,500 ms. After observing the same shared import's rejection the test passed within the 1,500 ms assertion, without waiting for the watchdog. A held intro followed by Escape restored the actual invoker and its previous `overflow:clip`; without any input the watchdog released the stalled page (observed at 5414 ms). Reproduce this fail-path slice with `python -B tests/astro/motion_shell_browser.py fixture --fixture-dir ../evidence/motion-release/shell/fixture-real --case blocked-renderer --case blocked-intro --case blocked-stalled`.

Retained output paths relative to `../evidence/motion-release/`: `shell-report.md` (this report), `shell/baseline-red.json`, `shell/fixture-focused.json`, `shell/reference-focused.json`, `shell/fixture-real/chunks.json`. The latter is the exact list of 19 isolated esbuild outputs; temporary JavaScript blobs and the early stand-in were removed after verification. Recompile the fixture before replay. WebSockets and API/remote requests were blocked before dispatch (see `guardDenied`); no external service or production submission was used. An initial 10-second lock wait returned `Shared browser lab is busy` without launching Chrome; the completed suites used the same lock with a bounded 90-second wait.

## Integrated checks remaining (parent)

Run the parent-owned Astro production build once with actual boot/layout, section enhancements and assistant together. Re-run shell journeys on that package, check fresh/returning home, 404 and all canonical routes, and capture coordinated 390/768/1440 visual comparisons. Verify actual post-takeover hero/scroll/reveal timing, reduced and motion-enabled preference changes, active modal/assistant locks, all 14 journeys + 7 isolated booking contracts and the agreed motion-on five-run mobile budgets. No release approval, deployment, source upload or interim review link. No source outside the eleven listed paths, Git index/commit, server, production endpoint, journal, or shared build was modified by this task.
