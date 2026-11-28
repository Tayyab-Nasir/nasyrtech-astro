# NasyrTech | Website copy for organic enquiries

**Founder review · v1 · November 28, 2026 · NT-ASTRO-1128**

Status: proposals only. None of the wording below is in the Astro comparison build or has been published by this review. Review the unchanged design first. Approving a line approves that wording only, not a deployment, new price or campaign.

## Start with the custom website buyer

Someone arriving on the service page should be able to answer three questions: “What can I buy?”, “Can I see the work?” and “What happens when I choose a package?” The current site already has the package inventory, a CDRC walkthrough, a redesign brief and an enquiry form. Use those before asking for more articles or changing the homepage headline.

**My first choices: W1 (what $1,499 buys), Q1 (which site to choose), and P1 (no charge to enquire).** Review C1 alongside them for proof. These priorities follow the decisions a buyer has to make; they are not estimates of search volume or historical conversion. No analytics access or lead-level data was needed to prepare the suggestions.

| What the visitor wants | Existing route through the site |
|---|---|
| Compare the cost of a custom website | Website design → Compare packages → selected package → project brief |
| See an example before enquiring | Website design → CDRC case study → homepage walkthrough → Plan your project |
| Find out why website enquiries go unanswered | Enquiry handoff guide → workflow automation worksheet → project brief |

## The 9 proposed edits

The original is the current wording of the indicated field as verified against the pinned source and saved comparison output. Text across a line break is shown on one line. Consultation or approval IDs are listed alongside each change. The CSV contains the same edits for row-by-row review.

### W1 · Package paragraph above “Compare packages”

**URL:** `https://www.nasyrtech.com/services/website-design/`

**Buyer question:** What does your entry-level custom website cost, and what does it include?

**Original:** Packages from $1,499 USD / one-time project. Compare the deliverables, production stages and review rounds, then choose your next move.

**Proposed:** Custom websites start at $1,499 USD. The one-time Focused package includes up to five custom-designed pages, a contact form and two rounds of review.

**Why:** Puts the price beside what it buys. A visitor can decide whether to compare packages without opening a second page first.

**Source:** `src/CatalogPages.tsx:91; src/pricing-data.ts:5,13,31,110,233; docs/pricing-package-inventory.csv (website-design / Focused)`

**If approved:** Only website-design. Generate price, page cap and review count from the pricing record; do not hard-code the amount into a shared template. Keep all exclusions and the current comparison link.

### P1 · Supporting paragraph below the pricing headline

**URL:** `https://www.nasyrtech.com/pricing/`

**Buyer question:** Does choosing a package commit me or charge my card?

**Original:** Choose a service. Compare the possibilities. Clear USD pricing. Defined deliverables. Your next move.

**Proposed:** Compare prices in USD and see what each package includes. Choosing a package adds it to your enquiry. You won’t be charged.

**Why:** Answers the hesitation just before selection: this is a project brief, not a checkout.

**Source:** `src/CatalogPages.tsx:121; src/pricing-faq-data.ts:1`

**If approved:** Keep the one-time vs monthly line and every tier unchanged. Apply only once the first selectable package and city are correct even on a slow load; wording cannot fix a broken handoff.

### Q1 · Answer to “Should I choose a custom website, a landing page or an online store?”

**URL:** `https://www.nasyrtech.com/services/website-design/`

**Buyer question:** Do I need a landing page, a custom website or a store?

**Original:** Choose a custom website when you need several connected pages, clear navigation and an editing workflow. A landing page is a focused destination for one campaign and call to action. A Shopify store adds product discovery, collections and a shopping path. Start with the visitor journey and required features rather than choosing a platform first.

**Proposed:** A landing page suits one campaign with one action, such as requesting a quote. A custom website fits a business with several services that need their own pages. Choose a Shopify store when customers need to browse products and buy online.

**Why:** Gives buyers three concrete choices in an answer that can stand on its own. It does not imply that a store is included in the website package.

**Source:** `src/buyer-questions.ts:11; src/service-offerings.ts (website-design, landing-page-design, Shopify scope)`

**If approved:** Keep the existing question. Change the visible answer and its corresponding FAQ JSON-LD together; do not add hidden or duplicate answers.

### R1 · Guide introduction under the headline

**URL:** `https://www.nasyrtech.com/resources/website-enquiry-handoff/`

**Buyer question:** Our contact form says “sent.” How do I check whether someone follows up?

**Original:** A practical way to test the handoff, assign an owner and make the next step visible.

**Proposed:** Send a test enquiry from your phone. Check which inbox receives it, who replies and where they record the follow-up.

**Why:** Gives a reader with a real problem something useful to do immediately. The guide already links to the automation service if the test reveals a gap.

**Source:** `src/ResourcesPage.tsx:77,85-93 (EnquiryHandoffArticle)`

**If approved:** Keep the existing link to the worksheet and the project enquiry form. The print-shop example remains illustrative, not a client result.

### C1 · First project narrative paragraph (not the shared project-card tagline)

**URL:** `https://www.nasyrtech.com/case-studies/cdrc/`

**Buyer question:** What did NasyrTech actually deliver for an architecture studio?

**Original:** A completed branding, website design, development and SEO project for Canadian Design Resource Center. The experience connects the studio’s identity with its architecture, interiors and design expertise.

**Proposed:** NasyrTech created the brand and designed and built the website for Canadian Design Resource Center (CDRC). We also set up the site’s SEO foundations. The architecture and interiors in the walkthrough are from CDRC’s portfolio.

**Why:** Makes both parties’ contributions clear even if someone quotes only this paragraph. The walkthrough is proof of the work, not of a traffic increase.

**Source:** `src/completed-projects.ts:38-49; src/InnerPages.tsx (case detail)`

**If approved:** Keep the client-project label, existing credit, image rights, walkthrough and full scope. No testimonial or performance claim.

### A1 · Service introduction

**URL:** `https://www.nasyrtech.com/services/workflow-automation/`

**Buyer question:** Could we stop copying website enquiries into the CRM by hand?

**Original:** Business workflow automation across CRM, inventory, e-commerce and team operations. Replace repeated handoffs with connected processes that people can monitor and control.

**Proposed:** We connect the tools your team uses for enquiries, orders and inventory. A website form, for example, can create a CRM record and assign the follow-up instead of leaving it in a shared inbox.

**Why:** Explains automation through a task the reader recognises. The worksheet can then help them estimate whether the work is worth doing.

**Source:** `src/showcase-content.ts:43; src/ResourcesPage.tsx (illustrative routing example); src/WorkflowWorksheet.tsx`

**If approved:** This is an example, not a client result or platform guarantee. The worksheet estimates staff time, not cash savings. Preserve existing project and worksheet controls.

### H1 · Hero button label only

**URL:** `https://www.nasyrtech.com/`

**Buyer question:** What happens if I click the main button?

**Original:** Make something great

**Proposed:** Start a project brief

**Why:** Names the next step at the button’s actual destination. Leave the expressive headline and motion alone.

**Source:** `src/HomePage.tsx:35-36; src/ContactSection.tsx (project brief)`

**If approved:** Retain the /contact/ href, not a booking or email link. An optional softer alternative is “Tell us about your project”.

### E1 · Helper sentence above the brief, also on the homepage

**URL:** `https://www.nasyrtech.com/contact/` · Also rendered at `https://www.nasyrtech.com/`

**Buyer question:** What should I include so you can assess my project?

**Original:** Share a few details and our team can review your enquiry.

**Proposed:** Tell us what you need and who it’s for. If you have a deadline or an example we should see, include it in your brief.

**Why:** Gives the visitor a starting point and helps the team assess fit without adding another required form field.

**Source:** `src/ContactSection.tsx:123-125,229-239; src/astro/ContactForm.tsx (candidate form)`

**If approved:** This is shared copy: approval covers the homepage and contact page together unless explicitly scoped otherwise. Do not change consent, required fields, email fallback or meeting-request language.

### M1 · Search meta description only

**URL:** `https://www.nasyrtech.com/case-studies/cdrc/`

**Buyer question:** Can I see an example of your branding and web design work?

**Original:** CDRC: Branding, website design, development & SEO. Explore NasyrTech's project contribution, actual published visuals, approach and delivered scope.

**Proposed:** See the brand and website NasyrTech created for Canadian Design Resource Center (CDRC). Watch the homepage walkthrough and see which SEO work was included.

**Why:** Names the client, the work and a piece of evidence a searcher can inspect. It gives the reader a reason to open this particular case study.

**Source:** `src/routes.ts:79; src/completed-projects.ts:38-49`

**If approved:** CDRC only. Do not rewrite the shared description for every case study. If approved, keep preview metadata that mirrors this description consistent; preserve the titles, canonical and image.

## What stays unchanged

Keep the headline, typography, motion and layout in the comparison build. Preserve titles, canonicals, site maps, service and city URLs, rights and credits. Do not create city variants or claim a local office from a service-area listing. Keep approved prices, exclusions, review limits and the distinction between a request and a booked meeting. An approved copy change would get its own diff and checks at 390, 768 and 1440 pixels: no wrapping/clipping regressions, and equivalent accessible labels. For a changed FAQ, compare the visible question and answer with JSON-LD. Replay a synthetic package enquiry on the local Worker before accepting wording about the next step.

## How we would know if the wording helped

**Baseline: unknown, not zero.** Nothing here measures a lift in rankings, AI citations, traffic or leads. No production analytics, search property, customer records, email or calendars were accessed for this review. No tagging changes or campaigns were started.

**Primary measure:** unique genuine inbound enquiries with known organic-search origin that Sales accepts as a fit for an offered service. Exclude tests, spam and duplicates; report unknown sources separately. Count qualified enquiries as a number. If a rate is useful, divide qualified attributable organic enquiries by all genuine, deduplicated enquiries known to come from organic search in the same window, and show both counts. This is a lead qualification rate, not a visitor conversion rate.

**Traffic and visibility:** use organic search clicks by canonical landing page from the verified Search Console property as a discovery indicator. If verified session-level attribution is available separately, report organic landing sessions too; clicks and sessions are not interchangeable. Track AI citations separately using reported or repeatably sampled answers (engine, date, market, question and cited URL). A citation is not a visit. The existing site counter classifies untagged visits as `untagged`; it does not establish that one originated in organic or AI search. No visitor-to-enquiry conversion rate without a valid matched denominator.

**Owner and window:** Hermes/Search for page-level discovery; Sales for fit and source. If wording is released separately later, record that date and compare the 28 full days before it with the 28 full days after it, logging release dates, weekday mix, missing attribution and other changes. If the Astro cutover coincides with a copy change, do not attribute the difference to wording. No release date has been authorised.

## Evidence and replay

Editorial checks: **9 edits across 7 canonical URLs**, 10 row/page checks because the form notice is shared. Source-backed originals, package scope, relevant links, the comparison FAQ and the case description checked locally. The checker rejected three deliberate errors: an invented original button, a wrong proposed price, and a nonexistent affected page. This is evidence for the copy sheet only, not a site acceptance report.

Reference: tracked editorial revision `92e33375410cece68bb5a7cb776e7bf1292bd0d8`; local Astro comparison `7c330cf4aa8edb06b6a9db9231e133492d338c42`. The current migration also has a later sports-club article; no edit is proposed to it. Adjacent files: `organic-enquiry-copy-v1.csv` (review), `verify-copy-v1.json` (field fingerprints) and `check_copy_v1.py` (read-only verifier). From this folder: `python -B check_copy_v1.py --negative-controls`. No requests to the public site.

Primary guidance consulted: Google Search Central, “AI features and your website” (`https://developers.google.com/search/docs/appearance/ai-features`) and “Creating helpful, reliable, people-first content” (`https://developers.google.com/search/docs/fundamentals/creating-helpful-content`); Bing Webmaster, “Introducing AI Performance in Bing Webmaster Tools” (`https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/`). Google does not require special AI markup for eligibility. Where available, first-party citation reporting is a visibility indicator, not evidence of an enquiry.
