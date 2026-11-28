import {test} from 'node:test';
import assert from 'node:assert/strict';

const {gmailNotifications}=await import('../../server/gmail-integration.ts');
const env={ASSISTANT_GMAIL_ENABLED:'true',ASSISTANT_GMAIL_CLIENT_ID:'client.apps.googleusercontent.com',ASSISTANT_GMAIL_CLIENT_SECRET:'synthetic-secret',ASSISTANT_GMAIL_REFRESH_TOKEN:'synthetic-refresh',ASSISTANT_GMAIL_SENDER_ADDRESS:'sender@example.test',ASSISTANT_GMAIL_OWNER_ADDRESS:'owner@example.test'};
const message={idempotencyKey:'9b1addd4-1c4d-4033-afbd-222222222222',from:'sender@example.test',to:'visitor@example.test',subject:'Your NasyrTech consultation · confirmé',text:'Hello visitor.\nThis is a synthetic meeting.',html:'<p>Hello visitor.</p>'};
const token=()=>Response.json({access_token:'synthetic-access',token_type:'Bearer',expires_in:3600});

test('Gmail notifications are off unless the owner opts in with complete safe configuration',()=>{
  let calls=0;const fetcher=async()=>{calls++;throw Error('must not call');};
  for(const input of [{},{...env,ASSISTANT_GMAIL_ENABLED:'false'},{...env,ASSISTANT_GMAIL_REFRESH_TOKEN:''},{...env,ASSISTANT_GMAIL_SENDER_ADDRESS:'bad\r\nBcc:x@example.test'},{...env,ASSISTANT_GMAIL_OWNER_ADDRESS:'invalid'}])assert.equal(gmailNotifications(input,fetcher),undefined);
  assert.ok(gmailNotifications(env,fetcher));assert.equal(calls,0);
});

test('Gmail send uses a server-only OAuth token and a safe multipart message',async()=>{
  let tokens=0,sends=0,raw='';
  const fetcher=async(url,options)=>{
    assert.equal(options.redirect,'manual');
    if(url==='https://oauth2.googleapis.com/token'){tokens++;assert.equal(new URLSearchParams(options.body).get('refresh_token'),'synthetic-refresh');return token();}
    assert.equal(url,'https://gmail.googleapis.com/gmail/v1/users/me/messages/send');sends++;
    assert.equal(options.headers.Authorization,'Bearer synthetic-access');
    const body=JSON.parse(options.body);assert.match(body.raw,/^[A-Za-z0-9_-]+$/);
    raw=Buffer.from(body.raw,'base64url').toString('utf8');return Response.json({id:'gmail-message-123'});
  };
  const gateway=gmailNotifications(env,fetcher).gateway;
  assert.deepEqual(await gateway.send(message),{kind:'accepted',reference:'gmail-message-123'});
  assert.equal(tokens,1);assert.equal(sends,1);
  assert(raw.includes('From: NasyrTech <sender@example.test>\r\nTo: <visitor@example.test>'));
  assert(raw.includes('Content-Type: multipart/alternative'));assert(raw.includes('Content-Transfer-Encoding: base64'));
  assert(raw.includes('X-NasyrTech-Notice-ID: '+message.idempotencyKey));assert(!raw.includes('synthetic-refresh'));
  const parts=raw.split('Content-Transfer-Encoding: base64\r\n\r\n').slice(1).map(part=>part.split('\r\n--nasyrtech-')[0].replace(/\r\n/g,''));
  assert.equal(Buffer.from(parts[0],'base64').toString('utf8'),message.text);assert.equal(Buffer.from(parts[1],'base64').toString('utf8'),message.html);
  assert(raw.includes('Subject: =?UTF-8?B?'));
});

test('bad messages and failed authorization cannot send; ambiguous send outcomes are never reported as accepted',async()=>{
  let calls=0;const never=async()=>{calls++;throw Error('private details');};const gateway=gmailNotifications(env,never).gateway;
  for(const input of [{...message,to:'visitor@example.test\r\nBcc:evil@example.test'},{...message,subject:'Hello\r\nBcc:evil@example.test'},{...message,from:'other@example.test'},{...message,idempotencyKey:'not-a-uuid'}])assert.deepEqual(await gateway.send(input),{kind:'rejected'});
  assert.equal(calls,0);assert.deepEqual(await gateway.send(message),{kind:'rejected'});assert.equal(calls,1);
  for(const [status,kind] of [[302,'unknown'],[400,'rejected'],[401,'rejected'],[403,'rejected'],[404,'rejected'],[408,'unknown'],[409,'unknown'],[429,'unknown'],[500,'unknown']]){
    let count=0;const transport=async(url)=>{count++;return url==='https://oauth2.googleapis.com/token'?token():new Response('',{status});};
    assert.deepEqual(await gmailNotifications(env,transport).gateway.send(message),{kind});assert.equal(count,2);
  }
  for(const bad of [()=>new Response('not json',{status:200}),()=>Response.json({id:'bad\nid'}),()=>{throw Error('timeout after send');}]){
    const transport=async(url)=>url==='https://oauth2.googleapis.com/token'?token():bad();
    assert.deepEqual(await gmailNotifications(env,transport).gateway.send(message),{kind:'unknown'});
  }
});
