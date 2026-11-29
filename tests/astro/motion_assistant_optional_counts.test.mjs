// No HTTP, browser, listener, dist or API service. Exercise the actual optional modules,
// boot, launcher/panel and editor in independent JS realms; throw at actual module evaluation.
import assert from 'node:assert/strict';
import test from 'node:test';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';

const root=fileURLToPath(new URL('../../',import.meta.url));
const key='nasyrtech-optional-counts', worksheet='/services/workflow-automation/';
const fragments=JSON.parse(await readFile(path.join(root,'tests/astro/motion_assistant_fragments.json'),'utf8'));
const harness={name:'fail-optional-module-at-load',setup(b){
  b.onLoad({filter:/[/\\](?:site-counts\.ts|analytics-choice\.ts)$/},async({path:file})=>({
    loader:file.endsWith('tsx')?'tsx':'ts',resolveDir:path.dirname(file),
    contents:`globalThis.checkOptional(${JSON.stringify(path.basename(file))});\n`+await readFile(file,'utf8')
  }));
}};
let inputGraph;
async function compile(contents,capture=false){const output=await build({metafile:capture,stdin:{contents,resolveDir:root,loader:'tsx'},absWorkingDir:root,
  bundle:true,write:false,format:'iife',globalName:'fixture',platform:'browser',jsx:'automatic',loader:{'.css':'empty'},
  alias:{react:path.join(root,'node_modules/react'),'react-dom':path.join(root,'node_modules/react-dom')},
  define:{'process.env.NODE_ENV':'"production"'},plugins:[harness],logLevel:'silent'});if(capture)inputGraph=output.metafile.inputs;return output.outputFiles[0].text;}
const candidate=await compile(`import React from 'react';import {createRoot} from 'react-dom/client';
  export const boot=()=>import('./src/astro/runtime/boot');
  export async function editor(){const {default:WorkflowWorksheet}=await import('./src/astro/WorksheetIsland');createRoot(document.querySelector('#editor')).render(<WorkflowWorksheet contact="/contact/"/>);}`,true);
const original=await compile(`import React from 'react';import {createRoot} from 'react-dom/client';import Launcher from '../reference/92e3337/src/AssistantLauncher';
  import {SiteAnalytics,AnalyticsChoices} from '../reference/92e3337/src/SiteAnalytics';import {WorkflowWorksheet} from '../reference/92e3337/src/WorkflowWorksheet';
  export function boot(){createRoot(document.querySelector('#editor')).render(<SiteAnalytics page={location.pathname}><Launcher ready/>{location.pathname==='/privacy-policy/'?<AnalyticsChoices/>:<WorkflowWorksheet contact="/contact/"/>}</SiteAnalytics>);}`);
const privacyPrelude=(await import('../../scripts/astro/ui-prelude.mjs')).uiPrelude;
const parser=await privacyPrelude('privacy-start');
async function until(check,label){for(let i=0;i<100;i++){if(check())return;await delay(5);}assert.ok(check(),label);}
function realm(t,{source=candidate,deny=[],saved,signal,pathname=worksheet,kind='specialty',sinkFails=false,session={},localReadonly=false,sessionReadonly=false,privacy=false,hidden=false}={}){
  const dom=new JSDOM(`<body data-page-kind="${kind}"><div id="root"><div data-motion="off"><main><div id="editor"></div>${privacy?`<section id="analytics">${fragments.privacy}</section>`:''}</main><footer class="studio-footer"><nav aria-label="Studio actions"><button>Enable motion</button></nav></footer><dialog id="site-menu"></dialog></div></div></body>`,{url:'http://127.0.0.1'+pathname,runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window,d=w.document,seen=[],requests=[],refused=[];t.after(()=>w.close());
  w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
  w.ResizeObserver=w.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}};
  w.sessionStorage.setItem('nt-assistant-greeting','seen');w.sessionStorage.setItem('nasyrtech-intro-3d-seen','true');w.localStorage.setItem('nasyrtech-motion','off');
  if(saved)w.localStorage.setItem(key,saved);for(const [k,v] of Object.entries(session))w.sessionStorage.setItem(k,v);
  if(signal)Object.defineProperty(w.navigator,signal,{value:signal==='doNotTrack'?'1':true});
  const set=w.Storage.prototype.setItem;w.Storage.prototype.setItem=function(k,v){if((this===w.localStorage&&localReadonly)||(this===w.sessionStorage&&sessionReadonly))throw Error('read-only storage');return set.call(this,k,v);};
  if(hidden)Object.defineProperty(d,'visibilityState',{configurable:true,value:'hidden'});
  w.checkOptional=name=>{seen.push(name);if(deny.includes(name)){refused.push(name);throw Error('visitor blocked '+name);}};
  w.fetch=async(url,init)=>{requests.push([url,init]);if(url==='/api/site-count'&&!sinkFails)return {ok:true,status:204};throw TypeError('request blocked in memory');};
  w.URL.createObjectURL=()=>'blob:local-fixture';w.URL.revokeObjectURL=()=>{};
  let downloads=0;w.HTMLAnchorElement.prototype.click=function(){if(this.download)downloads++;};
  w.HTMLElement.prototype.getBoundingClientRect=function(){return {top:0,bottom:100,height:100,left:0,width:200,right:200};};
  w.eval(source);if(privacy)w.eval(parser);
  return {w,d,api:w.fixture,q:s=>d.querySelector(s),seen,refused,downloads:()=>downloads,requests,counts:()=>requests.filter(([u])=>u==='/api/site-count').map(([,i])=>JSON.parse(i.body))};
}
for(const blocked of ['analytics-choice.ts','site-counts.ts'])test('real boot, launcher and worksheet survive rejected '+blocked,async t=>{
  const f=realm(t,{deny:[blocked],saved:'on'});
  await assert.doesNotReject(()=>f.api.boot(),'optional refusal prevented site entry');
  await until(()=>f.q('.nt-launcher'),'optional refusal prevented the real launcher');
  const motion=f.q('footer button');motion.click();assert.equal(f.q('[data-motion]').dataset.motion,'on');motion.click();assert.equal(f.q('[data-motion]').dataset.motion,'off');
  await assert.doesNotReject(()=>f.api.editor(),'optional refusal prevented the real editor');
  await until(()=>f.q('.worksheet-picker button[aria-label]'),'editor did not mount');
  f.q('.worksheet-picker button[aria-label]').click();await until(()=>f.d.querySelectorAll('.worksheet-result').length===3,'original Add did not run');
  f.q('.worksheet-actions button').click();assert.equal(f.downloads(),1);
  f.q('.nt-launcher').click();await until(()=>f.q('.nt-panel-header'),'original assistant panel did not mount');
  assert.ok(f.q('#nt-chat-message'),'real panel composer is missing');assert.match(f.q('.nt-panel-header').textContent,/NasyrTech/);
  for(const e of ['pageshow','storage','nt:optional-counts-change'])f.w.dispatchEvent(new f.w.Event(e));await delay(15);
  assert.deepEqual(f.refused,[blocked],'optional rejection must be observed exactly once');assert.deepEqual(f.counts(),[]);
});
for(const [label,opts] of [['saved Off',{saved:'off'}],['GPC',{signal:'globalPrivacyControl',saved:'on'}],['DNT',{signal:'doNotTrack',saved:'on'}]])test(label+' does not evaluate the measurement sender',async t=>{
  const f=realm(t,opts);await f.api.boot();await f.api.editor();await until(()=>f.q('.nt-launcher')&&f.q('.worksheet-result'),'UI did not mount');
  assert.deepEqual(f.seen,[],`optional module evaluated for ${label}`);assert.deepEqual(f.counts(),[]);
});
for(const [name,source] of [['original',original],['candidate',candidate]])test(name+': failed local opt-out on privacy followed by a fresh document',async t=>{
  const first=realm(t,{source,pathname:'/privacy-policy/',kind:'privacy',saved:'on',privacy:source===candidate,localReadonly:true});
  if(source===original)await first.api.boot();
  await until(()=>first.q('.counts-actions button:last-child:not(:disabled)'),'no working privacy preference');
  first.q('.counts-actions button:last-child').click();await until(()=>/prevents us from saving/.test(first.q('.counts-settings').textContent),'missing failure explanation');
  assert.equal(first.w.localStorage.getItem(key),'on');assert.deepEqual(first.counts(),[]);
  const next=realm(t,{source,pathname:'/about/',kind:'about',saved:'on',session:{...first.w.sessionStorage},localReadonly:true});
  await next.api.boot();await until(()=>next.q('.nt-launcher'),'fresh document did not mount');await delay(25);
  assert.equal(next.counts().length,source===original?1:0,'stale local On won over the failed opt-out in the next document');
});
for(const [name,source] of [['original',original],['candidate',candidate]])test(name+': visible worksheet counts original events once; rejected POST never replays',async t=>{
  const f=realm(t,{source,saved:'on',sinkFails:true,hidden:true});await f.api.boot();if(source===candidate)await f.api.editor();
  await until(()=>f.q('.nt-launcher')&&f.q('.worksheet-actions button'),'UI did not mount');assert.deepEqual(f.counts(),[],'hidden page sent');
  Object.defineProperty(f.d,'visibilityState',{value:'visible',configurable:true});f.d.dispatchEvent(new f.w.Event('visibilitychange'));
  await until(()=>f.counts().some(x=>x.event==='page_open'),'original endpoint not exercised');
  f.q('.worksheet-actions button').click();f.q('.worksheet-actions button').click();f.d.dispatchEvent(new f.w.Event('visibilitychange'));f.w.dispatchEvent(new f.w.Event('pageshow'));await delay(20);
  assert.equal(f.downloads(),2);assert.equal(f.counts().filter(x=>x.event==='page_open').length,1);assert.equal(new Set(f.counts().map(v=>v.event)).size,f.counts().length);
  for(const [url,i] of f.requests){assert.equal(url,'/api/site-count');assert.deepEqual([i.method,i.mode,i.credentials,i.referrerPolicy,i.cache,i.redirect],['POST','same-origin','omit','no-referrer','no-store','error']);assert.equal(i.keepalive,true);assert.deepEqual(Object.keys(JSON.parse(i.body)).sort(),['channel','event','page']);}
});
for(const [name,source] of [['original',original],['candidate',candidate]])test(name+': allowed worksheet preserves all four event bodies, once per event',async t=>{
  const f=realm(t,{source,pathname:worksheet+'?utm_campaign=first-workflow&utm_medium=organic_social&utm_source=linkedin'});
  await f.api.boot();if(source===candidate)await f.api.editor();
  await until(()=>f.counts().some(x=>x.event==='worksheet_open'),'visible worksheet was not measured');
  f.d.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault();});
  for(let i=0;i<2;i++){
    f.q('.worksheet-actions button').click();f.q('.worksheet-actions a').dispatchEvent(new f.w.MouseEvent('click',{bubbles:true,cancelable:true}));
    f.w.dispatchEvent(new f.w.Event('pageshow'));f.d.dispatchEvent(new f.w.Event('visibilitychange'));
  }
  await delay(15);assert.deepEqual(f.counts().map(v=>v.event).sort(),['page_open','worksheet_brief_start','worksheet_download','worksheet_open']);
  for(const item of f.counts())assert.deepEqual(item,{event:item.event,page:worksheet,channel:'linkedin'});
});
test('after an endpoint refusal, later worksheet actions do not probe that transport again',async t=>{
  const f=realm(t,{sinkFails:true});await f.api.boot();await until(()=>f.counts().length===1,'transport was not actually rejected');
  await f.api.editor();await until(()=>f.q('.worksheet-actions button'),'worksheet did not mount');
  f.q('.worksheet-actions button').click();f.d.dispatchEvent(new f.w.Event('visibilitychange'));f.w.dispatchEvent(new f.w.Event('pageshow'));await delay(15);
  assert.deepEqual(f.counts().map(x=>x.event),['page_open']);assert.equal(f.downloads(),1);
});
for(const [name,kind,pathname] of [['privacy','privacy','/privacy-policy/index.html'],['terms','terms','/terms-and-conditions/index.html'],['404','not-found','/missing/']])test(name+': rejected optional code cannot change the native shell or parser controls',async t=>{
  const f=realm(t,{kind,pathname,privacy:kind==='privacy',deny:['analytics-choice.ts','site-counts.ts']});
  if(kind==='privacy'){f.q('.counts-actions button:last-child').click();assert.equal(f.q('[role="status"]').textContent,'Usage counts Off for this browser.');}
  await f.api.boot();await until(()=>f.q('.nt-launcher'),'legal or 404 launcher missing');assert.deepEqual(f.seen,[]);assert.deepEqual(f.counts(),[]);
});
test('storage changes can start measurement once; an Off already in storage wins before its event is delivered',async t=>{
  const f=realm(t,{saved:'off'});await f.api.boot();await f.api.editor();await until(()=>f.q('.worksheet-actions button'),'worksheet unavailable');
  f.q('.worksheet-actions button').click();assert.deepEqual(f.seen,[]);f.w.localStorage.setItem(key,'on');f.w.dispatchEvent(new f.w.Event('storage'));
  await until(()=>f.counts().some(v=>v.event==='worksheet_open'),'eligible updated preference did not reach worksheet');
  f.w.localStorage.setItem(key,'off');f.q('.worksheet-actions button').click();f.w.dispatchEvent(new f.w.Event('storage'));f.w.dispatchEvent(new f.w.Event('pageshow'));await delay(10);
  assert.equal(f.downloads(),2);assert.deepEqual(f.counts().map(x=>x.event).sort(),['page_open','worksheet_open']);
});
test('if both storage writes fail, the veto is document-only and stale On is not claimed to be erased',async t=>{
  const f=realm(t,{privacy:true,kind:'privacy',pathname:'/privacy-policy/',saved:'on',localReadonly:true,sessionReadonly:true});
  f.q('.counts-actions button:last-child').click();f.w.dispatchEvent(new f.w.Event('pageshow'));assert.match(f.q('.counts-settings').textContent,/prevents us from saving/);
  assert.equal(f.w.localStorage.getItem(key),'on');assert.ok(!Object.keys(f.w.sessionStorage).some(k=>k.includes('optional-counts')),'a fresh document has no saved veto to read');
});
test('the actual boot, launcher and island static import closures exclude both optional modules',()=>{
  for(const root of ['src/astro/runtime/boot.ts','src/AssistantLauncher.tsx','src/astro/WorksheetIsland.tsx','src/WorkflowWorksheet.tsx']){
    const walked=new Set();function visit(id){if(walked.has(id))return;walked.add(id);for(const dep of inputGraph[id]?.imports??[]){if(!dep.external&&dep.kind!=='dynamic-import')visit(dep.path);}}
    assert.ok(inputGraph[root],root);visit(root);assert.ok(walked.size>1);
    assert.deepEqual([...walked].filter(k=>k==='src/site-counts.ts'||k==='src/SiteAnalytics.tsx'||k==='src/analytics-choice.ts'||k==='shared/site-analytics.ts'),[],root);
  }
});
