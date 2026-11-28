# NT-ASTRO-1128 — privacy: offline checks pass; affirmative gate CLOSED

Revision `6725852be1d5f5a761d16ecd5f57b5129a60dfad`, build `9db46498b1cf20c1b8fb6ff7db4ccc45c1f44a932dd0aa8eb61f39f6781c7b5f`, review `799f330c-8764-44cc-bcf3-32e3fe89ae25`, nominal `:52986` (never visited). Parent `../scratch-mount.json` SHA-256 `ce6d3b1b0ba113c7de4a956b4c7fe690323d6a37c2ab46c771e98b4f5930c56a` binds the 949-file tree. Our disk replay verified all 88 selected files (7,847,930 bytes), the sole normally denied reader, original sender, Worker, 11 migrations, config and runtime pins. All 88 paths/bytes match the preceding fixture, not the whole preceding package. New manifest `bd4ddba451be273f4521af62eec1813a97dc98dce59a0e1ca02103b2baf7f4b3`; parent-run protocol `7848b99c8b2e19833e5a3aa95b6531fdfaa41b8e061bf6e8d2323da508c8394d`. `contained.patch` shows only changes to local copies of the old policy and gate; the archived evidence, shared guard and app were not edited.

**Results:** nine packaged-JS negative cases had zero transport calls in memory. Three current Python tests and six inherited historical tests passed. Strict/no-JS/off/GPC/DNT/legal phase denials were checked as policy, not browser observations. The two frozen historical suites each had 27 suite-wide reader denials, zero count POSTs, no count rows, and a consent timeout (12/14). Neither a timeout nor the archived GPC Worker 204 with zero delta is a successful opt-in. No browser, server, service worker, network, POST, provider, database write, spend or UI acceptance. No current affirmative HTTP result or stored delta. Full commands and actual stdout: `offline-tests.txt`.

Safe replay from the migration root (all offline):
```sh
D=evidence/motion-release/resumed-release/privacy
python -I -B "$D/replay.py"
python -I -B "$D/test_offline.py"
node --no-warnings --experimental-vm-modules "$D/negative.mjs"
python -I -B "$D/consent_gate.py" preflight
```

**Decision remains with coordinator + privacy owner.** See `HUMAN-DECISION.md`; no decision or run claim was created. Only after authenticated approval AND independently enforced containment, the designated parent operator alone can use `python -I -B "$D/consent_gate.py" run --decision-sha256 "$AUTHENTICATED_DECISION_SHA256"`. This is not an instruction to run now. Never use the prior SHA or authorization. No broadened shared permission, live analytics, release, or suite credit.
