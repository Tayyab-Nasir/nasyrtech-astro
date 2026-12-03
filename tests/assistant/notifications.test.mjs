import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
const {queueMeetingNotifications,deliverMeetingNotification}=await import('../../server/notifications.ts');
const {requestQueueStatements,deliverRequestNotification}=await import('../../server/request-notifications.ts');

const now=Date.parse('2026-11-02T13:00:00Z');
const bookingId='00000000-0000-4000-8000-000000000001';
const session='a'.repeat(64);
const settings=gateway=>({senderAddress:'sender@example.test',ownerAddress:'owner@example.test',gateway});

async function database(){
  const db=new DatabaseSync(':memory:'),migrations=new URL('../../drizzle/',import.meta.url);
  for(const file of (await readdir(migrations)).filter(item=>item.endsWith('.sql')).sort())db.exec((await readFile(new URL(file,migrations),'utf8')).replaceAll('--> statement-breakpoint',''));
  const wrap=(sql,values=[])=>({
    bind(...next){return wrap(sql,next);},
    async first(){return db.prepare(sql).get(...values)||null;},
    async all(){return {results:db.prepare(sql).all(...values)};},
    async run(){const result=db.prepare(sql).run(...values);return {success:true,meta:{changes:Number(result.changes)}};},
  });
  const adapter={prepare:sql=>wrap(sql),batch:async statements=>{db.exec('BEGIN');try{const result=[];for(const statement of statements)result.push(await statement.run());db.exec('COMMIT');return result;}catch(error){db.exec('ROLLBACK');throw error;}}};
  db.prepare(`INSERT INTO assistant_leads (id,session_hash,idempotency_key,first_name,last_name,email,phone,offering,specialist,brief,timezone,preferred_time,status,consent_version,created_at,expires_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(bookingId,session,bookingId,'Ava','Test','visitor@example.test','+12025550100','website-design','developer','A redesign <script>alert(1)</script>','America/New_York','2026-11-02T09:00','meeting_requested','2026-10-28',now,now+86400000);
  db.prepare(`INSERT INTO assistant_bookings (id,session_hash,calendar_key,start_at,end_at,state,hold_until,conference,meet_url,notifications,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(bookingId,session,'b'.repeat(64),now+3600000,now+5400000,'confirmed',now,'ready','https://meet.google.com/abc-defg-hij','requested',now,now);
  db.prepare('UPDATE assistant_leads SET calendar_consent=1,email_consent=1').run();
  return {db,adapter};
}
function idFor(db,role){return db.prepare('SELECT id FROM assistant_notifications WHERE recipient_role=?').get(role).id;}
function manualRequest(db){db.prepare('UPDATE assistant_leads SET preferred_at=NULL,calendar_consent=0,email_consent=1').run();}

test('manual meeting requests queue each consented recipient once without copying contact details',async()=>{
  const {db,adapter}=await database();try{
    manualRequest(db);
    const queue=()=>requestQueueStatements(adapter,session,bookingId,now);
    assert.equal((await adapter.batch(queue())).reduce((sum,item)=>sum+item.meta.changes,0),2);
    assert.equal((await adapter.batch(queue())).reduce((sum,item)=>sum+item.meta.changes,0),0);
    const rows=db.prepare('SELECT * FROM assistant_notifications').all();
    assert(rows.every(row=>row.kind==='request'&&row.state==='pending'));
    assert(!JSON.stringify(rows).includes('visitor@example.test'));assert(!JSON.stringify(rows).includes('A redesign'));
  }finally{db.close();}
});

test('manual request acknowledgements distinguish the preferred time from a confirmed meeting',async()=>{
  const {db,adapter}=await database();try{
    manualRequest(db);await adapter.batch(requestQueueStatements(adapter,session,bookingId,now));
    const sent=[],gateway={send:async message=>{sent.push(message);return {kind:'accepted',reference:'provider-123'};}};
    for(const role of ['visitor','owner'])assert.deepEqual(await deliverRequestNotification(adapter,idFor(db,role),settings(gateway),()=>now),{state:'accepted'});
    const visitor=sent.find(item=>item.to==='visitor@example.test'),owner=sent.find(item=>item.to==='owner@example.test');
    assert(visitor&&owner);assert(visitor.text.includes('2026-11-02 09:00 (America/New_York)'));
    assert(visitor.text.includes('not a confirmed appointment'));assert(owner.text.includes('Availability has not been checked'));
    assert(!visitor.text.includes('A redesign'));assert(owner.text.includes('A redesign'));
    assert(owner.html.includes('href="mailto:visitor@example.test"'));
    assert(!owner.html.includes('mailto:visitor%40'));
    for(const message of [visitor,owner]){
      assert(message.html.includes('href="mailto:contact@nasyrtech.com"'));
      assert(message.html.includes('href="tel:+13073379229"'));
    }
    assert(owner.html.includes('&lt;script&gt;'));assert(!owner.html.includes('<script>'));
    assert.equal(new Set(sent.map(item=>item.idempotencyKey)).size,2);
  }finally{db.close();}
});

test('manual request notices require consent, a preference and an unexpired enquiry',async()=>{
  const {db,adapter}=await database();try{
    manualRequest(db);
    for(const [column,value] of [['email_consent',0],['calendar_consent',1],['preferred_time',''],['expires_at',now-1]]){
      db.prepare(`UPDATE assistant_leads SET ${column}=?`).run(value);
      assert.equal((await adapter.batch(requestQueueStatements(adapter,session,bookingId,now))).reduce((sum,item)=>sum+item.meta.changes,0),0);
      manualRequest(db);db.prepare("UPDATE assistant_leads SET preferred_time='2026-11-02T09:00',expires_at=?").run(now+86400000);
    }
    assert.deepEqual(requestQueueStatements(adapter,'invalid',bookingId,now),[]);
    assert.equal((await adapter.batch(requestQueueStatements(adapter,session,bookingId,now))).reduce((sum,item)=>sum+item.meta.changes,0),2);
    db.prepare('UPDATE assistant_leads SET email_consent=0').run();
    let calls=0;const gateway={send:async()=>{calls++;return {kind:'accepted'};}};
    assert.deepEqual(await deliverRequestNotification(adapter,idFor(db,'visitor'),settings(gateway),()=>now),{state:'cancelled'});assert.equal(calls,0);
  }finally{db.close();}
});

test('manual request sends are claimed once and uncertain outcomes are not replayed',async()=>{
  const {db,adapter}=await database();let release,notify;try{
    manualRequest(db);await adapter.batch(requestQueueStatements(adapter,session,bookingId,now));
    const id=idFor(db,'visitor');let calls=0;
    const gate=new Promise(resolve=>release=resolve),started=new Promise(resolve=>notify=resolve);
    const gateway={send:async()=>{calls++;notify();await gate;throw new Error('uncertain');}};
    const first=deliverRequestNotification(adapter,id,settings(gateway),()=>now);await started;
    assert.deepEqual(await deliverRequestNotification(adapter,id,settings(gateway),()=>now),{state:'sending'});
    release();assert.deepEqual(await first,{state:'uncertain'});
    assert.deepEqual(await deliverRequestNotification(adapter,id,settings(gateway),()=>now),{state:'uncertain'});assert.equal(calls,1);
    db.prepare('DELETE FROM assistant_leads WHERE id=?').run(bookingId);
    assert.deepEqual(await deliverRequestNotification(adapter,idFor(db,'owner'),settings(gateway),()=>now),{state:'cancelled'});assert.equal(calls,1);
  }finally{release?.();db.close();}
});

test('confirmed meeting under the new disclosure sends the owner details when the visitor declines a copy',async()=>{
  const {db,adapter}=await database();
  try {
    db.prepare("UPDATE assistant_leads SET consent_version='2026-12-03',email_consent=0").run();
    assert.equal(await queueMeetingNotifications(adapter,bookingId,now),1);
    const sent=[];
    const gateway={send:async message=>{sent.push(message);return {kind:'accepted'};}};
    const id=idFor(db,'owner');
    await deliverMeetingNotification(adapter,id,settings(gateway),()=>now);
    await deliverMeetingNotification(adapter,id,settings(gateway),()=>now);
    assert.deepEqual(sent.map(message=>message.to),['owner@example.test']);
    assert(sent[0].text.startsWith('Visitor: Ava Test\nPhone: +12025550100\nEmail: visitor@example.test'));
    assert(sent[0].html.indexOf('Visitor details')<sent[0].html.indexOf('<strong>Service:'));
  }finally{db.close();}
});

test('confirmed future meetings queue each recipient once without storing contact details',async()=>{
  const {db,adapter}=await database();try{
    assert.equal(await queueMeetingNotifications(adapter,bookingId,now),2);
    assert.equal(await queueMeetingNotifications(adapter,bookingId,now),0);
    const rows=db.prepare('SELECT * FROM assistant_notifications ORDER BY recipient_role').all();
    assert.deepEqual(rows.map(row=>row.recipient_role),['owner','visitor']);assert(rows.every(row=>row.state==='pending'));
    assert(!JSON.stringify(rows).includes('visitor@example.test'));assert(!JSON.stringify(rows).includes('A redesign'));
  }finally{db.close();}
});

test('unconfirmed meetings, missing Meet links, expired requests and past meetings never queue emails',async()=>{
  const {db,adapter}=await database();try{
    for(const [state,conference,url,start] of [['uncertain','ready','https://meet.google.com/abc-defg-hij',now+3600000],['confirmed','pending','',now+3600000],['confirmed','ready','https://meet.google.com/abc-defg-hij',now-1]]){
      db.prepare('UPDATE assistant_bookings SET state=?,conference=?,meet_url=?,start_at=?').run(state,conference,url,start);
      assert.equal(await queueMeetingNotifications(adapter,bookingId,now),0);
    }
    db.prepare("UPDATE assistant_bookings SET state='confirmed',conference='ready',meet_url='https://meet.google.com/abc-defg-hij',start_at=?").run(now+3600000);
    db.prepare('UPDATE assistant_leads SET expires_at=?').run(now-1);
    assert.equal(await queueMeetingNotifications(adapter,bookingId,now),0);
  }finally{db.close();}
});

test('separate email consent is required even when the meeting is confirmed',async()=>{
  const {db,adapter}=await database();try{
    db.prepare('UPDATE assistant_leads SET email_consent=0').run();
    assert.equal(await queueMeetingNotifications(adapter,bookingId,now),0);
    db.prepare('UPDATE assistant_leads SET email_consent=1').run();
    assert.equal(await queueMeetingNotifications(adapter,bookingId,now),2);
    db.prepare('UPDATE assistant_leads SET email_consent=0').run();
    let calls=0;const gateway={send:async()=>{calls++;return {kind:'accepted'};}};
    assert.deepEqual(await deliverMeetingNotification(adapter,idFor(db,'visitor'),settings(gateway),()=>now),{state:'cancelled'});
    assert.equal(calls,0);
  }finally{db.close();}
});

test('separate visitor and owner messages contain the real service, time and Meet link with safe HTML',async()=>{
  const {db,adapter}=await database();try{
    await queueMeetingNotifications(adapter,bookingId,now);const sent=[];
    const gateway={send:async message=>{sent.push(message);return {kind:'accepted',reference:'provider-123'};}};
    assert.deepEqual(await deliverMeetingNotification(adapter,idFor(db,'visitor'),settings(gateway),()=>now),{state:'accepted'});
    assert.deepEqual(await deliverMeetingNotification(adapter,idFor(db,'owner'),settings(gateway),()=>now),{state:'accepted'});
    const visitor=sent.find(item=>item.to==='visitor@example.test'),owner=sent.find(item=>item.to==='owner@example.test');
    assert(visitor&&owner);assert(visitor.subject.includes('website'));assert(visitor.text.includes('2026'));assert(visitor.text.includes('https://meet.google.com/abc-defg-hij'));
    assert(!visitor.text.includes('A redesign'));assert(!visitor.text.includes('+12025550100'));
    assert(owner.text.includes('A redesign'));assert(owner.text.includes('+12025550100'));assert(owner.html.includes('&lt;script&gt;'));assert(!owner.html.includes('<script>'));
    assert.equal(new Set(sent.map(item=>item.idempotencyKey)).size,2);
    assert.deepEqual(db.prepare('SELECT DISTINCT state FROM assistant_notifications').all().map(item=>item.state),['accepted']);
  }finally{db.close();}
});

test('concurrent sends claim a notification once and provider acceptance is not delivery',async()=>{
  const {db,adapter}=await database();let release,notify;try{
    await queueMeetingNotifications(adapter,bookingId,now);const id=idFor(db,'visitor');let calls=0;
    const gate=new Promise(resolve=>release=resolve),started=new Promise(resolve=>notify=resolve);
    const gateway={send:async()=>{calls++;notify();await gate;return {kind:'accepted',reference:'provider-123'};}};
    const first=deliverMeetingNotification(adapter,id,settings(gateway),()=>now);await started;
    assert.deepEqual(await deliverMeetingNotification(adapter,id,settings(gateway),()=>now),{state:'sending'});
    release();assert.deepEqual(await first,{state:'accepted'});assert.equal(calls,1);
    assert.deepEqual(await deliverMeetingNotification(adapter,id,settings(gateway),()=>now),{state:'accepted'});assert.equal(calls,1);
  }finally{release?.();db.close();}
});

test('an uncertain or rejected send is never automatically retried',async()=>{
  const {db,adapter}=await database();try{
    await queueMeetingNotifications(adapter,bookingId,now);let calls=0;
    const uncertain={send:async()=>{calls++;throw new Error('timeout after sending');}};
    const visitor=idFor(db,'visitor');assert.deepEqual(await deliverMeetingNotification(adapter,visitor,settings(uncertain),()=>now),{state:'uncertain'});
    assert.deepEqual(await deliverMeetingNotification(adapter,visitor,settings(uncertain),()=>now),{state:'uncertain'});assert.equal(calls,1);
    const rejected={send:async()=>{calls++;return {kind:'rejected'};}};
    const owner=idFor(db,'owner');assert.deepEqual(await deliverMeetingNotification(adapter,owner,settings(rejected),()=>now),{state:'rejected'});
    assert.deepEqual(await deliverMeetingNotification(adapter,owner,settings(rejected),()=>now),{state:'rejected'});assert.equal(calls,2);
  }finally{db.close();}
});
test('a database failure after submission leaves the send claimed and prevents automatic retry',async()=>{
  const {db,adapter}=await database();try{
    await queueMeetingNotifications(adapter,bookingId,now);const id=idFor(db,'visitor');let calls=0;
    const failing={...adapter,prepare(sql){if(sql.includes('SET state=?,provider_reference=?'))throw new Error('synthetic write failure');return adapter.prepare(sql);}};
    const gateway={send:async()=>{calls++;return {kind:'accepted'};}};
    await assert.rejects(deliverMeetingNotification(failing,id,settings(gateway),()=>now));
    assert.equal(db.prepare('SELECT state FROM assistant_notifications WHERE id=?').get(id).state,'sending');
    assert.deepEqual(await deliverMeetingNotification(adapter,id,settings(gateway),()=>now),{state:'sending'});assert.equal(calls,1);
  }finally{db.close();}
});

test('removed or cancelled enquiries cannot start pending sends',async()=>{
  const {db,adapter}=await database();try{
    await queueMeetingNotifications(adapter,bookingId,now);let calls=0;const gateway={send:async()=>{calls++;return {kind:'accepted'};}};
    db.prepare('DELETE FROM assistant_leads WHERE id=?').run(bookingId);
    assert.deepEqual(await deliverMeetingNotification(adapter,idFor(db,'visitor'),settings(gateway),()=>now),{state:'cancelled'});assert.equal(calls,0);
    assert.deepEqual(await deliverMeetingNotification(adapter,idFor(db,'owner'),settings(gateway),()=>now),{state:'cancelled'});assert.equal(calls,0);
  }finally{db.close();}
});

test('invalid sender, recipient and meeting links fail closed without contacting a provider',async()=>{
  const {db,adapter}=await database();try{
    await queueMeetingNotifications(adapter,bookingId,now);let calls=0;const gateway={send:async()=>{calls++;return {kind:'accepted'};}};
    const id=idFor(db,'visitor');assert.deepEqual(await deliverMeetingNotification(adapter,id,{...settings(gateway),senderAddress:'bad@example.test\r\nBcc:evil@example.test'},()=>now),{state:'unavailable'});
    db.prepare("UPDATE assistant_bookings SET meet_url='https://meet.google.com.attacker.test/fake'").run();
    assert.deepEqual(await deliverMeetingNotification(adapter,id,settings(gateway),()=>now),{state:'unavailable'});assert.equal(calls,0);
    assert.equal(db.prepare('SELECT state FROM assistant_notifications WHERE id=?').get(id).state,'pending');
  }finally{db.close();}
});
