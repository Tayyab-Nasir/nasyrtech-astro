// Run after `npm run build`. All provider responses are synthetic and every
// outbound request is intercepted; this does not contact Google or OpenAI.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile, readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {Miniflare, convertV4MiniflareOptions} from 'miniflare';
const {catalogBySlug}=await import('../server/catalog.ts');

const calendarId='studio@example.test', ownerEmail='owner@example.test';
const policy={
  timeZone:'UTC', windows:Array.from({length:7},(_,day)=>({day,startMinute:0,endMinute:1440})),
  durationMinutes:30, intervalMinutes:30, minimumNoticeMinutes:0, maximumAdvanceDays:14,
};
const bindings={
  AI_PROVIDER:'openai', OPENAI_API_KEY:'synthetic-provider-credential', ASSISTANT_LEAD_CAPTURE_ENABLED:'true',
  ASSISTANT_OWNER_USER_ID:'site-owner-example',
  ASSISTANT_CALENDAR_ENABLED:'true',
  ASSISTANT_GOOGLE_CLIENT_ID:'synthetic-client',
  ASSISTANT_GOOGLE_CLIENT_SECRET:'synthetic-secret',
  ASSISTANT_GOOGLE_REFRESH_TOKEN:'synthetic-refresh',
  ASSISTANT_GOOGLE_CALENDARS:JSON.stringify({developer:{calendarId,ownerEmail,policy}}),
  ASSISTANT_GMAIL_ENABLED:'true',
  ASSISTANT_GMAIL_CLIENT_ID:'synthetic-mail-client',
  ASSISTANT_GMAIL_CLIENT_SECRET:'synthetic-mail-secret',
  ASSISTANT_GMAIL_REFRESH_TOKEN:'synthetic-mail-refresh',
  ASSISTANT_GMAIL_SENDER_ADDRESS:'sender@example.test',
  ASSISTANT_GMAIL_OWNER_ADDRESS:ownerEmail,
};
let event,writes=0,reads=0,aiRequests=0;
const sent=[],unexpected=[],aiQueue=[],aiPayloads=[];
const outboundService=async request=>{
  const url=new URL(request.url);
  if(url.href==='https://oauth2.googleapis.com/token')
    return Response.json({access_token:'synthetic-access',token_type:'Bearer',expires_in:3600});
  if(url.href==='https://www.googleapis.com/calendar/v3/freeBusy'){
    const input=await request.json();
    return Response.json({timeMin:input.timeMin,timeMax:input.timeMax,calendars:{[calendarId]:{busy:[]}}});
  }
  if(url.origin==='https://www.googleapis.com'&&url.pathname.endsWith('/events')&&request.method==='POST'){
    writes++;event=await request.json();
    return Response.json({...event,status:'confirmed',conferenceData:{createRequest:{status:{statusCode:'pending'}}}});
  }
  if(url.origin==='https://www.googleapis.com'&&url.pathname.includes('/events/')&&request.method==='GET'){
    reads++;
    return Response.json({...event,status:'confirmed',conferenceData:{createRequest:{status:{statusCode:'success'}},entryPoints:[{entryPointType:'video',uri:'https://meet.google.com/abc-defg-hij'}]}});
  }
  if(url.href==='https://gmail.googleapis.com/gmail/v1/users/me/messages/send'){
    const body=await request.json();sent.push(Buffer.from(body.raw,'base64url').toString('utf8'));
    return Response.json({id:`synthetic-${sent.length}`});
  }
  if(url.href==='https://api.openai.com/v1/responses'){
    aiRequests++;
    aiPayloads.push(await request.json());
    return aiQueue.shift()??new Response('No synthetic response queued',{status:503});
  }
  unexpected.push(`${request.method} ${url.origin}${url.pathname}`);
  return new Response('blocked',{status:403});
};

const mf=new Miniflare(convertV4MiniflareOptions({
  modules:true, scriptPath:resolve('dist/server/index.js'), compatibilityDate:'2026-05-15',
  compatibilityFlags:['nodejs_compat'], d1Databases:{DB:'synthetic'}, bindings, outboundService,
}));
try{
  const db=await mf.getD1Database('DB');
  for(const file of (await readdir('drizzle')).filter(name=>name.endsWith('.sql')).sort()){
    const sql=await readFile(resolve('drizzle',file),'utf8');
    for(const statement of sql.split('--> statement-breakpoint').map(item=>item.trim()).filter(Boolean))
      await db.prepare(statement).run();
  }
  // Exercise the public counter with real D1 before the independent lead and booking checks.
  const countUrl = 'https://nasyrtech.test/api/site-count';
  const sample = {event: 'worksheet_open', page: '/services/workflow-automation/', channel: 'linkedin'};
  const redesignCount = {event: 'page_open', page: '/services/website-design/', channel: 'website_redesign_brief:linkedin'};
  const count = (fields, headers = {}) => mf.dispatchFetch(countUrl, {
    method: 'POST', headers: {Origin: 'https://nasyrtech.test', 'Content-Type': 'application/json', ...headers},
    body: JSON.stringify({...sample, ...fields}),
  });
  const dailyRows = () => db.prepare('SELECT day, page, event, channel, total FROM site_daily_counts ORDER BY event').all();
  assert.equal((await mf.dispatchFetch(countUrl)).status, 405);
  for (const [fields, headers, status] of [
    [{consent: false}, {}, 204], [{}, {'Sec-GPC': '1'}, 204], [{}, {DNT: '1'}, 204],
    [{}, {Origin: 'https://other.example.test'}, 403], [{}, {'Sec-Fetch-Site': 'cross-site'}, 403],
    [{event: 'other'}, {}, 400], [{channel: 'unknown'}, {}, 400], [{extra: 'a'.repeat(400)}, {}, 413],
    [{page: '/services/workflow-automation/?draft=private'}, {}, 400], [{answer: 'worksheet input'}, {}, 400],
    [{event: 'page_open', page: '/privacy-policy/', channel: 'untagged'}, {}, 400],
    [{event: 'page_open', page: '/terms-and-conditions/', channel: 'untagged'}, {}, 400], [{page: '/about/'}, {}, 400],
    [{event: 'page_open', page: '/about/', channel: 'linkedin'}, {}, 400],
    [{...redesignCount, page: sample.page}, {}, 400],
    [{...redesignCount, event: 'worksheet_download'}, {}, 400],
    [{...redesignCount, channel: 'website_redesign_brief:unknown'}, {}, 400],
    [redesignCount, {'Sec-GPC': '1'}, 204],
  ]) assert.equal((await count(fields, headers)).status, status);
  assert.deepEqual((await dailyRows()).results, []);
  await db.prepare("INSERT INTO site_daily_counts VALUES (date('now', '-90 days'), '/', 'page_open', 'untagged', 1)").run();
  for (const fields of [{}, {consent: true}, {event: 'worksheet_download'}, {event: 'worksheet_brief_start'},
    {event: 'page_open', page: '/service-areas/toronto/', channel: 'untagged'}]) assert.equal((await count(fields)).status, 204);
  const counted = (await dailyRows()).results;
  assert.deepEqual(counted.map(row => [row.event, row.total]), [
    ['page_open', 1], ['worksheet_brief_start', 1], ['worksheet_download', 1], ['worksheet_open', 2],
  ]);
  assert(counted.every(row => row.day === new Date().toISOString().slice(0, 10)));
  assert.equal((await count(redesignCount)).status, 204);
  const redesignArticle = '/resources/website-redesign-handover/';
  assert.equal((await count({...redesignCount, page: redesignArticle})).status, 204);
  assert.equal((await count({...redesignCount, page: '/resources/website-enquiry-handoff/'})).status, 400);
  assert.equal((await count({...redesignCount, page: '/contact/'})).status, 204);
  const redesign = (await db.prepare('SELECT page, total FROM site_daily_counts WHERE channel=? ORDER BY page').bind(redesignCount.channel).all()).results;
  assert.deepEqual(redesign, [{page: '/contact/', total: 1}, {page: redesignArticle, total: 1}, {page: redesignCount.page, total: 1}]);
  const launchCount = {event: 'page_open', page: '/resources/regional-launch-checklist/', channel: 'product_launch_checklist:linkedin'};
  assert.equal((await count(launchCount)).status, 204);
  assert.equal((await count({...launchCount, page: '/contact/'})).status, 204);
  assert.equal((await count({...launchCount, page: redesignArticle})).status, 400);
  assert.equal((await count(launchCount, {'Sec-GPC': '1'})).status, 204);
  const launch = (await db.prepare('SELECT page, total FROM site_daily_counts WHERE channel=? ORDER BY page').bind(launchCount.channel).all()).results;
  assert.deepEqual(launch, [{page: '/contact/', total: 1}, {page: launchCount.page, total: 1}]);
  const youtube = {event: 'page_open', page: '/contact/', channel: 'channel_profile:youtube'};
  for (const fields of [
    {...youtube, page: sample.page}, {...youtube, page: '/'},
    {...youtube, event: 'worksheet_brief_start'},
  ]) assert.equal((await count(fields)).status, 400);
  assert.equal((await count(youtube, {'Sec-GPC': '1'})).status, 204);
  assert.equal((await count(youtube, {DNT: '1'})).status, 204);
  assert.equal((await count({...youtube, consent:false})).status, 204);
  assert.equal((await count(youtube)).status, 204);
  assert.deepEqual((await dailyRows()).results.filter(row => row.channel === youtube.channel).map(({day, ...row}) => row),
    [{page: '/contact/', event: 'page_open', channel: youtube.channel, total: 1}]);
  const youtubeLabs = {event: 'page_open', page: '/labs/', channel: 'interactive_demos:youtube'};
  for (const fields of [
    {...youtubeLabs, page: '/contact/'}, {...youtubeLabs, page: '/labs/emirates-seat-experience/'},
    {...youtubeLabs, page: sample.page, event: 'worksheet_download'},
    {...youtube, page: '/labs/'},
  ]) assert.equal((await count(fields)).status, 400);
  assert.equal((await count(youtubeLabs, {'Sec-GPC': '1'})).status, 204);
  assert.equal((await count(youtubeLabs, {DNT: '1'})).status, 204);
  assert.equal((await count({...youtubeLabs, consent: false})).status, 204);
  assert.equal((await count(youtubeLabs)).status, 204);
  assert.deepEqual((await dailyRows()).results.filter(row => row.channel === youtubeLabs.channel).map(({day, ...row}) => row),
    [{...youtubeLabs, total: 1}]);
  assert.deepEqual((await db.prepare('PRAGMA table_info(site_daily_counts)').all()).results.map(row => row.name),
    ['day', 'page', 'event', 'channel', 'total']);
  console.log('PASS: daily totals increment atomically and omit private input, blocked requests and expired dates.');

  const config=await mf.dispatchFetch('https://nasyrtech.test/api/assistant/config');
  assert.equal(config.status,200);
  const cookie=config.headers.get('set-cookie').split(';')[0],info=await config.json();
  assert.equal(info.calendarConnected,true);
  assert.equal(info.emailConnected,true);
  const send=(path,body)=>mf.dispatchFetch(`https://nasyrtech.test/api/assistant/${path}`,{
    method:'POST',headers:{Origin:'https://nasyrtech.test',Cookie:cookie,'X-Assistant-CSRF':info.csrf,'Content-Type':'application/json'},
    body:JSON.stringify(body),
  });
  const date=new Date();date.setUTCDate(date.getUTCDate()+1);date.setUTCHours(12,0,0,0);
  const submit=async(emailConsent,offset)=>{
    const start=date.valueOf()+offset;
    const lead={
      firstName:'Test',lastName:'Visitor',email:'visitor@example.test',phone:'+1 202 555 0100',
      company:'Synthetic QA',website:'https://example.test',offering:'website-design',plan:'Focused',
      specialist:'developer',brief:'A five-page website redesign for a test business.',timezone:'UTC',
      preferredTime:new Date(start).toISOString().slice(0,16),preferredInstant:start,
      calendarConsent:true,emailConsent,consent:true,idempotencyKey:randomUUID(),websiteTrap:'',
    };
    const savedResponse=await send('leads',lead);
    assert.equal(savedResponse.status,201);
    const saved=await savedResponse.json();
    const response=await send('book',{reference:saved.reference,specialist:'developer',start,confirm:true});
    assert.equal(response.status,200);
    const result=await response.json();
    assert.equal(result.state,'confirmed');
    assert.equal(result.conference,'pending');
    // No booking-status request follows: the Worker must finish after the
    // response through its own waitUntil task.
    const id=saved.reference.slice(3),deadline=Date.now()+8000;
    let booking,notices=[];
    while(Date.now()<deadline){
      booking=await db.prepare('SELECT state,conference,meet_url FROM assistant_bookings WHERE id=?').bind(id).first();
      notices=(await db.prepare('SELECT recipient_role,state FROM assistant_notifications WHERE booking_id=?').bind(id).all()).results;
      if(booking?.conference==='ready'&&(!emailConsent||(notices.length===2&&notices.every(row=>row.state==='accepted'))))break;
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    assert.equal(booking?.conference,'ready');
    assert.equal(booking?.meet_url,'https://meet.google.com/abc-defg-hij');
    if(!emailConsent){
      // Allow the background task to finish its notification check.
      await new Promise(resolve=>setTimeout(resolve,300));
      notices=(await db.prepare('SELECT recipient_role,state FROM assistant_notifications WHERE booking_id=?').bind(id).all()).results;
    }
    return notices;
  };
  const consented=await submit(true,0);
  assert.equal(writes,1);assert.equal(reads,1);
  assert.equal(consented.length,2);assert(consented.every(row=>row.state==='accepted'));
  assert.equal(sent.length,2);
  assert(sent.some(item=>item.includes('To: <visitor@example.test>')));
  assert(sent.some(item=>item.includes('To: <owner@example.test>')));
  const unconsented=await submit(false,1800000);
  assert.equal(writes,2);assert.equal(reads,2);
  assert.equal(unconsented.length,0);assert.equal(sent.length,2);

  // A preferred time without a calendar reservation may independently notify
  // both parties only after the visitor opts in. It must stay unconfirmed.
  const requestedAt=new Date(date.valueOf()+3600000);
  const manualLead={
    firstName:'Test',lastName:'Visitor',email:'visitor@example.test',phone:'+1 202 555 0100',
    company:'Synthetic QA',website:'https://example.test',offering:'website-design',plan:'Focused',
    specialist:'developer',brief:'A five-page website redesign for a test business.',timezone:'UTC',
    preferredTime:requestedAt.toISOString().slice(0,16),preferredInstant:null,
    calendarConsent:false,emailConsent:true,consent:true,idempotencyKey:randomUUID(),websiteTrap:'',
  };
  const manualResponse=await send('leads',manualLead);
  assert.equal(manualResponse.status,201);
  const manualReceipt=await manualResponse.json();
  assert.match(manualReceipt.message,/not booked yet/);
  const manualId=manualReceipt.reference.slice(3),manualDeadline=Date.now()+8000;
  let manualNotices=[];
  while(Date.now()<manualDeadline){
    manualNotices=(await db.prepare('SELECT kind,state FROM assistant_notifications WHERE booking_id=?').bind(manualId).all()).results;
    if(manualNotices.length===2&&manualNotices.every(row=>row.state==='accepted'))break;
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  assert.equal(manualNotices.length,2);assert(manualNotices.every(row=>row.kind==='request'&&row.state==='accepted'));
  assert.equal(writes,2);assert.equal(sent.length,4);
  for(const raw of sent.slice(2)){
    const part=raw.split('Content-Transfer-Encoding: base64\r\n\r\n')[1].split('\r\n--nasyrtech-')[0].replace(/\r\n/g,'');
    const text=Buffer.from(part,'base64').toString('utf8');
    assert.match(text,/not a confirmed appointment/);assert(!text.includes('meet.google.com'));
  }
  assert.equal((await send('leads',manualLead)).status,200);
  assert.equal(sent.length,4);
  const manualWithoutEmail={...manualLead,idempotencyKey:randomUUID(),emailConsent:false};
  const noEmailResponse=await send('leads',manualWithoutEmail);
  assert.equal(noEmailResponse.status,201);
  const noEmailReceipt=await noEmailResponse.json();
  assert.equal(sent.length,4);

  // Simulate a consented outbox row left pending after an interrupted Worker.
  // Only the signed-in owner may submit it, and the same row is never replayed.
  const pendingId=noEmailReceipt.reference.slice(3),at=Date.now();
  await db.prepare('UPDATE assistant_leads SET email_consent=1 WHERE id=?').bind(pendingId).run();
  await db.prepare("INSERT INTO assistant_notifications (id,booking_id,recipient_role,kind,state,created_at,updated_at) VALUES (?,?,'visitor','request','pending',?,?)")
    .bind(randomUUID(),pendingId,at,at).run();
  const ownerSend=(authenticated)=>mf.dispatchFetch('https://nasyrtech.test/api/assistant/admin/send-pending-notification',{
    method:'POST',headers:{Origin:'https://nasyrtech.test',Cookie:cookie,'X-Assistant-CSRF':info.csrf,'Content-Type':'application/json',
      ...(authenticated?{'oai-authenticated-user-id':'site-owner-example','oai-authenticated-user-email':'owner@example.test'}:{})},
    body:JSON.stringify({reference:noEmailReceipt.reference,recipientRole:'visitor'}),
  });
  assert.equal((await ownerSend(false)).status,401);
  assert.equal((await(await ownerSend(true)).json()).state,'accepted');
  assert.equal((await ownerSend(true)).status,409);
  assert.equal(sent.length,5);assert.equal(writes,2);

  // A project-only enquiry can independently opt into email. It must never
  // imply a meeting, and an unchanged retry must not duplicate the messages.
  const projectConfig=await mf.dispatchFetch('https://nasyrtech.test/api/assistant/config');
  const projectCookie=projectConfig.headers.get('set-cookie').split(';')[0],projectInfo=await projectConfig.json();
  const projectSend=body=>mf.dispatchFetch('https://nasyrtech.test/api/assistant/leads',{
    method:'POST',headers:{Origin:'https://nasyrtech.test',Cookie:projectCookie,'X-Assistant-CSRF':projectInfo.csrf,'Content-Type':'application/json','CF-Connecting-IP':'203.0.113.52'},body:JSON.stringify(body),
  });
  const projectLead={...manualLead,brief:'Project market: Toronto, Canada\nServices: AI & automation, Websites & e-commerce, Digital marketing\nBudget: undecided\nCampaign link: website_redesign_brief / linkedin\n\nA synthetic website project.',preferredTime:'',preferredInstant:null,calendarConsent:false,emailConsent:true,idempotencyKey:randomUUID()};
  const projectResponse=await projectSend(projectLead);assert.equal(projectResponse.status,201);
  const projectReceipt=await projectResponse.json();assert.equal(projectReceipt.status,'received');assert.match(projectReceipt.message,/delivery is not confirmed/);
  const projectId=projectReceipt.reference.slice(3),projectDeadline=Date.now()+8000;
  let projectNotices=[];
  while(Date.now()<projectDeadline){
    projectNotices=(await db.prepare('SELECT kind,state FROM assistant_notifications WHERE booking_id=?').bind(projectId).all()).results;
    if(projectNotices.length===2&&projectNotices.every(row=>row.state==='accepted'))break;
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  assert.equal(projectNotices.length,2);assert(projectNotices.every(row=>row.kind==='enquiry'&&row.state==='accepted'));
  assert.equal(sent.length,7);assert.equal(writes,2);
  for(const raw of sent.slice(5)){
    const part=raw.split('Content-Transfer-Encoding: base64\r\n\r\n')[1].split('\r\n--nasyrtech-')[0].replace(/\r\n/g,'');
    const text=Buffer.from(part,'base64').toString('utf8');
    assert.match(text,/project enquiry/);assert(!text.includes('Preferred time:'));assert(!text.includes('meet.google.com'));
  }
  assert.equal((await projectSend(projectLead)).status,200);assert.equal(sent.length,7);
  const projectWithoutEmail=await projectSend({...projectLead,idempotencyKey:randomUUID(),emailConsent:false});
  assert.equal(projectWithoutEmail.status,201);const unsentProject=await projectWithoutEmail.json();assert.equal(sent.length,7);

  // Simulate a consented project notice left pending before submission. A later
  // assistant visit may recover it, but must never replay an uncertain notice.
  const recoveryId=unsentProject.reference.slice(3),old=Date.now()-60000;
  await db.prepare('UPDATE assistant_leads SET email_consent=1 WHERE id=?').bind(recoveryId).run();
  for(const [role,state] of [['visitor','pending'],['owner','uncertain']])
    await db.prepare("INSERT INTO assistant_notifications (id,booking_id,recipient_role,kind,state,created_at,updated_at) VALUES (?,?,?,'enquiry',?,?,?)")
      .bind(randomUUID(),recoveryId,role,state,old,old).run();
  await db.prepare("UPDATE assistant_limits SET expires_at=0 WHERE key='notification-sweep'").run();
  await mf.dispatchFetch('https://nasyrtech.test/api/assistant/config',{headers:{Cookie:projectCookie}});
  const recoveryDeadline=Date.now()+8000;let recoveryRows=[];
  while(Date.now()<recoveryDeadline){
    recoveryRows=(await db.prepare('SELECT recipient_role,state FROM assistant_notifications WHERE booking_id=? ORDER BY recipient_role').bind(recoveryId).all()).results;
    if(recoveryRows.some(row=>row.recipient_role==='visitor'&&row.state==='accepted'))break;
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  assert.deepEqual(recoveryRows.map(row=>row.state),['uncertain','accepted']);assert.equal(sent.length,8);
  await mf.dispatchFetch('https://nasyrtech.test/api/assistant/config',{headers:{Cookie:projectCookie}});
  await new Promise(resolve=>setTimeout(resolve,200));assert.equal(sent.length,8);

  const modelResponse=reply=>Response.json({status:'completed',output:[
    {type:'reasoning',summary:[]},
    {type:'message',role:'assistant',content:[{type:'output_text',text:JSON.stringify(reply)}]},
  ]});
  const question={role:'user',content:'I have a website and need a redesign.'};
  aiQueue.push(modelResponse({
    reply:'What would you like to improve about your website?',offeringSlugs:[],
    suggestions:['Please provide the URL of your current website.','Let me know what you’re looking to enhance.'],nextStep:'question',specialist:'designer',
  }));
  const firstResponse=await send('chat',{messages:[question],page:'/services/logo-design/?email=person@example.test&token=private-token'});
  assert.equal(firstResponse.status,200);
  const first=await firstResponse.json();
  assert.equal(first.mode,'ai');assert.equal(first.contextOffering,'website-design');assert.equal(first.specialist,'developer');
  assert.deepEqual(first.suggestions,['Compare packages','What does this service include?']);
  assert.equal(first.nextStep,'question');assert.deepEqual(first.offerings,[]);
  assert(!aiPayloads[0].instructions.includes('person@example.test'));
  assert(!aiPayloads[0].instructions.includes('private-token'));
  const firstFacts=JSON.parse(aiPayloads[0].instructions.split('AUTHORITATIVE WEBSITE DATA:\n')[1]);
  assert.equal(firstFacts.currentPage,'/services/logo-design/');

  // A visitor may ask for prices and a human discussion together. Even if the
  // model invents prices or scope, the Worker must use catalog cards and retain
  // the meeting handoff.
  aiQueue.push(modelResponse({
    reply:'Each package costs $1 and includes unlimited pages.',offeringSlugs:['website-design'],
    suggestions:['Is $1 enough?','Tell me more'],nextStep:'meeting',specialist:'developer',
  }));
  const conversation=[question,{role:'assistant',content:first.reply},{role:'user',content:'Compare your prices and book a meeting with a developer.'}];
  const secondResponse=await send('chat',{messages:conversation,page:'/pricing/?service=website-design&utm_email=person@example.test'});
  assert.equal(secondResponse.status,200);
  const second=await secondResponse.json();
  assert.equal(second.mode,'ai');assert.equal(second.nextStep,'meeting');
  assert.equal(second.specialist,'developer');assert.equal(second.offerings[0].slug,'website-design');
  assert.match(second.reply,/request a discussion/);
  assert(!second.reply.includes('$1'));assert(!second.reply.includes('unlimited'));
  assert.deepEqual(second.suggestions,['Tell me more']);
  const prompt=aiPayloads[1],facts=JSON.parse(prompt.instructions.split('AUTHORITATIVE WEBSITE DATA:\n')[1]);
  assert.equal(facts.currentPage,'/pricing/?service=website-design');
  assert(!prompt.instructions.includes('person@example.test'));
  assert(facts.matchingServices.some(item=>item.slug==='website-design'));
  assert.deepEqual(second.offerings[0].plans,catalogBySlug.get('website-design').plans);
  assert.deepEqual(second.offerings[0].plans.map(plan=>plan.price),[1499,2499,4999]);
  assert.equal(prompt.store,false);assert.equal(prompt.text.format.strict,true);
  assert(!JSON.stringify(second).includes(bindings.OPENAI_API_KEY));

  aiQueue.push(modelResponse({
    reply:'There are several ways to redesign a website.',offeringSlugs:['website-design','wordpress-webflow'],
    suggestions:['List the main issues to fix','Describe your target audience'],nextStep:'packages',specialist:'designer',
  }));
  const alternatives=await(await send('chat',{messages:[question],page:'/'})).json();
  assert.deepEqual(alternatives.offerings.map(item=>item.slug),['website-design','wordpress-webflow']);
  assert.equal(alternatives.specialist,'developer');
  assert.deepEqual(alternatives.suggestions,['Compare these options','I’d like to speak with a specialist']);

  const marketing=[{role:'user',content:'Compare SEO and paid social media campaign packages'}];
  aiQueue.push(modelResponse({reply:'Compare the options.',offeringSlugs:['paid-social'],suggestions:['Compare packages'],nextStep:'packages',specialist:'marketing'}));
  const compared=await(await send('chat',{messages:marketing,page:'/'})).json();
  assert.deepEqual(compared.offerings.map(item=>item.slug),['seo','paid-social']);
  for(const item of compared.offerings)assert.deepEqual(item.plans,catalogBySlug.get(item.slug).plans);
  aiQueue.push(Response.json({error:{code:'credit_balance_exhausted'}},{status:429}));
  const comparedGuide=await(await send('chat',{messages:marketing,page:'/'})).json();
  assert.equal(comparedGuide.mode,'guide');assert.deepEqual(comparedGuide.offerings.map(item=>item.slug),['seo','paid-social']);

  // A specific inventory request must not be replaced with broader store
  // automation, even when the model proposes the broader package.
  const inventory=[{role:'user',content:'How much to automate inventory for my online store?'}];
  aiQueue.push(modelResponse({reply:'Compare the options.',offeringSlugs:['ecommerce-automation'],suggestions:['Fill out the form','Ask about packages','Share website URL'],nextStep:'packages',specialist:'ai'}));
  const inventoryAi=await(await send('chat',{messages:inventory,page:'/'})).json();
  assert.equal(inventoryAi.mode,'ai');assert.equal(inventoryAi.offerings[0].slug,'inventory-automation');
  assert.deepEqual(inventoryAi.offerings[0].plans,catalogBySlug.get('inventory-automation').plans);
  assert.deepEqual(inventoryAi.suggestions,['Compare packages','What does this service include?']);
  aiQueue.push(Response.json({error:{code:'credit_balance_exhausted'}},{status:429}));
  const inventoryGuide=await(await send('chat',{messages:inventory,page:'/'})).json();
  assert.equal(inventoryGuide.mode,'guide');assert.equal(inventoryGuide.offerings[0].slug,'inventory-automation');

  aiQueue.push(Response.json({error:{code:'credit_balance_exhausted'}},{status:429}));
  const unknown=await(await send('chat',{messages:[{role:'user',content:'I have a complex technical question'}],page:'/'})).json();
  assert.equal(unknown.mode,'guide');assert.equal(unknown.nextStep,'meeting');assert.equal(unknown.specialist,'consultant');
  assert.match(unknown.reply,/consultant/i);assert.deepEqual(unknown.offerings,[]);

  aiQueue.push(Response.json({error:{code:'credit_balance_exhausted'}},{status:429}));
  const fallback=await send('chat',{messages:conversation,page:'/'});
  assert.equal(fallback.status,200);assert.equal((await fallback.json()).mode,'guide');
  aiQueue.push(modelResponse({
    reply:'A developer can help plan the next step.',offeringSlugs:[],
    suggestions:['Request a discussion'],nextStep:'meeting',specialist:'developer',
  }));
  const recovery=await send('chat',{messages:conversation,page:'/'});
  assert.equal(recovery.status,200);assert.equal((await recovery.json()).mode,'ai');

  // A provider redirect must not forward the key to the new origin.
  aiQueue.push(new Response(null,{status:302,headers:{Location:'https://other.example.test/collect'}}));
  const redirected=await send('chat',{messages:[question],page:'/'});
  assert.equal(redirected.status,200);assert.equal((await redirected.json()).mode,'guide');
  assert.equal(aiRequests,11);assert.deepEqual(aiQueue,[]);assert.deepEqual(unexpected,[]);
  // Review a project from another browser session through the owner route.
  const ownerHeaders = {'oai-authenticated-user-id': bindings.ASSISTANT_OWNER_USER_ID, 'oai-authenticated-user-email': ownerEmail};
  const reviewProject = (qualification, identity = ownerHeaders) => mf.dispatchFetch('https://nasyrtech.test/api/assistant/admin/lead-qualification', {
    method: 'POST',
    headers: {Origin: 'https://nasyrtech.test', Cookie: cookie, 'X-Assistant-CSRF': info.csrf, 'Content-Type': 'application/json', ...identity},
    body: JSON.stringify({reference: projectReceipt.reference, qualification}),
  });
  const receivedAt = (await db.prepare('SELECT created_at FROM assistant_leads WHERE id=?').bind(projectId).first()).created_at;
  assert.equal((await reviewProject('qualified', {})).status, 401);
  for (const outcome of ['qualified', 'qualified', 'excluded']) {
    const response = await reviewProject(outcome);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {qualification: outcome});
    const reviewRows = (await db.prepare('SELECT * FROM assistant_lead_reviews').all()).results;
    assert.deepEqual(reviewRows, [{
      lead_id: projectId,
      market_slug: 'toronto',
      received_at: receivedAt,
      qualification: outcome,
      service_families: '["ai-automation","marketing-growth","websites-ecommerce"]',
      offering_slug: 'website-design',
      campaign_source: 'linkedin',
    }]);
  }
  const inbox = await mf.dispatchFetch('https://nasyrtech.test/api/assistant/admin/leads', {headers: ownerHeaders});
  assert.equal((await inbox.json()).leads.find(item => item.id === projectId).qualification, 'excluded');
  const totalsUrl = 'https://nasyrtech.test/api/assistant/admin/enquiry-totals';
  const fetchTotals = (headers = ownerHeaders) => mf.dispatchFetch(totalsUrl, { headers });
  assert.equal((await fetchTotals({})).status, 401);
  assert.equal((await fetchTotals({...ownerHeaders, 'oai-authenticated-user-id': 'another-user'})).status, 403);
  assert.equal((await fetchTotals({...ownerHeaders, Origin: 'https://other.example.test'})).status, 403);
  const utcToday = Math.floor(Date.now() / 86400000) * 86400000;
  const dayMs = 86400000;
  await db.batch([
    db.prepare('UPDATE assistant_leads SET created_at=? WHERE id=?').bind(utcToday - 28 * dayMs, projectId),
    db.prepare('UPDATE assistant_leads SET created_at=? WHERE id=?').bind(utcToday - 28 * dayMs - 1, manualId),
    db.prepare('UPDATE assistant_leads SET created_at=?, expires_at=? WHERE id=?').bind(utcToday - dayMs, utcToday, pendingId),
  ]);
  const fetchAndCheck = async (totals) => {
    const response = await fetchTotals();
    assert.equal(response.status, 200);
    assert.match(response.headers.get('Cache-Control'), /private, no-store/);
    assert.equal(response.headers.get('X-Robots-Tag'), 'noindex');
    const result = await response.json();
    const date = daysAgo => new Date(utcToday - daysAgo * dayMs).toISOString().slice(0, 10);
    assert.deepEqual(result, {timeZone: 'UTC', periods: [
      { period: 'previous', startDate: date(56), endDate: date(29),
        saved: 1, projectEnquiries: 0, meetingRequests: 1, qualified: 0, excluded: 0, unreviewed: 1,
        withoutReviewedCampaignSource: 1, campaignSources: [] },
      { period: 'current', startDate: date(28), endDate: date(1),
        projectEnquiries: totals.saved, meetingRequests: 0, unreviewed: 0, withoutReviewedCampaignSource: 0,
        ...totals },
    ]});
  };
  await fetchAndCheck({saved: 1, qualified: 0, excluded: 1,
    campaignSources: [{source: 'linkedin', taggedEnquiries: 1, qualified: 0, excluded: 1, unreviewed: 0}]});
  assert.equal((await reviewProject('qualified')).status, 200);
  await fetchAndCheck({saved: 1, qualified: 1, excluded: 0,
    campaignSources: [{source: 'linkedin', taggedEnquiries: 1, qualified: 1, excluded: 0, unreviewed: 0}]});
  const removedProject = await mf.dispatchFetch('https://nasyrtech.test/api/assistant/leads/' + projectReceipt.reference, {
    method: 'DELETE', headers: {Origin: 'https://nasyrtech.test', Cookie: projectCookie, 'X-Assistant-CSRF': projectInfo.csrf},
  });
  assert.equal(removedProject.status, 200);
  assert.equal((await reviewProject('qualified')).status, 404);
  await fetchAndCheck({saved: 0, qualified: 0, excluded: 0, campaignSources: []});
  assert.deepEqual((await db.prepare('SELECT * FROM assistant_lead_reviews').all()).results, []);
  console.log('PASS: local workerd AI conversation, page privacy, pricing, booking, notification recovery, consent gates, owner lead qualification, campaign aggregate reporting, deletion cascade and blocked redirect (synthetic providers only).');
}finally{
  await mf.dispose();
}
