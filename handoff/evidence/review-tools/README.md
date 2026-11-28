# NT-ASTRO-1128 · Independent, offline preview QA

Open **[delivery/START-HERE.md](delivery/START-HERE.md)** for the founder summary and linked galleries. Its sibling `qualification.json` contains the measured counts, exact commands/stdout/stderr/exit codes, tool/output digests, and before/after input checks. This is a test of the helpers, **not a candidate or release decision**.

## Use

From `C:/Users/Asus/NasyrTech/Astro-Migration/evidence/review-tools` in Git Bash (or change to that directory in a terminal). Verified with the existing Python 3.11.15 and Pillow 12.3.0. Only visual comparisons and the combined qualification require Pillow; the asset classifier uses the standard library. No install, server or internet required. Use `-B` to avoid bytecode writes. Relative output paths are relative to the working directory. Only **new** directories under `review-tools`, outside the inputs, are writable.

```sh
python -B qualify.py --verify delivery                 # read-only; verifies the shipped evidence
python -B qualify.py --out replays/independent-01     # reproduce all positive/negative controls
python -B -m unittest discover -v                     # regression tests only
```

For a later candidate, substitute the actual local paths. The classifier accepts an **already produced, unmodified** strict report; this tool never runs or alters the strict checker. Do not put outputs into the frozen receipts.

```sh
python -B visual.py --candidate ../astra-r2/lab/candidate --out candidates/review-01/visual
python -B assets.py --raw ../astra-r2/parity/reports/candidate.json --dist ../../site/dist/client --lab ../astra-r2/lab/candidate --out candidates/review-01/assets
```

If the files live elsewhere, pass those paths instead. `--dist` must match the strict report's compiled directory; `--lab` must identify the same build root, origin and six served HTML hashes. Optional `--intent local-notes.json` attaches a reason to exact `operation:path` keys, e.g. `{"removed:assets/index-Duf16p08.js":"Replaced by the candidate module entry; owner review pending."}`. No note suppresses a delta or overrides a URL/rights requirement.

**Exit codes:** visual `0` no decoded pixel differences with complete coverage; `1` one or more different pixels; `2` incomplete/invalid. Assets `0` complete input with no reported deltas; `1` strict finding, changed HTML bytes, or stale-reference finding; `2` blocked/incomplete, including a deletion without both supporting evidence sources. Protected findings remain visible even when the helper exits `2`. Individual negative controls intentionally exit nonzero; `qualify.py` returns `0` only when their expected exits **and** assertions all match. Reports are `index.html` + `report.json` (visual), `review.md` + `report.json` (assets).

## What gets compared

- The frozen `screenshots.csv` digest is pinned to the original at `489e9e5a6b215e46681e12291896b157466498cf`. Pair on exact **route path + CSS width + named phase**, not filenames, ordinal positions, or a generic “section 1”. All 6 routes × 390/768/1440 × 4 route-specific cues are required. Missing, extra, duplicate, unindexed and corrupted inputs are reported. Cue, route slug, height and emulated DPR must agree. Screenshots are CSS-resolution PNGs, not CSS size × DPR.
- The complete raster is compared as decoded RGBA, **including alpha**, at zero tolerance. The JSON records per-pair hashes, pixel denominator/count, fraction, exclusive bounding box, and watch-area counts. Binary identical files are decoded/validated but need no subtraction. A changed pair gets a native-size one-bit diff map. Different PNG encodings with identical decoded samples are distinguished from identical files (`encoded_identical`). ICC/profile interpretation, accessibility, responsive layouts outside these viewports and behavior are not inferred.
- Full-size originals/candidates are **referenced**, not copied. The local HTML displays both and offers a 50/50 overlay; click for native size. Move/report-share the workspace with its original and candidate evidence, or links will break. The positive self-run writes **zero PNGs**. The negative writes only its changed candidate and exact map. Baseline/candidate capture brackets and available motion/video data are included. Named cues do **not** synchronize video, WebGL or text animation. Twelve original first-cue brackets were not retained; none are reconstructed.
- Static watches are small fixed **review regions**, not exemptions: left brand/header or intro label for first/settled views; reading-column area for section views. Their coordinates are in each row. Content/background inside a watch can still move, and real problems can occur outside one. No pixels are masked. No candidate is accepted from matching screenshots. Manual reviewer: inspect all flagged pairs, then layout, typography, copy, navigation and media in every route/width/phase, and record unresolved motion or interaction questions separately.

## What asset accounting protects

The strict raw SHA, original summary and **every strict difference object** are retained. Filename inventory reconciles with strict counters; the frozen 767-file catalog, public-source paths, server specs and rights list are verified against the pinned seal. HTML byte changes are listed separately; source-level semantics, canonical URLs, metadata/JSON-LD, credits, visible and accessible text, links/query/fragment, HTTP/wire behavior, downloads, public media/fonts, rights and design/docs are not waived. Public `images/generated/` is still public media, not generated JavaScript. Existing public JS/CSS stays protected. New fingerprint-looking JS/CSS under `assets/` or `_astro/` is an implementation-review **hypothesis**, not proof of intent; ambiguous additions remain protected. Every added/removed/changed implementation path has its own ledger entry. The classifier does not claim to detect legal or semantic changes outside the strict contract.

For removed/changed fonts, the report shows byte-equal candidate paths and, **separately**, the old URL's strict HTTP status, redirect, MIME and returned digest. A 404, wrong-body soft 200, redirect or unavailable observation is not an accepted old URL. New fingerprints do not excuse deleted public URLs.

When assets disappear, static analysis checks the exact candidate build inventory, hashes each inspected HTML/JS/CSS input against strict evidence, resolves local references (including `<base>`, preload, `srcset`, CSS and module URLs), and flags conservative literal filename mentions separately. Comments or basename collisions can produce false positives. CDP analysis reads the existing `performance/<route>/run-01..05/devtoolslog.json.gz` files and counts actual request starts, including failed/blocked attempts; verifier HTTP probes are **not** browser requests. The scanner never visits those URLs. A clean bounded sample does not prove that deferred interactions, computed URLs, service workers, all routes or future requests are clean. Preserve those gaps for later journey review.

`controls.py` labels its tiny HTML/CSS and accounting examples synthetic. The exact strict negative is separately sourced from the frozen checker. `delivery/assets-blocked` describes the **archived** blocked input, not a fresh determination about any current build. No application worktree, server, clocked browser, D1, deployment, public URL or account is used by the qualification.
