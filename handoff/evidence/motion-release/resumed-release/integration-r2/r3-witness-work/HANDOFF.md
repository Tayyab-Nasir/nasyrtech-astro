# R3 QA handoff — not physical acceptance

Base `048d12980ee8e27a6464d7ff27761f911294d46f`, build `459d6acdbbcbbe07970eb115c1d200e87c613a09a615148f56784586a3faf3b3`. Patch hash in SHA256.txt. `git apply --check` passed in W; applied only to the disposable apply-check tree. No browser, listener, mount, installer, remote or application state was touched. Parent retains all eight prior gesture observations; their two first-payload claims remain unqualified.

From W, **only after parent authorizes the patch and verifies the unchanged qualified mount**, with the existing shared browser lock used by the runner:

```bash
python -B tests/astro/worksheet_first_browser.py --package .astro-local/10f6be22-7fc7-4d84-ba74-5d46a57af855/package --port 52987 --cases new-tab middle
```

Require two distinct new targets, matching first request/loader/bodyRequestId, native document hash, wire status 200, retained edited notes, and no unexpected requests. A late discovery or attachment, legacy child session unsupported, missing raw request/reply/status or complete trace, ambiguous target, 304, redirect, evicted/empty or decoded-only body yields no certificate. CDP may return only text for HTML. The existing safety route, if it has already intercepted a document while the native gesture is armed, aborts rather than re-fetching, substituting a fulfillment or forwarding an uninspected redirect; report that case as UNVERIFIED. Mismatched positively identified bytes are a failed comparison, not a passed or missing sample. Never rerun via URL/reload to fill a missing receipt.

Offline tests: `cd apply-check/tests/astro && python -B -m unittest -v worksheet_witness_test native_popup_witness_test`; from the artifact root, `python -B independent_replay.py`. Red and green JSON contain real exits and stdout; independent.check and installed driver's extracted callback are unchanged. The overlay supplies only target, session, and request-keyed Network capability missing from the old doubles; never uses the historical sibling profiler. `fixture-line-map.txt` enumerates each changed fixture line. The positive test is deterministic transport evidence only, not measured Chrome delivery.
