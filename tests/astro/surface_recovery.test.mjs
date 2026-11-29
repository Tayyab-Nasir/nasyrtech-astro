import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import Module from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setImmediate as tick } from 'node:timers/promises';
import { build } from 'esbuild';
import { JSDOM, VirtualConsole } from 'jsdom';

// Exercise the actual entry, route registration, renderer and native DOM. Only
// boundary timing/failure is injected. No server, dist writes or browser lab.
const root=fileURLToPath(new URL('../../',import.meta.url));
const old=process.env.SURFACE_RECOVERY_BASELINE;
const source=String.raw`import React from 'react'; import {renderToString} from 'react-dom/server';
import Gallery from './src/ServicesGallery'; import Atlas from './src/astro/runtime/inner-area-atlas';
import Brand from './src/InteractiveBrand'; import {MotionEnabled} from './src/astro/MotionPreference';
export {initState} from './src/astro/runtime/state';
export const staticAtlas=()=>renderToString(<Atlas/>);
export const brand=(interact)=> <Brand onInteract={interact}/>;
export const staticBrand=()=>renderToString(<MotionEnabled.Provider value={true}><Brand/></MotionEnabled.Provider>);
export const staticGallery=()=>renderToString(<Gallery/>);
export const boot=()=>import('./src/astro/runtime/boot');
export {enhance} from './src/astro/runtime/surface';`;
const relevant=/[/\\]runtime[/\\](?:home|home-gallery-layout|surface|surface-react)\.tsx?$/;
const plugin={name:'controlled-optional-imports',setup(b){
  b.onLoad({filter:/[/\\]runtime[/\\](?:home|home-gallery-layout|surface|surface-react|assistant|assistant-entry|shell|inner)\.tsx?$/},async a=>{
    const rel=path.relative(root,a.path).replaceAll('\\','/');
    const original=old&&relevant.test(a.path)?execFileSync('git',['show',`${old}:${rel}`],{cwd:root,encoding:'utf8'}):await readFile(a.path,'utf8');
    // Hold unrelated decorative work in a DOM without layout or media playback.
    return {loader:a.path.endsWith('.tsx')?'tsx':'ts',resolveDir:path.dirname(a.path),contents:original.replace(/import\(['"]\.\/(?:shell-engine|home-hero)['"]\)/g,'new Promise(()=>{})').replace(/import\((['"])(\.\/surface-react|\.\/inner-area-atlas|\.\.\/\.\.\/ServicesGallery|\.\.\/\.\.\/AssistantLauncher)\1\)/g,(all,_q,id)=>`globalThis.__surfaceGate(${JSON.stringify(id)},()=>${all})`)};
  });
}};
const {outputFiles}=await build({absWorkingDir:root,stdin:{contents:source,resolveDir:root,loader:'tsx'},bundle:true,write:false,format:'cjs',platform:'node',external:['react','react-dom','three','@react-three/fiber','fabric'],mainFields:['module','main'],jsx:'automatic',loader:{'.css':'empty'},plugins:[plugin],logLevel:'silent'});
const code=outputFiles[0].text;
function fresh(){const file=path.join(root,'fixture.in-memory.cjs'),m=new Module(file);m.filename=file;m.paths=Module._nodeModulePaths(root);m._compile(code,file);return m.exports;}
const gallery=fresh().staticGallery();
const renderer='./surface-react',leaf='../../ServicesGallery',assistant='../../AssistantLauncher';
function setup(html,gate){
  let reloads=0;const vc=new VirtualConsole();vc.on('jsdomError',e=>{if(/navigation/i.test(e.message))reloads++;else throw e;});
  const dom=new JSDOM(`<body data-page-kind="home"><div id="root"><div data-motion="off"><main id="main">${html.includes('id="services"')?'<section class="cinematic-hero"></section>':''}${html}</main><dialog id="site-menu"></dialog></div></div></body>`,{url:'https://fixture.invalid/',pretendToBeVisual:true,virtualConsole:vc}),w=dom.window;
  const seen=new Map();class Observer{constructor(fn){this.fn=fn}observe(el){seen.set(el,this)}unobserve(){}disconnect(){}}
  w.IntersectionObserver=w.ResizeObserver=Observer;w.matchMedia=q=>({matches:q.includes('min-width: 1000px'),addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
  w.sessionStorage.setItem('nasyrtech-intro-3d-seen','true');
  const previous=new Map();function put(k,v){previous.set(k,Object.getOwnPropertyDescriptor(globalThis,k));Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});}
  for(const k of ['window','document','location','sessionStorage','localStorage','Element','HTMLElement','HTMLInputElement','HTMLTextAreaElement','HTMLSelectElement','SVGElement','Node','MutationObserver','IntersectionObserver','ResizeObserver','KeyboardEvent','MouseEvent','Event','AbortController','matchMedia','requestAnimationFrame','cancelAnimationFrame','getComputedStyle'])put(k,typeof w[k]==='function'&&/^(requestAnimation|cancelAnimation|getComputed)/.test(k)?w[k].bind(w):w[k]);
  const mounts=new Set();put('__surfaceGate',(id,load)=>gate(id,async()=>{const mod=await load();if(id!==renderer)return mod;return {...mod,mountSurface(...args){const dispose=mod.mountSurface(...args);mounts.add(dispose);return ()=>{if(mounts.delete(dispose))dispose();};}};}));
  return {w,app:fresh(),q:s=>w.document.querySelector(s),seen,reloads:()=>reloads,async close(){for(const dispose of mounts)dispose();await tick();await tick();w.close();for(const [k,d] of previous)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}};
}
const hold=()=>Promise.withResolvers();
async function until(check,message){for(let i=0;i<100;i++){if(check())return;await tick();}assert.ok(check(),message);}
const details=s=>[...s.querySelectorAll('.service-gallery-detail')];
const destinations=items=>items.map(i=>[i.id,[...i.querySelectorAll('a[href]')].map(a=>[a.textContent.trim(),a.getAttribute('href')])]);
for(const blocked of [renderer,leaf])test(`entry: rejecting ${blocked} restores all original native service destinations`,async()=>{
  const gate=hold(),arrived=new Set();const env=setup(gallery,(id,load)=>{arrived.add(id);return id===blocked?gate.promise:id===assistant?new Promise(()=>{}):load();});
  const {app,q,seen}=env;try{
    const section=q('#services'),before=details(section),expected=destinations(before);assert.equal(expected.length,7);for(const [,links] of expected)assert.ok(links.length>3);
    await app.boot();await until(()=>seen.has(section),'gallery was not registered by the entry');
    assert.equal(before.filter(x=>!x.hidden).length,1);assert.ok(q('.is-scroll-sequence'),'returning desktop preparation must still run');
    seen.get(section).fn([{target:section,isIntersecting:true}]);await until(()=>arrived.has(leaf)&&arrived.has(renderer),'both boundaries were entered');
    gate.reject(new Error(`controlled rejection: ${blocked}`));await tick();await tick();
    assert.equal(q('#services'),section);assert.deepEqual(destinations(details(section).filter(i=>!i.closest('[hidden],[inert],[aria-hidden="true"]'))),expected,'the same seven native link sets must be reachable');
    assert.equal(q('.is-scroll-sequence'),null);let native=false;
    section.ownerDocument.addEventListener('click',e=>{native=!e.defaultPrevented&&e.ctrlKey;e.preventDefault();},{once:true});
    before.at(-1).querySelector('a').dispatchEvent(new env.w.MouseEvent('click',{bubbles:true,cancelable:true,ctrlKey:true}));assert.ok(native,'a fallback link must retain modified native navigation');assert.equal(env.reloads(),0);
  }finally{await env.close();}
});
for(const blocked of [renderer,assistant])test(`entry: missing assistant (${blocked}) offers a retry without wiping an edited form`,async()=>{
  const gate=hold();let failing=true,calls=0;const env=setup('<form id="project-brief"><textarea name="project"></textarea></form>',(id,load)=>{if(id===blocked){calls++;if(failing)return gate.promise;}return load();});
  const {w,app,q}=env;try{
    const draft=q('textarea');draft.value='Unsent studio enquiry';draft.focus();draft.dispatchEvent(new w.Event('input',{bubbles:true}));
    await app.boot();await until(()=>calls>0,'assistant dependency was not requested');const preload=new w.Event('vite:preloadError',{cancelable:true});w.dispatchEvent(preload);assert.equal(preload.defaultPrevented,false);gate.reject(new Error('optional chunk unavailable'));
    await until(()=>q('.preload-recovery[role="alert"]'),'an absent launcher must not fail silently');
    await new Promise(r=>w.setTimeout(r,5));const notice=q('.preload-recovery');assert.match(notice.textContent,/could not load|unavailable/i);assert.match(notice.textContent,/assistant/i);assert.equal(notice.closest('[hidden],[inert]'),null);
    assert.equal(notice.querySelector('a')?.getAttribute('href'),'mailto:contact@nasyrtech.com');assert.equal(q('textarea'),draft);assert.equal(w.document.activeElement,draft);assert.equal(env.reloads(),0);
    const retry=[...notice.querySelectorAll('button')].find(b=>/retry|try again/i.test(b.textContent));assert.ok(retry,'retry without navigation');
    failing=false;retry.click();await until(()=>q('.nt-launcher'),'the real launcher must mount after retry');assert.equal(q('.preload-recovery'),null);assert.equal(draft.value,'Unsent studio enquiry');assert.equal(q('textarea'),draft);assert.equal(env.reloads(),0);
  }finally{await env.close();}
});
for(const edited of [false,true])test(`entry: unmatched Vite preload error stays visible without an automatic reload (draft=${edited})`,async()=>{
  const env=setup('<form><textarea></textarea></form>',(id,load)=>id===assistant?new Promise(()=>{}):load());const {app,w,q}=env;
  try{const field=q('textarea');if(edited){field.value='Keep these words';field.focus();field.dispatchEvent(new w.Event('input',{bubbles:true}));}await app.boot();const event=new w.Event('vite:preloadError',{cancelable:true});w.dispatchEvent(event);w.dispatchEvent(new w.Event('vite:preloadError',{cancelable:true}));await new Promise(r=>w.setTimeout(r,5));assert.equal(event.defaultPrevented,false,'Vite must still reject to its local owner');assert.equal(w.document.querySelectorAll('.preload-recovery[role="alert"]').length,1,'entry did not offer a manual recovery');assert.equal(q('textarea'),field);assert.equal(field.value,edited?'Keep these words':'');assert.equal(env.reloads(),0);}finally{await env.close();}
});
const key=(w,element,k)=>{const event=new w.KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true});element.dispatchEvent(event);return event.defaultPrevented;};
test('entry: an ordinary Flat map button leaves ArrowDown, Home and End to the browser while its atlas leaf is held',async()=>{
  let entered=false;const gate=hold(),env=setup(fresh().staticAtlas(),(id,load)=>{if(id==='./inner-area-atlas'){entered=true;return gate.promise.then(load);}return id===assistant?new Promise(()=>{}):load();});const {app,w,q}=env;
  try{w.document.body.dataset.pageKind='service-areas';await app.boot();await until(()=>entered,'the entry did not reach the held atlas leaf');const flat=q('.atlas-tools button:last-child');flat.focus();for(const k of ['ArrowDown','Home','End'])assert.equal(key(w,flat,k),false,`${k} lost its native default`);assert.equal(key(w,q('.atlas-viewport'),'ArrowDown'),false,'unready globe does not own rotation');assert.equal(w.document.activeElement,flat);
    gate.resolve();await until(()=>q('[data-astro-surface="ready"] .atlas-tools'),'the live atlas must replace the fallback');const live=q('.atlas-tools button:last-child');assert.equal(w.document.activeElement,live);assert.equal(key(w,live,'ArrowDown'),false,'warm native scroll control');}finally{await env.close();}
});
test('an enabled rotation control replays only its real arrow and Home shortcuts exactly once',async()=>{
  const gate=hold(),env=setup(`<aside id="brand">${fresh().staticBrand()}</aside>`,(_id,load)=>load());const {app,w,q}=env;let actions=0;
  try{app.initState();app.enhance('#brand',async()=>{await gate.promise;return ()=>app.brand(()=>actions++);},'intent');const b=q('.brand-object-control');assert.ok(!b.disabled);b.focus();assert.equal(key(w,b,'ArrowDown'),true);assert.equal(key(w,b,'Home'),true);assert.equal(key(w,b,'End'),false,'not a rotation shortcut');assert.equal(actions,0);gate.resolve();await until(()=>actions===2,'real rotate handler did not receive both queued keys exactly once');assert.equal(w.document.activeElement,q('.brand-object-control'));assert.equal(key(w,q('.brand-object-control'),'End'),false);assert.equal(key(w,q('.brand-object-control'),'ArrowLeft'),true);assert.equal(actions,3);}finally{await env.close();}
});
