// Actual source-level booking state machine; the calendar interface is deliberately an in-memory double.
// Run with booking_contract.py: isolated environment, no node sockets/fetch, no calendar or email API.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID,randomBytes} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import net from 'node:net';
const [root,run]=process.argv.slice(2),calls={busy:0,insert:0,reconcile:0,network:0};
const noNet=()=>{calls.network++;throw Error('Networking forbidden in source contract');};globalThis.fetch=noNet;net.Socket.prototype.connect=noNet;
const {bookMeeting,findMeetingSlots,reconcileMeeting}=await import(pathToFileURL(join(root,'server','booking.ts')));
const raw=new DatabaseSync(':memory:'),migrations=readdirSync(join(root,'drizzle')).filter(x=>x.endsWith('.sql')).sort();for(const f of migrations)raw.exec(readFileSync(join(root,'drizzle',f),'utf8').replaceAll('--> statement-breakpoint',''));
const sql=(s,values=[])=>({bind:(...a)=>sql(s,a),first:async()=>raw.prepare(s).get(...values)||null,all:async()=>({results:raw.prepare(s).all(...values)}),run:async()=>({meta:{changes:Number(raw.prepare(s).run(...values).changes)}})}),db={prepare:sql};
const now=Date.UTC(2030,0,7,13),start=now+3600000,slot={start,end:start+1800000},clock=()=>now,session=randomBytes(32).toString('hex'),ids=[randomUUID(),randomUUID()];
const calendar='test-calendar@example.invalid',owner='test-owner@example.invalid',policy={timeZone:'UTC',windows:[{day:new Date(now).getUTCDay(),startMinute:540,endMinute:1020}],durationMinutes:30,intervalMinutes:15,minimumNoticeMinutes:0,maximumAdvanceDays:14};
const request={leadId:ids[0],sessionHash:session,calendarId:calendar,ownerEmail:owner,slot,policy,visitorConfirmed:true};
const seed=raw.prepare('INSERT INTO assistant_leads (id,session_hash,idempotency_key,first_name,last_name,email,phone,offering,specialist,brief,timezone,preferred_time,status,consent_version,created_at,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
for(const id of ids)seed.run(id,session,randomUUID(),'Synthetic','Fixture',`fixture-${id}@example.invalid`,'+'+'1'+'202'+'555'+'0100','website-design','consultant','In-memory fixture, no recipient contacted','UTC','2030-01-07T14:00','meeting_requested','synthetic-test',now,now+86400000);
const events=[];const observed=(id,v)=>{events.push({testId:'ASTRA-R2-B'+String(events.length+1).padStart(2,'0')+'-'+run.slice(0,8),contract:id,observed:v});};
let entered,release;const busyStarted=new Promise(r=>entered=r),gate=new Promise(r=>release=r);let harnessWaiting=false;
const gateway={busy:async(c)=>{assert.equal(c,calendar);calls.busy++;if(harnessWaiting){entered();await gate;}return [];},insert:async(c,x)=>{assert.equal(c,calendar);assert.equal(x.requestId,ids[0]);assert(x.visitorEmail.endsWith('@example.invalid'));assert.equal(x.ownerEmail,owner);calls.insert++;return {kind:'created',conference:'pending',notifications:'unknown'};},reconcile:async(c,x)=>{assert.equal(c,calendar);assert.equal(x.visitorEmail,'');assert.equal(x.ownerEmail,'');calls.reconcile++;return {kind:'created',conference:'unavailable',notifications:'unknown'};}};
const result={layer:'actual server/booking.ts + node:sqlite :memory: + injected fake calendar; no HTTP, no persisted contact fixtures',run,fixedClock:new Date(now).toISOString(),fixtureLeadIds:ids,migrations,cases:events,calls};
try {
 const blocked=await bookMeeting(db,gateway,{...request,visitorConfirmed:false},clock),noConsent=await bookMeeting(db,gateway,request,clock);assert.equal(blocked.state,'not_found');assert.equal(noConsent.state,'not_found');assert.equal(calls.busy+calls.insert,0);observed('explicit agreement and saved calendar consent required',{notConfirmed:blocked.state,noSavedConsent:noConsent.state,calendarCalls:0});
 const range={start:slot.start,end:slot.end+3600000};const offered=await findMeetingSlots(db,gateway,calendar,policy,range,now);assert(offered.slots.some(z=>z.start===start&&z.end===slot.end));observed('local availability includes matching slot',{offered:offered.slots.length,truncated:offered.truncated});
 raw.prepare('UPDATE assistant_leads SET calendar_consent=1').run();harnessWaiting=true;
 const first=bookMeeting(db,gateway,request,clock);await Promise.race([busyStarted,new Promise((_,rej)=>{const t=setTimeout(()=>rej(Error('No hold before fake availability')),3000);t.unref();})]);
 const held=await bookMeeting(db,gateway,request,clock),conflict=await bookMeeting(db,gateway,{...request,leadId:ids[1]},clock);assert.equal(held.state,'held');assert.equal(conflict.state,'slot_unavailable');assert.equal(calls.insert,0);observed('hold rejects overlapping second request before insert',{same:held.state,overlap:conflict.state,inserts:calls.insert});
 release();const done=await first;assert.equal(done.state,'confirmed');assert.equal(done.conference,'pending');assert.equal(calls.insert,1);observed('explicit fixture booking succeeds only against the fake gateway',{state:done.state,conference:done.conference,realInvite:false});
 const retry=await bookMeeting(db,gateway,request,clock);assert.equal(retry.state,'confirmed');assert.equal(calls.insert,1);observed('retry does not write another appointment',{state:retry.state,fakeInserts:calls.insert});
 const status=await reconcileMeeting(db,gateway,request,clock);assert.equal(status.state,'confirmed');assert.equal(status.conference,'unavailable');assert.equal(calls.insert,1);assert.equal(calls.reconcile,1);observed('status reconciles without replaying the write',{state:status.state,conference:status.conference,fakeInserts:calls.insert,fakeReadbacks:calls.reconcile});
 const bookingRows=raw.prepare('SELECT state,conference FROM assistant_bookings WHERE id=?').all(ids[0]);assert.equal(bookingRows.length,1);assert.equal(raw.prepare('SELECT count(*) n FROM assistant_notifications').get().n,0);assert.equal(calls.network,0);observed('one fixture booking, no notification queue or network',{bookingRows,notifications:0,network:0});result.ok=true;
} catch(e){result.ok=false;result.error=String(e.stack||e);process.exitCode=1;} finally {release?.();raw.close();console.log(JSON.stringify(result));}
