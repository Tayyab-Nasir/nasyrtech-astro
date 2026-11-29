# NasyrTech Astro — start here, Codex

The updated Astro site is on the repository’s default branch, `main`. The [delivery review](docs/ASTRO-DELIVERY.md) records the implementation and preview. The [speed and search review](qa/astro-search/README.md) covers the follow-up. The notes below describe the earlier Hermes checkpoint.

**Work in progress. Hermes development stopped at the founder’s request on November 28, 2026. Codex is the next implementation owner. This handoff is not a deployment or sign-off.**

## What you are taking over

Start from the application at this repository’s root, **not** from a new template. The integrated Astro application comes from `048d12980ee8e27a6464d7ff27761f911294d46f` (Git tree `c4bb170e5b26fe659562d94558415a8369f96b42`). Root `src/`, `public/`, fonts, media, Worker, migrations, tests and lockfile are the actual project. `handoff/` contains additional work and evidence; **the patches there were not applied to the app**. `handoff/FILES.sha256` indexes the archived materials. The production reference is `Tayyab-Nasir/nasyrtech-digital-agency`, initial comparison `489e9e5a6b215e46681e12291896b157466498cf`, later reference `92e33375410cece68bb5a7cb776e7bf1292bd0d8`. The supplied source uses React 19 and Vite 7 with custom prerendering, not Next.js. Do not replace it with newly hard-coded pages. Leave the original repository and public site untouched.

**Founder requirement:** preserve the approved design, copy, fonts, assets, prices, routes, animations, scroll effects, hover/focus states, intro, motion controls and user journeys. Reuse existing React components. Astro should serve the static parts and hydrate only where needed; no redesign, whole-page hydration, or rewritten marketing copy. Keep optional SEO copy proposals separate.

## Get oriented

- Start at `src/pages/[...path].astro` and `astro.config.mjs`. Original motion sources include `src/App.tsx`, `src/MotionExperience.tsx`, `src/ShowcaseExperience.tsx` and their styles. Astro’s bindings are in `src/astro/runtime/`. Use tracked route/content data, not scraped text.
- The checked-in `package.json` commands for an **isolated local** checkout are `npm ci`, `npm run build`, `npm run test:astro`, `npm run test:assistant`, `npm run verify:seo`. `npm run preview` starts the packaged local Worker and static assets after rebuilding on `127.0.0.1:4871` by default. To select a different unused port, use `npm run preview -- --port 52999` (the explicit port must be between 49152 and 65535). Use isolated test data. Read `docs/ASTRO-MIGRATION.md` and `scripts/astro/preview.mjs` first. These commands are orientation, not a claim they ran during this handoff. Prior review used Node 24 and npm 10. Do not use production credentials, API endpoints or a live booking service.
- Paths below start under `handoff/evidence/motion-release/resumed-release/` unless noted otherwise. Read `r6-parent/R6-DISPOSITION-048d129.md` for the last adjudication. The older docs about waiting to create a repo are historical: the founder specifically requested this unfinished handoff. They do not authorize release.

## Verified on the last packaged build — not on the later proposals

| Area | Retained result |
|---|---|
| Route / SEO / assets | 178 canonical URLs, 398 redirects, three sitemaps, real 404 responses, 575 protected asset matches and 84 pricing fragments. |
| Interactions | 178/178 Astro route interactions. Thirteen selected journeys and seven disconnected booking cases passed. One isolated Toronto Website Design **Complete, $2,499** lead was recorded; no real bookings or notifications. The strict journey run still exited 2 (console/network diagnostics). |
| Visuals | 69 paired states at 390, 768 and 1440 pixels: 31 identical, 38 different. No full visual or motion sign-off. The original Flutter full sweep failed once and passed separately; neither run erases the other. |

## First job for Codex: restore the scroll effect the founder noticed

On `/services/workflow-automation/`, scrolling into view on the packaged Astro build **replaced all three ring elements and reset their animation clocks on both measured visits**. The original kept the same elements and clocks advanced. Inspect `r3-release-review/parent-motion-entry/` and **`r4-motion/workflow-orbit.patch`**. That patch passed offline input/ownership checks and independent review **for a local trial only**. It is not in the app and has not been shown to fix the rendered effect. Compare genuine first arrival and scroll entry against the original. Check rings, first and subsequent detail entrances, headings, native focus, reselect/rapid switch, pause/resume and reduced motion. Also verify the original intro, scroll reveals, hover/pointer effects and transitions at the three viewport widths. Leave motion enabled for the normal-motion comparison.

## Other unfinished work

- **Pricing:** on the `048d129` base, the trial sequence is `r4-pricing/pricing.patch` → `r5-pricing/pricing.patch` → `r6-pricing/pricing.patch`. **Do not apply R3 first**: `integration-r2/r3-pricing-work/pricing.patch` is a superseded alternative retained for comparison. R4 applies directly to the integrated base; R5 and R6 are incremental. All are unapplied; read each round’s findings before deciding what to use. The exposed Toronto and ordinary controls preserved focus. Scripted Compare against the still-hidden/inert Toronto component lost the Complete link’s focus. Native visitor reachability was not established. Check the first genuinely operable link and exactly one correctly attributed **isolated** enquiry on any changed build. Do not start a new synthetic patch loop merely to make a modeled test green.
- **Worksheet:** two real modifier-opened tabs retained edits, but the exact first document response was not proven. The retained observer cannot distinguish unchanged history from a late change through shutdown. The R6 investigation closed negatively: ten rows withheld verification; no accepted first-response claim. Do not rerun the same observer. See `integration-r2/r3-witness-work/`, `r4-worksheet/`, `r5-worksheet/`, `r6-worksheet/` and the independent reviews.
- **Still unverified:** full animation/visual parity; strict console and affirmative privacy; an independent clean build/restart/rollback; and five matched cold-mobile medians for transferred JS, LCP, CLS and TBT. The historical local storage hold applied to a rebuild; no cleanup, expanded quota or new test permission was supplied. There is no approved public preview or cutover.
- **Boundaries:** use retained receipts; public collection was closed. No production analytics, forms, email, AI, calendar, database writes, deployment, DNS or traffic switch. Keep secrets, local databases and runtime profiles outside version control. The pre-existing untracked `%SystemDrive%/` was deliberately left in place and is not a project input.

Last integrated packaged-build fingerprint: `459d6acdbbcbbe07970eb115c1d200e87c613a09a615148f56784586a3faf3b3`. A verified repository transfer proves custody of source and evidence, not release readiness.
