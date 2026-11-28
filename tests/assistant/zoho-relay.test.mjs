import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRelay } from '../../supabase/functions/nasyrtech-zoho-relay/relay.ts';

const key = 'a'.repeat(64);
const hash = createHash('sha256').update(key).digest('hex');
const call = (body, authorization = `Bearer ${key}`) => new Request('https://relay.example.test/', {
  method:'POST', headers:{authorization, 'Content-Type':'application/json'}, body:JSON.stringify(body),
});
const tokenBody = new URLSearchParams({grant_type:'refresh_token',client_id:'test-client',client_secret:'test-secret',refresh_token:'test-refresh'}).toString();
const message = {fromAddress:'contact@nasyrtech.com',toAddress:'visitor@example.test',subject:'Test enquiry',content:'<p>Synthetic test</p>',mailFormat:'html',encoding:'UTF-8'};

test('relay requires its secret and rejects unexpected methods and request shapes', async () => {
  let calls = 0;
  const relay = createRelay(hash, async () => {calls++; return Response.json({ok:true});});
  assert.equal((await relay(new Request('https://relay.example.test/'))).status, 405);
  assert.equal((await relay(call({action:'health'}, 'Bearer ' + 'b'.repeat(64)))).status, 401);
  assert.equal((await relay(call({action:'token',body:tokenBody + '&url=https://example.test'}))).status, 400);
  assert.equal((await relay(call({action:'mail',account:'1',zohoAuthorization:'Zoho-oauthtoken test',body:JSON.stringify({...message,fromAddress:'other@example.test'})}))).status, 400);
  assert.equal((await relay(call({action:'mail',account:'../path',zohoAuthorization:'Zoho-oauthtoken test',body:JSON.stringify(message)}))).status, 400);
  assert.equal(calls, 0);
});

test('relay reaches only fixed Zoho endpoints and returns provider status without logging data', async () => {
  const urls = [];
  const relay = createRelay(hash, async (url, init) => {
    urls.push(String(url));
    if (String(url).includes('/oauth/')) {
      assert.equal(new URLSearchParams(init.body).get('refresh_token'), 'test-refresh');
      return Response.json({access_token:'test-token',token_type:'Bearer',expires_in:3600});
    }
    assert.equal(init.headers.Authorization, 'Zoho-oauthtoken test-token');
    assert.equal(JSON.parse(init.body).toAddress, 'visitor@example.test');
    return Response.json({status:{code:200},data:{messageId:'test-id'}});
  });
  assert.equal((await relay(call({action:'token',body:tokenBody}))).status, 200);
  assert.equal((await relay(call({action:'mail',account:'123',zohoAuthorization:'Zoho-oauthtoken test-token',body:JSON.stringify(message)}))).status, 200);
  assert.deepEqual(urls, ['https://accounts.zoho.com/oauth/v2/token','https://mail.zoho.com/api/accounts/123/messages']);
});

test('relay does not follow redirects or return unexpected provider content', async () => {
  const redirect = createRelay(hash, async () => new Response(null,{status:302,headers:{Location:'https://elsewhere.example.test/'}}));
  assert.equal((await redirect(call({action:'token',body:tokenBody}))).status, 502);
  const bad = createRelay(hash, async () => new Response('private provider diagnostic',{status:530}));
  const result = await bad(call({action:'token',body:tokenBody}));
  assert.equal(result.status, 502);
  assert(!JSON.stringify(await result.json()).includes('private provider diagnostic'));
});
