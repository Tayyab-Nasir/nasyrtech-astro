# QA-INITIAL-CSS — ready for parent review, not applied

Input `162a9163f7181f2ea6a29932fec8a533fda6e2de`; portable patch **`initial-case-css.patch`** (6,470 bytes; SHA-256 `8245e45cfcdce7433b0a86c1b933065e233b2b2bb1b6a0eeed328fbc4db46bc4`). Only one legacy assertion and its QA-only import/helper change. Existing locked `parse5` and `postcss` are used; no install or dependency change.

**Original layout.** On both WhatsApp Workflow and Email Outreach the sealed original loads two unconditional head stylesheets: `index-DCHmJTcb.css` then `InnerPages-B0a_8M0r.css`. Frozen Astro uses `common-DCHmJTcb.css` then `inner-B0a_8M0r.css`. The two pairs are byte-identical in order (145,549 and 49,785 bytes). `original-layout.json` records the HTML tags, file digests, selectors and declarations. The capture has a 1265:712 frame, a contained image and no transform; the workflow uses a 1fr/1.7fr grid, stacks at 760px, and presents mobile steps in two columns.

**Evidence.** The old verifier exited 1 on the real frozen Astro package and falsely accepted irrelevant CSS at the original filename. The patch tests the actual DOM structure and linked local CSS independently under default and no-JS head parsing at 390, 760, 761 and 1440px. It rejects disabled, alternate, print, preload/JS-only, body-only, unrelated and missing styles; checks image and workspace rules, responsive values, importance and source order. Both real packages pass on both routes; **144/144** unit expectations matched (16 positives, 128 negatives). `red-broad.json`, `red-mutations.json`, `green-mutations.json`. The otherwise unmodified broad verifier **exited 0** on the mounted frozen package: 178 documents, 10,760 links, through the final buyer-FAQ check. **No remaining broad-verifier failure** (`broad-patched.json`).

**Reproduce from `site/`** (legacy and unit-red intentionally exit 1; commands do not change the checkout):

```bash
python -B ../evidence/initial-css-gate/repro.py legacy
python -B ../evidence/initial-css-gate/repro.py unit-red
python -B ../evidence/initial-css-gate/repro.py unit
python -B ../evidence/initial-css-gate/repro.py broad
git apply --check --whitespace=error-all ../evidence/initial-css-gate/initial-case-css.patch
```

Source original `92e33375410cece68bb5a7cb776e7bf1292bd0d8`, seal `71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5`. Candidate mount `656fd9cc-ab91-42aa-98fb-dfa07f65c707`, build `ee0fa7a8d2dd91c23850164f792c9f8e9758ce33cd40991f9155dba3950cf57a`. Only disposable QA source fixtures were written; package and dependency directories were read through junctions. No browser, socket, build, shared-receipt write or Git ref change. Budget details in `summary.json`.

**Limit:** this is a static first-paint stylesheet contract for the approved selectors, not a browser cascade or pixel comparison. To claim visual parity, the parent’s scheduled browser pass should compare both routes before JS at desktop and mobile. Parent owns integration after the active fix.
