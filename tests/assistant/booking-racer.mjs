import './register-types.mjs';
import {parentPort, workerData} from 'node:worker_threads';
import {DatabaseSync} from 'node:sqlite';
const {bookMeeting} = await import('../../server/booking.ts');
const db = new DatabaseSync(workerData.path);
db.exec('PRAGMA busy_timeout = 5000');
const barrier = new Int32Array(workerData.barrier);
const wrap = (sql,values=[])=>({
  bind(...next){return wrap(sql,next);},
  async first(){
    const row=db.prepare(sql).get(...values)||null;
    if(sql.includes('SELECT email, offering, specialist FROM assistant_leads')) {
      if(Atomics.add(barrier,0,1)+1===2)Atomics.notify(barrier,0);
      else Atomics.wait(barrier,0,1,5000);
    }
    return row;
  },
  async all(){return {results:db.prepare(sql).all(...values)};},
  async run(){const result=db.prepare(sql).run(...values);return {success:true,meta:{changes:Number(result.changes)}};},
});
let writes=0;
const gateway={busy:async()=>[],insert:async()=>{writes++;return {kind:'created',conference:'pending',notifications:'requested'};},reconcile:async()=>({kind:'unknown'})};
const request={leadId:workerData.id,sessionHash:'a'.repeat(64),calendarId:'studio@example.test',ownerEmail:'owner@example.test',
  slot:{start:Date.parse('2026-11-02T14:00:00Z'),end:Date.parse('2026-11-02T14:30:00Z')},
  policy:{timeZone:'America/New_York',windows:[{day:1,startMinute:540,endMinute:1020}],durationMinutes:30,intervalMinutes:15,minimumNoticeMinutes:0,maximumAdvanceDays:14},visitorConfirmed:true};
try {parentPort.postMessage({result:await bookMeeting({prepare:sql=>wrap(sql)},gateway,request,()=>Date.parse('2026-11-02T13:00:00Z')),writes});}
finally {db.close();}
