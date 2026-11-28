import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../../worker/index.ts';

test('the private inbox document is served with protective headers',async()=>{
  const env={ASSETS:{fetch:async()=>new Response('missing',{status:404})}};
  for(const path of ['/assistant-inbox','/assistant-inbox/','/assistant-inbox/index.html']){
    const response=await worker.fetch(new Request(`https://nasyrtech.test${path}`),env,{});
    if(path==='/assistant-inbox/'){assert.equal(response.status,200);assert.match(await response.text(),/Studio inbox \| NasyrTech/);}
    else {assert.equal(response.status,308);assert.equal(response.headers.get('location'),'/assistant-inbox/');}
    assert.equal(response.headers.get('cache-control'),'private, no-store');
    assert.equal(response.headers.get('x-frame-options'),'DENY');
    assert.equal(response.headers.get('content-security-policy'),"frame-ancestors 'none'");
    assert.equal(response.headers.get('x-content-type-options'),'nosniff');
    assert.equal(response.headers.get('referrer-policy'),'no-referrer');
    assert.equal(response.headers.get('x-robots-tag'),'noindex, nofollow, noarchive');
  }
  const head=await worker.fetch(new Request('https://nasyrtech.test/assistant-inbox/',{method:'HEAD'}),env,{});
  assert.equal(head.status,200);assert.equal(await head.text(),'');
  const post=await worker.fetch(new Request('https://nasyrtech.test/assistant-inbox/',{method:'POST'}),env,{});
  assert.equal(post.status,405);assert.equal(post.headers.get('allow'),'GET, HEAD');
});

test('public assets keep their existing cache behavior',async()=>{
  const env={ASSETS:{fetch:async()=>new Response('Public asset',{headers:{'Cache-Control':'public, max-age=600'}})}};
  const response=await worker.fetch(new Request('https://nasyrtech.test/assets/example.js'),env,{});
  assert.equal(await response.text(),'Public asset');
  assert.equal(response.headers.get('cache-control'),'public, max-age=600');
  assert.equal(response.headers.get('x-frame-options'),null);
});

test('the former Toronto explainer URL permanently redirects to its city animation brief', async () => {
  const env = {ASSETS: {fetch: async () => new Response(null, {status: 404})}};
  const base = 'https://nasyrtech.test/services/explainer-videos-toronto';
  for (const path of ['', '/']) {
    for (const method of ['GET', 'HEAD']) {
      const response = await worker.fetch(new Request(base + path + '?utm_source=portfolio&ref=a%2Fb', {method}), env, {});
      assert.equal(response.status, 308);
      assert.equal(response.headers.get('location'), '/service-areas/toronto/?utm_source=portfolio&ref=a%2Fb#animation');
    }
  }
  const unknown = await worker.fetch(new Request(base + '-unknown/'), env, {});
  assert.equal(unknown.status, 404);
});
