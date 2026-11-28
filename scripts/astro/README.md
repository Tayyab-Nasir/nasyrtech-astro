# Local Astro build and review

From `C:/Users/Asus/NasyrTech/Astro-Migration/site` on `migration/astro-local`, using Node 24, npm and Python:

```sh
npm ci --no-audit --no-fund   # first install; uses this checkout's package-lock.json
npm run build                # both TypeScript projects, Astro static build, Worker bundle, local secret scan
npm run test:astro           # no server, browser or R2 evidence needed
npm run preview              # defaults to 127.0.0.1:4871; leave this foreground process running
```

Open `http://127.0.0.1:4871/`. `npm run dev` is the build + production preview shortcut, **not** an HMR server. Stop the foreground preview with Ctrl-C before restarting: an occupied port is refused. A restarted preview checks and freezes the current `dist/client` and `dist/server` into a new `.astro-local/<uuid>/package`, with its own empty migrated D1 in `.astro-local/<uuid>/d1`. A later build does not change a running review. Both build and preview print the same artifact ID; only the preview prints its exact review folder. The complete ID, file and Worker digests, source revision and dirty flag are in `dist/server/local-preview.json`.

The local config binds assets and the bundled, unmodified `worker/index.ts`, never a production project. Only local lead capture is enabled. The control process rejects non-loopback TCP, inherits no provider credentials, does not read `.env` files and starts Wrangler with `--local --no-tunnel --no-live-reload`. Do not use the legacy host config, remote Wrangler commands, IndexNow, or the reference listener on 4870 for writes. The legacy Worker API contract is intentionally retained.

For a separate worktree, `npm run preview -- --port 49984` selects a free high loopback port (49152–65535); the host, bindings, config and other flags cannot be overridden. Release preflight runs before the build receipt is published, again on standalone preview's input, and on its private frozen package before any listener, migration or Wrangler start. `node --test tests/astro/preview-preflight.test.mjs` exercises refusal with harmless marker files.

## Isolated first-action and one-row checks

From a dedicated worktree with its own clean build at `HEAD`, the following check starts its **own** preview, checks its ancestry and actual mounted package, runs the delayed-island/native-fallback probes, writes one synthetic lead, stops only that preview and independently reopens its D1 read-only. The only shared object is the existing browser-lab lock; no other checkout's scripts, build, dependencies or credentials are loaded.

```sh
python -B tests/astro/hydrated_fix_lead.py --port 49984 --lock ../evidence/astra-r2/browser-lab.lock
# Optional negative real build; leaves no ready receipt. Rebuild afterwards.
python -B tests/astro/rejected_build_fixture.py --isolated-worktree
npm run build
```

For a non-default offering, pricing downloads just that build's integrity-verified static view, rendered from the same component as the React configurator. Native plan links work with the selected city before React arrives. Tabs/compare become available at hydration. If the optional view cannot be loaded, stale links stay inert until React has rendered the requested choice. With JavaScript off the canonical static offer and its original links are unchanged.

## Separate, read-only and synthetic QA

These commands are for the local migration review PC and **are not build dependencies**. They read the sibling frozen `../evidence/astra-r2/` without updating old runs; new evidence is under `.astro-evidence/`. The optional journey tests use the installed Python Playwright/Chromium and frozen cases; only their unrelated global assistant-readiness signal is replaced by the relevant actual slice element. They serialize on the original browser-lab lock. Each conversion submits exactly one synthetic lead to a separately guarded workerd running **this build's** `dist/server/index.js`, never to the preview/reference API. Separate invocations get separate databases.

```sh
python -B tests/astro/compare_public.py
python -B tests/astro/review_http.py     # all documents and linked JS/CSS, listener PID and actual byte hashes
python -B tests/astro/replay_slice.py --only conversion
python -B tests/astro/replay_slice.py --only pricing-keyboard
# Optional independent readback again after a conversion:
python -B .astro-evidence/<timestamp>-conversion/verify_run.py <printed-run-uuid>
```

Check `scope.json`, `independent-readback.json` and `runs/<uuid>/result.json` for the receipt, distinct idempotency key, consent guards, scoped rows and stored SQLite path. No live credentials or outbound mail/calendar/AI are required. Static parity or this conversion does not constitute full migration, visual or performance acceptance.
