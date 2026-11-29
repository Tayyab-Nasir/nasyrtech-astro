# Matchday Pass browser checks

From the repository root, run `npm ci`, `npm run build` and `npm run preview`. Leave the server running while testing from a second terminal. These checks request local pages and static assets. The enquiry test replaces its submission in the browser with a synthetic receipt.

The runner uses Python 3.11 or newer. [uv](https://docs.astral.sh/uv/) installs the pinned test dependencies into an isolated environment. Put FFmpeg and ffprobe on PATH for the media checks. The full run below uses the installed Chrome browser. For the alternative Playwright headless shell, install its matching browser once.

```powershell
uvx --from playwright==1.58.0 playwright install chromium --only-shell
```

For the complete run, put axe-core in a temporary directory and give the runner its path.

```powershell
$auditTools = Join-Path ([IO.Path]::GetTempPath()) 'matchday-a11y'
npm install --prefix $auditTools --no-save --no-package-lock axe-core@4.14.0
$axe = Join-Path $auditTools 'node_modules/axe-core/axe.min.js'
uv run --script qa/matchday-pass/verify.py --base http://127.0.0.1:4871 --suite immersive --channel chrome --axe $axe --output qa/matchday-pass/astro-immersive-results.json
uv run --script qa/matchday-pass/verify.py --base http://127.0.0.1:4871 --suite demo --channel chrome --axe $axe --output qa/matchday-pass/astro-demo-results.json
```

The runner defaults to `http://127.0.0.1:49173`; pass `--base` for the Astro preview, normally port 4871. The `immersive` and `demo` suites cover the stadium journey and step-by-step booking. The historical `site` suite fingerprints the earlier React host and is not an Astro acceptance check; use `npm run test:astro` and `npm run verify:seo` for this host. Use `--match "raycast"` for a focused run. The example uses installed Chrome with its normal graphics driver. Omit `--channel chrome` to use the installed Playwright headless shell. Omitting `--axe` skips that automated scan. A failed check exits with code 1.

The sitemap comparison uses the URL sets from the three published v94 sitemaps on 29 November 2026. The counts and fingerprints are in `site_checks.py`. The comparison removes the two proposed new pages from the main sitemap before checking against the baseline. It runs offline against the built files.

The existing-page comparison fingerprints the server-rendered body inside `#root` on 171 routes. On two workflow pages it also validates matching SVG references and normalizes React’s generated filter IDs. It checks the preceding project up to its new next-project link. The Portfolio, Case Studies, Resources and sports-club guide placements are tested separately.

The renderer checks click real pixels on the WebGL canvas, sample the gold highlight around projected block edges and compare the rendered pitch, rear rows, canopy and floor. The camera position stays fixed during a full horizontal turn. A separate check compares the West tunnel exit bearing and field of view with both goal positions. Captures use the running browser viewport.

The landing check drives the document with a real mouse wheel. At 16 positions it captures both the pixels sent by the video decoder and a screenshot of the visible stage. It returns to an earlier frame, holds it for 900 milliseconds and compares the last one percent of the flight with the live map. A single large wheel event must present intermediate frames before the map becomes selectable. Activating the focus-only Skip to content link by keyboard must reach the map immediately. Separate desktop and portrait checks complete the flight and book a specific seat with WebGL disabled. The phone uses native touch gestures. A failed-film test follows the live stadium camera past the West touchline and centre circle. The landing check also verifies the header artwork, NasyrTech link and tab icon.

The media check decodes every frame of both served MP4s with FFmpeg and verifies their timestamps and visual differences. With `--artifacts`, the runner records a separate 1280×720 browser session driven by 154 real wheel events. Chrome supplies the composed page frames and their presentation times. The resulting [scroll recording](captures/scroll-preview.mp4) runs through the tunnel, reverses during the rise and finishes by hovering the North Stand. To record it again, add `--match "continuous native wheel"` to the full command.

With Chromium's reduced-motion preference, the plain URL follows scroll directly and turns off eased seat transitions. The checks also exercise the still-view URL and confirm that an explicit full-motion URL animates the 3D stand and seat transitions. The narrow touch test opens `?motion=full` with the OS preference set to reduce.

To compare scroll presentation, run `uv run --script qa/matchday-pass/scroll-smoothness.py --base http://127.0.0.1:4871 --end 0.97`. It sends 70 wheel inputs and measures distinct video frames presented by Chrome on desktop and an emulated phone viewport. Compare runs on the same machine; the phone measurement uses wheel input and does not replace a physical touch-device test. The saved before-and-after results cover the 60 fps revision.

Camera coordinates in the report are metres east, metres above the playing surface and metres south of the centre spot, in that order. The test converts the venue plan’s north-positive survey coordinates before comparing them with every rendered seat. The tunnel report records the north goal to the left and the south goal to the right of its forward axis.

The JSON records engine versions, observed geometry draws, camera positions, field-of-view measurements, local screenshots and individual outcomes. Phone checks use Chromium touch emulation. Accessibility results cover the reported rules and states. Incomplete automated rules remain visible in the report for manual review.
