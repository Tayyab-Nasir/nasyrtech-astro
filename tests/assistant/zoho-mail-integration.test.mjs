import {test} from 'node:test';
import assert from 'node:assert/strict';

const {zohoMailNotifications}=await import('../../server/zoho-mail-integration.ts');
const env={ASSISTANT_ZOHO_ENABLED:'true',ASSISTANT_ZOHO_REGION:'US',ASSISTANT_ZOHO_CLIENT_ID:'synthetic-client',ASSISTANT_ZOHO_CLIENT_SECRET:'synthetic-secret',ASSISTANT_ZOHO_REFRESH_TOKEN:'synthetic-refresh',ASSISTANT_ZOHO_ACCOUNT_ID:'123456789',ASSISTANT_ZOHO_SENDER_ADDRESS:'sender@example.test',ASSISTANT_ZOHO_OWNER_ADDRESS:'owner@example.test'};
const message={idempotencyKey:'9b1addd4-1c4d-4033-afbd-222222222222',from:'sender@example.test',to:'visitor@example.test',subject:'Your NasyrTech enquiry',text:'Synthetic enquiry',html:'<p>Synthetic enquiry</p>'};
const token=()=>Response.json({access_token:'synthetic-access',token_type:'Bearer',expires_in:3600});

test('Zoho notifications require explicit opt-in and complete safe settings',()=>{
  let calls=0;const fetcher=async()=>{calls++;throw Error('must not call');};
  for(const input of [{},{...env,ASSISTANT_ZOHO_ENABLED:'false'},{...env,ASSISTANT_ZOHO_REGION:'https://example.test'},
    {...env,ASSISTANT_ZOHO_REGION:'constructor'},{...env,ASSISTANT_ZOHO_ACCOUNT_ID:'../123'},
    {...env,ASSISTANT_ZOHO_REFRESH_TOKEN:''},{...env,ASSISTANT_ZOHO_OWNER_ADDRESS:'invalid'},
    {...env,ASSISTANT_ZOHO_SENDER_ADDRESS:'sender@example.test\r\nBcc:x@example.test'}])assert.equal(zohoMailNotifications(input,fetcher),undefined);
  assert.ok(zohoMailNotifications(env,fetcher));assert.equal(calls,0);
});

test('Zoho diagnostic checks authorization without sending a message',async()=>{
  let requests=0;
  const transport=async url=>{requests++;assert.equal(url,'https://accounts.zoho.com/oauth/v2/token');return token();};
  assert.equal(await zohoMailNotifications(env,transport).gateway.check(),true);
  assert.equal(requests,1);
  const failed=async()=>Response.json({error:'invalid_client'});
  assert.equal(await zohoMailNotifications(env,failed).gateway.check(),false);
});

test('provider diagnostics keep response bodies and credentials out of logs',async()=>{
  const messages=[],original=console.warn;console.warn=(...parts)=>messages.push(parts);
  try{
    const transport=async()=>new Response('<h1>Error 1016</h1>private-provider-detail',{status:530});
    assert.equal(await zohoMailNotifications(env,transport).gateway.check(),false);
    assert(messages.some(parts=>parts[1]?.cloudflareCode==='1016'));
    const logged=JSON.stringify(messages);
    assert(!logged.includes('private-provider-detail'));assert(!logged.includes('synthetic-secret'));assert(!logged.includes('synthetic-refresh'));
  }finally{console.warn=original;}
});

test('Zoho sends a validated message with owner-authorized OAuth and reuses a completed token',async()=>{
  let tokens=0,sends=0;
  const fetcher=async(url,options)=>{
    assert.equal(options.redirect,'manual');
    if(url==='https://accounts.zoho.com/oauth/v2/token'){
      tokens++;const body=new URLSearchParams(options.body);
      assert.equal(body.get('grant_type'),'refresh_token');assert.equal(body.get('refresh_token'),'synthetic-refresh');return token();
    }
    assert.equal(url,'https://mail.zoho.com/api/accounts/123456789/messages');sends++;
    assert.equal(options.headers.Authorization,'Zoho-oauthtoken synthetic-access');
    const body=JSON.parse(options.body);assert.deepEqual(body,{fromAddress:message.from,toAddress:message.to,subject:message.subject,content:message.html,mailFormat:'html',encoding:'UTF-8'});
    assert(!JSON.stringify(body).includes('synthetic-refresh'));
    return Response.json({status:{code:200},data:{messageId:'zoho-message-123'}});
  };
  assert.deepEqual(await zohoMailNotifications(env,fetcher).gateway.send(message),{kind:'accepted',reference:'zoho-message-123'});
  assert.deepEqual(await zohoMailNotifications(env,fetcher).gateway.send(message),{kind:'accepted',reference:'zoho-message-123'});
  assert.equal(tokens,1);assert.equal(sends,2);
});

test('invalid messages and authorization failures never send; ambiguous sends stay uncertain',async()=>{
  let calls=0;const never=async()=>{calls++;throw Error('private details');};const gateway=zohoMailNotifications(env,never).gateway;
  for(const input of [{...message,to:'visitor@example.test\r\nBcc:evil@example.test'},{...message,subject:'Hello\r\nBcc:evil@example.test'},
    {...message,from:'other@example.test'},{...message,idempotencyKey:'bad'}])assert.deepEqual(await gateway.send(input),{kind:'rejected'});
  assert.equal(calls,0);assert.deepEqual(await gateway.send(message),{kind:'rejected'});assert.equal(calls,1);
  for(const [status,kind] of [[302,'unknown'],[400,'rejected'],[401,'rejected'],[403,'rejected'],[404,'rejected'],[408,'unknown'],[429,'unknown'],[500,'unknown']]){
    let count=0;const transport=async(url)=>{count++;return url==='https://accounts.zoho.com/oauth/v2/token'?token():new Response('',{status});};
    assert.deepEqual(await zohoMailNotifications(env,transport).gateway.send(message),{kind});assert.equal(count,2);
  }
  for(const bad of [()=>new Response('not json',{status:200}),()=>Response.json({status:{code:500},data:{messageId:'1'}}),
    ()=>Response.json({status:{code:200},data:{messageId:'bad\nid'}}),()=>{throw Error('timeout after send');}]){
    const transport=async(url)=>url==='https://accounts.zoho.com/oauth/v2/token'?token():bad();
    assert.deepEqual(await zohoMailNotifications(env,transport).gateway.send(message),{kind:'unknown'});
  }
});

test('the selected data center fixes both OAuth and mail API origins',async()=>{
  let calls=[];const transport=async(url)=>{calls.push(url);return calls.length===1?token():Response.json({status:{code:200},data:{messageId:'1'}});};
  assert.equal((await zohoMailNotifications({...env,ASSISTANT_ZOHO_REGION:'EU'},transport).gateway.send(message)).kind,'accepted');
  assert.deepEqual(calls,['https://accounts.zoho.eu/oauth/v2/token','https://mail.zoho.eu/api/accounts/123456789/messages']);
});

test('a rejected access token is discarded for the next notice without replaying the first',async()=>{
  let refreshes=0,sends=0;
  const transport=async(url)=>{
    if(url==='https://accounts.zoho.com/oauth/v2/token'){refreshes++;return token();}
    sends++;return sends===1?new Response('',{status:401}):Response.json({status:{code:200},data:{messageId:'1'}});
  };
  assert.deepEqual(await zohoMailNotifications(env,transport).gateway.send(message),{kind:'rejected'});
  assert.deepEqual(await zohoMailNotifications(env,transport).gateway.send(message),{kind:'accepted',reference:'1'});
  assert.equal(refreshes,2);assert.equal(sends,2);
});
