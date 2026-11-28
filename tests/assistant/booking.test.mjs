import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir, mkdtemp, unlink, rmdir} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {tmpdir} from 'node:os';
import {join, relative, isAbsolute} from 'node:path';
import {Worker} from 'node:worker_threads';
const {bookMeeting, reconcileMeeting, findMeetingSlots, calendarKey} = await import('../../server/booking.ts');

const now = Date.parse('2026-11-02T13:00:00Z');
const interval = {start: Date.parse('2026-11-02T14:00:00Z'), end: Date.parse('2026-11-02T14:30:00Z')};
const policy = {timeZone:'America/New_York', windows:[{day:1,startMinute:540,endMinute:1020}], durationMinutes:30, intervalMinutes:15, minimumNoticeMinutes:0, maximumAdvanceDays:14};
const session = 'a'.repeat(64);
const ids = [1,2,3].map(n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`);
const request = (id=ids[0], extra={}) => ({leadId:id,sessionHash:session,calendarId:'studio@example.test',ownerEmail:'owner@example.test',slot:interval,policy,visitorConfirmed:true,...extra});
const confirmed = {kind:'created',conference:'ready',meetUrl:'https://meet.google.com/abc-defg-hij',notifications:'requested'};

async function database() {
  const db = new DatabaseSync(':memory:');
  const migrations = new URL('../../drizzle/',import.meta.url);
  for (const file of (await readdir(migrations)).filter(item=>item.endsWith('.sql')).sort()) db.exec((await readFile(new URL(file,migrations),'utf8')).replaceAll('--> statement-breakpoint',''));
  const wrap = (sql,values=[]) => ({
    bind(...next){return wrap(sql,next);},
    async first(){return db.prepare(sql).get(...values)||null;},
    async all(){return {results:db.prepare(sql).all(...values)};},
    async run(){const result=db.prepare(sql).run(...values);return {success:true,meta:{changes:Number(result.changes)}};},
  });
  const adapter = {prepare:sql=>wrap(sql)};
  const insert = db.prepare(`INSERT INTO assistant_leads
    (id,session_hash,idempotency_key,first_name,last_name,email,phone,offering,specialist,brief,timezone,preferred_time,status,consent_version,created_at,expires_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const id of ids) insert.run(id,session,id,'Test','Visitor','visitor@example.test','+12025550100','website-design','developer','Synthetic booking request','UTC','2026-11-02T14:00','meeting_requested','2026-10-28',now,now+86400000);
  db.prepare('UPDATE assistant_leads SET calendar_consent=1').run();
  return {db,adapter};
}

test('an explicit, owned meeting request is required before any calendar access', async () => {
  const {db,adapter}=await database();try {
    let calls=0;const gateway={busy:async()=>{calls++;return [];},insert:async()=>{calls++;return confirmed;},reconcile:async()=>{calls++;return confirmed;}};
    assert.deepEqual(await bookMeeting(adapter,gateway,request(ids[0],{visitorConfirmed:false}),()=>now),{state:'not_found'});
    assert.deepEqual(await bookMeeting(adapter,gateway,request(ids[0],{visitorConfirmed:'true'}),()=>now),{state:'not_found'});
    assert.deepEqual(await bookMeeting(adapter,gateway,request(ids[0],{sessionHash:'b'.repeat(64)}),()=>now),{state:'not_found'});
    assert.deepEqual(await bookMeeting(adapter,gateway,request(ids[0],{slot:{start:now,end:now+1800000}}),()=>now),{state:'slot_unavailable'});
    db.prepare('UPDATE assistant_leads SET calendar_consent=0 WHERE id=?').run(ids[0]);
    assert.deepEqual(await bookMeeting(adapter,gateway,request(),()=>now),{state:'not_found'});
    db.prepare('UPDATE assistant_leads SET calendar_consent=1 WHERE id=?').run(ids[0]);
    db.prepare("UPDATE assistant_leads SET status = 'received' WHERE id = ?").run(ids[0]);
    assert.deepEqual(await bookMeeting(adapter,gateway,request(),()=>now),{state:'not_found'});
    assert.equal(calls,0);assert.equal(db.prepare('SELECT count(*) AS count FROM assistant_bookings').get().count,0);
    await assert.rejects(calendarKey('primary'),/unavailable/);
  } finally {db.close();}
});

test('an out-of-horizon availability request does not call the provider', async () => {
  const {db,adapter}=await database();try {
    let calls=0;const gateway={busy:async()=>{calls++;return [];},insert:async()=>confirmed,reconcile:async()=>({kind:'unknown'})};
    const far={start:now+20*86400000,end:now+21*86400000};
    assert.deepEqual(await findMeetingSlots(adapter,gateway,'studio@example.test',policy,far,now),{slots:[],truncated:false});assert.equal(calls,0);
  } finally {db.close();}
});

test('malformed provider success is uncertain and cannot inject a meeting URL', async () => {
  const {db,adapter}=await database();try {
    const gateway={busy:async()=>[],insert:async()=>({...confirmed,meetUrl:'https://meet.google.com.attacker.test/fake'}),reconcile:async()=>({kind:'unknown'})};
    assert.deepEqual(await bookMeeting(adapter,gateway,request(),()=>now),{state:'uncertain'});
    assert.equal(db.prepare('SELECT meet_url FROM assistant_bookings').get().meet_url,'');
    assert.deepEqual(await bookMeeting(adapter,gateway,request(ids[1]),()=>now),{state:'slot_unavailable'});
  } finally {db.close();}
});

test('one atomic hold excludes concurrent overlapping bookings and duplicate retries', async () => {
  const {db,adapter}=await database();let release,notify;try {
    const gate=new Promise(resolve=>release=resolve), started=new Promise(resolve=>notify=resolve);let writes=0;
    const gateway={busy:async()=>{notify();await gate;return [];},insert:async()=>{writes++;return confirmed;},reconcile:async()=>({kind:'unknown'})};
    const first=bookMeeting(adapter,gateway,request(),()=>now);await started;
    assert.deepEqual(await bookMeeting(adapter,gateway,request(),()=>now),{state:'held'});
    const overlapping={start:interval.start+15*60000,end:interval.end+15*60000};
    assert.deepEqual(await bookMeeting(adapter,gateway,request(ids[1],{slot:overlapping}),()=>now),{state:'slot_unavailable'});
    const available=await findMeetingSlots(adapter,{...gateway,busy:async()=>[]},'studio@example.test',policy,{start:interval.start,end:interval.end+3600000},now);
    assert(available.slots.every(item=>item.start>=interval.end));
    release();const done=await first;assert.equal(done.state,'confirmed');assert.equal(done.meetUrl,confirmed.meetUrl);assert.equal(writes,1);
    assert.equal((await bookMeeting(adapter,gateway,request(),()=>now)).state,'confirmed');assert.equal(writes,1);
    assert.equal((await bookMeeting(adapter,gateway,request(),()=>interval.end+86400000)).state,'confirmed');assert.equal(writes,1);
    const fields=db.prepare('PRAGMA table_info(assistant_bookings)').all().map(item=>item.name);
    assert(!fields.includes('email'));assert(!fields.includes('phone'));assert.equal(db.prepare('SELECT count(*) AS count FROM assistant_bookings').get().count,1);
  } finally {release?.();db.close();}
});

test('simultaneous requests on independent SQLite connections produce one booking', {timeout:15000}, async () => {
  const directory=await mkdtemp(join(tmpdir(),'nasyrtech-booking-race-'));
  const relativeDirectory=relative(tmpdir(),directory);
  if(!relativeDirectory||relativeDirectory.startsWith('..')||isAbsolute(relativeDirectory))throw new Error('Unsafe temporary path');
  const path=join(directory,'race.sqlite');let db;
  try {
    db=new DatabaseSync(path);db.exec('PRAGMA journal_mode = WAL');
    const migrations=new URL('../../drizzle/',import.meta.url);
    for(const file of (await readdir(migrations)).filter(item=>item.endsWith('.sql')).sort())db.exec((await readFile(new URL(file,migrations),'utf8')).replaceAll('--> statement-breakpoint',''));
    const insert=db.prepare(`INSERT INTO assistant_leads (id,session_hash,idempotency_key,first_name,last_name,email,phone,offering,specialist,brief,timezone,preferred_time,status,consent_version,created_at,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    for(const id of ids.slice(0,2))insert.run(id,session,id,'Test','Visitor','visitor@example.test','+12025550100','website-design','developer','Synthetic request','UTC','2026-11-02T14:00','meeting_requested','2026-10-28',now,now+86400000);
    db.prepare('UPDATE assistant_leads SET calendar_consent=1').run();
    const barrier=new SharedArrayBuffer(4);
    const run=id=>new Promise((resolve,reject)=>{
      const worker=new Worker(new URL('./booking-racer.mjs',import.meta.url),{workerData:{path,id,barrier}});
      let payload;worker.once('message',value=>{payload=value;});worker.once('error',reject);
      worker.once('exit',code=>{if(code||!payload)reject(new Error(`Worker failed: ${code}`));else resolve(payload);});
    });
    const results=await Promise.all(ids.slice(0,2).map(run));
    assert.deepEqual(results.map(item=>item.result.state).sort(),['confirmed','slot_unavailable']);
    assert.equal(results.reduce((total,item)=>total+item.writes,0),1);
    assert.equal(db.prepare('SELECT count(*) AS count FROM assistant_bookings').get().count,1);
  } finally {
    db?.close();
    for(const suffix of ['','-wal','-shm'])await unlink(path+suffix).catch(error=>{if(error.code!=='ENOENT')throw error;});
    await rmdir(directory);
  }
});

test('provider conflicts release holds before a write, including unavailable free/busy', async () => {
  const {db,adapter}=await database();try {
    let writes=0;const gateway={busy:async()=>[interval],insert:async()=>{writes++;return confirmed;},reconcile:async()=>({kind:'unknown'})};
    assert.deepEqual(await bookMeeting(adapter,gateway,request(),()=>now),{state:'unavailable'});assert.equal(writes,0);
    const failing={...gateway,busy:async()=>{throw new Error('private provider data');}};
    assert.deepEqual(await bookMeeting(adapter,failing,request(ids[1]),()=>now),{state:'unavailable'});assert.equal(writes,0);
    const open={...gateway,busy:async()=>[]};assert.equal((await bookMeeting(adapter,open,request(ids[2]),()=>now)).state,'confirmed');assert.equal(writes,1);
  } finally {db.close();}
});

test('a request that expires during availability lookup never creates a calendar event', async () => {
  const {db,adapter}=await database();let release,notify;try {
    let time=now,writes=0;const gate=new Promise(resolve=>release=resolve),started=new Promise(resolve=>notify=resolve);
    const slow={busy:async()=>{notify();await gate;return [];},insert:async()=>{writes++;return confirmed;},reconcile:async()=>({kind:'unknown'})};
    db.prepare('UPDATE assistant_leads SET expires_at = ? WHERE id = ?').run(now+1000,ids[0]);
    const first=bookMeeting(adapter,slow,request(),()=>time);await started;time+=1001;
    release();assert.deepEqual(await first,{state:'cancelled'});assert.equal(writes,0);
    assert.equal(db.prepare('SELECT state FROM assistant_bookings WHERE id = ?').get(ids[0]).state,'cancelled');
    const next=await bookMeeting(adapter,{...slow,busy:async()=>[]},request(ids[1]),()=>time);
    assert.equal(next.state,'confirmed');assert.equal(writes,1);
  } finally {release?.();db.close();}
});

test('a write with an unknown outcome stays reserved and is never replayed', async () => {
  const {db,adapter}=await database();try {
    let inserts=0,reads=0;let reconciliation={kind:'unknown'};
    const gateway={busy:async()=>[],insert:async()=>{inserts++;throw new Error('timeout after sending');},reconcile:async(_id,booking)=>{reads++;assert.equal(booking.visitorEmail,'');return reconciliation;}};
    assert.deepEqual(await bookMeeting(adapter,gateway,request(),()=>now),{state:'uncertain'});
    assert.deepEqual(await bookMeeting(adapter,gateway,request(),()=>now+300000),{state:'uncertain'});
    assert.deepEqual(await bookMeeting(adapter,gateway,request(ids[1]),()=>now+300000),{state:'slot_unavailable'});assert.equal(inserts,1);
    assert.deepEqual(await reconcileMeeting(adapter,gateway,request(),()=>now+300000),{state:'uncertain'});assert.equal(reads,1);
    reconciliation={kind:'rejected'};
    assert.deepEqual(await reconcileMeeting(adapter,gateway,request(),()=>now+300000),{state:'uncertain'});assert.equal(inserts,1);
    reconciliation={...confirmed,notifications:'unknown'};
    db.prepare('DELETE FROM assistant_leads WHERE id = ?').run(ids[0]);
    const result=await reconcileMeeting(adapter,gateway,request(),()=>now+300000);
    assert.equal(result.state,'confirmed');assert.equal(result.notifications,'unknown');assert.equal(inserts,1);assert.equal(reads,3);
  } finally {db.close();}
});

test('an expired hold cannot submit a meeting after another visitor takes the slot', async () => {
  const {db,adapter}=await database();let release,notify;try {
    let time=now,writes=0;const gate=new Promise(resolve=>release=resolve),started=new Promise(resolve=>notify=resolve);
    const slow={busy:async()=>{notify();await gate;return [];},insert:async()=>{writes++;return confirmed;},reconcile:async()=>({kind:'unknown'})};
    const first=bookMeeting(adapter,slow,request(),()=>time);await started;time+=120001;
    const fast={...slow,busy:async()=>[]};assert.equal((await bookMeeting(adapter,fast,request(ids[1]),()=>time)).state,'confirmed');
    release();assert.deepEqual(await first,{state:'expired'});assert.equal(writes,1);
  } finally {release?.();db.close();}
});

test('pending Meet details can be refreshed without losing a confirmed event', async () => {
  const {db,adapter}=await database();try {
    let result={kind:'unknown'},writes=0,reads=0;
    const gateway={busy:async()=>[],insert:async()=>{writes++;return {kind:'created',conference:'pending',notifications:'requested'};},reconcile:async()=>{reads++;return result;}};
    assert.equal((await bookMeeting(adapter,gateway,request(),()=>now)).conference,'pending');
    assert.equal((await reconcileMeeting(adapter,gateway,request(),()=>now)).conference,'pending');
    result={...confirmed,notifications:'unknown'};
    assert.deepEqual(await reconcileMeeting(adapter,gateway,request(),()=>now),{state:'confirmed',conference:'ready',meetUrl:confirmed.meetUrl,notifications:'unknown'});
    assert.equal((await reconcileMeeting(adapter,gateway,request(),()=>now)).conference,'ready');assert.equal(writes,1);assert.equal(reads,2);
    assert.deepEqual(await reconcileMeeting(adapter,gateway,request(ids[0],{sessionHash:'b'.repeat(64)}),()=>now),{state:'not_found'});
  } finally {db.close();}
});
