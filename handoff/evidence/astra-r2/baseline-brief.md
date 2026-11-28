# NasyrTech Astro migration · original-build baseline

**Decision:** the production-matching original is frozen and the route and enquiry checks are repeatable. This evidence is for the original site only. It does not establish a JavaScript reduction or approve an Astro cutover.

**Source:** `489e9e5a6b215e46681e12291896b157466498cf`. **Scope:** November 28, 2026; isolated Windows/Chrome lab, original packaged Worker on `127.0.0.1:4870`. The actual public site was compared read-only during preflight. No production enquiry, mail, booking or deploy.

## Measured medians with motion enabled

| Route | Gzipped external JS body (bytes) | JS transferred incl. HTTP overhead (bytes) | LCP (ms) | CLS | Observed TBT (ms) |
|---|---:|---:|---:|---:|---:|
| Home | 508,553 | 510,867 | 2,446 | 0.00960 | 2,748 (3/5 only) |
| Workflow automation | 357,164 | 359,137 | 4,168 | 0 | 1,776 |
| Pricing | 357,164 | 359,145 | 1,661 | 0 | 907 |
| Contact | 357,164 | 359,145 | 1,718 | 0 | 1,165 |
| CDRC case study | 357,164 | 359,145 | 2,723 | 0 | 1,250 |
| Toronto service area | 357,164 | 359,139 | 2,105 | 0 | 1,039 |

Five retained cold visits on each of six routes; 32 total attempts. Chrome traces with 4× CPU slowdown and fixed network conditions, not field data or Lighthouse CLI scores. Two home traces did not reach a qualifying quiet period in the 18-second observation; no five-visit homepage **TBT** is claimed. A separately labeled five-visit fixed-window blocking diagnostic was 3,551 ms, **not TBT**. Asset-body and transfer byte values exclude JavaScript embedded in HTML. See `lab/original/medians.csv` for sample counts and variation.

## Coverage

- 177/177 canonical URLs matched, along with all three sitemaps, robots, 396 redirect checks and a real `noindex` 404. The original compared against itself had zero differences across 767 build files and 1,164 loopback checks. Deliberately changing sample content and a download made the checker fail as expected.
- 72 reference screenshots: six routes at 390, 768, and 1440 CSS pixels. First visit, settled, and section states are indexed in `lab/original/gallery.html`; 12 first-view images lack precise capture-time brackets.
- 14/14 interaction journeys passed, including keyboard intro skip, seven-panel sticky scrolling, reduced motion, filters, worksheet, assistant and consent. Seven isolated booking-contract checks passed with a test calendar, not a live integration.
- Toronto → website design → **Complete, $2,499 USD** produced exactly **one** local D1 test lead (0 before, 1 after), with the selected service/offer/tier. Reopened the isolated SQLite file independently: `website-design`, `Complete`. No real mail or calendar bookings were produced.

## Inspect the evidence

All paths relative to this file under `evidence/astra-r2/`:

- `lab/original/summary.md` · `lab/original/gallery.html` · `lab/original/medians.csv`
- `parity/REPORT.md` · `parity/reports/golden-self-compare.json` · `parity/reports/negative-control-result.json`
- `journeys/report.md` · `journeys/receipt.json` · `journeys/runs/80248f6c-0bcb-44c2-b946-93b5f6558e95/result.json`

**Next gate:** build and test the separately versioned Astro site on localhost. Do not upload or change the original GitHub repository. New GitHub publication and production traffic changes require founder approval.
