import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import Module from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { setImmediate as tick } from 'node:timers/promises';

// No server, network, browser profile or dist. Use real route SSR and real installer.
const repo=fileURLToPath(new URL('../..',import.meta.url));
const source=`import React from 'react'; import {renderToString} from 'react-dom/server';
import InnerPages from './src/InnerPages'; import {resolvePage} from './src/routes';
import { MotionEnabled } from './src/astro/MotionPreference';
export function route(path){const page=resolvePage(path); return {kind:page.kind,html:renderToString(<MotionEnabled.Provider value={false}><InnerPages page={page} ready/></MotionEnabled.Provider>)};}
export {installInner} from './src/astro/runtime/inner';`;
// Hold only the real project presentation import; SSR and event owners are unchanged.
let mediaGate;
const holdMedia={name:'hold-case-media',setup(b){b.onLoad({filter:/[/\\]runtime[/\\]inner\.ts$/},async ({path:file})=>({
  contents:(await readFile(file,'utf8')).replace(/import\('\.\/inner-project-media(?:-client)?'\)/,expr=>`globalThis.__caseMediaImport(()=>${expr})`),loader:'ts',resolveDir:path.dirname(file)
}));}};
globalThis.__caseMediaImport=load=>mediaGate?mediaGate(load):load();
const result=await build({stdin:{contents:source,resolveDir:repo,loader:'tsx'},bundle:true,write:false,format:'cjs',platform:'node',external:['react','react-dom','three','@react-three/fiber','fabric'],mainFields:['module','main'],jsx:'automatic',loader:{'.css':'empty'},plugins:[holdMedia],logLevel:'silent'});
const filename=path.join(repo,'inner-cold.in-memory.cjs'),mod=new Module(filename);mod.filename=filename;mod.paths=Module._nodeModulePaths(repo);mod._compile(result.outputFiles[0].text,filename);
const {route,installInner}=mod.exports;
const pages=new Map();
function setup(p,section){
  if(!pages.has(p))pages.set(p,route(p));const {kind,html}=pages.get(p);
  const node=new JSDOM(html).window.document.querySelector(section);assert.ok(node,section);
  const dom=new JSDOM(`<body data-page-kind="${kind}"><main id="main">${node.outerHTML}</main></body>`,{url:'http://127.0.0.1'+p,pretendToBeVisual:true});const w=dom.window;
  class Observer{constructor(cb){this.cb=cb}observe(){} unobserve(){} disconnect(){}}
  w.IntersectionObserver=w.ResizeObserver=Observer;w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
  for(const k of ['window','document','location','Element','HTMLElement','SVGElement','Node','HTMLInputElement','HTMLSelectElement','HTMLTextAreaElement','KeyboardEvent','MouseEvent','Event','IntersectionObserver','ResizeObserver','matchMedia','requestAnimationFrame','cancelAnimationFrame','getComputedStyle','addEventListener','removeEventListener'])Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:typeof w[k]==='function'&&/^(getComputed|addEvent|removeEvent|requestAnimation|cancelAnimation)/.test(k)?w[k].bind(w):w[k]});
  return {w,q:s=>w.document.querySelector(s),all:s=>[...w.document.querySelectorAll(s)],close:()=>w.close()};
}
// jsdom has no UA activation from keyboard: model the native button-generated
// click once, on Enter down / Space up. Never issue a replacement click by locator.
function press(w,b,key='Enter'){b.focus();const keyEvent=type=>b.dispatchEvent(new w.KeyboardEvent(type,{bubbles:true,cancelable:true,key}));const down=keyEvent('keydown'); if(key==='Enter'&&down&&b.isConnected)b.click();const up=keyEvent('keyup');if(key===' '&&down&&up&&b.isConnected)b.click();}
async function settle(){for(let i=0;i<5;i++)await tick();}
test('parser-time native click before install is replayed exactly once on the original FAQ button',async()=>{
 const {uiPrelude}=await import('../../scripts/astro/ui-prelude.mjs');const script=await uiPrelude('cold-buttons');
 const {w,q,all,close}=setup('/services/workflow-automation/','.specific-faq');try{
  Function('document','window','Element','HTMLButtonElement',script)(w.document,w,w.Element,w.HTMLButtonElement);
  const b=all('article button')[1];press(w,b);assert.ok(q('#specific-answer-1').hidden);installInner();w.dispatchEvent(new w.Event('nt:page-controls-installed'));
  assert.equal(q('[aria-expanded=true]'),b);await settle();assert.ok(!q('#specific-answer-1').hidden&&q('#specific-answer-0').hidden);assert.equal(w.document.activeElement,b);
  b.click();assert.ok(q('#specific-answer-1').hidden);
 }finally{close()}});
for(const [routePath,at] of [['/services/websites-ecommerce/',2],['/services/workflow-automation/',2],['/services/website-design/',3]])test(routePath+' first service method is synchronous and survives optional work',async()=>{
 const {w,all,close}=setup(routePath,'.service-method');try{const buttons=all('.method-steps button'),b=buttons[at];assert.ok(buttons[0].matches('[aria-pressed=true].is-active'));installInner();press(w,b);const immediate=b.matches('[aria-pressed=true].is-active');await settle();assert.ok(immediate,'selected state was not present at completion of the first Enter');assert.deepEqual(all('.method-steps [aria-pressed=true]'),[b]);assert.equal(w.document.activeElement,b);assert.ok(b.querySelector('.method-copy').textContent.trim());}finally{close()}});
for(const routePath of ['/services/websites-ecommerce/','/services/workflow-automation/'])test(routePath+' first FAQ switch and second click close exactly once',async()=>{
 const {w,q,all,close}=setup(routePath,'.specific-faq');try{const [first,b]=all('.specific-faq button'),json=q('script').textContent,minus=first.querySelector('path').getAttribute('d'),plus=b.querySelector('path').getAttribute('d');installInner();press(w,b,' ');const immediate=!q('#specific-answer-1').hidden&&q('#specific-answer-0').hidden;await settle();assert.ok(immediate,'FAQ did not switch on first native click');assert.equal(q('.specific-faq [aria-expanded=true]'),b);assert.equal(b.querySelector('path').getAttribute('d'),minus);assert.equal(first.querySelector('path').getAttribute('d'),plus);assert.equal(q('script').textContent,json);b.querySelector('svg').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));assert.ok(q('#specific-answer-1').hidden);assert.equal(q('[aria-expanded=true]'),null);assert.equal(w.document.activeElement,b);}finally{close()}});
test('portfolio first Motion & video matches exact membership/order/status before and after grid adoption',async()=>{
 const {w,q,all,close}=setup('/portfolio/','.portfolio-exhibition');try{const links=()=>all('.portfolio-piece').map(a=>a.getAttribute('href'));const before=links(),expected=all('[data-inner-card]').filter(a=>JSON.parse(a.dataset.innerCard).categories.includes('Motion & video')).map(a=>JSON.parse(a.dataset.innerCard).href);assert.ok(expected.length>0&&expected.length<before.length);const buttons=all('.portfolio-filters button'),b=buttons.find(x=>x.textContent==='Motion & video');installInner();press(w,b);const immediate=links();await settle();assert.deepEqual(immediate,expected,'still showed All work after first Enter');assert.deepEqual(links(),expected);assert.ok(q('[data-astro-surface="ready"] .portfolio-exhibition-grid .portfolio-media'),'actual card grid must mount, not remain on its static fallback');assert.equal(q('[role=status]').textContent,`${expected.length} projects`);assert.equal(q('.portfolio-filters .is-selected'),b);assert.equal(w.document.activeElement,b);buttons[0].click();assert.deepEqual(links(),before);}finally{close()}});
test('Gap and OneNote cards open their case studies before and after grid adoption',async()=>{
 const {q,close}=setup('/portfolio/','.portfolio-exhibition');
 try {
  function checkCards(){
   for(const slug of ['gap','microsoft-onenote']) {
    const card=q('a.portfolio-piece[href="/case-studies/'+slug+'/"]');
    assert.ok(card?.querySelector('h2'));
    assert.equal(card.closest('.portfolio-exhibition-grid').querySelector('details.portfolio-film,video'),null);
   }
  }
  checkCards(); installInner(); await settle(); checkCards();
 } finally { close(); }
});
for(const [slug,title] of [['whatsapp-workflow','CRM handoff'],['email-outreach','Reply and handoff']])test(slug+' first action on last step; Replay and Next each advance once',async()=>{
 const {w,q,all,close}=setup(`/case-studies/${slug}/`,'.workflow-concept');try{const steps=all('.workflow-steps button'),last=steps.at(-1);installInner();press(w,last);const immediate=q('.workflow-stage-number').textContent;await settle();assert.match(immediate,/5 \/ 5/);assert.equal(q('.workflow-steps [aria-pressed=true]'),last);assert.equal(q('.workflow-stage h3').textContent,title);assert.equal(w.document.activeElement,last);const next=q('.workflow-stage button');assert.match(next.textContent,/Replay the example/);next.focus();next.click();assert.match(q('.workflow-stage-number').textContent,/1 \/ 5/);assert.equal(w.document.activeElement,next);press(w,next,' ');assert.match(q('.workflow-stage-number').textContent,/2 \/ 5/);assert.ok(q('.workflow-stage blockquote').textContent.trim());assert.ok(q('.workflow-stage p').textContent.trim());}finally{close()}});
test('a Space press spanning optional loading keeps the native FAQ target and default click',async()=>{
 const {w,q,all,close}=setup('/services/workflow-automation/','.specific-faq');try{installInner();const b=all('article button')[1];b.focus();b.dispatchEvent(new w.KeyboardEvent('keydown',{bubbles:true,cancelable:true,key:' '}));await settle();assert.ok(w.document.activeElement===b,'focus moved to a different node before Space keyup');b.dispatchEvent(new w.KeyboardEvent('keyup',{bubbles:true,cancelable:true,key:' '}));b.click();assert.equal(q('[aria-expanded=true]'),b);}finally{close()}});

// First click in the published visitor probe, with independent parser and leaf holds.
for(const phase of ['before boot','held component'])test(`CDRC Full homepage: one native activation ${phase}`,async()=>{
 const {uiPrelude}=await import('../../scripts/astro/ui-prelude.mjs');const early=await uiPrelude('cold-buttons');
 const {w,q,all,close}=setup('/case-studies/cdrc/','.project-media');
 const gate=Promise.withResolvers();let entered=false;
 mediaGate=load=>{entered=true;return gate.promise.then(load);};
 const tab=name=>all('.project-media-tabs button').find(b=>b.textContent===name);
 const install=()=>{installInner();w.dispatchEvent(new w.Event('nt:page-controls-installed'));};
 try{
  Function('document','window','Element','HTMLButtonElement',early)(w.document,w,w.Element,w.HTMLButtonElement);
  const full=tab('Full homepage');assert.ok(full);assert.equal(q('.project-media :is(iframe,video)'),null);
  if(phase==='held component')install();
  full.focus();if(phase==='held component'){assert.ok(entered,'real project component request was held');press(w,full,' ');}else full.querySelector('svg').dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));
  if(phase==='before boot')install();
  gate.resolve();await settle();
  assert.equal(q('.full-homepage-view a')?.getAttribute('href'),'/images/projects/cdrc-full-homepage.webp','first Full homepage activation must expose the native image link');
  assert.equal(tab('Full homepage').getAttribute('aria-pressed'),'true');assert.equal(w.document.activeElement,tab('Full homepage'));
  assert.equal(q('.project-media :is(iframe,video)'),null);assert.equal(q('.full-homepage-view a').target,'_blank');
  press(w,tab('Live website'));await settle();assert.equal(q('.media-launch').textContent,'Load the live website');assert.equal(q('iframe'),null,'selecting Live is not consent to load');
  press(w,tab('Watch the walkthrough'));await settle();q('.media-launch').click();await settle();assert.equal(q('video')?.getAttribute('src'),'/videos/cdrc-homepage-walkthrough.mp4');assert.ok(q('video').controls);
  q('.close-media').click();await settle();assert.equal(q('video'),null);
 }finally{gate.resolve();mediaGate=undefined;close();}
});

test('CDRC Space held through component arrival completes on its original Full homepage button',async()=>{
 const {w,q,all,close}=setup('/case-studies/cdrc/','.project-media');const gate=Promise.withResolvers();let entered=false;
 mediaGate=load=>{entered=true;return gate.promise.then(load);};
 try{
  installInner();const b=all('.project-media-tabs button').find(b=>b.textContent==='Full homepage');b.focus();
  assert.ok(entered);assert.equal(b.dispatchEvent(new w.KeyboardEvent('keydown',{bubbles:true,cancelable:true,key:' '})),true);
  gate.resolve();await settle();
  assert.ok(b.isConnected&&w.document.activeElement===b,'Space target was replaced between keydown and its native keyup');
  const up=b.dispatchEvent(new w.KeyboardEvent('keyup',{bubbles:true,cancelable:true,key:' '}));if(up)b.click();await settle();
  assert.equal(q('.full-homepage-view a')?.getAttribute('href'),'/images/projects/cdrc-full-homepage.webp');
 }finally{gate.resolve();mediaGate=undefined;close();}
});

test('CDRC a queued local-play click cannot consent to an external site',async()=>{
 const {w,q,all,close}=setup('/case-studies/cdrc/','.project-media');const gate=Promise.withResolvers();mediaGate=load=>gate.promise.then(load);
 try{
  installInner();all('.project-media-tabs button').find(b=>b.textContent==='Live website').click();
  const local=q('.media-launch');assert.equal(local.textContent,'Play the homepage walkthrough');local.click();
  gate.resolve();await settle();assert.ok(!q('iframe'),'the clicked control did not say Load the live website');
  assert.equal(q('.media-launch')?.textContent,'Load the live website');q('.media-launch').click();await settle();
  assert.equal(q('iframe')?.getAttribute('src'),'https://cdrc-design-studio.netlify.app/');q('.close-media').click();await settle();assert.equal(q('iframe'),null);
 }finally{gate.resolve();mediaGate=undefined;close();}
});

test('CDRC two cold activations reach the owner twice; links keep native modified clicks',async()=>{
 const {uiPrelude}=await import('../../scripts/astro/ui-prelude.mjs');const early=await uiPrelude('cold-buttons');
 const {w,q,all,close}=setup('/case-studies/cdrc/','.project-media');const gate=Promise.withResolvers();mediaGate=load=>gate.promise.then(load);
 try{
  Function('document','window','Element','HTMLButtonElement',early)(w.document,w,w.Element,w.HTMLButtonElement);
  const original=q('.project-media-caption a'),full=all('.project-media-tabs button').find(b=>b.textContent==='Full homepage');let activations=0;
  function nativeLink(type,init){let observed=false;w.document.addEventListener(type,e=>{observed=e.target===original&&!e.defaultPrevented;e.preventDefault();},{once:true});original.dispatchEvent(new w.MouseEvent(type,{bubbles:true,cancelable:true,...init}));assert.ok(observed,'anchor must reach its native default without interception');}
  nativeLink('click',{ctrlKey:true});full.addEventListener('click',()=>activations++);press(w,full);full.click();
  installInner();w.dispatchEvent(new w.Event('nt:page-controls-installed'));nativeLink('auxclick',{button:1});assert.equal(activations,0);
  gate.resolve();await settle();assert.equal(activations,2,'two native activations, neither lost nor doubled');assert.equal(full.getAttribute('aria-pressed'),'true');
  assert.ok(q('.project-media-caption a')===original);assert.equal(original.target,'_blank');assert.equal(original.getAttribute('href'),'https://cdrc-design-studio.netlify.app/');
  assert.ok(!q('video,iframe'));
 }finally{gate.resolve();mediaGate=undefined;close();}
});

test('CDRC a local-play Space already down cannot become external consent at keyup',async()=>{
 const {w,q,all,close}=setup('/case-studies/cdrc/','.project-media');const gate=Promise.withResolvers();mediaGate=load=>gate.promise.then(load);
 try{
  installInner();all('.project-media-tabs button').find(b=>b.textContent==='Live website').click();
  const local=q('.media-launch');local.focus();local.dispatchEvent(new w.KeyboardEvent('keydown',{bubbles:true,cancelable:true,key:' '}));
  gate.resolve();await settle();assert.equal(q('.media-launch').textContent,'Load the live website');
  const up=w.document.activeElement.dispatchEvent(new w.KeyboardEvent('keyup',{bubbles:true,cancelable:true,key:' '}));if(up&&local===w.document.activeElement&&local.isConnected)local.click();await settle();
  assert.ok(!q('iframe'),'a press begun on local playback cannot activate a different external action');
 }finally{gate.resolve();mediaGate=undefined;close();}
});
