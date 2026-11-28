// Offline integration: real worksheet and enquiry markup, real Astro React renderer, real
// input elements and Web Storage. JSDOM does not turn Enter into an anchor click; the
// separate locked Chromium command exercises that physical default and actual navigation.
import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {compileFunction} from 'node:vm';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {act,createElement} from 'react';
import {renderToString} from 'react-dom/server';

const root=fileURLToPath(new URL('../../',import.meta.url)), require=createRequire(import.meta.url);
const entry=root+'/src/astro/native/worksheet-start.ts';
const early=existsSync(entry)?(await build({entryPoints:[entry],bundle:true,write:false,format:'iife',platform:'browser'})).outputFiles[0].text:'';
const b=await build({stdin:{contents:`export {default as Worksheet} from './src/astro/WorksheetIsland';export {default as Contact} from './src/astro/ContactIsland';export {requestedWorksheet,worksheetNote,examples} from './src/workflow-worksheet';export {offeringContact,offerings} from './src/service-offerings';`,resolveDir:root},bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic',mainFields:['module','main'],external:['react','react-dom'],loader:{'.css':'empty'}});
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
