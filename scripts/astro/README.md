# Local Astro build and review

From `C:/Users/Asus/NasyrTech/Astro-Migration/site` on `migration/astro-local`, using Node 24, npm and Python:

```sh
npm ci --no-audit --no-fund   # first install; uses this checkout's package-lock.json
npm run build                # both TypeScript projects, Astro static build, Worker bundle, local secret scan
npm run test:astro           # no server, browser or R2 evidence needed
npm run preview              # fixed 127.0.0.1:4871; leave this foreground process running
```

Open `http://127.0.0.1:4871/`. `npm run dev` is the build + production preview shortcut, **not** an HMR server. Stop the foreground preview with Ctrl-C before restarting: an occupied port is refused. A restarted preview checks and freezes the current `dist/client` and `dist/server` into a new `.astro-local/<uuid>/package`, with its own empty migrated D1 in `.astro-local/<uuid>/d1`. A later build does not change a running review. Both build and preview print the same artifact ID; only the preview prints its exact review folder. The complete ID, file and Worker digests, source revision and dirty flag are in `dist/server/local-preview.json`.

The local config binds assets and the bundled, unmodified `worker/index.ts`, never a production project. Only local lead capture is enabled. The control process rejects non-loopback TCP, inherits no provider credentials, does not read `.env` files and starts Wrangler with `--local --no-tunnel --no-live-reload`. Do not use the legacy host config, remote Wrangler commands, IndexNow, or the reference listener on 4870 for writes. The legacy Worker API contract is intentionally retained.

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
