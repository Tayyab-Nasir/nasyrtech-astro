// Stdio-only adapter for real server/runtime.ts, real SQL migrations and fresh in-memory SQLite.
// Calendar, if explicitly requested, is a local test double. There is no HTTP listener or mail/AI provider.
import assert from 'node:assert/strict';
import net from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {createInterface} from 'node:readline';
const base = 'http://127.0.0.1:59971';
const calls = {external:0,busy:0,insert:0,reconcile:0};
const deny = () => { calls.external++; throw Error('Fixture networking forbidden'); };
globalThis.fetch=deny;net.Socket.prototype.connect=deny;
const {handleAssistant}=await import('../../server/runtime.ts');
const db = new DatabaseSync(':memory:');
for(const name of readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort()) db.exec(readFileSync('drizzle/'+name,'utf8').replaceAll('--> statement-breakpoint',''));
function statement(sql,values=[]) { return {bind:(...v)=>statement(sql,v),first:async()=>db.prepare(sql).get(...values)||null,
  all:async()=>({results:db.prepare(sql).all(...values)}),run:async()=>({success:true,meta:{changes:Number(db.prepare(sql).run(...values).changes)}})}; }
const adapter={prepare:statement,batch:async statements=>{db.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}}};
const env={DB:adapter,ASSISTANT_LEAD_CAPTURE_ENABLED:process.argv.includes('--no-leads')?'false':'true'};
const email=e=>/^assistant-fixture-[a-f0-9-]+@example\.invalid$/.test(e);
const calendar='calendar@example.invalid',owner='owner@example.invalid';
const gateway={busy:async id=>{assert.equal(id,calendar);calls.busy++;return [];},
  insert:async (id,b)=>{assert.equal(id,calendar);assert(email(b.visitorEmail));assert.equal(b.ownerEmail,owner);calls.insert++;return {kind:'created',conference:'pending',notifications:'unknown'};},
  reconcile:async id=>{assert.equal(id,calendar);calls.reconcile++;return {kind:'cancelled'};}};
const policy={timeZone:'UTC',windows:Array.from({length:7},(_,day)=>({day,startMinute:540,endMinute:1020})),durationMinutes:30,intervalMinutes:30,minimumNoticeMinutes:60,maximumAdvanceDays:14};
const service={calendarId:calendar,ownerEmail:owner,policy,gateway};
const scheduling=process.argv.includes('--calendar-double')?{specialists:{consultant:service,developer:service}}:undefined;
const allowed=new Set(['GET /config','POST /chat','POST /leads','POST /slots','POST /book','POST /booking-status']);
function readback(){return {leads:db.prepare('SELECT id,idempotency_key,email,offering,plan,specialist,preferred_at,status,consent_version,calendar_consent,email_consent FROM assistant_leads').all(),bookings:db.prepare('SELECT id,state,conference FROM assistant_bookings').all(),notifications:db.prepare('SELECT COUNT(*) n FROM assistant_notifications').get().n,analytics:db.prepare('SELECT COUNT(*) n FROM site_daily_counts').get().n,calls:{...calls}};}
try{for await(const line of createInterface({input:process.stdin})){try{
  const m=JSON.parse(line);
  if(m.readback){console.log(JSON.stringify(readback()));continue;}
  const u=new URL(m.url);assert.equal(u.origin,base);const path=u.pathname.slice('/api/assistant'.length);
  assert(u.pathname.startsWith('/api/assistant/') && (allowed.has(m.method+' '+path)||(m.method==='DELETE'&&/^\/leads\/NT-[a-f\d-]{36}$/i.test(path))));
  if(path==='/leads' && m.method==='POST'){const lead=JSON.parse(m.body);assert(email(lead.email)&&lead.consent===true&&lead.emailConsent===false&&lead.phone==='+1 202 555 0100'&&lead.firstName==='Synthetic'&&lead.lastName==='Fixture');}
  const response=await handleAssistant(new Request(m.url,{method:m.method,headers:m.headers,...(m.body?{body:m.body}:{})}),env,undefined,deny,scheduling);
  console.log(JSON.stringify({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()}));
}catch(e){console.log(JSON.stringify({fixtureError:String(e)}));process.exitCode=1;}}}finally{db.close();}
