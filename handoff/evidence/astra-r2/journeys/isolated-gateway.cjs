// Test infrastructure only. No original worker credentials, bindings or persistence are inherited.
'use strict';
const {createServer,request:localGet}=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {createRequire}=require('node:module'),{createInterface}=require('node:readline'),{createHash}=require('node:crypto');
const [root,base,worker,runDir,uuid,deps]=process.argv.slice(2),parent=path.resolve(__dirname,'runs');
if(!['http://127.0.0.1:4870','http://127.0.0.1:4871'].includes(base)||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(uuid)||path.resolve(runDir)!==path.join(parent,uuid)) throw Error('Invalid isolation scope');
const dir=path.join(runDir,'d1');fs.mkdirSync(dir,{recursive:false});
const {Miniflare,convertV4MiniflareOptions}=createRequire(path.join(deps,'package.json'))('miniflare');
const email=`nt-astra-r2-${uuid}@example.invalid`, eg=[], denied=[], requests=[], counts=[], migrations=[];let db,server,origin,submits=0,knownKey=null,beforeKey=null,submitted=null,capabilities=null,initial=null;
const upstreamMethods={},upstreamApi=[],upstreamHtml=new Set(),bookingPaths=['/api/assistant/slots','/api/assistant/book','/api/assistant/booking-status'];
const guid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const keySQL='SELECT id,email,offering,plan,brief,status,calendar_consent,email_consent,idempotency_key,consent_version FROM assistant_leads WHERE idempotency_key = ? AND email = ?';
const keyRows=async key=>(await db.prepare(keySQL).bind(key,email).all()).results;
const freshTotals=async()=>{const r={};for(const t of ['assistant_leads','assistant_bookings','assistant_notifications'])r[t]=(await db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;return r;};
const flags={ASSISTANT_LEAD_CAPTURE_ENABLED:'true',ASSISTANT_CALENDAR_ENABLED:'false',ASSISTANT_GMAIL_ENABLED:'false',ASSISTANT_ZOHO_ENABLED:'false',ASSISTANT_ZOHO_RELAY_ENABLED:'false'};
// Block Node control-plane sockets too (workerd application fetches are blocked separately).
const net=require('node:net'),netConnect=net.Socket.prototype.connect;net.Socket.prototype.connect=function(...args){let o=args[0];if(Array.isArray(o))o=o[0];const host=(o&&typeof o==='object'&&o.port!=null?o.host:typeof o==='number'?args[1]:null);if(typeof host==='string'&&!['127.0.0.1','::1','localhost','[::1]'].includes(host)){eg.push('node:'+host);throw Error('Non-loopback Node socket denied');}return netConnect.apply(this,args);};
const workerHash=createHash('sha256').update(fs.readFileSync(worker)).digest('hex');
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,modulesRoot:path.dirname(worker),scriptPath:worker,host:'127.0.0.1',port:0,compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:{DB:`astra-r2-${uuid}`},cf:false,resourcePersistencePath:dir,unsafeEnableSharedStorage:false,bindings:flags,outboundService:async r=>{eg.push(new URL(r.url).origin);return new Response('External traffic disabled',{status:503});}}));
const say=x=>process.stdout.write(JSON.stringify(x)+'\n');
async function handle(req,res){
 try{
  const url=new URL(req.url,origin);if(url.origin!==origin||req.headers.host!==new URL(origin).host){res.writeHead(403).end();return;}
  const p=url.pathname,m=req.method,id=m+' '+p;
  if(p==='/api'||p.startsWith('/api/')||p.startsWith('/assistant-inbox')){
   if(!['GET /api/assistant/config','POST /api/assistant/chat','POST /api/assistant/leads','POST /api/site-count',...bookingPaths.map(p=>'POST '+p)].includes(id)){denied.push(id);res.writeHead(403).end();return;}
   const chunks=[];for await(const chunk of req)chunks.push(chunk);const body=Buffer.concat(chunks); const payload=body.length?JSON.parse(body.toString()):null;
   if(p.endsWith('/leads')&&(++submits!==1||payload.email!==email||payload.firstName!=='Synthetic'||payload.lastName!=='Journey'||payload.calendarConsent!==false||payload.emailConsent!==false||payload.consent!==true||!payload.brief.includes(uuid))){denied.push(id+' unsafe/duplicate');res.writeHead(403).end();return;}
   if(p.endsWith('/leads')){
    if(!guid.test(payload.idempotencyKey)||payload.phone!==('+'+'1'+'202'+'555'+'0143')||payload.preferredTime!==''||payload.preferredInstant!==null){denied.push('unexpected lead');res.writeHead(403).end();return;}
    knownKey=payload.idempotencyKey;beforeKey=await keyRows(knownKey);if(beforeKey.length)throw Error('Existing submission key');
    submitted={idempotencyKey:knownKey,email,offering:payload.offering,plan:payload.plan,declaredHeaders:payload.brief.split('\n\n')[0],consent:payload.consent,calendarConsent:payload.calendarConsent,emailConsent:payload.emailConsent};
   }
   if(bookingPaths.includes(p)&&(!capabilities||capabilities.calendarConnected!==false||payload?.specialist!=='consultant'||(p.endsWith('/slots')?payload.days!==1:payload.reference!=='NT-'+uuid||payload.confirm!==false))){denied.push(id+' unsafe booking probe');res.writeHead(403).end();return;}
   if(p.endsWith('site-count')) counts.push(payload);
   // Use the browser's real cookie, Origin and CSRF header. Never invent a response or stamp a CSRF token.
   const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(typeof v==='string'&&!['host','connection','content-length','accept-encoding','transfer-encoding'].includes(k))headers.set(k,v);
   const r=await mf.dispatchFetch(url.href,{method:m,headers,...(body.length?{body}:{}),redirect:'manual'});
   requests.push({method:m,path:p,status:r.status}); const h=Object.fromEntries(r.headers);delete h['content-length'];delete h['content-encoding'];
   const buf=Buffer.from(await r.arrayBuffer()); if(p.endsWith('/config')){const c=JSON.parse(buf);capabilities={leadCapture:c.leadCapture,emailConnected:c.emailConnected,calendarConnected:c.calendarConnected,aiAvailable:c.aiAvailable,schedulingSpecialists:c.schedulingSpecialists};if(!Array.isArray(c.schedulingSpecialists)||c.schedulingSpecialists.length||c.emailConnected!==false||c.calendarConnected!==false||c.aiAvailable!==false||c.leadCapture!==true){denied.push('unsafe capabilities');res.writeHead(503).end();return;}}
   res.writeHead(r.status,h);res.end(buf);return;
  }
  if(!['GET','HEAD'].includes(m)){denied.push(id);res.writeHead(405).end();return;}
  // Only read-only page/assets from the parent worker, never cookies, queries to an API, or upstream redirects followed by this proxy.
  if(!/^\/(?!\/)/.test(req.url)||/[\\]/.test(req.url)||/%(?:2f|5c|2e)/i.test(req.url)){denied.push('invalid path');res.writeHead(400).end();return;}
  const upstream=new URL(url.pathname+url.search,base);if(upstream.origin!==base)throw Error('Upstream rejected');
  const hdr={};for(const k of ['accept','range','if-range','if-modified-since','if-none-match','accept-encoding'])if(req.headers[k])hdr[k]=req.headers[k];
  upstreamMethods[m]=(upstreamMethods[m]||0)+1;if(upstream.pathname.startsWith('/api'))upstreamApi.push(id);
  const pr=localGet(upstream,{method:m,headers:hdr},rr=>{const h={...rr.headers};if(String(h['content-type']).includes('text/html'))upstreamHtml.add(upstream.pathname);delete h['set-cookie'];if(h.location){const loc=new URL(h.location,upstream);if(loc.origin!==base){denied.push('external redirect');rr.resume();res.writeHead(403).end();return;}h.location=loc.pathname+loc.search+loc.hash;}res.writeHead(rr.statusCode,h);rr.pipe(res);});pr.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end();});res.on('close',()=>pr.destroy());pr.end();
 }catch(e){if(!res.headersSent)res.writeHead(500);res.end('Local QA gateway: '+String(e.message));}
}
(async()=>{try{
 db=await mf.getD1Database('DB');for(const file of fs.readdirSync(path.join(root,'drizzle')).filter(n=>n.endsWith('.sql')).sort()){
  const sql=fs.readFileSync(path.join(root,'drizzle',file),'utf8');for(const s of sql.split('--> statement-breakpoint').map(x=>x.trim()).filter(Boolean))await db.prepare(s).run(); migrations.push({file,sha256:createHash('sha256').update(sql).digest('hex')});
 }
 if(!migrations.length)throw Error('No migrations');initial=await freshTotals();if(Object.values(initial).some(n=>n!==0))throw Error('Not an empty database');
 server=createServer(handle);const listen=port=>new Promise((ok,no)=>{const bad=e=>{server.off('listening',good);no(e);},good=()=>{server.off('error',bad);ok();};server.once('error',bad);server.once('listening',good);server.listen(port,'127.0.0.1');});try { await listen(4872); }catch(e){if(e.code!=='EADDRINUSE')throw e;await listen(0);}origin=`http://127.0.0.1:${server.address().port}`;say({ready:true,origin,uuid,email,workerHash,migrations,d1Persist:dir,initial,flags,scopeSQL:keySQL});
 const input=createInterface({input:process.stdin,terminal:false});let finished=false;
 const close=async()=>{server.closeAllConnections();server.close();await mf.dispose();};
 input.on('line',async line=>{if(line!=='finish'||finished)return;finished=true;try{
  // The same bound key and synthetic email are queried before dispatch and after all browser activity.
  const results=knownKey?await keyRows(knownKey):[],totals=await freshTotals();
  say({finished:true,idempotencyKey:knownKey,beforeKey,initial,totals,submitted,capabilities,upstream:{methods:upstreamMethods,api:upstreamApi,html:[...upstreamHtml].sort()},rows:results,scopedRowCount:results.length,leadAttempts:submits,api:requests,siteCounts:counts,blocked:denied,externalWorkerAttempts:eg});
 }finally{input.close();await close();}});input.on('close',()=>{if(!finished)close();});
 }catch(e){console.error(e);await mf.dispose();process.exitCode=1;}})();
