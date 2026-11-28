# Interactive state and recovery review — 18 November 2026

Scope: React page components, assistant frontend/storage, contact intake, lazy startup,
media controls, owner inbox, Worker routes and server booking/notification modules.
This is a code and automated-test review, not proof of every browser/device state.

## Inventory
- Page: prerendered → loading bundles → hydrated; intro/motion, deep-link restoration,
  stale preload recovery, responsive navigation, reduced-motion branches.
- Contact: checking → ready/unavailable → submitting → receipt/error; exact-payload
  retry with stable idempotency key. Configuration retry preserves entered fields.
- Assistant: unopened/lazy-loading → open/minimized; chat/form/receipt; idle/pending;
  guided/AI fallback, request error and recovery; focus follows active mode.
- Conversation: restored → current → expired/cleared; optional session storage.
- Booking marker: absent/pending → reconciled/expired/removed; survives chat reset.
- Slots: idle/loading/ready/error, specialist/timezone changes, manual-time fallback.
- Media: poster/active/failed; view and quality selection; explicit retry.
- Inbox: unauthorized/configuring/loading/empty/populated/error; pending mutations.
- Server session: issue/active/expired; same-origin and CSRF mutation gate.
- Chat: lease → provider/fallback/guide/error → release.
- Lead: validate → atomic persistence/outbox → idempotent receipt.
- Booking: held/submitting/confirmed/uncertain/rejected/unavailable/expired/cancelled.
- Notifications: pending/sending/accepted/rejected/uncertain/cancelled.

## Changes
1. Contact config uses bounded cancellable reads and checks intake readiness.
2. Failed configuration can retry without a reload or loss of form input.
3. Pending assistant requests cannot hand off into a form mid-response.
4. Receipt screen receives keyboard focus on mode transition.
5. Request removal shares the operation lock with booking polling; deleted requests
   do not launch new automatic checks.
6. Chat reset no longer discards unresolved booking guard; privacy copy matches.
7. Malformed fragment escapes cannot crash the page effect.
8. Lazy assistant rejection is contained within its own recovery panel.
9. Startup failures have visible manual recovery rather than only a console error.
10. Explicit iframe retry resets failed state; inbox reads/actions have timeouts.

## Verification and limits
TypeScript/build, release-secret scanning, prerender/SEO checks, Node regression
suite, and isolated Worker integration are run before publication. Some UI guards
use source-contract assertions; these do not replace real browser interaction tests.
No production enquiry, email, booking, or deletion is sent by these tests.

Unchanged operational limitations: notification recovery is traffic-triggered;
uncertain provider writes are intentionally not auto-replayed; idempotency is
session-scoped. The hosted owner-auth boundary remains a hosting responsibility.
No trackers, authentication settings, provider integrations, or sharing changed.
