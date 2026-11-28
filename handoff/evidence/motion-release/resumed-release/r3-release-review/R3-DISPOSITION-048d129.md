# Astro preview: release decision and mobile motion evidence

**November 28, 2026 · NT-ASTRO-1128 · Decision: hold the preview.** The local Astro app remains at `048d12980ee8e27a6464d7ff27761f911294d46f`, packaged build `459d6acdbbcbbe07970eb115c1d200e87c613a09a615148f56784586a3faf3b3`. This decision supersedes the “await independent reviews” action in `CHECKPOINT-048d129.md`; the earlier checkpoint and all original receipts retain their bytes. No app patch applied, shared preview promoted, repository pushed or live traffic changed by this work.

## A repeatable animation difference, not just two dissimilar pictures

On the Workflow Automation page, the original keeps its three decorative rings turning when the visitor scrolls to **Customer support**. On Astro all three elements were replaced, and their elapsed animation times reset to zero, without a selection change. This happened on **both** Astro visits and **neither** original visit.

| Fresh pair, 390 × 844 @2, normal motion | Original first ring | Astro first ring |
|---|---|---|
| 1 | Same element; clock advanced from 2,595.93 to 3,101.73 ms | Replaced; 2,919.91 → 0 ms, 107.4 ms after scroll |
| 2 | Same element; clock advanced from 2,620.99 to 3,128.49 ms | Replaced; 2,905.37 → 0 ms, 98.1 ms after scroll |

Test used the same single scripted browser scroll, viewport, selected option and page-age cue on both packaged sites. The order was original/Astro then Astro/original. It recorded the pre-scroll state, first animation frame, and frames at +250 and +500 ms. These are live DOM/CSS animation clocks, not new screenshots, a literal finger gesture, or site speed measurements. Both source revisions use the identical `src/showcase.css` blob `7e0540435334a8dd66d564dd1c49078d348adf49`. On Astro the section changes from the server-rendered elements to an active client surface; see `inner.ts` and `surface.ts`, not just the stylesheet. This explains a reproducible difference on this route; it does **not** classify the other sampled intro, gallery or transition frames.

**Evidence:** `parent-motion-entry/runs/e5eb7903-88c7-4485-9ed7-725880ab18f5/receipt.json`, SHA-256 `7935d83f71131ad1c5a45db62560269aa202a57c2121fe808aed09854d20f648`. All four document hashes, mount identities, lock releases and socket audits were checked. The physical diagnostic exited **1** for the reproduced difference; its eight offline decision controls passed. Motion owner assigned separately in `deleg_4849a855`. Accept a future fix only when both ring timelines remain continuous on entry **and** intentional service changes retain their original animation and keyboard behavior.

## The two R3 proposals

| Proposal | What still holds | Why it is not fit for a packaged trial |
|---|---|---|
| First pricing choice | 51/51 component checks; 84/84 frozen fragment names, bytes and integrity strings match. The fully parsed, unhydrated component selects Website Design Complete at **$2,499**. | The same Websites click **before the service-panel start tag** throws and leaves a usable **$999 Branding** link. An enabled Compare button stays closed with React unavailable. A separate stress control found stale Toronto attribution after removing the market and reselecting. Wrapper cost is **+53,307 gzip bytes**; it is not a timing result. |
| Worksheet new-tab evidence (tests only) | 26/26 unit checks with zero skips; the two later-body substitutions are rejected. Both previously observed real Ctrl-click and middle-click tabs retained editable notes. | The independent controls and parent replay distinguish correct request-bound binary data from decoded text or missed early events. Decoded-only and missed first ID return **UNVERIFIED**; identified wrong bytes return **MISMATCH**. Neither real gesture yielded a first-body digest. This is not evidence of lost notes. |

Both independent verdicts are **REQUEST CHANGES**, not pending. The parent replayed the pricing parser probe and the unchanged worksheet review programs; neither patch was applied. The contributor's full slice type-check timed out; a separate reviewer check produced zero semantic diagnostics on the three changed TypeScript sources only. Don't treat it as a project type-check.

- Pricing: `independent-pricing/REVIEW.md`, `probe.cjs`, `probe.log`; patch SHA-256 `88d2403997f696721183baed3f36420be5d58304df813591185584aeb2812b8b`.
- Worksheet: `independent-worksheet/review.md`; fresh parent replay `parent-replay-1f3e7239-6cf2-48c6-b151-b8a0da1d81b2/{offline-results.json,adverse-results.json}`; real historical test `parent-validation/native-runs/b2f817cf-bbf0-4bbb-b003-72b900f55a51/receipt.json`; QA patch SHA-256 `278b6708fd445534b1c1cffae60032b3d2dc7a41e8cf8ae5f5fc05fc87c54b23`.
- Corrective assignments: `deleg_ead33bc6`, separate pricing and worksheet owners. Their outputs require independent review and parent verification. No repeat-as-is, refetch, manual count event, or public test.

## Remaining decisions

| Item | Why it stays open or closed |
|---|---|
| Static publication and routes | Closed for this exact build: 178 canonical pages, 398 redirects, 84 pricing fragments and 575 protected files pass static checks. 178 route behavior tests passed: 177 naturally delivered primary documents and one separately hash-verified document. Do not recrawl the unchanged site. |
| Journeys/privacy | Thirteen selected flows, seven offline booking checks and one stored synthetic Toronto lead are preserved. Strict run exit 2 remains: its console guard failed. Nine separate negative controls prove zero transport in those cases only. In the **new** motion test the guard denied two original count POST attempts before transport and two Astro analytics-reader GET attempts; neither establishes collection. No affirmative analytics decision exists. |
| Other visual parity | The prior 69 screenshot pairs had 38 differences, 31 exact matches and no missing pairs. Six differences were substantive in their captured frame. Only the specific workflow ring behavior now has a matched, repeated clock diagnosis. Remaining intro/selection/transition differences still require disposition. |
| Five-run cold mobile comparison | No accepted exact-build pair, UI sign-off or `current-pair/ready.json`. No new benchmark or approved medians for transferred JS, LCP, CLS or TBT. |
| Independent rebuild and handoff | Read-only preflight at **14:29 UTC**: **1,526,939,648 B free** on C:, **2,874,812,349 B needed** (short **1,347,872,701 B**, rounded up **1,286 MiB**). Separate authorized working allowance remains **850 MiB** vs recommended **1,984 MiB** (+1,134 MiB). Independent checkout still `6725852`; no cleanup, install, final review URL, private-repo handoff or cutover. |

**Next integration owner: Hermes.** Review only changed proposals, recheck the decisive failures on the exact new package when eligible, and preserve the separate human decisions for privacy, rebuild resources, performance collection and cutover. No business or performance result is claimed here.
