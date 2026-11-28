/**
 * Google Calendar building blocks. The Worker can use an explicitly enabled,
 * owner-authorized gateway; without its settings no provider call can occur.
 */

export type TimeRange = {start: number; end: number};
export type WorkingWindow = {day: number; startMinute: number; endMinute: number};
export type MeetingPolicy = {
  timeZone: string;
  windows: WorkingWindow[];
  durationMinutes: number;
  intervalMinutes: number;
  minimumNoticeMinutes: number;
  maximumAdvanceDays: number;
};
export type CalendarBooking = {
  // A server-generated UUID for a persisted request, never a visitor-chosen ID.
  requestId: string;
  start: number;
  end: number;
  visitorEmail: string;
  ownerEmail: string;
  topic?: string;
};
export type BookingResult =
  | {kind: 'created'; conference: 'pending' | 'failed' | 'unavailable'; notifications: 'requested' | 'unknown'}
  | {kind: 'created'; conference: 'ready'; meetUrl: string; notifications: 'requested' | 'unknown'}
  | {kind: 'cancelled' | 'rejected' | 'unknown'};

const minute = 60_000;
const day = 86_400_000;
const calendarApi = 'https://www.googleapis.com/calendar/v3';
const uuid4 = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const rfc3339 = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/i;

export class CalendarUnavailable extends Error {
  constructor() { super('Calendar availability is temporarily unavailable.'); }
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
function instant(value: unknown): number {
  if (typeof value !== 'string') return NaN;
  const match = value.match(rfc3339);
  if (!match) return NaN;
  const [, year, month, date, hour, minutes, seconds, offset] = match;
  const fields = [year, month, date, hour, minutes, seconds].map(Number);
  if (fields[0] < 1970 || fields[3] > 23 || fields[4] > 59 || fields[5] > 59) return NaN;
  const wall = new Date(Date.UTC(fields[0], fields[1] - 1, fields[2], fields[3], fields[4], fields[5]));
  if (Number.isNaN(wall.valueOf()) || wall.toISOString().slice(0, 19) !== `${year}-${month}-${date}T${hour}:${minutes}:${seconds}`) return NaN;
  if (offset.toUpperCase() !== 'Z' && (Number(offset.slice(1, 3)) > 23 || Number(offset.slice(4, 6)) > 59)) return NaN;
  return Date.parse(value);
}
function validRange(range: TimeRange): boolean {
  return range != null && typeof range === 'object' && Number.isSafeInteger(range.start) && Number.isSafeInteger(range.end) && Math.abs(range.start) <= 8.64e15
    && Math.abs(range.end) <= 8.64e15 && range.start < range.end;
}
function validCalendarId(id: string): boolean {
  return typeof id === 'string' && id.length > 0 && id.length <= 255 && !/[\s\u0000-\u001f\u007f]/.test(id);
}
function validToken(token: string): boolean {
  return typeof token === 'string' && token.length > 0 && token.length <= 4096 && !/[\s\u0000-\u001f\u007f]/.test(token);
}
function validEmail(email: string): boolean {
  return typeof email === 'string' && email.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email);
}

function validPolicy(policy: MeetingPolicy): boolean {
  try { new Intl.DateTimeFormat('en', {timeZone: policy.timeZone}).format(); } catch { return false; }
  return Number.isInteger(policy.durationMinutes) && policy.durationMinutes >= 15 && policy.durationMinutes <= 180
    && Number.isInteger(policy.intervalMinutes) && policy.intervalMinutes >= 5 && policy.intervalMinutes <= 180
    && Number.isInteger(policy.minimumNoticeMinutes) && policy.minimumNoticeMinutes >= 0 && policy.minimumNoticeMinutes <= 30 * 1440
    && Number.isInteger(policy.maximumAdvanceDays) && policy.maximumAdvanceDays >= 1 && policy.maximumAdvanceDays <= 366
    && Array.isArray(policy.windows) && policy.windows.length > 0 && policy.windows.length <= 35
    && policy.windows.every(window => window != null && typeof window === 'object' && Number.isInteger(window.day) && window.day >= 0 && window.day <= 6
      && Number.isInteger(window.startMinute) && Number.isInteger(window.endMinute)
      && window.startMinute >= 0 && window.endMinute <= 1440 && window.startMinute < window.endMinute);
}

/** Validate owner-supplied working hours before enabling a calendar. */
export function isMeetingPolicy(value: unknown): value is MeetingPolicy {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value) && validPolicy(value as MeetingPolicy));
}

function calendarFormatter(timeZone: string) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
}
function localParts(value: number, formatter: Intl.DateTimeFormat) {
  const parts = Object.fromEntries(formatter.formatToParts(value).map(part => [part.type, part.value]));
  return {
    day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday),
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minute: Number(parts.hour) * 60 + Number(parts.minute),
    second: Number(parts.second),
  };
}

/** Fail closed on malformed data, busy intervals and DST clock changes. */
function slotFits(slot: TimeRange, now: number, policy: MeetingPolicy, busy: TimeRange[], formatter: Intl.DateTimeFormat): boolean {
  if (slot.start % minute !== 0 || slot.end - slot.start !== policy.durationMinutes * minute
    || slot.start < now + policy.minimumNoticeMinutes * minute
    || slot.end > now + policy.maximumAdvanceDays * day) return false;
  if (busy.some(range => slot.start < range.end && range.start < slot.end)) return false;
  const start = localParts(slot.start, formatter);
  const end = localParts(slot.end, formatter);
  // Permit a slot ending exactly at midnight, while still rejecting a clock
  // change or a slot that runs across separate working windows.
  const sameDay=start.date===end.date && start.day===end.day;
  const endsAtMidnight=end.minute===0 && Date.parse(`${end.date}T00:00:00Z`)-Date.parse(`${start.date}T00:00:00Z`)===day;
  const endMinute=sameDay?end.minute:endsAtMidnight?1440:-1;
  if (start.second !== 0 || end.second !== 0 || endMinute - start.minute !== policy.durationMinutes) return false;
  return policy.windows.some(window => window.day === start.day && start.minute >= window.startMinute
    && endMinute <= window.endMinute && (start.minute - window.startMinute) % policy.intervalMinutes === 0);
}

export function canOfferSlot(slot: TimeRange, now: number, policy: MeetingPolicy, busy: TimeRange[]): boolean {
  if (!validRange(slot) || !Number.isSafeInteger(now) || !validPolicy(policy) || !Array.isArray(busy)
    || busy.some(range => !validRange(range))) return false;
  return slotFits(slot, now, policy, busy, calendarFormatter(policy.timeZone));
}

export function validateAvailabilityRequest(range: TimeRange, now: number, policy: MeetingPolicy, busy: TimeRange[], maximum = 500): void {
  if (!validRange(range) || range.end - range.start > 31 * day || !Number.isSafeInteger(now) || !validPolicy(policy)
    || !Array.isArray(busy) || busy.some(item => !validRange(item)) || !Number.isInteger(maximum) || maximum < 1 || maximum > 500) throw new CalendarUnavailable();
}

/** Generate bounded UTC slots; ambiguous local times remain distinct instants. */
export function availableSlots(range: TimeRange, now: number, policy: MeetingPolicy, busy: TimeRange[], maximum = 500): {slots: TimeRange[]; truncated: boolean} {
  validateAvailabilityRequest(range, now, policy, busy, maximum);
  const from = Math.max(range.start, now + policy.minimumNoticeMinutes * minute);
  const until = Math.min(range.end, now + policy.maximumAdvanceDays * day);
  if (until <= from) return {slots: [], truncated: false};
  const formatter = calendarFormatter(policy.timeZone);
  const offsets = new Set<number>();
  // Sample offsets around the interval, then verify every resulting instant in
  // the zone. Unusual transitions may omit a candidate, never invent a slot.
  for (let sample = Math.floor((from - 2 * day) / (6 * 60 * minute)) * (6 * 60 * minute); sample <= until + 2 * day; sample += 6 * 60 * minute) {
    const local = localParts(sample, formatter);
    const localDay = Date.parse(`${local.date}T00:00:00Z`);
    const offset = localDay + local.minute * minute + local.second * 1000 - sample;
    if (!Number.isFinite(offset)) throw new CalendarUnavailable();
    offsets.add(offset);
  }
  const found = new Map<number, TimeRange>();
  const largestOffset = Math.max(...offsets);
  for (let localDay = Math.floor((from - 2 * day) / day) * day; localDay <= until + 2 * day; localDay += day) {
    const weekday = new Date(localDay).getUTCDay();
    const candidates = new Set<number>();
    for (const window of policy.windows) {
      if (window.day !== weekday) continue;
      for (let startMinute = window.startMinute; startMinute + policy.durationMinutes <= window.endMinute; startMinute += policy.intervalMinutes) candidates.add(startMinute);
    }
    for (const startMinute of candidates) for (const offset of offsets) {
      const start = localDay + startMinute * minute - offset;
      const slot = {start, end: start + policy.durationMinutes * minute};
      if (slot.start >= from && slot.end <= until && slotFits(slot, now, policy, busy, formatter)) found.set(start, slot);
    }
    if(found.size>maximum){
      const ordered=[...found.values()].sort((a,b)=>a.start-b.start);
      // No later local date can precede this bound, including across DST.
      if(ordered[maximum].start<localDay+day-largestOffset)return {slots:ordered.slice(0,maximum),truncated:true};
    }
  }
  const slots = [...found.values()].sort((a, b) => a.start - b.start);
  return {slots: slots.slice(0, maximum), truncated: slots.length > maximum};
}

/** Google sometimes returns per-calendar errors with HTTP 200: never treat them as free. */
export async function queryFreeBusy(
  calendarId: string, range: TimeRange, accessToken: string, transport: typeof fetch,
): Promise<TimeRange[]> {
  if (!validCalendarId(calendarId) || !validToken(accessToken) || !validRange(range) || range.end - range.start > 31 * day) throw new CalendarUnavailable();
  try {
    const response = await transport(`${calendarApi}/freeBusy`, {
      method: 'POST', headers: {'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json'},
      body: JSON.stringify({timeMin: new Date(range.start).toISOString(), timeMax: new Date(range.end).toISOString(), items: [{id: calendarId}]}),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new CalendarUnavailable();
    const root = record(await response.json());
    const calendars = record(root?.calendars);
    const result = record(calendars?.[calendarId]);
    const coveredFrom = instant(root?.timeMin), coveredUntil = instant(root?.timeMax);
    if (!Number.isFinite(coveredFrom) || !Number.isFinite(coveredUntil) || coveredFrom > range.start || coveredUntil < range.end
      || !result || (result.errors !== undefined && (!Array.isArray(result.errors) || result.errors.length > 0)) || !Array.isArray(result.busy) || result.busy.length>2000) throw new CalendarUnavailable();
    return result.busy.map((item: unknown) => {
      const entry = record(item);
      const parsed = {start: instant(entry?.start), end: instant(entry?.end)};
      if (!validRange(parsed)) throw new CalendarUnavailable();
      return parsed;
    });
  } catch { throw new CalendarUnavailable(); }
}

export function googleEventId(requestId: string): string {
  if (!uuid4.test(requestId)) throw new Error('A server-generated request ID is required.');
  // Lowercase hexadecimal is a subset of Google's base32hex event ID alphabet.
  return `nt${requestId.replaceAll('-', '').toLowerCase()}`;
}

/** Build an invitation without placing a visitor's message or phone number into it. */
export function makeEvent(booking: CalendarBooking) {
  const eventId = googleEventId(booking.requestId);
  if (!validRange(booking) || !validEmail(booking.visitorEmail) || !validEmail(booking.ownerEmail)
    || booking.visitorEmail.toLowerCase() === booking.ownerEmail.toLowerCase()) throw new Error('Invalid booking details.');
  const topic=booking.topic===undefined?'Project consultation':booking.topic;
  if(typeof topic!=='string'||!topic.trim()||topic.length>160||/[<>\u0000-\u001f\u007f]/.test(topic))throw new Error('Invalid booking details.');
  const escapedTopic=topic.trim().replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  return {
    id: eventId,
    summary: `NasyrTech · ${topic.trim()}`,
    description: `A NasyrTech consultation about ${escapedTopic}.`,
    start: {dateTime: new Date(booking.start).toISOString()},
    end: {dateTime: new Date(booking.end).toISOString()},
    attendees: [{email: booking.visitorEmail}, {email: booking.ownerEmail}],
    conferenceData: {createRequest: {requestId: `nasyrtech-${eventId}`, conferenceSolutionKey: {type: 'hangoutsMeet'}}},
    extendedProperties: {private: {nasyrtechRequestId: booking.requestId.toLowerCase()}},
  };
}

function classifyEvent(value: unknown, booking: CalendarBooking, notifications: 'requested' | 'unknown'): BookingResult {
  const event = record(value), properties = record(record(event?.extendedProperties)?.private);
  const start = record(event?.start), end = record(event?.end);
  if (!event || event.id !== googleEventId(booking.requestId)
    || properties?.nasyrtechRequestId !== booking.requestId.toLowerCase()
    || instant(start?.dateTime) !== booking.start || instant(end?.dateTime) !== booking.end) return {kind: 'unknown'};
  if (event.status === 'cancelled') return {kind: 'cancelled'};
  if (event.status !== 'confirmed') return {kind: 'unknown'};
  const conference = record(event.conferenceData), request = record(conference?.createRequest), status = record(request?.status);
  if (status?.statusCode === 'failure') return {kind: 'created', conference: 'failed', notifications};
  if (status?.statusCode !== 'success') return {kind: 'created', conference: 'pending', notifications};
  if (Array.isArray(conference?.entryPoints)) {
    for (const entry of conference.entryPoints) {
      const point = record(entry);
      if (point?.entryPointType !== 'video' || typeof point.uri !== 'string') continue;
      try {
        const url = new URL(point.uri);
        if (url.protocol === 'https:' && url.hostname === 'meet.google.com' && !url.username && !url.password && !url.port)
          return {kind: 'created', conference: 'ready', meetUrl: url.href, notifications};
      } catch { /* Ignore an invalid provider URL. */ }
    }
  }
  return {kind: 'created', conference: 'unavailable', notifications};
}

/**
 * One attempt only. An ambiguous result requires reconciliation, never an
 * automatic retry: the event may have been accepted before a timeout.
 */
export async function insertEvent(calendarId: string, booking: CalendarBooking, accessToken: string, transport: typeof fetch): Promise<BookingResult> {
  const event = makeEvent(booking);
  if (!validCalendarId(calendarId) || !validToken(accessToken)) return {kind: 'rejected'};
  try {
    const response = await transport(`${calendarApi}/calendars/${encodeURIComponent(calendarId)}/events?conferenceDataVersion=1&sendUpdates=all`, {
      method: 'POST', headers: {'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json'},
      body: JSON.stringify(event), signal: AbortSignal.timeout(15_000),
    });
    if (response.ok) return classifyEvent(await response.json(), booking, 'requested');
    if ([400, 401, 403, 404, 422].includes(response.status)) return {kind: 'rejected'};
    return {kind: 'unknown'};
  } catch { return {kind: 'unknown'}; }
}

/** A missing event immediately after a failed write is still an unknown outcome. */
export async function reconcileEvent(calendarId: string, booking: CalendarBooking, accessToken: string, transport: typeof fetch): Promise<BookingResult> {
  const id = googleEventId(booking.requestId);
  if (!validCalendarId(calendarId) || !validToken(accessToken)) return {kind: 'unknown'};
  try {
    const response = await transport(`${calendarApi}/calendars/${encodeURIComponent(calendarId)}/events/${id}`, {
      method: 'GET', headers: {'Authorization': `Bearer ${accessToken}`}, signal: AbortSignal.timeout(10_000),
    });
    return response.ok ? classifyEvent(await response.json(), booking, 'unknown') : {kind: 'unknown'};
  } catch { return {kind: 'unknown'}; }
}
