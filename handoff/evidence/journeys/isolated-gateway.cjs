// Test infrastructure only. No original worker credentials, bindings or persistence are inherited.
'use strict';
const {createServer,request:localGet}=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {createRequire}=require('node:module'),{createInterface}=require('node:readline'),{createHash}=require('node:crypto');
const [root,base,worker,runDir,uuid]=process.argv.slice(2),parent=path.resolve(__dirname,'runs');
if(!['http://127.0.0.1:4870','http://127.0.0.1:4871'].includes(base)||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(uuid)||path.resolve(runDir)!==path.join(parent,uuid)) throw Error('Invalid isolation scope');
const dir=path.join(runDir,'d1');fs.mkdirSync(dir,{recursive:false});
const {Miniflare,convertV4MiniflareOptions}=createRequire(path.join(root,'package.json'))('miniflare');
const email=`nt-qa-${uuid}@example.invalid`, eg=[], denied=[], requests=[], counts=[], migrations=[];let db,server,origin,submits=0;
const workerHash=createHash('sha256').update(fs.readFileSync(worker)).digest('hex');
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,modulesRoot:path.dirname(worker),scriptPath:worker,host:'127.0.0.1',port:0,compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:{DB:`qa-${uuid}`},d1Persist:dir,bindings:{ASSISTANT_LEAD_CAPTURE_ENABLED:'true',ASSISTANT_CALENDAR_ENABLED:'false',ASSISTANT_GMAIL_ENABLED:'false',ASSISTANT_ZOHO_ENABLED:'false',ASSISTANT_ZOHO_RELAY_ENABLED:'false'},outboundService:async r=>{eg.push(new URL(r.url).origin);return new Response('External traffic disabled',{status:503});}}));
const say=x=>process.stdout.write(JSON.stringify(x)+'\n');
async function handle(req,res){
 try{
  const url=new URL(req.url,origin);if(url.origin!==origin||req.headers.host!==new URL(origin).host){res.writeHead(403).end();return;}
  const p=url.pathname,m=req.method,id=m+' '+p;
  if(p.startsWith('/api/')||p.startsWith('/assistant-inbox')){
   if(!['GET /api/assistant/config','POST /api/assistant/chat','POST /api/assistant/leads','POST /api/site-count'].includes(id)){denied.push(id);res.writeHead(403).end();return;}
   const chunks=[];for await(const chunk of req)chunks.push(chunk);const body=Buffer.concat(chunks); const payload=body.length?JSON.parse(body.toString()):null;
   if(p.endsWith('/leads')&&(++submits!==1||payload.email!==email||payload.firstName!=='Synthetic'||payload.lastName!=='Journey'||payload.calendarConsent!==false||payload.emailConsent!==false||payload.consent!==true||!payload.brief.includes(uuid))){denied.push(id+' unsafe/duplicate');res.writeHead(403).end();return;}
   if(p.endsWith('site-count')) counts.push(payload);
   // Use the browser's real cookie, Origin and CSRF header. Never invent a response or stamp a CSRF token.
   const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(typeof v==='string'&&!['host','connection','content-length','accept-encoding','transfer-encoding'].includes(k))headers.set(k,v);
   const r=await mf.dispatchFetch(url.href,{method:m,headers,...(body.length?{body}:{}),redirect:'manual'});
   requests.push({method:m,path:p,status:r.status}); const h=Object.fromEntries(r.headers);delete h['content-length'];delete h['content-encoding'];
   const buf=Buffer.from(await r.arrayBuffer()); if(p.endsWith('/config')){const c=JSON.parse(buf);if(c.emailConnected!==false||c.calendarConnected!==false||c.aiAvailable!==false||c.leadCapture!==true){denied.push('unsafe capabilities');res.writeHead(503).end();return;}}
   res.writeHead(r.status,h);res.end(buf);return;
  }
  if(!['GET','HEAD'].includes(m)){denied.push(id);res.writeHead(405).end();return;}
  // Only read-only page/assets from the parent worker, never cookies, queries to an API, or upstream redirects followed by this proxy.
  if(!/^\/(?!\/)/.test(req.url)||/[\\]/.test(req.url)||/%(?:2f|5c|2e)/i.test(req.url)){denied.push('invalid path');res.writeHead(400).end();return;}
  const upstream=new URL(url.pathname+url.search,base);if(upstream.origin!==base)throw Error('Upstream rejected');
  const hdr={};for(const k of ['accept','range','if-range','if-modified-since','if-none-match','accept-encoding'])if(req.headers[k])hdr[k]=req.headers[k];
  const pr=localGet(upstream,{method:m,headers:hdr},rr=>{const h={...rr.headers};delete h['set-cookie'];if(h.location){const loc=new URL(h.location,upstream);if(loc.origin!==base){denied.push('external redirect');rr.resume();res.writeHead(403).end();return;}h.location=loc.pathname+loc.search+loc.hash;}res.writeHead(rr.statusCode,h);rr.pipe(res);});pr.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end();});res.on('close',()=>pr.destroy());pr.end();
 }catch(e){if(!res.headersSent)res.writeHead(500);res.end('Local QA gateway: '+String(e.message));}
}
(async()=>{try{
 db=await mf.getD1Database('DB');for(const file of fs.readdirSync(path.join(root,'drizzle')).filter(n=>n.endsWith('.sql')).sort()){
  const sql=fs.readFileSync(path.join(root,'drizzle',file),'utf8');for(const s of sql.split('--> statement-breakpoint').map(x=>x.trim()).filter(Boolean))await db.prepare(s).run(); migrations.push(file);
 }
 server=createServer(handle);await new Promise(r=>server.listen(0,'127.0.0.1',r));origin=`http://127.0.0.1:${server.address().port}`;say({ready:true,origin,uuid,email,workerHash,migrations});
 const input=createInterface({input:process.stdin,terminal:false});let finished=false;
 const close=async()=>{server.closeAllConnections();server.close();await mf.dispose();};
 input.on('line',async line=>{if(line!=='finish'||finished)return;finished=true;try{
  // One post-journey read scoped to this unique email, not the database-wide last row or a count for other visitors.
  const {results}=await db.prepare('SELECT id,email,offering,plan,brief,status,calendar_consent,email_consent,idempotency_key,consent_version FROM assistant_leads WHERE email = ?').bind(email).all();
  say({finished:true,rows:results,scopedRowCount:results.length,leadAttempts:submits,api:requests,siteCounts:counts,blocked:denied,externalWorkerAttempts:eg});
 }finally{input.close();await close();}});input.on('close',()=>{if(!finished)close();});
 }catch(e){console.error(e);await mf.dispose();process.exitCode=1;}})();
