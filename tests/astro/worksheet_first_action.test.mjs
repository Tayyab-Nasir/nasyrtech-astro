// Offline integration: real worksheet and enquiry markup, real Astro React renderer, real
// input elements and Web Storage. JSDOM does not turn Enter into an anchor click; the
// separate locked Chromium command exercises that physical default and actual navigation.
import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {compileFunction} from 'node:vm';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {dirname,relative,resolve} from 'node:path';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {act,createElement} from 'react';
import {renderToString} from 'react-dom/server';

const root=fileURLToPath(new URL('../../',import.meta.url)), require=createRequire(import.meta.url);
const reviewed='06adced10e4757076c18c1a2188b5cf96fca56b5';
// Negative control: replace only the reviewed worksheet sources and its then-counts
// import in memory. Do not check out or overwrite a concurrently used worktree.
const history=process.argv.includes('--reviewed')?[{name:'reviewed-worksheet',setup(builder){
  builder.onLoad({filter:/[\\/](?:WorkflowWorksheet\.tsx|worksheet-(?:start|handoff)\.ts|SiteAnalytics\.tsx)$/},args=>{
    const path=relative(root,args.path).replaceAll('\\','/');
    return {contents:execFileSync('git',['-C',root,'show',reviewed+':'+path],{encoding:'utf8'}),loader:path.endsWith('.tsx')?'tsx':'ts',resolveDir:dirname(args.path)};
  });
}}]:[];
const entry=root+'/src/astro/native/worksheet-start.ts';
const early=existsSync(entry)?(await build({entryPoints:[entry],bundle:true,write:false,format:'iife',platform:'browser',plugins:history})).outputFiles[0].text:'';
const b=await build({stdin:{contents:`export {default as Worksheet} from './src/astro/WorksheetIsland';import {createElement} from 'react'; import ContactIsland from './src/astro/ContactIsland'; import {enquiryCatalog} from './src/astro/enquiry-catalog.server'; export const Contact=()=>createElement(ContactIsland,enquiryCatalog);export {requestedWorksheet,worksheetNote,examples} from './src/workflow-worksheet';export {offeringContact,offerings} from './src/service-offerings';`,resolveDir:root},bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic',mainFields:['module','main'],external:['react','react-dom'],loader:{'.css':'empty'},plugins:history});
const m={exports:{}};compileFunction(b.outputFiles[0].text,['module','exports','require'])(m,m.exports,require);
const {Worksheet,Contact,requestedWorksheet,worksheetNote,examples,offeringContact,offerings}=m.exports;
const contact=offeringContact(offerings.find(o=>o.slug==='workflow-automation'));
const base='http://127.0.0.1',path='/services/workflow-automation/';
const query='?utm_source=linkedin&utm_medium=organic_social&utm_campaign=first-workflow&market=toronto';
const sourceHtml=renderToString(createElement(Worksheet,{contact})),contactHtml=renderToString(createElement(Contact));
const noteFor=(changes={})=>'First workflow worksheet\n'+worksheetNote(examples.map((r,i)=>i? r:{...r,...changes}));
const key='nasyrtech-workflow-worksheet';
function page(t,href,html,prime=()=>{},scripts=true){
  const dom=new JSDOM(`<head>${scripts?`<script>${early}</script>`:''}</head><body><astro-island ssr>${html}</astro-island>`,{url:href,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.BroadcastChannel=BroadcastChannel;prime(w);}}),w=dom.window;
  w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});
  const doc=w.document,$=s=>doc.querySelector(s);
  let mounted=false;const island=$('astro-island');
  const globals={window:w,document:doc,location:w.location,sessionStorage:w.sessionStorage,localStorage:w.localStorage,Element:w.Element,HTMLElement:w.HTMLElement,SVGElement:w.SVGElement,HTMLInputElement:w.HTMLInputElement,Event:w.Event,CustomEvent:w.CustomEvent,IntersectionObserver:class{observe(){}unobserve(){}disconnect(){}},requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w),fetch:async()=>{throw Error('offline: contact configuration denied');},IS_REACT_ACT_ENVIRONMENT:true};
  Object.assign(globals,{URL:w.URL,Blob:w.Blob});
  async function inPage(cb){const prev=Object.fromEntries(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));try{for(const [k,v] of Object.entries(globals))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});return await cb();}finally{for(const [k,d] of Object.entries(prev)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}}}
  async function hydrate(Component,props={}){await inPage(()=>act(async()=>{const {default:reactClient}=await import('@astrojs/react/client.js');await reactClient(island)(Component,props,{},{client:'load'});island.removeAttribute('ssr');mounted=true;}));}
  t.after(async()=>{if(mounted)await inPage(()=>act(async()=>island.dispatchEvent(new w.Event('astro:unmount'))));w.dispatchEvent(new w.PageTransitionEvent('pagehide'));w.close();});
  return {w,doc,$,hydrate,inPage};
}
function input(p,selector,value){const i=p.$(selector);i.focus();i.value=value;i.dispatchEvent(new p.w.Event('input',{bubbles:true}));return i;}
function activate(p,type='click',init={}){const a=p.$('.worksheet-actions a');a.focus();let href;const inspect=e=>{assert.equal(e.defaultPrevented,false,'keep browser navigation native');href=a.href;e.preventDefault();};p.doc.addEventListener(type,inspect,{once:true});a.dispatchEvent(new p.w.MouseEvent(type,{bubbles:true,cancelable:true,...init}));return new URL(href);}
function verifyUrl(u){assert.equal(u.pathname,'/contact/');assert.equal(u.hash,'#project-brief');const {worksheet,...q}=Object.fromEntries(u.searchParams);assert.deepEqual(q,{service:'ai-automation',offering:'workflow-automation',market:'toronto',utm_campaign:'first-workflow',utm_medium:'organic_social',utm_source:'linkedin'});assert.match(worksheet,/^[a-f0-9-]{36}$/);return worksheet;}
test('first cold activation stores actual 50-case work; destination adopts it as editable input before React',async t=>{
  const src=page(t,base+path+query,sourceHtml);input(src,'.worksheet-fields input','50');const url=activate(src);const id=verifyUrl(url);
  const raw=src.w.sessionStorage.getItem(key);assert.ok(raw);assert.equal(JSON.parse(raw).id,id);assert.equal(JSON.parse(raw).note,noteFor({runs:'50'}));
  const dest=page(t,url.href,contactHtml,w=>w.sessionStorage.setItem(key,raw));await new Promise(setImmediate);
  assert.equal(dest.$('textarea[name=message]').value,noteFor({runs:'50'}));assert.equal(await dest.inPage(()=>requestedWorksheet(url.searchParams)),noteFor({runs:'50'}));
  input(dest,'textarea[name=message]','My editable enquiry');await dest.hydrate(Contact);assert.equal(dest.$('textarea[name=message]').value,'My editable enquiry');assert.match(dest.$('.brief-market').textContent,/Toronto, Canada/);assert.match(dest.$('.brief-package-selection').textContent,/Workflow Automation/i);assert.match(dest.$('#project-brief').textContent,/linkedin/);
});
test('hydrate the original controls, keep edits and player/track/disclosure nodes, then use the original second selection',async t=>{
  const p=page(t,base+path+query,sourceHtml);const runs=input(p,'.worksheet-fields input','50');input(p,'.worksheet-name input','Edited enquiry');const owner=p.$('.worksheet-owner input');owner.click();
  const link=p.$('.worksheet-actions a');link.focus();const earlyId=verifyUrl(new URL(link.href));
  const film=p.$('.worksheet-film'),video=p.$('video'),track=p.$('track');film.open=true;video.currentTime=5;
  await p.hydrate(Worksheet,{contact});assert.equal(p.$('video'),video);assert.equal(p.$('track'),track);assert.equal(p.$('.worksheet-film'),film);assert.equal(film.open,true);assert.equal(video.currentTime,5);
  assert.equal(p.$('.worksheet-fields input'),runs);assert.equal(runs.value,'50');assert.equal(owner.checked,false);assert.equal(p.$('.worksheet-name input').value,'Edited enquiry');assert.match(p.$('.worksheet-result').textContent,/3 h 30 min/);assert.match(p.$('.worksheet-result').textContent,/Measure first/);
  await p.inPage(()=>act(async()=>p.$('.worksheet-picker button:nth-child(2)').click()));assert.equal(runs.value,'1');await p.inPage(()=>act(async()=>input(p,'.worksheet-fields input','9')));
  const url=await p.inPage(()=>activate(p,'click',{ctrlKey:true}));assert.equal(verifyUrl(url),earlyId);
  const expected='First workflow worksheet\n'+worksheetNote([{...examples[0],runs:'50',name:'Edited enquiry',ready:false},{...examples[1],runs:'9'}]);assert.equal(JSON.parse(p.w.sessionStorage.getItem(key)).note,expected);
});
test('openerless new tab receives only its own actual stored worksheet without localStorage or worksheet text in URL',async t=>{
  const p=page(t,base+path+query,sourceHtml);input(p,'.worksheet-fields input','50');const url=activate(p,'auxclick',{button:1});verifyUrl(url);
  const dest=page(t,url.href,contactHtml);assert.equal(dest.w.sessionStorage.getItem(key),null,'independent empty tab, no pre-seeded draft');
  for(let i=0;i<40&&!dest.$('textarea').value;i++)await new Promise(r=>setTimeout(r,5));
  assert.equal(dest.$('textarea').value,noteFor({runs:'50'}));assert.equal(JSON.parse(dest.w.sessionStorage.getItem(key)).id,url.searchParams.get('worksheet'));assert.equal(p.w.localStorage.length,0);assert.equal(dest.w.localStorage.length,0);
});
test('no-JS copy, worksheet contact link, captions and native film are still present',t=>{
  const p=page(t,base+path+query,sourceHtml,()=>{},false);assert.equal(p.$('.worksheet-actions a').getAttribute('href'),contact);assert.match(p.$('noscript').textContent,/worked example and formula/);assert.equal(p.$('.worksheet-film a').pathname,'/videos/first-workflow.vtt');assert.equal(p.$('video').preload,'none');assert.equal(p.$('track').kind,'captions');
});
test('reject unpublished campaign and invalid market, and never include editor text in the address',t=>{
  const p=page(t,base+path+'?utm_source=elsewhere&utm_medium=organic_social&utm_campaign=first-workflow&market=nowhere',sourceHtml);input(p,'.worksheet-name input','private title');const target=activate(p,'contextmenu',{button:2});assert.deepEqual([...target.searchParams.keys()].sort(),['offering','service','worksheet']);assert.ok(!target.href.includes('private'));assert.match(JSON.parse(p.w.sessionStorage.getItem(key)).note,/private title/);
});
test('wrong, missing, or expired stored notes never populate an unrelated or fresh contact form',async t=>{
  const id='a973ed9d-e4b1-45c1-a614-9f7740942464';
  for(const [url,stored] of [[`?offering=workflow-automation&worksheet=${id}`,{id:'another',created:Date.now()}],[`?offering=workflow-automation&worksheet=${id}`,{id,created:Date.now()-3600001}],[`?offering=website-design&worksheet=${id}`,{id,created:Date.now()}],[`?offering=workflow-automation`,{id,created:Date.now()}]]){
    const d=page(t,base+'/contact/'+url,contactHtml,w=>w.sessionStorage.setItem(key,JSON.stringify({...stored,note:'private stale draft'})));await new Promise(setImmediate);assert.equal(d.$('textarea').value,'');
  }
});
test('clearing a transferred note before the contact island commits stays cleared',async t=>{
  const src=page(t,base+path+query,sourceHtml),url=activate(src);const d=page(t,url.href,contactHtml,w=>w.sessionStorage.setItem(key,src.w.sessionStorage.getItem(key)));await new Promise(setImmediate);assert.match(d.$('textarea').value,/First workflow/);input(d,'textarea','');await d.hydrate(Contact);assert.equal(d.$('textarea').value,'');
});
test('choosing the second existing workflow before React keeps both edited rows and the active selection',async t=>{
  const p=page(t,base+path+query,sourceHtml);input(p,'.worksheet-fields input','50');const second=p.$('.worksheet-picker button:nth-child(2)');second.click();assert.equal(second.getAttribute('aria-pressed'),'true');assert.equal(p.$('.worksheet-fields input').value,'1');input(p,'.worksheet-fields input','9');const url=activate(p);verifyUrl(url);assert.equal(JSON.parse(p.w.sessionStorage.getItem(key)).note,'First workflow worksheet\n'+worksheetNote([{...examples[0],runs:'50'},{...examples[1],runs:'9'}]));await p.hydrate(Worksheet,{contact});assert.equal(p.$('.worksheet-fields input').value,'9');assert.equal(second.getAttribute('aria-pressed'),'true');assert.match(p.$('.worksheet-result').textContent,/3 h 30 min/);
});

const picks=p=>[...p.doc.querySelectorAll('.worksheet-picker button[aria-pressed]')];
const heldClick=(p,selector)=>{const b=p.$(selector);b.focus();b.click();};
for(const action of ['Add','Remove'])test(`one cold ${action} on the selected second row survives the real Astro leaf exactly once`,async t=>{
  const p=page(t,base+path+query,sourceHtml),runs=input(p,'.worksheet-fields input','50');
  heldClick(p,'.worksheet-picker button:nth-child(2)');input(p,'.worksheet-name input','Edited second');input(p,'.worksheet-fields input','9');
  const film=p.$('.worksheet-film'),video=p.$('video'),track=p.$('track');film.open=true;video.currentTime=5;
  heldClick(p,action==='Add'?'button[aria-label="Add a workflow"]':'.worksheet-remove');
  assert.equal(picks(p).length,action==='Add'?3:1,'row structure changes while the leaf is still held');
  assert.equal(runs.value,action==='Add'?'':'50');
  const coldResults=p.$('.worksheet-estimates');assert.equal(coldResults.children.length,action==='Add'?3:1,'cold comparison shows the same rows as the picker');assert.match(coldResults.textContent,/3 h 30 min/);
  const coldCopy=coldResults.textContent;
  await p.hydrate(Worksheet,{contact});
  assert.equal(picks(p).length,action==='Add'?3:1,'a single enabled activation was applied');
  assert.deepEqual(picks(p).map(b=>b.getAttribute('aria-pressed')),action==='Add'?['false','false','true']:['true']);
  assert.equal(p.$('.worksheet-fields input'),runs);assert.equal(runs.value,action==='Add'?'':'50');
  assert.equal(p.$('.worksheet-film'),film);assert.equal(p.$('video'),video);assert.equal(p.$('track'),track);assert.equal(film.open,true);assert.equal(video.currentTime,5);
  assert.equal(p.$('.worksheet-estimates').children.length,action==='Add'?3:1);
  assert.equal(p.$('.worksheet-estimates').textContent,coldCopy);
  if(action==='Add'){
    await p.inPage(()=>act(async()=>picks(p)[1].click()));assert.equal(runs.value,'9');assert.equal(p.$('.worksheet-name input').value,'Edited second');
    await p.inPage(()=>act(async()=>picks(p)[0].click()));assert.equal(runs.value,'50');
    await p.inPage(()=>act(async()=>p.$('.worksheet-remove').click()));assert.equal(picks(p).length,2,'a warm Remove must not run twice');assert.equal(runs.value,'9');
  } else {
    await p.inPage(()=>act(async()=>p.$('button[aria-label="Add a workflow"]').click()));assert.equal(picks(p).length,2,'a warm Add must not run twice');assert.equal(runs.value,'');
  }
});

function downloads(w,files){
  const blobs=new Map();w.Blob=Blob;
  w.URL.createObjectURL=b=>{const id=`blob:${w.location.origin}/fixture-${blobs.size}`;blobs.set(id,b);return id;};
  w.URL.revokeObjectURL=id=>blobs.delete(id);
  w.document.addEventListener('click',e=>{const a=e.target.closest?.('a[download]');if(a){e.preventDefault();files.push({name:a.download,blob:blobs.get(a.href)});}});
}
test('one cold Download starts in the original click, uses the edited values, and does not repeat on hydrate',async t=>{
  const files=[],p=page(t,base+path+query,sourceHtml,w=>downloads(w,files));
  input(p,'.worksheet-fields input','50');picks(p)[1].click();input(p,'.worksheet-fields input','9');
  heldClick(p,'.worksheet-actions button');assert.equal(files.length,1,'native Blob download during the first activation');
  await p.hydrate(Worksheet,{contact});assert.equal(files.length,1);assert.equal(p.$('.worksheet-fields input').value,'9');
  await p.inPage(()=>act(async()=>p.$('.worksheet-actions button').click()));assert.equal(files.length,2,'one additional warm activation, not two');
  const expected='First workflow worksheet | NasyrTech\nPlanning estimates from the entered assumptions\n\n'+worksheetNote([{...examples[0],runs:'50'},{...examples[1],runs:'9'}])+'\n\nWeekly time released = cases × (manual minutes − review minutes − exception rate × extra minutes).\nSetup recovery in weeks = setup hours × 60 ÷ weekly minutes released.\nConfirm the rule, name the exception owner and measure a pilot before rollout.\nhttps://www.nasyrtech.com/services/workflow-automation/#time-savings';
  for(const f of files){assert.equal(f.name,'nasyrtech-workflow-worksheet.txt');assert.equal(f.blob.type,'text/plain;charset=utf-8');const bytes=Buffer.from(await f.blob.arrayBuffer());assert.deepEqual(bytes,Buffer.from(expected));assert.equal(createHash('sha256').update(bytes).digest('hex'),'6ac058d6caa404485fddf19f38f55fc9f98f3e12d8e0ede576d2789774ef80b7');}
});

test('two identically named cold rows keep their IDs, active edit, focus and text selection through release',async t=>{
  const p=page(t,base+path+query,sourceHtml),video=p.$('video'),track=p.$('track');
  input(p,'.worksheet-fields input','50');heldClick(p,'button[aria-label="Add a workflow"]');
  input(p,'.worksheet-name input','Route an enquiry');input(p,'.worksheet-fields input','17');
  picks(p)[0].click();assert.equal(p.$('.worksheet-fields input').value,'50');heldClick(p,'.worksheet-remove');
  assert.equal(picks(p).length,2);assert.equal(p.$('.worksheet-name input').value,'Prepare a weekly report');picks(p)[1].click();
  assert.equal(p.$('.worksheet-fields input').value,'17');const name=input(p,'.worksheet-name input','Route <a> & keep');name.setSelectionRange(2,9,'backward');
  assert.ok(!p.$('.worksheet-result-name a'),'entered names are text, never markup');
  await p.hydrate(Worksheet,{contact});assert.equal(p.$('.worksheet-name input'),name);assert.equal(p.doc.activeElement,name);assert.deepEqual([name.selectionStart,name.selectionEnd,name.selectionDirection],[2,9,'backward']);
  assert.equal(p.$('video'),video);assert.equal(p.$('track'),track);assert.equal(picks(p)[1].getAttribute('aria-pressed'),'true');assert.equal(name.value,'Route <a> & keep');assert.equal(p.$('.worksheet-fields input').value,'17');
  const addr=await p.inPage(()=>activate(p));verifyUrl(addr);const note=JSON.parse(p.w.sessionStorage.getItem(key)).note;assert.match(note,/Prepare a weekly report[\s\S]*Route <a> & keep\nCases per week = 17,/);assert.doesNotMatch(note,/Cases per week = 50,/);
});

// Opt in with an explicit immutable original path; ordinary CI needs no sibling.
const reference=process.argv.find(a=>a.startsWith('--reference='));
if(reference)test('actual immutable original: active rows, two edited Blob byte oracles and native filename',async t=>{
  const ref=resolve(reference.slice('--reference='.length)),rev=execFileSync('git',['-C',ref,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
  assert.equal(rev,'92e33375410cece68bb5a7cb776e7bf1292bd0d8');
  // Bare dependencies resolve with this worktree's existing require; no writes/install in reference.
  const localDeps={name:'use-worktree-dependencies',setup(builder){builder.onResolve({filter:/^[^./\\]/},args=>{
    if(args.resolveDir.startsWith(ref))return builder.resolve(args.path,{resolveDir:root,kind:args.kind});
  });}};
  const code=await build({entryPoints:[resolve(ref,'src/WorkflowWorksheet.tsx')],bundle:true,write:false,platform:'node',format:'cjs',mainFields:['module','main'],external:['react','react-dom'],jsx:'automatic',loader:{'.css':'empty'},plugins:[localDeps]});
  const mod={exports:{}};compileFunction(code.outputFiles[0].text,['module','exports','require'])(mod,mod.exports,require);
  const Original=mod.exports.WorkflowWorksheet,files=[],p=page(t,base+path+query,renderToString(createElement(Original)),w=>downloads(w,files),false);
  const candidate=page(t,base+path+query,sourceHtml,()=>{},false);
  for(const selector of ['.worksheet-estimates','.worksheet-recommendation'])assert.equal(candidate.$(selector).outerHTML.replaceAll('<!-- -->',''),p.$(selector).outerHTML.replaceAll('<!-- -->',''),'reference SSR copy and element structure');
  await p.hydrate(Original);
  const click=b=>p.inPage(()=>act(async()=>b.click()));
  const edit=val=>p.inPage(()=>act(async()=>{const i=p.$('.worksheet-fields input');Object.getOwnPropertyDescriptor(p.w.HTMLInputElement.prototype,'value').set.call(i,val);i.dispatchEvent(new p.w.Event('input',{bubbles:true}));}));
  await edit('50');await click(p.$('.worksheet-actions button'));await click(picks(p)[1]);await edit('9');await click(p.$('.worksheet-actions button'));
  const results=[];for(const [i,f] of files.entries()){
    const bytes=Buffer.from(await f.blob.arrayBuffer());assert.equal(f.name,'nasyrtech-workflow-worksheet.txt');assert.equal(f.blob.type,'text/plain;charset=utf-8');assert.match(bytes.toString(),/Route an enquiry\nCases per week = 50,/);assert.ok(bytes.toString().includes('Prepare a weekly report\nCases per week = '+(i?'9':'1')+','));
    results.push({runs:i?[50,9]:[50,1],bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
  }
  assert.equal(results.length,2);await click(p.$('button[aria-label="Add a workflow"]'));assert.equal(picks(p).length,3);assert.equal(p.$('.worksheet-fields input').value,'');await click(picks(p)[1]);assert.equal(p.$('.worksheet-fields input').value,'9');await click(p.$('.worksheet-remove'));assert.equal(picks(p).length,2);assert.equal(p.$('.worksheet-fields input').value,'50');
  console.log('ORIGINAL '+JSON.stringify({revision:rev,downloads:results}));
});
