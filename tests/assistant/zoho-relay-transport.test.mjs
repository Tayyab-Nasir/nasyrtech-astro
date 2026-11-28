import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zohoRelayTransport } from '../../server/zoho-relay-transport.ts';

const key = 'a'.repeat(64);
const env = {ASSISTANT_ZOHO_RELAY_ENABLED:'true',ASSISTANT_ZOHO_RELAY_KEY:key,ASSISTANT_ZOHO_ACCOUNT_ID:'123'};

test('relay transport requires complete configuration and does not forward arbitrary URLs', async () => {
  assert.equal(zohoRelayTransport({...env,ASSISTANT_ZOHO_RELAY_KEY:''}), undefined);
  assert.equal(zohoRelayTransport({...env,ASSISTANT_ZOHO_RELAY_ENABLED:'false'}), undefined);
  let count=0;
  const transport=zohoRelayTransport(env,async()=>{count++;return Response.json({});});
  const rejected=await transport('https://elsewhere.example.test/',{method:'POST',body:'test'});
  assert.equal(rejected.status,400);
  assert.equal(count,0);
});

test('relay transport sends only the fixed Zoho token and mailbox requests to the owner relay', async () => {
  const calls=[];
  const transport=zohoRelayTransport(env,async(url,init)=>{
    calls.push({url:String(url),authorization:new Headers(init.headers).get('Authorization'),payload:JSON.parse(init.body)});
    return Response.json({ok:true});
  });
  assert.equal((await transport('https://accounts.zoho.com/oauth/v2/token',{method:'POST',body:'grant_type=refresh_token'})).status,200);
  assert.equal((await transport('https://mail.zoho.com/api/accounts/123/messages',{method:'POST',headers:{Authorization:'Zoho-oauthtoken synthetic'},body:'{}'})).status,200);
  assert.equal((await transport('https://mail.zoho.com/api/accounts/456/messages',{method:'POST',headers:{Authorization:'Zoho-oauthtoken synthetic'},body:'{}'})).status,400);
  assert.equal(calls.length,2);
  assert(calls.every(call=>call.url==='https://ayardqkecsiqxfqocecd.supabase.co/functions/v1/nasyrtech-zoho-relay'));
  assert(calls.every(call=>call.authorization===`Bearer ${key}`));
  assert.deepEqual(calls.map(call=>call.payload.action),['token','mail']);
});
