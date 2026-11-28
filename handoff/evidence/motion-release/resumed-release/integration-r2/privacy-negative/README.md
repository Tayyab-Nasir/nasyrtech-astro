# NT-ASTRO-1128 · corrected package · privacy-off QA

**PASS for the nine archived negative controls only.** In nine fresh restricted JavaScript realms, the packaged sender attempted zero fetches; the harness also observed zero storage writes and zero query constructions. No affirmative action or eligible affirmative case was exercised or counted. This is not a release decision or privacy exception.

**Recorded session:** `6a1efc7a-79d3-43c9-8a9f-9902c59b4a1a`, 2026-11-28 13:10:43.167–13:10:43.494 UTC, Node `v24.18.0`. `report.json` is the recorded evidence (SHA-256 `85e6e09aa35c67409d40eb6298a4571f6a70b7d5e402331f0379134f3c903040`). `replay.mjs` SHA-256: `99debd7b40abe7feffd7aadb9ae6c50ad26e482b3d70e6451f3251a885701f09`.

| Identity and bytes read | Value / SHA-256 |
|---|---|
| Corrected source revision | `048d12980ee8e27a6464d7ff27761f911294d46f` |
| Build | `459d6acdbbcbbe07970eb115c1d200e87c613a09a615148f56784586a3faf3b3` |
| Package review ID | `10f6be22-7fc7-4d84-ba74-5d46a57af855` |
| Parent `../scratch-mount.json` | `7c428d7cec065489ed669fd45146cca57bdb8dc148ad9049b2bc03e136582bb4` |
| Actual package `server/local-preview.json` | `c3cbf4d1547f1cdb0a37e9f1a3fec21732ac18fda645dba9daede15a3833cf8f` |
| Actual `client/index.html` | `d418dd0425cd4d4604e838494ed13c1719ebf10cd91de4a27eda58c85914701b` |
| Packaged reader `analytics-choice.z_NPeNQQ.js` | `20cef887a46a9a0425be7282564a7e4ea58349ba82c9b1994d1d0a329badba1d` |
| Packaged sender `SiteAnalytics.CbMQUqRK.js` | `6cdf0d1cd3b76668dcdaa4b1b3f86c472bd2474fa38adcc91e84bb9f31e21cc8` |

**Method and observations.** The runner used only named local inputs. It checked the mount against the expected revision, build, package path, review ID, nominal origin and raw hash; checked the real build receipt, landing HTML and unexecuted Worker; and hashed all six modules in the sender's import graph (14,031 bytes). For each case it checked every static import against the expected graph, linked the same verified bytes, then evaluated them. `report.json` records the graph, byte lengths, digests, seeds, page, synthetic storage-key read counts, listener registration/removal and counters for each realm. The fixture list comes from the pinned archival `negative.mjs`; its old package resolver was **not** executed.

Each case installed `installSiteCounts`, invoked the registered `pageshow`, `storage`, `nt:optional-counts-change` and `visibilitychange` callbacks once, and stopped the installation. There was no DOM or real event dispatch. The first six controls were saved Off, GPC, DNT, session veto, unreadable storage and the document write-failure flag. The other three were hidden About, privacy and terms. Some inputs deliberately seed a synthetic saved `on` under a veto, hidden state or excluded route; none granted consent. `fetch` was a realm-local counter that throws, not a transport. Only synthetic storage and an empty query were exposed; no browser storage or user data was accessed.

**Refusal controls.** Flipping one bit of the real reader buffer in memory produced `SHA_MISMATCH`, exit **21**. Substituting the previous review ID, revision, build and nominal origin in the in-memory mount produced `STALE_MOUNT`, exit **22**. Both failed before a case realm started. The negative child and the verifying wrapper each exited **0**. The original inputs were not modified.

**Scope.** All 88 named old fixture paths and hashes matched (7,847,930 bytes read, not copied); the old and current full-client-tree receipt digests differ despite both reporting 949 files. This is not a fresh full-tree or independent outer review-receipt verification, nor a check of what a running port serves. Source inspection only: without a privacy signal or failure flag, if both preference stores return null the reader can return `on`. That condition on a visible eligible page was **not** exercised; the nine cases do not prove first-visit default-off. No real browser, socket, HTTP result, provider, SQLite/row delta, enrollment, application write or public-site observation.

**Read-only replay** (Git Bash; no install, report rewrite, or network):

```sh
cd 'C:/Users/Asus/NasyrTech/Astro-Migration/evidence/motion-release/resumed-release/integration-r2/privacy-negative'
node --no-warnings --experimental-vm-modules replay.mjs verify        # aggregate: 0
node --no-warnings --experimental-vm-modules replay.mjs negative      # nine cases: 0; full JSON to stdout
node --no-warnings --experimental-vm-modules replay.mjs changed-file  # expected refusal: 21
node --no-warnings --experimental-vm-modules replay.mjs stale-mount   # expected refusal: 22
```
