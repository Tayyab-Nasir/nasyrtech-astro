# NT-ASTRO-1128 — native quote gestures (offline-tested runner, NOT approval)

From `C:/Users/Asus/NasyrTech/Astro-Migration`, same Windows Python as the parent’s visitor harness:

```
python -B evidence/motion-release/resumed-release/quote-modifiers/test_offline.py
```

Parent only, after independently confirming this exact named profile and the reviewed `evidence/motion-release/side-by-side/repair_pin.py` digest (do not substitute the hash of an unreviewed file):

```
python -B -u evidence/motion-release/resumed-release/quote-modifiers/run.py --qualification repair-048d129 --pin-sha256 574e8324f102c56ee751b98465740e9a41286f47dbd7af9a4dc2fecb01d0097a
```

A later separately qualified profile requires its reviewed registry digest. No overrides for URL, checkout, package or port. The parent operates the mounts; do not hold a second lock while invoking the guarded runner. It does not build, install, start a listener, or promote. The existing browser guard itself acquires the established Windows lock, uses a temporary local proxy sink, audits sockets, and blocks POST and external requests. Mount checks make their usual local identification GETs, never substitute them for document evidence. Reports: `quote-modifiers/run-<UUID>/result.json`; a missing report, nonzero exit, incomplete matrix, or `allChecksPass != true` is **not a pass**. Even a complete pass is not release/UI approval.

Six fresh contexts: original then candidate, each Ctrl+left click, middle click, and keyboard Tab-to-link + Enter. Query-free means entry at `/pricing/`; the first Websites Enter itself selects Website Design and sets the original’s pricing query/hash. The candidate’s one actual PricingIsland GET is held until after the gesture. Read-only snapshots distinguish gated transitional state from an exposed stale quote. The CTA is neither focused programmatically nor reimplemented. For a new tab the original pricing page must retain selected state, URL, history length and foreground focus; the separate contact tab must be background and have a null JS opener. Playwright’s opener identity is reported separately. Keyboard must remain in the same foreground page. Headless focus ambiguity is indeterminate; no tab is brought to front to force an answer.

Provenance: `../first_quote.py`, `../../side-by-side/{replay,repair_pin}.py`, `../../visitor-qa/qa_guard.py`; `../fix-worksheet/worksheet_first_browser.py:26–99` supplies the **only** tracing/chronology implementation. The synchronous guard drives that existing async recorder on its own pinned Playwright loop. Only `Network.getResponseBody` on the proven frame’s exact trace request/loader ID can supply a hash. No Playwright response.body(), URL-based cached-resource reads, network state changes, refetch, reload, fulfillment, or injected navigation. If Chrome no longer has the original bytes, `verified` stays false; trace-confirmed status/length, actual URL, tab states and stop stage remain visible. See `../review-b2/worksheet/review.md` for the rejected driver fallback. Do not use the worksheet witness’s unrelated response-body branch as a substitute.

Offline controls reuse both `../../visitor-qa/runs/first-native-quote-{88abdf57,eea1191d}/result.json` historical ordinary-click runs; they do not upgrade either old result. Other fixture values are test inputs, not physical observations. The original may not support an assumption: inspect the named row’s `stage`, snapshots, events, issues and error before interpreting the candidate. No browser ran to produce this handoff.
