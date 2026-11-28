/**
 * Calendar booking orchestration. Callers must authorize the owner integration
 * and require a visitor's explicit confirmation before invoking bookMeeting.
 */
import { availableSlots, canOfferSlot, CalendarUnavailable, googleEventId, makeEvent, validateAvailabilityRequest } from './google-calendar';
import type { BookingResult, CalendarBooking, MeetingPolicy, TimeRange } from './google-calendar';
import { catalogBySlug } from './catalog';

type State = 'held' | 'submitting' | 'confirmed' | 'uncertain' | 'rejected' | 'unavailable' | 'expired' | 'cancelled';
type Row = {
  id: string; session_hash: string; calendar_key: string; start_at: number; end_at: number; state: State;
  hold_until: number; conference: string; meet_url: string; notifications: string;
};
export type BookingView = {state: State | 'slot_unavailable' | 'not_found'; conference?: string; meetUrl?: string; notifications?: string};
export type CalendarGateway = {
  busy(calendarId: string, range: TimeRange): Promise<TimeRange[]>;
  insert(calendarId: string, booking: CalendarBooking): Promise<BookingResult>;
  reconcile(calendarId: string, booking: CalendarBooking): Promise<BookingResult>;
};
export type BookingRequest = {
  leadId: string; sessionHash: string; calendarId: string; ownerEmail: string;
  slot: TimeRange; policy: MeetingPolicy; visitorConfirmed: boolean;
};
const holdDuration = 120_000;
const encoder = new TextEncoder();

/** Require a canonical calendar ID, so aliases cannot bypass overlap protection. */
export async function calendarKey(calendarId: string): Promise<string> {
  if (typeof calendarId !== 'string' || !calendarId || calendarId.length > 255 || calendarId.toLowerCase() === 'primary'
    || /[\s\u0000-\u001f\u007f]/.test(calendarId)) throw new CalendarUnavailable();
  const bytes = await crypto.subtle.digest('SHA-256', encoder.encode(calendarId));
  return Array.from(new Uint8Array(bytes), item => item.toString(16).padStart(2, '0')).join('');
}
function sessionIsValid(value: string) { return typeof value === 'string' && /^[a-f0-9]{64}$/i.test(value); }
function view(row: Row, now: number): BookingView {
  const state = row.state === 'held' && row.hold_until <= now ? 'expired' : row.state;
  if (state !== 'confirmed') return {state};
  return {state, conference: row.conference, ...(row.meet_url ? {meetUrl: row.meet_url} : {}), notifications: row.notifications};
}
function verifiedOutcome(value: unknown): BookingResult {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {kind: 'unknown'};
  const result = value as Record<string, unknown>;
  if (result.kind === 'unknown' || result.kind === 'rejected' || result.kind === 'cancelled') return {kind: result.kind};
  if (result.kind !== 'created' || !['requested','unknown'].includes(String(result.notifications))) return {kind: 'unknown'};
  if (result.conference === 'pending' || result.conference === 'failed' || result.conference === 'unavailable')
    return {kind: 'created', conference: result.conference, notifications: result.notifications as 'requested' | 'unknown'};
  if (result.conference === 'ready' && typeof result.meetUrl === 'string') {
    try {
      const url = new URL(result.meetUrl);
      if (url.protocol === 'https:' && url.hostname === 'meet.google.com' && !url.username && !url.password && !url.port)
        return {kind: 'created', conference: 'ready', meetUrl: url.href, notifications: result.notifications as 'requested' | 'unknown'};
    } catch { /* Malformed provider data is an uncertain result. */ }
  }
  return {kind: 'unknown'};
}
async function ownRow(db: D1Database, id: string, sessionHash: string) {
  return db.prepare('SELECT * FROM assistant_bookings WHERE id = ? AND session_hash = ?').bind(id, sessionHash).first<Row>();
}
async function activeReservations(db: D1Database, key: string, range: TimeRange, now: number): Promise<TimeRange[]> {
  const response = await db.prepare(`SELECT start_at, end_at FROM assistant_bookings
    WHERE calendar_key = ? AND start_at < ? AND end_at > ?
      AND (state IN ('submitting','uncertain','confirmed') OR (state = 'held' AND hold_until > ?)) LIMIT 1001`)
    .bind(key, range.end, range.start, now).all<{start_at: number; end_at: number}>();
  if (response.results.length > 1000) throw new CalendarUnavailable();
  return response.results.map(item => ({start: item.start_at, end: item.end_at}));
}

export async function findMeetingSlots(db: D1Database, gateway: CalendarGateway, calendarId: string, policy: MeetingPolicy, range: TimeRange, now = Date.now()) {
  const key = await calendarKey(calendarId);
  // Validate bounds before making an external request or querying local holds.
  validateAvailabilityRequest(range, now, policy, [], 1);
  if(range.end<=now+policy.minimumNoticeMinutes*60000||range.start>=now+policy.maximumAdvanceDays*86400000)return {slots:[],truncated:false};
  const [busy, reserved] = await Promise.all([gateway.busy(calendarId, range), activeReservations(db, key, range, now)]);
  return availableSlots(range, now, policy, [...busy, ...reserved]);
}

async function mark(db: D1Database, id: string, sessionHash: string, from: State[], to: State, now: number, result?: BookingResult) {
  const placeholders = from.map(() => '?').join(',');
  const conference = result?.kind === 'created' ? result.conference : '';
  const meetUrl = result?.kind === 'created' && result.conference === 'ready' ? result.meetUrl : '';
  const notifications = result?.kind === 'created' ? result.notifications : '';
  return db.prepare(`UPDATE assistant_bookings SET state = ?, conference = ?, meet_url = ?, notifications = ?, updated_at = ?
    WHERE id = ? AND session_hash = ? AND state IN (${placeholders})`)
    .bind(to, conference, meetUrl, notifications, now, id, sessionHash, ...from).run();
}
async function applyOutcome(db: D1Database, id: string, sessionHash: string, result: BookingResult, now: number) {
  const state: State = result.kind === 'created' ? 'confirmed' : result.kind === 'unknown' ? 'uncertain'
    : result.kind === 'cancelled' ? 'cancelled' : 'rejected';
  await mark(db, id, sessionHash, ['submitting','uncertain'], state, now, result);
}

export async function bookMeeting(db: D1Database, gateway: CalendarGateway, request: BookingRequest, clock = Date.now): Promise<BookingView> {
  if (request.visitorConfirmed !== true || !sessionIsValid(request.sessionHash)) return {state: 'not_found'};
  try { googleEventId(request.leadId); } catch { return {state: 'not_found'}; }
  const now = clock();
  const key = await calendarKey(request.calendarId);
  const prior = await ownRow(db, request.leadId, request.sessionHash);
  if (prior) {
    if (prior.calendar_key !== key || prior.start_at !== request.slot.start || prior.end_at !== request.slot.end) return {state: 'not_found'};
    return view(prior, now);
  }
  if (!canOfferSlot(request.slot, now, request.policy, [])) return {state: 'slot_unavailable'};
  const lead = await db.prepare(`SELECT email, offering, specialist FROM assistant_leads WHERE id = ? AND session_hash = ?
    AND status = 'meeting_requested' AND consent_version != '' AND calendar_consent = 1 AND expires_at > ?`)
    .bind(request.leadId, request.sessionHash, now).first<{email: string; offering: string; specialist: string}>();
  if (!lead) return {state: 'not_found'};
  const roleNames:Record<string,string>={consultant:'Project consultant',designer:'Designer',developer:'Developer',marketing:'Marketing specialist',animation:'Animation specialist',ai:'AI specialist'};
  const topic=`${catalogBySlug.get(lead.offering)?.title||'Project consultation'} · ${roleNames[lead.specialist]||'Specialist'}`;
  const booking: CalendarBooking = {requestId: request.leadId, ...request.slot, visitorEmail: lead.email, ownerEmail: request.ownerEmail, topic};
  try { makeEvent(booking); } catch { return {state: 'not_found'}; }
  // One atomic conditional INSERT serializes conflicting bookings in D1. The
  // reservation is made before the remote free/busy recheck and write.
  const hold = await db.prepare(`INSERT INTO assistant_bookings
    (id, session_hash, calendar_key, start_at, end_at, state, hold_until, created_at, updated_at)
    SELECT ?, ?, ?, ?, ?, 'held', ?, ?, ? WHERE NOT EXISTS (
      SELECT 1 FROM assistant_bookings WHERE calendar_key = ? AND start_at < ? AND end_at > ?
      AND (state IN ('submitting','uncertain','confirmed') OR (state = 'held' AND hold_until > ?))
    ) ON CONFLICT(id) DO NOTHING`)
    .bind(request.leadId, request.sessionHash, key, request.slot.start, request.slot.end, now + holdDuration, now, now,
      key, request.slot.end, request.slot.start, now).run();
  if (!hold.meta.changes) {
    const existing = await ownRow(db, request.leadId, request.sessionHash);
    if (!existing) return {state: 'slot_unavailable'};
    if (existing.calendar_key !== key || existing.start_at !== request.slot.start || existing.end_at !== request.slot.end) return {state: 'not_found'};
    return view(existing, clock());
  }
  let busy: TimeRange[];
  try { busy = await gateway.busy(request.calendarId, request.slot); }
  catch {
    const marked=await mark(db, request.leadId, request.sessionHash, ['held'], 'unavailable', clock());
    if(marked.meta.changes)return {state:'unavailable'};
    const current=await ownRow(db,request.leadId,request.sessionHash);
    return current ? view(current,clock()) : {state:'not_found'};
  }
  const afterLookup = clock();
  if (!canOfferSlot(request.slot, afterLookup, request.policy, busy)) {
    const marked=await mark(db, request.leadId, request.sessionHash, ['held'], 'unavailable', afterLookup);
    if(marked.meta.changes)return {state:'unavailable'};
    const current=await ownRow(db,request.leadId,request.sessionHash);
    return current ? view(current,clock()) : {state:'not_found'};
  }
  const claim = await db.prepare(`UPDATE assistant_bookings SET state = 'submitting', updated_at = ?
    WHERE id = ? AND session_hash = ? AND state = 'held' AND hold_until > ?
      AND EXISTS (SELECT 1 FROM assistant_leads l WHERE l.id = assistant_bookings.id
        AND l.session_hash = assistant_bookings.session_hash AND l.status = 'meeting_requested'
        AND l.consent_version != '' AND l.calendar_consent = 1 AND l.expires_at > ?)`)
    .bind(afterLookup, request.leadId, request.sessionHash, afterLookup, afterLookup).run();
  if (!claim.meta.changes) {
    // A removed or expired request must not start a calendar write after the
    // availability check. Release its hold without affecting another booking.
    await db.prepare(`UPDATE assistant_bookings SET state = 'cancelled', updated_at = ?
      WHERE id = ? AND session_hash = ? AND state = 'held' AND NOT EXISTS
        (SELECT 1 FROM assistant_leads l WHERE l.id = assistant_bookings.id
          AND l.session_hash = assistant_bookings.session_hash AND l.status = 'meeting_requested'
          AND l.consent_version != '' AND l.calendar_consent = 1 AND l.expires_at > ?)`)
      .bind(afterLookup,request.leadId,request.sessionHash,afterLookup).run();
    const current=await ownRow(db,request.leadId,request.sessionHash);
    return current ? view(current,clock()) : {state:'not_found'};
  }
  let outcome: BookingResult;
  try { outcome = verifiedOutcome(await gateway.insert(request.calendarId, booking)); } catch { outcome = {kind: 'unknown'}; }
  await applyOutcome(db, request.leadId, request.sessionHash, outcome, clock());
  const saved = await ownRow(db, request.leadId, request.sessionHash);
  return saved ? view(saved, clock()) : {state: 'not_found'};
}

/** Reconciliation is read-only at Google; it never replays the write. */
export async function reconcileMeeting(db: D1Database, gateway: CalendarGateway, request: BookingRequest, clock = Date.now, force = false): Promise<BookingView> {
  if (!sessionIsValid(request.sessionHash)) return {state: 'not_found'};
  const row = await ownRow(db, request.leadId, request.sessionHash);
  if (!row) return {state: 'not_found'};
  const key = await calendarKey(request.calendarId);
  if (row.calendar_key !== key || row.start_at !== request.slot.start || row.end_at !== request.slot.end) return {state: 'not_found'};
  if (!['submitting','uncertain'].includes(row.state) && !(row.state === 'confirmed' && (force || row.conference !== 'ready'))) return view(row, clock());
  // Reconciliation needs only the event identity and times. Empty addresses
  // ensure removed contact data is not restored to the booking record.
  const booking: CalendarBooking = {requestId: row.id, start: row.start_at, end: row.end_at, visitorEmail: '', ownerEmail: ''};
  let outcome: BookingResult;
  try { outcome = verifiedOutcome(await gateway.reconcile(request.calendarId, booking)); } catch { outcome = {kind: 'unknown'}; }
  // A rejected read cannot establish that a prior write did not succeed.
  if(outcome.kind==='rejected')outcome={kind:'unknown'};
  if (row.state === 'confirmed') {
    if (outcome.kind === 'created') {
      const meetUrl = outcome.conference === 'ready' ? outcome.meetUrl : '';
      // Once a valid Meet link is recorded, a concurrent stale poll cannot erase it.
      await db.prepare(`UPDATE assistant_bookings SET conference = ?, meet_url = ?, notifications = ?, updated_at = ?
        WHERE id = ? AND session_hash = ? AND state = 'confirmed' AND conference != 'ready'`)
        .bind(outcome.conference, meetUrl, outcome.notifications, clock(), row.id, request.sessionHash).run();
    } else if (outcome.kind === 'cancelled') await mark(db, row.id, request.sessionHash, ['confirmed'], 'cancelled', clock());
  } else await applyOutcome(db, row.id, request.sessionHash, outcome, clock());
  const saved = await ownRow(db, row.id, request.sessionHash);
  return saved ? view(saved, clock()) : {state: 'not_found'};
}
