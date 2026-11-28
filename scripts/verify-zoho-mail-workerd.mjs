// Run after npm run build. Synthetic addresses and intercepted provider traffic only.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';

const bindings={
  ASSISTANT_LEAD_CAPTURE_ENABLED:'true',ASSISTANT_OWNER_USER_ID:'site-owner-example',
  ASSISTANT_ZOHO_ENABLED:'true',ASSISTANT_ZOHO_REGION:'US',ASSISTANT_ZOHO_CLIENT_ID:'synthetic-client',
  ASSISTANT_ZOHO_CLIENT_SECRET:'synthetic-secret',ASSISTANT_ZOHO_REFRESH_TOKEN:'synthetic-refresh',
  ASSISTANT_ZOHO_ACCOUNT_ID:'123456789',ASSISTANT_ZOHO_SENDER_ADDRESS:'sender@example.test',ASSISTANT_ZOHO_OWNER_ADDRESS:'owner@example.test',
};
const sent=[],unexpected=[];
const outboundService=async request=>{
  const url=new URL(request.url);
  if(url.href==='https://accounts.zoho.com/oauth/v2/token')return Response.json({access_token:'synthetic-access',token_type:'Bearer',expires_in:3600});
  if(url.href==='https://mail.zoho.com/api/accounts/123456789/messages'){
    assert.equal(request.headers.get('authorization'),'Zoho-oauthtoken synthetic-access');
    const body=await request.json();sent.push(body);
    return Response.json({status:{code:200},data:{messageId:`synthetic-${sent.length}`}});
  }
  unexpected.push(`${request.method} ${url.origin}${url.pathname}`);return new Response('blocked',{status:403});
};
function runtime(extra={}) {return new Miniflare(convertV4MiniflareOptions({modules:true,scriptPath:resolve('dist/server/index.js'),
  compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:{DB:'zoho-synthetic'},bindings:{...bindings,...extra},outboundService}));}
async function migrate(db){
  for(const file of (await readdir('drizzle')).filter(name=>name.endsWith('.sql')).sort()){
    const sql=await readFile(resolve('drizzle',file),'utf8');
    for(const statement of sql.split('--> statement-breakpoint').map(item=>item.trim()).filter(Boolean))await db.prepare(statement).run();
  }
}

const mf=runtime();
try{
  const db=await mf.getD1Database('DB');
  await migrate(db);
  const config=await mf.dispatchFetch('https://nasyrtech.test/api/assistant/config');
  assert.equal(config.status,200);const cookie=config.headers.get('set-cookie').split(';')[0],info=await config.json();
  assert.equal(info.emailConnected,true);assert.equal(info.calendarConnected,false);
  const lead={firstName:'Test',lastName:'Visitor',email:'visitor@example.test',phone:'+1 202 555 0100',
    company:'Synthetic QA',website:'https://example.test',offering:'website-design',plan:'Focused',specialist:'developer',
    brief:'A website redesign for a synthetic test.',timezone:'UTC',preferredTime:'',preferredInstant:null,
    calendarConsent:false,emailConsent:true,consent:true,idempotencyKey:randomUUID(),websiteTrap:''};
  const post=body=>mf.dispatchFetch('https://nasyrtech.test/api/assistant/leads',{method:'POST',headers:{Origin:'https://nasyrtech.test',Cookie:cookie,
    'X-Assistant-CSRF':info.csrf,'Content-Type':'application/json','CF-Connecting-IP':'203.0.113.52'},body:JSON.stringify(body)});
  const response=await post(lead);assert.equal(response.status,201);const receipt=await response.json();assert.match(receipt.message,/delivery is not confirmed/);
  const id=receipt.reference.slice(3),deadline=Date.now()+8000;let notices=[];
  while(Date.now()<deadline){
    notices=(await db.prepare('SELECT recipient_role,state FROM assistant_notifications WHERE booking_id=?').bind(id).all()).results;
    if(notices.length===2&&notices.every(row=>row.state==='accepted'))break;
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  assert.equal(notices.length,2);assert(notices.every(row=>row.state==='accepted'));assert.equal(sent.length,2);
  assert.deepEqual(sent.map(item=>item.toAddress).sort(),['owner@example.test','visitor@example.test']);
  assert(sent.every(item=>item.fromAddress==='sender@example.test'&&item.mailFormat==='html'&&item.content.includes('project enquiry')));
  assert.equal((await post(lead)).status,200);assert.equal(sent.length,2);
  assert.equal((await post({...lead,idempotencyKey:randomUUID(),emailConsent:false})).status,201);
  await new Promise(resolve=>setTimeout(resolve,250));assert.equal(sent.length,2);assert.deepEqual(unexpected,[]);
} finally {await mf.dispose();}

// An incomplete selected Zoho integration must not silently fall back to Gmail.
const incomplete=runtime({ASSISTANT_ZOHO_REFRESH_TOKEN:'',ASSISTANT_GMAIL_ENABLED:'true',ASSISTANT_GMAIL_CLIENT_ID:'synthetic-client',
  ASSISTANT_GMAIL_CLIENT_SECRET:'synthetic-secret',ASSISTANT_GMAIL_REFRESH_TOKEN:'synthetic-refresh',
  ASSISTANT_GMAIL_SENDER_ADDRESS:'sender@example.test',ASSISTANT_GMAIL_OWNER_ADDRESS:'owner@example.test'});
try{
  await migrate(await incomplete.getD1Database('DB'));
  const config=await incomplete.dispatchFetch('https://nasyrtech.test/api/assistant/config');
  assert.equal((await config.json()).emailConnected,false);assert.deepEqual(unexpected,[]);
} finally {await incomplete.dispose();}
console.log('PASS: Zoho Worker notifications, consent, deduplication and disabled fallback (synthetic providers only).');
