# NasyrTech studio assistant

The assistant is a lazy-loaded React widget on every page. The launcher normally
does not call a provider, create a session, or load the panel until opened; it may
restore a pending booking status in the background after navigation. It follows the
existing Archivo / royal-blue system and stays hidden during the logo intro and
native dialogs. A minimized reply creates an unread badge and a dismissible popup.

## Current implementation

- OpenRouter free-model router by default, with a server-only credential, structured
  output, a zero-price provider ceiling, no-training provider preference, bounded
  context and response length, and a 28-second overall deadline. Groq is an optional
  fallback only after the owner confirms its account is on the Free plan. An explicitly
  selected OpenAI Responses API remains available as an optional alternative.
- One authoritative catalog derived from `src/service-offerings.ts`,
  `src/content.ts` and `src/pricing-data.ts`: 85 offerings and 255 scoped USD plans.
  Package cards and comparison rows display source data. Explicit package questions
  and generated currency references get a neutral, catalog-backed response.
- An expanded package comparison shows each plan's price, billing period, scope,
  inclusions, timing, review rounds and exclusions. Selecting a package focuses its
  details and carries it into the enquiry form; returning to the conversation keeps
  that selection.
- Current service requests take priority over an unrelated page; follow-up questions
  use the most recent service discussed. Ambiguous app or video requests prompt for
  more detail, and model-selected offerings outside the retrieved context are not
  presented as matching package recommendations.
- Page context is limited to known site routes and, when valid, a selected service.
  Campaign parameters and other query data are dropped in the browser; the server
  checks and filters the context again before it reaches the AI provider.
- If no AI key is configured, a visibly labelled guided catalog finder still helps
  visitors explore a relevant published package and request a discussion. It does
  not call an AI provider or claim to answer open-ended questions with AI.
- If a configured provider is unavailable, out of quota, times out or returns an
  unusable reply, that message falls back to the same labelled guide. Later messages
  may still be sent to the configured provider and can return to AI mode when service recovers; the
  website's footer privacy information explains this. App-level request limits still apply.
- Common questions about the studio's process, starting a project and supported
  markets use the same FAQ text as the public site. The local guide answers those
  directly, while relevant FAQ text is supplied to the AI prompt. Service, price
  and automation requests remain routed to the service catalog.
- Project context distinguishes client, concept and in-house work. The assistant
  asks about goals and current websites, offers package comparisons, and routes
  human enquiries to a relevant specialist.
- A visible contact form collects first/last name, email, country-code phone,
  optional company/website, service/package, specialist, project brief, time zone
  and optional meeting preference after the owner enables a verified intake path.
  Consent is required before submission. If intake is unavailable, the form
  reports that the request could not be submitted; it does not claim delivery.
- The homepage and Contact page enquiry form uses the same protected intake and
  owner inbox. It preserves a selected offering and package and requests separate
  permission before optional email confirmations. Until business email is connected,
  the team reviews enquiries in the private inbox.
- AI chat has no authority to confirm a booking, delivery, or request submission.
  The server replaces common model claims that one of those actions occurred with
  a neutral explanation, though a text filter cannot catch every possible phrasing.
  Only the separate operation and receipt can report actual outcomes.
- When a mail sender is configured, a visitor can separately opt in to an
  acknowledgement and a studio notification for a project enquiry or an
  unreserved meeting request. Meeting messages identify the time as a preference,
  not a booked appointment. Changing enquiry/meeting modes resets this opt-in.
- Project-enquiry and meeting handoffs open their respective form modes. Starting
  a new conversation clears the prior chat, selection, booking and locally held
  form details in the widget; it does not delete a request already submitted.
- The last clear service context and specialist are restored with the conversation
  across page navigation, even when the last reply has no package card. An ambiguous
  new topic clears the prior service selection instead of carrying it into the form.
- Up to 12 recent chat messages are kept in the current tab's session storage for
  30 minutes after the last message. Navigating or reopening the panel does not reset
  that window. Expired stored conversations are removed, and New conversation also
  removes them. An open panel may still display its in-memory conversation until the
  visitor starts a new conversation or leaves the page.
- D1 persists submitted requests with idempotency, records consent version and
  separate Calendar and additional email permissions, and
  supports removal during the same session. It does not persist chat transcripts.
  A retry with the same request key succeeds only when the submitted details match
  the saved enquiry. If details changed after an interrupted response, the widget
  shows the earlier reference and offers an explicit new request without clearing
  the visitor's form; it never silently treats the revised details as saved.
- An essential HttpOnly/SameSite cookie and server-held CSRF token protect writes.
  Requests are limited by IP, session and a global daily cap. Inputs have server
  size/type/role validation. Public APIs do not expose saved enquiries.
- No visitor is asked to connect a personal Google account to use the assistant.

## Explicitly pending business configuration

The owner selected `contact@nasyrtech.com` and Google Workspace, but mailbox signup
and authorization are still pending. Calendar / Google Meet and email notifications
are not connected. A preferred time is stored as `meeting_requested`,
not a confirmed appointment. Neither the UI nor its API claims delivery.
Live AI acceptance requires a securely provisioned API key and
available API credits. Eligible ChatGPT Pro or Business subscribers may be able to
claim subscription-linked API credits; otherwise API billing is separate.
The booking interface and API remain disabled unless the owner explicitly enables
and configures the server-side Google Calendar integration. A business calendar,
owner authorization and email setup are needed to complete and verify the features.

`server/google-calendar.ts` and `server/booking.ts` contain a bounded available-slot
generator, free/busy checks, and a D1-backed reservation state machine. Atomic holds
exclude overlapping bookings made by this app; an uncertain external write stays
reserved and is reconciled without repeating the write. A confirmed event can later
refresh a pending Meet link. The interface defaults to the visitor's device time zone,
offers named regional choices and other zones, and shows the UTC offset alongside
available slots. It stores the selected instant separately from its local representation.
The API requires the visitor's explicit confirmation, session ownership and the
same selected instant saved with the request. Calendar invitations are only marked
as requested; that does not prove email delivery. Invitation text identifies the
catalog service and specialist, without copying the visitor's project brief or phone.

After an explicitly submitted booking returns a pending Meet link or an uncertain
result, the Worker attempts two short read-only checks in the background. A timed
lease limits duplicate pollers, and the checks stop if the enquiry is removed or
expires. If a verified Meet link becomes ready, consented additional notifications
can be queued. This best-effort follow-up does not replay the Calendar write and is
not a durable scheduled job: if it is interrupted or the link takes longer, the
visitor or owner must check the status, and uncertain outcomes remain for review.
The widget also makes up to two status checks while the receipt is present. When a
booking becomes ready or reaches a terminal outcome while the panel is minimized,
it displays an unread update; the visitor can still check the status manually.

When a booking is definitively unavailable, rejected, expired or cancelled, the
visitor can choose another time. This opens a new request with their details filled
in, discloses that the earlier request remains saved, and requires fresh consent and
booking confirmation. Uncertain or in-progress outcomes do not offer this retry;
they must be checked first to avoid creating a second meeting.

`server/google-calendar-integration.ts` can use an owner-authorized Google OAuth
refresh grant. The Worker enables it only when the explicit flag, credentials and
valid specialist configuration are all present. Otherwise the endpoints return
unavailable and the UI remains in request-only mode. Tests use synthetic Google
responses; no live calendar, Meet link or notification has been verified. Before
enabling booking, complete the business setup below and verify hosted behavior.
Calendar changes made outside this app can race between a
free/busy lookup and insertion; a shared external calendar needs an explicit conflict
policy. The owner inbox lists uncertain or incomplete bookings, including records
whose enquiry was removed, and offers a read-only calendar check when an adapter is
connected. A rejected or missing calendar read does not release an uncertain hold.
Removing an enquiry cancels an unsubmitted hold and prevents a calendar write that
has not yet been claimed. It does not cancel an event already submitted to Google;
the write may still complete if it was already in flight when the enquiry was removed.
An explicit, verified manual resolution procedure is still needed for outcomes that
remain uncertain after provider checks.

`server/notifications.ts` prepares optional separate visitor and studio meeting
messages after a confirmed event has a valid Google Meet link and an unexpired
enquiry with explicit Calendar and additional-email consent. Separately,
`server/request-notifications.ts` handles project enquiries and unreserved meeting
preferences with explicit email consent. Meeting-request messages say the time is
unconfirmed; neither project nor unreserved-request messages include a Meet link.
The request and its notification records are committed in one D1 batch; a
reserved-slot request does not also queue the unreserved-request messages.
The Worker supports an independently authorized Gmail transport, but it is disabled
until the owner enables and configures it. No real mailbox or email delivery has
been verified. Google Calendar already requests attendee invitations, so the owner
must decide whether to enable additional messages to avoid unwanted duplicates.

The D1 outbox stores the booking reference, recipient role and state, but not a copy
of the email address or message. Each target is queued once and claimed before a
send; an ambiguous outcome or a database failure after submission is retained for
owner review and is never automatically resent. A gateway may report `rejected` only
when it knows the provider did not accept the message; timeouts and ambiguous results
must be `unknown`. `accepted` means accepted by the provider, not delivered. The
private inbox identifies pending, in-progress, uncertain and rejected notices. When
the sender is connected, the approved owner can submit one still-pending notice at a
time. The server rechecks consent, expiry and booking eligibility and atomically
claims the notice; already submitted, uncertain and rejected notices cannot be sent
through that control. Provider acceptance is not proof of delivery. Dispatch remains
best effort after the request; pending notices can remain if the Worker stops, and a
repeated identical submission may attempt a still-unclaimed pending notice. When a
visitor opens the assistant and the sender is connected, a bounded background pass
may recover up to two notices that have been pending for at least 30 seconds. A D1
lease limits overlapping passes, and the normal per-notice claim and consent checks
still apply. This recovery depends on site traffic and is not a durable scheduled
job. Sending, uncertain, rejected and accepted notices are never replayed by it; the
owner must review uncertain outcomes with the provider.
An explicit provider-specific recovery procedure is still needed before activating
email. Removing an enquiry cancels unclaimed notifications,
but cannot recall a send already in progress or cancel a calendar event. Old terminal
notices without an enquiry are cleaned after 90 days on subsequent traffic; uncertain
or in-progress notices and their booking records are retained for review.

Put the OpenRouter key in the ignored local `.env` as `OPENROUTER_API_KEY`, with
`AI_PROVIDER=openrouter`. Never paste keys into chat, source or a browser bundle.
A replacement primary key and the Groq key each returned real responses for synthetic
local website redesign enquiries, with all three published plans matched to the catalog.
An exercise with a rejected OpenRouter key successfully fell back to Groq. The extra
OpenRouter key was rejected with HTTP 401 and is disabled locally. Because the keys
were shared in chat, rotate them before production and replace them only in the local file.
Configure a valid key separately as a secret through the native Sites environment
settings, then deploy the saved version to apply that revision. Local env files,
`.dev.vars` and Wrangler runtime state are ignored by Git.
For local development, `npm run dev` loads an approved `.env` into the local Worker.
The current inline Worker configuration does not put that file into a production
build, and `npm run preview` does not automatically load it. Verify real local AI
responses with the dev server after secure provisioning. Before packaging, run
`npm run verify:release`; it fails if the build output contains a local environment
file. A local file does not configure the hosted Site secret.

Runtime setting names:

| Setting | Purpose |
| --- | --- |
| `AI_PROVIDER` | `openrouter` (default) or explicitly `openai`; no automatic paid-provider fallback |
| `OPENROUTER_API_KEY` | Server-only secret for OpenRouter replies |
| `OPENROUTER_FALLBACK_API_KEY` | Optional second server-only key, tried once for eligible provider failures |
| `OPENROUTER_MODEL` | Defaults to `openrouter/free`; overrides must end in `:free` |
| `GROQ_API_KEY` | Optional server-only credential for the fallback |
| `GROQ_FREE_TIER_CONFIRMED` | Exact `true` enables Groq only after the owner confirms the organization is on Groq's Free plan |
| `GROQ_DAILY_LIMIT` | Separate app-level Groq attempt ceiling; default 45, allowed 1–1,000 |
| `OPENAI_API_KEY` | Optional server-only secret only when `AI_PROVIDER=openai` |
| `OPENAI_MODEL` | Optional OpenAI model override; default `gpt-5.4-mini` |
| `CHAT_DAILY_LIMIT` | Global daily ceiling; default 45 for OpenRouter and 250 for OpenAI, allowed 1–2,000 |
| `ASSISTANT_LEAD_CAPTURE_ENABLED` | Exact `true` enables new project/meeting requests only after the owner has a verified way to review them; otherwise no contact details are accepted |
| `ASSISTANT_OWNER_USER_ID` | Site-specific authenticated owner ID for the private inbox |
| `ASSISTANT_CALENDAR_ENABLED` | Exact `true` opts in after the setup and hosted checks below; absent or other values leave booking off |
| `ASSISTANT_GOOGLE_CLIENT_ID` | Studio Google OAuth client ID |
| `ASSISTANT_GOOGLE_CLIENT_SECRET` | Studio Google OAuth client secret; Site secret |
| `ASSISTANT_GOOGLE_REFRESH_TOKEN` | Owner-authorized offline refresh token; Site secret |
| `ASSISTANT_GOOGLE_CALENDARS` | Owner-supplied specialist calendars and working hours as JSON; keep private |
| `ASSISTANT_GMAIL_ENABLED` | Exact `true` opts in to additional meeting emails; absent or other values leave them off |
| `ASSISTANT_GMAIL_CLIENT_ID` | Studio Gmail OAuth client ID |
| `ASSISTANT_GMAIL_CLIENT_SECRET` | Studio Gmail OAuth client secret; Site secret |
| `ASSISTANT_GMAIL_REFRESH_TOKEN` | Owner-authorized Gmail offline refresh token; Site secret |
| `ASSISTANT_GMAIL_SENDER_ADDRESS` | Authorized Gmail sender or verified send-as address |
| `ASSISTANT_GMAIL_OWNER_ADDRESS` | Studio address for the separate owner notification |

The free OpenRouter route has provider capacity and account quotas; the default local
cap is 45 provider attempts per day and 18 per minute, followed by a clearly labelled
catalog guide. A backup key is attempted at most once on eligible failures and shares
the same free-only price ceiling and overall timeout. Two keys belonging to the same
account share that account's free allowance, so the backup cannot extend the quota.
OpenRouter's own limits apply across the account and failed requests can also count.
`provider.data_collection=deny` filters providers identified as training on
prompts; it is not a promise that OpenRouter or all providers retain no data. Visitor
privacy copy discloses OpenRouter, its model providers and Groq when enabled. Groq
uses `openai/gpt-oss-20b` with a separate 45-attempt-per-day and 10-per-minute default
app limit. The `GROQ_FREE_TIER_CONFIRMED` setting is an owner assertion, not a billing
enforcement mechanism: if the Groq organization is upgraded to a paid plan, disable
the fallback before upgrading or it can incur charges. Review each provider and
account's data policies before processing real visitor information.

### Google Calendar setup, still pending

The owner needs a Google Cloud project with the Calendar API enabled, a Desktop app
OAuth client, and an offline grant from the Google account that can write to the selected
business calendars. Use narrowly scoped Calendar event and free/busy permissions;
Google may require OAuth verification for public apps. The access grant is for the
business account, not for visitors. The authoring-session Google Calendar connector
does not supply an unattended credential to the website. Never paste the client
secret or refresh token in chat, source, or the browser bundle; store them using
the Site's native secret settings.

When the owner is ready, `scripts/authorize-google-owner.mjs` provides an interactive
local authorization flow. From the project root, run it in a terminal with the
mode `calendar`, the path to the Google Desktop client JSON file, and the expected
owner email. It opens the system browser only after the owner types `AUTHORIZE`.
It uses Google's OAuth library, PKCE and a loopback callback, verifies the signed
account identity and requested scopes, then writes a new Git-ignored local file
under `.sites-runtime` without printing credentials. It does not enable booking,
create events, or configure the hosted Site. If authorization is not completed,
an approved Google grant may still exist and should be reviewed in the account.
The flow has only been exercised with synthetic provider responses.

```text
node scripts/authorize-google-owner.mjs calendar <desktop-client-json-path> <owner-email>
```

The helper rejects extra permissions. If a prior grant returns broader scopes, use
a separate Desktop OAuth client with only the requested Calendar permissions. The
resulting local file contains sensitive credentials; do not attach it to chat,
commit it, or leave it in build output. Transfer the settings through the native
Site secret controls only when the owner is ready to complete setup.
External OAuth apps in Google's Testing status generally issue refresh tokens that
expire after seven days for these scopes. Review the app's publishing and verification
status before relying on unattended bookings, and reauthorize if a grant expires.

The JSON configuration is an object keyed by one or more of `consultant`,
`designer`, `developer`, `marketing`, `animation`, or `ai`. Each value supplies
`calendarId`, `ownerEmail`, and a `policy` containing `timeZone` (IANA name),
`windows` (Sunday = 0 through Saturday = 6, with `startMinute` and `endMinute`),
`durationMinutes`, `intervalMinutes`, `minimumNoticeMinutes`, and
`maximumAdvanceDays`. Use each calendar's actual canonical ID, not `primary` or
an alias; all roles using the same calendar must use the same exact ID so local
overlap protection works. The same owner grant must have access to every selected
calendar. The owner requested 24/7 booking, using the business calendar when it is
ready. Configure seven full-day windows (days 0–6, start minute 0, end minute 1440)
and an appropriate policy time zone; display times in each visitor's chosen zone.
Busy calendar events and existing holds must still remove unavailable slots. Confirm
the meeting duration, notice period and real calendar address before activation;
do not use sample values in production or imply the team is available until the
business calendar is connected and maintained.

The connector refreshes an access token per website request, only contacts fixed
Google OAuth/Calendar endpoints, rejects redirects and does not place credentials
in URLs or logs. A failed token refresh cannot trigger an event write; an uncertain
event write is never automatically repeated. Availability and successful provider
responses must be verified on the hosted Site before enabling public bookings.
Calendar invitations are requested with `sendUpdates=all`, but neither Google
acceptance nor our tests prove email delivery. The optional separate email gateway
is implemented but not configured. Verify the owner inbox identity boundary and establish a
manual recovery process for uncertain writes before activation.

### Optional Gmail notifications, still pending

If the studio wants additional emails in addition to Google Calendar invitations,
authorize a business Gmail account for the `gmail.send` scope, enable the Gmail API,
and set a sender that is the account's primary address or a verified send-as alias.
Store the client secret and offline refresh token as Site secrets; never paste them
into chat or source. The same interactive helper supports `gmail` as a separate
mode and requests only send permission plus verified account identity; use a
separate Desktop OAuth client if an existing grant contains broader permissions.
It does not turn on email or send a test message. Google may require OAuth verification.

The booking form requires a separate Calendar consent and offers an unchecked,
optional choice for extra Gmail notifications. An unreserved meeting request can
also offer this separate email choice when Gmail is configured, even if Calendar is
not connected. Declining the extra email does not prevent a Calendar booking or
request. The consent flags are saved with the enquiry and checked again before queuing
and sending; existing enquiries default to no new consent during migration. If
email is enabled after a form was opened, it cannot retroactively add consent.
Gmail acceptance records its message ID but does not prove delivery. A timeout or
malformed send response is uncertain and is never automatically retried. Check the
authorized mailbox before any manual follow-up to avoid duplicate messages. The
outbox stores a distinct notice ID for each recipient, and the generated message
includes that ID in its `Message-ID` and `X-NasyrTech-Notice-ID` headers.

The unlisted `/assistant-inbox/` page is designed for the existing Sites sign-in. A signed-in
visitor sees only their own site-specific account ID while the inbox is unconfigured;
after `ASSISTANT_OWNER_USER_ID` is set, only that ID can read enquiry pages. IDs
from Google Calendar or another Site are not interchangeable. Before enabling the
owner inbox on the public Site, verify that Sites dispatch strips externally supplied
identity headers and that another signed-in account is denied. Local header fixtures
cannot establish that hosted security boundary. Site owners can also review D1 data
through the native Sites Settings database viewer, without enabling the inbox UI.

The connected Google Calendar tool in the authoring environment is not an unattended
credential for anonymous website visitors. The native Sites integration uses each
visitor's app connection and consent. The separate owner-authorized OAuth grant,
business calendar and email details must be configured and verified before enabling
confirmed bookings or invitations. Avoid sending actual test invitations without
an explicitly authorized recipient and test calendar.

## Deployment and verification

The existing static site is retained as 123 prerendered documents in `dist/client`.
A small Cloudflare Worker in `dist/server` handles `/api/assistant/*`; other assets
use the static asset binding. `.openai/hosting.json` retains the original Site ID,
declares the logical `DB` binding, and the supplied `sites()` plugin packages the
manifest and generated Drizzle migration. The public audience must be preserved.

```text
npm run build
npm run db:local
npm run preview -- --port 4175
npm run test:assistant
npm run test:assistant:coverage
npm run test:assistant:workerd
npm run verify:seo
```

`test:assistant:workerd` runs the production-built Worker in local workerd after
`npm run build`. It intercepts all outbound requests and uses synthetic Google and
OpenAI responses; it checks a multi-turn website redesign enquiry, page-context
filtering, catalog package comparison and meeting handoff, outage recovery, the pending-Meet background
follow-up, separate email consent, and redirect handling. It does not verify real
provider accounts, delivery, or hosted behavior.

Backend tests use synthetic provider responses and an in-memory SQLite adapter
with the actual generated migration. They verify security/error boundaries,
catalog grounding, lead persistence, deduplication, deletion and rate limits.
They do not prove a Google appointment was delivered. Separate live OpenRouter and
Groq requests and a live fallback exercise succeeded with synthetic enquiries; these
are not evidence of a hosted deployment.
Browser QA must separately cover desktop/mobile layout, keyboard controls,
minimizing during a reply, unread popups, plan selection, form submission and
reduced motion. Live API, hosted D1 and deployment acceptance remain separate gates.

The local verification checkpoints are recorded under `qa/chatbot-2026-10-28/`.
Browser package/reply and owner-identity checks use synthetic fixtures; mobile
request saving and removal use the actual local D1 runtime. These checks do not
constitute a published or provider-connected release.

Records have a 90-day expiry used by the protected retrieval endpoint. Expired
sessions, rate counters and leads are removed in bounded cleanup on subsequent
session opens. This is traffic-triggered cleanup, not a guaranteed scheduled purge.
The tab-local conversation expires on restore after 30 minutes; New conversation
clears it. No requests send visitor contact information to external email/calendar
services in the current configuration.
Booking rows hold no visitor name, email or phone. Uncertain booking rows are kept
until reconciled to avoid releasing a potentially booked time. Old settled booking
rows without an associated enquiry are removed after 90 days, using bounded,
traffic-triggered cleanup. Hosted identity protection, owner recovery and retention
behavior still require verification before activation.

## Reference documentation

- [OpenRouter free models and quotas](https://openrouter.ai/collections/free-models/)
- [OpenRouter structured outputs](https://openrouter.ai/docs/guides/features/structured-outputs)
- [OpenRouter provider routing](https://openrouter.ai/docs/guides/routing/provider-selection)
- [Groq structured outputs](https://console.groq.com/docs/structured-outputs)
- [Groq billing](https://console.groq.com/docs/billing-faqs)
- [Groq data handling](https://console.groq.com/docs/your-data)
- [OpenAI structured output](https://developers.openai.com/api/docs/guides/structured-outputs)
- [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini)
- [API credits for ChatGPT subscribers](https://developers.openai.com/api/docs/guides/chatgpt-api-credits)
- [Separate ChatGPT/API billing](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform)
- [Background work limits](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/)
- [Cloudflare Vite static assets](https://developers.cloudflare.com/workers/vite-plugin/reference/static-assets/)
- [Calendar availability](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query)
- [Calendar invitations and Meet creation](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert)
- [Gmail message sending](https://developers.google.com/workspace/gmail/api/guides/sending)
- [OAuth for Google desktop applications](https://developers.google.com/identity/protocols/oauth2/native-app)
- [Google OAuth refresh-token expiration](https://developers.google.com/identity/protocols/oauth2)
