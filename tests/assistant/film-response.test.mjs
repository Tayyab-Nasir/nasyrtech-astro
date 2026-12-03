import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filmResponse} from '../../worker/film-response.ts';
import {projectFilmBytes,filmPlaybackPath,projectFilmEndpoint} from '../../shared/project-films.ts';
import {wranglerConfig} from '../../scripts/astro/package-utils.mjs';

test('each published film is routed through the Worker',()=>{
 const patterns=wranglerConfig().assets.run_worker_first;
 assert.ok(patterns.includes(projectFilmEndpoint+'*'));
 for(const path of Object.keys(projectFilmBytes)) {
  assert.ok(patterns.includes(path));
  assert.ok(filmPlaybackPath(path).startsWith(projectFilmEndpoint));
 }
});

const asset='https://local.invalid/videos/gap-campaign.mp4';
const content='0123456789';
const upstream=()=>new Response(content,{headers:{'Content-Type':'video/mp4','Content-Length':'10',ETag:'"film"'}});
for(const [range,status,expected,reported] of [
  ['bytes=0-',206,content,'bytes 0-9/10'],['bytes=3-6',206,'3456','bytes 3-6/10'],
  ['bytes=-2',206,'89','bytes 8-9/10'],['bytes=8-99',206,'89','bytes 8-9/10'],
  ['bytes=10-',416,'','bytes */10'],['bytes=-0',416,'','bytes */10'],['bytes=0-1,5-6',200,content,null],
]) test('project film serves '+range,async()=>{
  const out=filmResponse(new Request(asset,{headers:{Range:range}}),upstream());
  assert.equal(out.status,status);assert.equal(out.headers.get('Content-Range'),reported);
  assert.equal(out.headers.get('Accept-Ranges'),'bytes');assert.equal(await out.text(),expected);
});
test('changed film validator returns the whole representation',async()=>{
 const out=filmResponse(new Request(asset,{headers:{Range:'bytes=1-3','If-Range':'"previous"'}}),upstream());
 assert.equal(out.status,200);assert.equal(await out.text(),content);
});
test('preserve ranges already served by the host',()=>{
 const partial=new Response('34',{status:206,headers:{'Content-Range':'bytes 3-4/10'}});
 assert.equal(filmResponse(new Request(asset,{headers:{Range:'bytes=3-4'}}),partial),partial);
});
test('an asset stream without Content-Length seeks across chunk boundaries',async()=>{
 const stream=new ReadableStream({start(controller){
  for (const piece of ['012','345','6789']) controller.enqueue(new TextEncoder().encode(piece));
  controller.close();
 }});
 const out=filmResponse(new Request(asset,{headers:{Range:'bytes=2-7'}}),new Response(stream),10);
 assert.equal(out.status,206);assert.equal(out.headers.get('Content-Range'),'bytes 2-7/10');assert.equal(await out.text(),'234567');
});

test('a public playback URL reads the allowed asset and returns its requested bytes',async()=>{
 const {default:worker}=await import('../../worker/index.ts');
 const request=new Request('https://local.invalid'+filmPlaybackPath('/videos/gap-campaign.mp4'),{headers:{Range:'bytes=2-4'}});
 const ASSETS={fetch:async upstreamRequest=>{
  assert.equal(new URL(upstreamRequest.url).pathname,'/videos/gap-campaign.mp4');
  assert.equal(upstreamRequest.headers.get('Accept-Encoding'),'identity');
  assert.equal(upstreamRequest.headers.get('Range'),null);
  return upstream();
 }};
 const response=await worker.fetch(request,{ASSETS},{});
 assert.equal(response.status,206);assert.equal(await response.text(),'234');
});
