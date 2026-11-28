# Numeric USD package release — QA

## Scope

Replaces the prior custom-quote packages with numeric USD prices for all 85 specific services. Each service has Focused, Complete and Connected packages with bounded quantities, inclusions, review rounds, delivery estimates and relevant cost exclusions. Reference research is recorded in `docs/PRICING-BENCHMARKS-2026-10-10.md`; `src/pricing-data.ts` supplies the UI, service FAQs, Contact selection/export and structured data.

## Build and document checks

- `npm run build` passes TypeScript, production bundling and pre-rendering of 123 pages plus the 404 document.
- `npm run verify:seo` passes 123 unique title/canonical/H1 checks and 5,911 internal links.
- All 85 services expose three matching USD Offers on the pricing page and their dedicated service pages: 255 packages total. Checks validate positive ascending prices, scope descriptions and monthly/project/setup billing units.
- No obsolete custom-quote copy appears in shipped HTML. Existing public attribution removals, card-only portfolio presentation, on-demand client films, captured website media and the seven-service homepage sequence remain covered by the existing regression checks.
- `docs/pricing-package-inventory.csv` is generated from the built pricing OfferCatalog, with all 255 amounts and inclusions.

## Rendered interaction checks

- All seven category tabs update to their service-specific prices and preserve the URL selection.
- Expanding inclusions reveals the extra deliverables; upgraded quantities replace lower-tier caps, including SEO article counts, API counts and correction windows.
- Keyboard End/Home/ArrowRight navigation moves the active service and keyboard focus correctly.
- Selecting Complete for Game concepts opens Contact with the correct service checked, package name, $999 one-time price and scope summary. Preparing a synthetic QA brief reports a local download initiation and no submission. The export includes the selected package's actual price, billing unit, scope, delivery, reviews, inclusions and cost notes.
- A specialist mobile-app service FAQ displays $4,999 / $9,999 / $19,999 and its service-specific exclusions, with a working link back to its selected pricing tab.
- Layout inspected at 1440×1000, 1024×768 and 390×844. No document overflow; mobile stacks the cards and keeps the selected service tab in view. Large $24,999 prices fit their cards.
- Motion-off preserves readable headings, full pricing and interactive tabs. Existing heading rolls, springs and pixel interactions remain available with motion enabled.

Screenshots are in `assets/qa/priced-packages-2026-10-10/`. Final production-version, public-page and backup evidence is recorded in the release handoff in the Obsidian vault after publishing.

## Continuing setup

Contact remains a local brief download because no receiving email has been configured. Actual LinkedIn, Facebook and Instagram URLs are still pending. Pricing selection does not take payment or create a subscription.
