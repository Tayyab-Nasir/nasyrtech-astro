# NT-ASTRO-1128 · R6 pricing focus — off-branch; independent review required

**The same native quote link retains focus in the modeled partial-parse and fully parsed cases.** The old Complete anchor disconnects in the partial case; its actual live counterpart, with the same literal href, owns focus immediately after Compare, after the parser tail, inside `pricing:ready`, and after React adoption. Compare receives no focus event in that schedule. No quote click, link navigation or AT result was synthesized by the new regression.

## Patch and scope

`pricing.patch` is a **4,124-byte LF Git patch** on R5, not a standalone patch. From `048d12980ee8e27a6464d7ff27761f911294d46f`, the isolated replay checked and applied R4 (`27b8151e63a4dd46035d98a4b2e58ad36534da96c80e955c49bbabe2a4ba08f1`), R5 (`19b1c0b76bd070ed666a41e3262c7bbd505825f3b409b22b7ca006292c5a7944`), then R6 (`237c7d54d0a6d390bf9203504c8b0f02c45136d85f9018a5ed3f96370071d25c`) with `git -c core.autocrlf=false apply --no-index --whitespace=error-all --check` followed by actual application at each step. The 35-file slice exactly matched the frozen R5 mini before R6. Only `src/astro/pricing-first.ts` changed: **+22/−6 lines; 8,225 → 9,224 bytes (+999)**. SHA-256: `b567b2841f9601a3c38a01c4cbd0cad4dbed658c57faf68a2d3aeeaccdc5e723` → `afe04d6ee180f09a52b218fadb5afa1aef95d4f2c606b2f91352ecf81f93d756`.

The first Compare captures the owner before replacing the same-offer section. For a native link its identity is the literal `href` (market, query order and fragment included), not its label or card index. ID-bearing controls and Compare retain their own identity. The owner must be unique in the original section, disconnected after replacement, and have a unique counterpart in the live section. Focus must have fallen back to `BODY`. Recovery uses `preventScroll` after updating feature rows and ARIA; it neither replays input nor schedules a later refocus. Other offer-selection behavior, href construction, markup and data were not changed.

## Measured results

| Check | R5 red | R6 green |
|---|---|---|
| Six frozen independent reviewer schedules | **5/6**, child exit **1**. Partial Complete fell to BODY at four checkpoints; full-parse Complete stayed focused. | **6/6**, exit **0**, no failed checkpoints. ARIA controls one live plan panel, first Space expands to 3/4/5; second Space from actual focus collapses to 3/4/4. Shift+Tab reaches Connected; Tab reaches Explore every service; neither choice is reclaimed at ready. |
| `regression.cjs`: 21 extra schedules | **11/21**, exit **1**, including failure for every tier at the cut, both with and without Toronto. | **21/21**, exit **0**. All three actual tier names are **Focused, Complete, Connected**. Checked exact links with/without `&market=toronto`, partial/full parsing and adoption. Included an unrelated live control; an outside duplicate; missing/duplicate live and duplicate old addresses; another deliberate choice during replacement starting from link, Compare or ID-bearing tab; a later choice before adoption. No quote click. |
| Existing pricing regression and frozen views | Not rerun on R5 here; hash-pinned prior evidence. | **53/53**, no skips. Both 85-offer traversals passed; **84** frozen filenames, response bytes and SRI values matched (**1,740,771 bytes**). The separate broad probe also matched R5’s prior stdout byte-for-byte (including $2,499 Website Complete, market removal/reselection/restoration, and unconsumed click/modified-event witnesses, *not* browser navigation). |
| Types and size | R5 wrapper sizes from archived `../r5-pricing/size.log`. | Changed TypeScript root and its transitive imports: **0 pre-emit diagnostics**. Full worktree TypeScript overlay **not rerun**. Wrapper raw/gzip-9/Brotli: **229,137 / 40,304 / 31,571 B**, deltas **+536 / +209 / +264 B**. Inline scripts: **+536 / +204 / +152 B**. Component fixture only; not full-page transfer or a performance claim. |

### Evidence and replay

- Exact reviewer stdout SHA-256: red `fef0a88f0ed61dfd5dd4491c63fe44cf676b8b0edf670796575a7e7d4f79b37c` (3,013 B, byte-identical to the parent), green `1b589b39a2589585f1dbc7d8c42357bb06644c8b9fb5d359dd5837995cfe51e5` (3,186 B). Both stderr streams empty. Reviewer expectations and schedules were unchanged: only parent-approved source/evidence locators and the helper’s dependent hash changed; green additionally selects the private R6 source root.
- `logs/red-final/receipt.json` (`427656c805fb702b10e240995da23758ed77513577736d7fd212eaf48bf51a54`) and `logs/green/receipt.json` (`90a974319b46440628a225b68f79714f21e975ffabd274a32d24c75a1ea7958e`) record times, all child exits, stdout/stderr hashes and byte counts. Both replay drivers returned **0**; for red that means the expected failures were reproduced. Each raw stream is beside its receipt. `regression.cjs`, `replay.py`, `target-types.cjs`, `make-patch.py` and the patch are covered by `SHA256SUMS.txt`.
- The initial diagnostic in `logs/red/` is retained, not substituted for the clean red. Its reviewer failure was already byte-exact. The first supplemental fixture gave React hydration warnings on full-parse Toronto controls because it changed market *after* canonical startup. Starting those fully parsed market controls on their actual Toronto query removed the warnings **before the application change**. The red supplemental stdout did not change. The historical Astro Markdown deprecation remains visible in the green suite and size output; it is unrelated to focus.

From this **owned** directory in Git Bash, the following creates fresh logs without overwriting the archived runs (use new labels for subsequent review):

```sh
sha256sum --check SHA256SUMS.txt
python -I -B replay.py red independent-red
python -I -B replay.py green independent-green
```

**Boundaries:** Offline component compilation to memory, JSDOM parser and the installed Astro React adapter only. The original serialized island is pinned; supplemental ambiguity/re-entrancy controls modify real fixture elements only inside the model. No browser, socket/listener, install, site build/package, shared dist write, app commit, promotion, release or external spend ($0). Private working directory, profile, AppData and temp were under this evidence directory with both Node guards and a credential-free environment. Largest recorded allocated-file checkpoint including private files: **565,248 bytes** versus the **2 MiB** limit; temporary trees removed. Git HEAD and tracked/index diffs were checked without enumerating untracked files. The known `%SystemDrive%/` was excluded, not inspected or modified; this is not a pristine-worktree claim.

**Next owner: independent pricing accessibility reviewer.** Physical Tab/Shift+Tab, Space/Enter, visible focus and scrolling, assistive-technology delivery/announcements and native navigation remain unverified. Only the parent owns any subsequent packaged trial or release decision; this patch does not clear the separate integration gates.
