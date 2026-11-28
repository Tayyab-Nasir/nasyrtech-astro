// Offline differential fixture. Run the immutable original with real React handlers;
// exercise the candidate's actual parser, route registration, surface and atlas leaf.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import Module from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setImmediate as tick} from 'node:timers/promises';
import {build} from 'esbuild';
import {JSDOM, VirtualConsole} from 'jsdom';
import {uiPrelude} from '../../scripts/astro/ui-prelude.mjs';

const repo=fileURLToPath(new URL('../..',import.meta.url)), ref=path.resolve(repo,'../reference/92e3337');
const baseline='06adced10e4757076c18c1a2188b5cf96fca56b5';
const reviewed=process.env.ATLAS_COLD_BASELINE === baseline;
if(process.env.ATLAS_COLD_BASELINE && !reviewed)throw Error('Unrecognized atlas baseline');
const gitSource=rel=>execFileSync('git',['show',`${baseline}:${rel}`],{cwd:repo,encoding:'utf8'});
const common={bundle:true,write:false,jsx:'automatic',logLevel:'silent',target:'es2022'};
const nodeOpts={...common,platform:'node',format:'cjs',mainFields:['module','main'],nodePaths:[path.join(repo,'node_modules')],external:['react','react-dom','three','fabric','@react-three/fiber'],loader:{'.css':'empty'}};
const shared=`import React from 'react';import Page from './src/ServiceAreasPage';import {renderToString} from 'react-dom/server';import {createRoot} from 'react-dom/client';import {flushSync} from 'react-dom';export {flushSync};export const html=()=>renderToString(<Page/>);export function mount(target){const r=createRoot(target);flushSync(()=>r.render(<Page/>));return ()=>r.unmount();}`;
const plugins=[{name:'hold-real-atlas-import',setup(b){
  b.onLoad({filter:/[/\\]runtime[/\\]surface-react\.tsx$/},async a=>{const s=await readFile(a.path,'utf8');return {contents:s.replace('return ()=>root.unmount();','const dispose=()=>root.unmount();globalThis.__atlasUnmounts.push(dispose);return dispose;'),loader:'tsx',resolveDir:path.dirname(a.path)};});
  b.onLoad({filter:/[/\\]runtime[/\\]inner\.ts$/},async a=>{const s=await readFile(a.path,'utf8');const expr="import('./inner-area-atlas')";assert.ok(s.includes(expr));return {contents:s.replace(expr,`globalThis.__atlasLeaf(()=>${expr})`),loader:'ts',resolveDir:path.dirname(a.path)};});
  if(reviewed)b.onLoad({filter:/[/\\](?:inner-area-atlas|ServiceAreasPage)\.tsx$/},a=>({contents:gitSource(path.relative(repo,a.path).replaceAll('\\','/')),loader:'tsx',resolveDir:path.dirname(a.path)}));
}}];
const [reference,candidate,prelude]=await Promise.all([
  build({...nodeOpts,stdin:{contents:shared,resolveDir:ref,loader:'tsx'}}),
  build({...nodeOpts,plugins,stdin:{contents:shared+`export const boot=()=>import('./src/astro/runtime/boot');`,resolveDir:repo,loader:'tsx'}}),
  reviewed?build({...common,stdin:{contents:gitSource('src/astro/native/atlas-start.ts'),resolveDir:repo,loader:'ts'},format:'iife',platform:'browser'}).then(r=>r.outputFiles[0].text):uiPrelude('atlas-start')
]);
function load(output){const name=path.join(repo,'atlas-cold.in-memory.cjs'),m=new Module(name);m.filename=name;m.paths=Module._nodeModulePaths(repo);m._compile(output.outputFiles[0].text,name);return m.exports;}
const html=load(candidate).html();
function env(body){
  const vc=new VirtualConsole(),errors=[];vc.on('jsdomError',e=>errors.push(e.message));
  const dom=new JSDOM(`<body data-page-kind="service-areas"><main id="main">${body}</main></body>`,{url:'http://127.0.0.1/service-areas/',pretendToBeVisual:true,runScripts:'outside-only',virtualConsole:vc});
  const w=dom.window;class Observer{observe(){} unobserve(){} disconnect(){}}
  w.IntersectionObserver=w.ResizeObserver=Observer;w.matchMedia=q=>({matches:q.includes('prefers-reduced-motion'),addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
  const old=new Map();function expose(k,v){old.set(k,Object.getOwnPropertyDescriptor(globalThis,k));Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});}
  for(const k of ['window','document','location','navigator','Element','HTMLElement','SVGElement','Node','HTMLInputElement','HTMLSelectElement','HTMLTextAreaElement','MutationObserver','KeyboardEvent','MouseEvent','Event','ResizeObserver','IntersectionObserver','matchMedia','requestAnimationFrame','cancelAnimationFrame','getComputedStyle'])expose(k,/^(getComputed|requestAnimation|cancelAnimation)/.test(k)?w[k].bind(w):w[k]);
  expose('fetch',()=>{throw Error('network forbidden in atlas fixture');});
  const unmounts=[];expose('__atlasUnmounts',unmounts);
  const gate=Promise.withResolvers();let entered=false;expose('__atlasLeaf',load=>{entered=true;return gate.promise.then(load);});
  return {w,gate,entered:()=>entered,q:s=>w.document.querySelector(s),async close(){for(const unmount of unmounts)unmount();await tick();await tick();w.close();for(const [k,d] of old)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];assert.deepEqual(errors,[]);}};
}
const clean=s=>s.replace(/\s+/g,' ').trim();
function view(s){const v=s.querySelector('.atlas-viewport');return {mode:v.dataset.mode,label:v.getAttribute('aria-label'),tab:v.getAttribute('tabindex'),flat:!!v.querySelector('.atlas-flat-land'),poster:!!v.querySelector('.atlas-poster'),pressed:[...s.querySelectorAll('.atlas-tools button')].map(b=>b.getAttribute('aria-pressed')),caption:clean(s.querySelector('.atlas-chart-caption .market-map-control').textContent)};}
function city(s){const a=s.querySelector('.atlas-guide-link'),c=s.querySelector('.atlas-point-source');return {slug:s.querySelector('#atlas-city').value,href:a.getAttribute('href'),name:a.getAttribute('aria-label'),place:s.querySelector('[aria-live] span').textContent,focus:s.querySelector('[aria-live] strong').textContent,coordinates:clean(c.textContent),citation:c.getAttribute('href')};}
async function until(check,msg){for(let i=0;i<100&&!check();i++)await tick();assert.ok(check(),msg);}
const section='.market-atlas-intro';
function select(w,s,id,event='change'){const field=s.querySelector('#atlas-city');field.value=id;field.dispatchEvent(new w.Event(event,{bubbles:true}));}
// Derive the independent oracle by operating the ORIGINAL component, not by
// computing the expected city links/mode from candidate code or fixture literals.
const original=await (async()=>{const e=env(''), app=load(reference),unmount=app.mount(e.q('main'));try{
  const s=e.q(section),globe=view(s),cities=new Map(),flat=s.querySelector('.atlas-tools button:last-child');
  assert.equal(flat.disabled,false);app.flushSync(()=>flat.click());const map=view(s);
  for(const o of s.querySelectorAll('#atlas-city option')){app.flushSync(()=>select(e.w,s,o.value));cities.set(o.value,city(s));}
  return {globe,map,cities};
}finally{unmount();await e.close();}})();
const observations={original:{globe:original.globe,map:original.map,cities:Object.fromEntries(original.cities)},mode:{},cities:{}};
test.after(async()=>{if(process.env.ATLAS_COLD_REPORT)await writeFile(process.env.ATLAS_COLD_REPORT,JSON.stringify(observations,null,2)+'\n');});
test('original: actual enabled Flat map and city controls supply the independent oracle',()=>{
  assert.equal(original.globe.mode,'globe');assert.equal(original.map.mode,'map');assert.deepEqual(original.map.pressed,['false','true']);assert.equal(original.cities.size,41);
  assert.deepEqual([original.cities.get('dubai').href,original.cities.get('dubai').coordinates,original.cities.get('dubai').citation],['/service-areas/dubai/','25.08° N / 55.31° E · GeoNames, Dubai coordinates','https://www.geonames.org/292223/']);
});
function fixture(){const e=env(html),app=load(candidate);e.w.eval(prelude);const s=e.q(section),record=[];
  const append=e.w.Node.prototype.appendChild;e.w.Node.prototype.appendChild=function(n){const r=append.call(this,n);if(n.matches?.(section)&&n.isConnected)record.push({view:view(n),city:city(n)});return r;};
  return {...e,app,s,record,async start(){await app.boot();await until(e.entered,'atlas leaf was not reached');assert.equal(e.q(section),s);},async finish(){e.gate.resolve();await until(()=>e.q('[data-astro-surface="ready"] '+section),'real atlas was not mounted');assert.ok(record.length,'first connected React tree was not observed');return e.q(section);}};
}
for(const phase of ['preboot','leaf-held'])test(`${phase}: one native Flat map activation survives first render and focus without owning scroll keys`,async()=>{
  const f=fixture();try{if(phase==='leaf-held')await f.start();const flat=f.s.querySelector('.atlas-tools button:last-child');assert.equal(flat.disabled,false);flat.focus();
    for(const key of ['ArrowDown','ArrowUp','Home','End','PageDown','PageUp','Tab'])assert.ok(flat.dispatchEvent(new f.w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true})),key);
    flat.click();const immediate=view(f.s);if(phase==='preboot')await f.start();const live=await f.finish();await tick();
    observations.mode[phase]={immediate,first:f.record[0].view,settled:view(live),focusRestored:f.w.document.activeElement===live.querySelector('.atlas-tools button:last-child')};
    assert.deepEqual(f.record[0].view,original.map,'the first connected React tree must be the requested map');assert.deepEqual(view(live),original.map);assert.deepEqual(immediate,original.map,'the source must show the requested mode before the leaf resolves');assert.equal(f.w.document.activeElement,live.querySelector('.atlas-tools button:last-child'));
    live.querySelector('.atlas-tools button:first-child').click();await until(()=>view(live).mode==='globe','warm Globe is still owned by React');
  }finally{await f.close();}
});
for(const [phase,event,focused] of [['preboot','input','.atlas-guide-link'],['leaf-held','change','.atlas-point-source']])test(`${phase}: all 41 cities match original guide, accessible name, coordinates and untouched citation before adoption`,async()=>{
  const f=fixture();try{if(phase==='leaf-held')await f.start();
    const links=()=>[...f.w.document.querySelectorAll('#markets .directory-country li a')].map(a=>a.getAttribute('href'));
    const directory=[...original.cities.values()].map(v=>v.href);assert.deepEqual(links(),directory);
    const cold={};for(const id of ['dubai',...original.cities.keys(),'dubai']){select(f.w,f.s,id,event);cold[id]=city(f.s);assert.deepEqual(view(f.s),original.globe);}
    const anchor=f.s.querySelector(focused);anchor.focus();assert.equal(f.w.document.activeElement,anchor);
    if(phase==='preboot')await f.start();const live=await f.finish();observations.cities[phase]={cold,first:f.record[0].city,settled:city(live),focusRestored:f.w.document.activeElement===live.querySelector(focused)};
    for(const [id,actual] of Object.entries(cold))assert.deepEqual(actual,original.cities.get(id),id);
    assert.deepEqual(f.record[0].city,original.cities.get('dubai'));assert.deepEqual(city(live),original.cities.get('dubai'));assert.deepEqual(view(live),original.globe);assert.equal(f.w.document.activeElement,live.querySelector(focused));assert.deepEqual(links(),directory);
    f.app.flushSync(()=>select(f.w,live,'sydney'));assert.deepEqual(city(live),original.cities.get('sydney'));
  }finally{await f.close();}
});
test('mixed inputs: selected city and final requested mode travel together; focused map pin still addresses the same city',async()=>{
  const f=fixture();try{const buttons=f.s.querySelectorAll('.atlas-tools button');buttons[1].click();buttons[0].click();await f.start();buttons[1].click();
    const pin=f.s.querySelector('.atlas-pin[aria-label="Focus Dubai on the map"]');assert.ok(pin);pin.focus();pin.click();
    assert.deepEqual(city(f.s),original.cities.get('dubai'));assert.equal(pin.getAttribute('aria-pressed'),'true');assert.deepEqual(view(f.s),original.map);
    const live=await f.finish();assert.deepEqual(f.record[0],{city:original.cities.get('dubai'),view:original.map});assert.equal(f.w.document.activeElement,live.querySelector('.atlas-pin[aria-label="Focus Dubai on the map"]'));
  }finally{await f.close();}
});
test('cold guide leaves plain, modified and middle activation native; no external citation is activated',async()=>{
  const f=fixture();try{await f.start();select(f.w,f.s,'dubai');const guide=f.s.querySelector('.atlas-guide-link');
    for(const [type,init] of [['click',{}],['click',{ctrlKey:true}],['click',{metaKey:true}],['auxclick',{button:1}]]){
      let result;f.w.document.addEventListener(type,e=>{result=[e.defaultPrevented,e.target.getAttribute('href')];e.preventDefault();},{once:true});
      guide.dispatchEvent(new f.w.MouseEvent(type,{bubbles:true,cancelable:true,...init}));assert.deepEqual(result,[false,original.cities.get('dubai').href]);
    }
  }finally{await f.close();}
});
test('every city survives its own first connected React render and focus handoff',async()=>{
  const faults=[],rows={};let i=0;
  for(const [id,expected] of original.cities){const f=fixture();try{
    const held=i%2===0,map=i%3!==0,selector=['#atlas-city','.atlas-guide-link','.atlas-point-source'][i%3];
    if(held)await f.start();select(f.w,f.s,id,held?'change':'input');if(map)f.s.querySelector('.atlas-tools button:last-child').click();f.s.querySelector(selector).focus();
    if(!held)await f.start();const live=await f.finish(),first=f.record[0],actual=city(live),mode=map?'map':'globe';
    const row=rows[id]={first:first.city,mode:first.view.mode,focus:selector,focusRestored:f.w.document.activeElement===live.querySelector(selector)};
    try{assert.deepEqual(first.city,expected);assert.deepEqual(actual,expected);assert.equal(first.view.mode,mode);assert.equal(view(live).mode,mode);assert.equal(row.focusRestored,true);}catch{faults.push(id);}
  }finally{await f.close();}i++;}
  observations.firstByCity=rows;assert.deepEqual(faults,[],'first-render state/focus diverged from the original for these cities');
});
