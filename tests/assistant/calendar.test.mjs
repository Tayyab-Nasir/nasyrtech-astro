import {test} from 'node:test';
import assert from 'node:assert/strict';
const {canOfferSlot, availableSlots, queryFreeBusy, makeEvent, googleEventId, insertEvent, reconcileEvent} = await import('../../server/google-calendar.ts');

const at = value => Date.parse(value);
const slot = (start, end) => ({start: at(start), end: at(end)});
const now = at('2026-11-02T13:00:00Z');
const policy = {
  timeZone: 'America/New_York', windows: [{day: 1, startMinute: 9 * 60, endMinute: 17 * 60}],
  durationMinutes: 30, intervalMinutes: 30, minimumNoticeMinutes: 60, maximumAdvanceDays: 14,
};
const booking = {
  requestId: '9b1addd4-1c4d-4033-afbd-222222222222',
  ...slot('2026-11-02T14:00:00Z', '2026-11-02T14:30:00Z'),
  visitorEmail: 'visitor@example.test', ownerEmail: 'studio@example.test',
};
const covered = {timeMin: '2026-11-02T14:00:00Z', timeMax: '2026-11-02T14:30:00Z'};
const successEvent = (extra = {}) => ({
  ...makeEvent(booking), status: 'confirmed',
  conferenceData: {createRequest: {status: {statusCode: 'success'}}, entryPoints: [{entryPointType: 'video', uri: 'https://meet.google.com/abc-defg-hij'}]},
  ...extra,
});

test('working hours, notice, interval, and busy ranges all constrain offered slots', () => {
  const busy = [slot('2026-11-02T14:30:00Z', '2026-11-02T15:00:00Z')];
  assert.equal(canOfferSlot(booking, now, policy, busy), true); // Busy end is exclusive.
  assert.equal(canOfferSlot(slot('2026-11-02T14:30:00Z', '2026-11-02T15:00:00Z'), now, policy, busy), false);
  assert.equal(canOfferSlot(slot('2026-11-02T14:15:00Z', '2026-11-02T14:45:00Z'), now, policy, []), false);
  assert.equal(canOfferSlot(slot('2026-11-02T13:30:00Z', '2026-11-02T14:00:00Z'), now, policy, []), false);
  assert.equal(canOfferSlot(slot('2026-11-03T14:00:00Z', '2026-11-03T14:30:00Z'), now, policy, []), false);
  assert.equal(canOfferSlot(booking, now, {...policy, maximumAdvanceDays: 0}, []), false);
  assert.equal(canOfferSlot(booking, now, {...policy, timeZone: 'invalid/zone'}, []), false);
  assert.equal(canOfferSlot(booking, now, policy, [{start: NaN, end: 1}]), false);
});

test('business hours are local and daylight-saving transitions do not create misleading slots', () => {
  const nepal = {...policy, timeZone: 'Asia/Kathmandu', minimumNoticeMinutes: 0};
  assert.equal(canOfferSlot(slot('2026-11-02T03:15:00Z', '2026-11-02T03:45:00Z'), at('2026-11-01T00:00:00Z'), nepal, []), true);
  const sunday = {...policy, windows: [{day: 0, startMinute: 60, endMinute: 240}], minimumNoticeMinutes: 0};
  assert.equal(canOfferSlot(slot('2027-03-14T06:30:00Z', '2027-03-14T07:00:00Z'), at('2027-03-13T00:00:00Z'), sunday, []), false);
  assert.equal(canOfferSlot(slot('2026-11-01T05:30:00Z', '2026-11-01T06:00:00Z'), at('2026-10-31T00:00:00Z'), sunday, []), false);
  assert.equal(canOfferSlot(slot('2026-11-01T06:00:00Z', '2026-11-01T06:30:00Z'), at('2026-10-31T00:00:00Z'), sunday, []), true);
});

test('round-the-clock windows include a slot ending at midnight and honor busy time', () => {
  const allHours={...policy,timeZone:'UTC',minimumNoticeMinutes:0,windows:Array.from({length:7},(_,day)=>({day,startMinute:0,endMinute:1440}))};
  const range=slot('2026-11-01T23:00:00Z','2026-11-02T01:00:00Z');
  const clock=at('2026-11-01T20:00:00Z');
  const midnight=slot('2026-11-01T23:30:00Z','2026-11-02T00:00:00Z');
  assert.equal(canOfferSlot(midnight,clock,allHours,[]),true);
  assert.equal(canOfferSlot(midnight,clock,allHours,[midnight]),false);
  assert.deepEqual(availableSlots(range,clock,allHours,[]).slots,[
    slot('2026-11-01T23:00:00Z','2026-11-01T23:30:00Z'),midnight,
    slot('2026-11-02T00:00:00Z','2026-11-02T00:30:00Z'),slot('2026-11-02T00:30:00Z','2026-11-02T01:00:00Z'),
  ]);
});

test('slot generation applies busy and held intervals, notice, local hours, and a bounded result', () => {
  const hours = {...policy, windows: [{day: 1, startMinute: 9 * 60, endMinute: 11 * 60}]};
  const range = slot('2026-11-02T13:00:00Z', '2026-11-02T17:00:00Z');
  const busy = [slot('2026-11-02T14:30:00Z', '2026-11-02T15:00:00Z'), slot('2026-11-02T15:30:00Z', '2026-11-02T16:00:00Z')];
  assert.deepEqual(availableSlots(range, now, hours, busy), {slots: [booking, slot('2026-11-02T15:00:00Z', '2026-11-02T15:30:00Z')].map(({start,end})=>({start,end})), truncated: false});
  const capped = availableSlots(range, now, hours, [], 1);
  assert.deepEqual(capped.slots, [slot('2026-11-02T14:00:00Z', '2026-11-02T14:30:00Z')]); assert.equal(capped.truncated, true);
  assert.throws(() => availableSlots({...range, end: range.start + 32 * 86400000}, now, hours, []), /unavailable/);
});

test('slot generation handles quarter-hour zones and repeated or missing daylight-saving times', () => {
  const nepal = {...policy, timeZone: 'Asia/Kathmandu', minimumNoticeMinutes: 0, windows: [{day: 1, startMinute: 540, endMinute: 600}]};
  const nepalSlots = availableSlots(slot('2026-11-02T00:00:00Z', '2026-11-03T00:00:00Z'), at('2026-11-01T00:00:00Z'), nepal, []).slots;
  assert.deepEqual(nepalSlots, [slot('2026-11-02T03:15:00Z', '2026-11-02T03:45:00Z'), slot('2026-11-02T03:45:00Z', '2026-11-02T04:15:00Z')]);
  const sunday = {...policy, minimumNoticeMinutes: 0, windows: [{day: 0, startMinute: 60, endMinute: 240}]};
  const fall = availableSlots(slot('2026-11-01T04:00:00Z', '2026-11-01T10:00:00Z'), at('2026-10-31T00:00:00Z'), sunday, []).slots.map(item=>new Date(item.start).toISOString());
  assert.deepEqual(fall, ['2026-11-01T05:00:00.000Z','2026-11-01T06:00:00.000Z','2026-11-01T06:30:00.000Z','2026-11-01T07:00:00.000Z','2026-11-01T07:30:00.000Z','2026-11-01T08:00:00.000Z','2026-11-01T08:30:00.000Z']);
  const spring = availableSlots(slot('2027-03-14T05:00:00Z', '2027-03-14T10:00:00Z'), at('2027-03-13T00:00:00Z'), sunday, []).slots.map(item=>new Date(item.start).toISOString());
  assert.deepEqual(spring, ['2027-03-14T06:00:00.000Z','2027-03-14T07:00:00.000Z','2027-03-14T07:30:00.000Z']);
});

test('free/busy is bounded and accepts only complete valid responses for the configured calendar', async () => {
  let called = 0;
  const transport = async (url, options) => {
    called++;
    assert.equal(url, 'https://www.googleapis.com/calendar/v3/freeBusy');
    assert.deepEqual(JSON.parse(options.body).items, [{id: 'studio@example.test'}]);
    return Response.json({...covered, calendars: {'studio@example.test': {busy: [{start: '2026-11-02T14:30:00Z', end: '2026-11-02T15:00:00Z'}]}}});
  };
  assert.deepEqual(await queryFreeBusy('studio@example.test', booking, 'fake-token', transport), [slot('2026-11-02T14:30:00Z', '2026-11-02T15:00:00Z')]);
  assert.equal(called, 1);
  for (const body of [
    {...covered, calendars: {'studio@example.test': {errors: [{reason: 'notFound'}], busy: []}}},
    {...covered, calendars: {'studio@example.test': {errors: 'malformed', busy: []}}},
    {...covered, calendars: {'other@example.test': {busy: []}}},
    {...covered, calendars: {'studio@example.test': {busy: [{start: 'bad', end: '2026-11-02T15:00:00Z'}]}}},
    {...covered, calendars: {'studio@example.test': {busy: [{start: '2026-02-31T14:00:00Z', end: '2026-11-02T15:00:00Z'}]}}},
    {...covered, timeMax: '2026-11-02T14:15:00Z', calendars: {'studio@example.test': {busy: []}}},
    {...covered, calendars: {'studio@example.test': {busy: Array.from({length:2001},()=>({start:'2026-11-02T14:00:00Z',end:'2026-11-02T14:30:00Z'}))}}},
    {calendars: {'studio@example.test': {busy: []}}},
  ]) await assert.rejects(queryFreeBusy('studio@example.test', booking, 'fake-token', async () => Response.json(body)), /temporarily unavailable/);
  await assert.rejects(queryFreeBusy('studio@example.test', booking, 'fake-token', async () => {throw new Error('secret provider details');}), error => !error.message.includes('secret'));
  await assert.rejects(queryFreeBusy('studio@example.test', {start: now, end: now + 32 * 86400000}, 'fake-token', transport), /unavailable/);
});

test('invitation uses a stable event ID, distinct attendees and a unique Meet request', () => {
  const event = makeEvent(booking);
  assert.match(event.id, /^[0-9a-v]{5,1024}$/);
  assert.equal(event.id, googleEventId(booking.requestId.toUpperCase()));
  assert.equal(event.conferenceData.createRequest.conferenceSolutionKey.type, 'hangoutsMeet');
  assert.notEqual(event.conferenceData.createRequest.requestId, makeEvent({...booking, requestId: '48b4ceea-6b06-4bf1-843e-888888888888'}).conferenceData.createRequest.requestId);
  assert.deepEqual(event.attendees, [{email: booking.visitorEmail}, {email: booking.ownerEmail}]);
  assert.throws(() => makeEvent({...booking, visitorEmail: 'bad@example.test\r\nBcc:evil@example.test'}));
  const scoped=makeEvent({...booking,topic:'Website design & development · Developer'});
  assert.equal(scoped.summary,'NasyrTech · Website design & development · Developer');assert.match(scoped.description,/design &amp; development/);
  assert.throws(()=>makeEvent({...booking,topic:'<img src=x>'}));
  assert.throws(() => makeEvent({...booking, ownerEmail: booking.visitorEmail.toUpperCase()}));
  assert.throws(() => makeEvent({...booking, requestId: 'not-a-server-uuid'}));
});

test('event insertion asks Google for invitations and only reports a verified Meet URL', async () => {
  let attempts = 0;
  const result = await insertEvent('studio@example.test', booking, 'fake-token', async (url, options) => {
    attempts++;
    assert.equal(url, 'https://www.googleapis.com/calendar/v3/calendars/studio%40example.test/events?conferenceDataVersion=1&sendUpdates=all');
    assert.equal(options.method, 'POST');
    assert.equal(JSON.parse(options.body).id, googleEventId(booking.requestId));
    return Response.json(successEvent());
  });
  assert.deepEqual(result, {kind: 'created', conference: 'ready', meetUrl: 'https://meet.google.com/abc-defg-hij', notifications: 'requested'});
  assert.equal(attempts, 1);
  const pending = successEvent({conferenceData: {createRequest: {status: {statusCode: 'pending'}}}});
  assert.deepEqual(await insertEvent('studio@example.test', booking, 'fake-token', async () => Response.json(pending)), {kind: 'created', conference: 'pending', notifications: 'requested'});
  const failed = successEvent({conferenceData: {createRequest: {status: {statusCode: 'failure'}}}});
  assert.deepEqual(await insertEvent('studio@example.test', booking, 'fake-token', async () => Response.json(failed)), {kind: 'created', conference: 'failed', notifications: 'requested'});
  const malicious = successEvent({conferenceData: {createRequest: {status: {statusCode: 'success'}}, entryPoints: [{entryPointType: 'video', uri: 'https://meet.google.com.attacker.test/fake'}]}});
  assert.equal((await insertEvent('studio@example.test', booking, 'fake-token', async () => Response.json(malicious))).conference, 'unavailable');
});

test('ambiguous writes and mismatched returned events never become confirmed bookings or retries', async () => {
  let attempts = 0;
  const timeout = await insertEvent('studio@example.test', booking, 'fake-token', async () => {attempts++; throw new Error('network failed');});
  assert.deepEqual(timeout, {kind: 'unknown'}); assert.equal(attempts, 1);
  for (const status of [408, 409, 429, 500]) assert.deepEqual(await insertEvent('studio@example.test', booking, 'fake-token', async () => new Response('', {status})), {kind: 'unknown'});
  assert.deepEqual(await insertEvent('studio@example.test', booking, 'fake-token', async () => new Response('', {status: 403})), {kind: 'rejected'});
  assert.deepEqual(await insertEvent('studio@example.test', booking, 'fake-token', async () => Response.json(successEvent({id: 'anotherid'}))), {kind: 'unknown'});
  assert.deepEqual(await insertEvent('studio@example.test', booking, 'fake-token', async () => Response.json(successEvent({start: {dateTime: '2026-11-02T15:00:00Z'}}))), {kind: 'unknown'});
});

test('reconciliation reads only the same event and a missing event remains uncertain', async () => {
  let requests = 0;
  const result = await reconcileEvent('studio@example.test', booking, 'fake-token', async (url, options) => {
    requests++;
    assert(url.endsWith(`/events/${googleEventId(booking.requestId)}`)); assert.equal(options.method, 'GET');
    return Response.json(successEvent());
  });
  assert.equal(result.kind, 'created'); assert.equal(result.notifications, 'unknown'); assert.equal(requests, 1);
  assert.deepEqual(await reconcileEvent('studio@example.test', booking, 'fake-token', async () => new Response('', {status: 404})), {kind: 'unknown'});
  assert.deepEqual(await reconcileEvent('studio@example.test', booking, 'fake-token', async () => Response.json(successEvent({status: 'cancelled'}))), {kind: 'cancelled'});
  assert.deepEqual(await reconcileEvent('studio@example.test', booking, 'fake-token', async () => Response.json(successEvent({extendedProperties: {private: {nasyrtechRequestId: 'wrong'}}}))), {kind: 'unknown'});
});
