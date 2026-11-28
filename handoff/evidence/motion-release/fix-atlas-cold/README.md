# NT-ASTRO-1128 · Cold service-area atlas

Worktree: `C:/Users/Asus/NasyrTech/Astro-Migration/motion-integration`. Reviewed atlas: `06adced10e4757076c18c1a2188b5cf96fca56b5`; read-only original: `92e33375410cece68bb5a7cb776e7bf1292bd0d8`. Source-level result only: no site build, physical browser, D1, external coordinate navigation, or remote endpoint was used by the atlas owner.

| Observation | Reviewed atlas | Fixed worktree |
|---|---|---|
| One Flat map press before boot: immediate / first connected React tree / settled | globe / globe / globe | map / map / map |
| One Flat map press with component held | globe / globe / map | map / map / map |
| All guide + city + coordinate/citation fields, separately before boot and during leaf hold | 1/41 in each phase | 41/41 in each phase |
| Correct city, mode and restored focus on independent first mounts (alternating phases; city select, guide or source focused) | 14/41 | 41/41 |
| Dubai coordinate anchor retained focus across replacement | No | Yes |
| Original-component/DOM suite | 2 pass, 6 expected failures | 8 pass, 0 fail |

The original React page was operated to derive the oracle; it was not synthesized from candidate markup. For Dubai the guide is `/service-areas/dubai/`, the label is `Explore guide for Dubai`, the displayed coordinates are `25.08° N / 55.31° E`, and the citation is GeoNames `292223` (read, never followed). The real candidate parser, boot, route registration, leaf and surface renderer ran. A captured append records first connected state before draft/event replay. The DOM fixture does not claim to simulate GPU/canvas rendering, physical scrolling or real new-tab navigation.

The existing route-specific `atlas-start` script handles the source controls directly. The alternate SSR viewport comes from the same `AtlasViewport` in an inert template; it is swapped only on genuine map intent and does not claim renderer readiness. There is no extra focusable copy or global key handler. The live surface seeds its first state from the surviving page. The Three/Fabric renderers and viewport match the original byte-for-byte. All 23 publication field projections plus normalized verbatim text matched before/after for this isolated route fixture. Separately gzipped fixture sizes increased by 2,263 bytes of SSR and 914 bytes of parser; these are not whole-package transfer measurements.

**Changed source:** `src/ServiceAreasPage.tsx`, `src/astro/native/atlas-start.ts`, `src/astro/runtime/inner-area-atlas.tsx`. **Tests:** `tests/astro/atlas_cold.test.mjs`, `tests/astro/atlas_first_fixture.mjs`, `tests/astro/atlas_first_action.py`. No common boot/layout/cold-button changes are needed for this fix. No atlas changes staged or committed.

## Replay from the worktree

- `python -B ../evidence/motion-release/fix-atlas-cold/replay-offline.py` replays the historical/candidate fixtures and writes the observed states and transcripts here. Expected historical exit 1; fixed exit 0; overall replay exit 0. Files: `before.txt`, `after.txt`, `before-states.json`, `after-states.json`, `verification.json`.
- `NODE_ENV=production node --test --test-name-pattern='ordinary Flat map' tests/astro/surface_recovery.test.mjs` — existing key-default regression passed. `node node_modules/typescript/bin/tsc -p tsconfig.json --noEmit --incremental false --pretty false` and scoped `git diff --check` passed.
- **Parent only, under the existing browser lock:** `python -B tests/astro/atlas_first_action.py`. The default six scenarios include an actual preboot pointer click, leaf-held Space activation, synchronous Dubai citation checks without following it, first live mode/focus, painted real Fabric canvas, plain/modified/middle guide navigation and no-JS directory navigation. To isolate the new checks, add `--scenario preboot-flat --scenario leaf-flat`. Use `--baseline-06adced --scenario preboot-flat` for a historical mode failure and `--baseline-06adced --scenario new-tab` for a historical coordinates failure. Both browser fixture variants compiled and the driver parsed; no physical run is claimed. The parent's packaged Three/Fabric/WebGL-fallback and performance checks remain release gates.
