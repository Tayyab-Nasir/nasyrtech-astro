// Produce a memory-only ESM fixture for Playwright route.fulfill. No listen(), dist, deploy, or file output.
// The immutable interim HTML, its genuine form island, CSS, fonts and media are still served by the existing loopback mount.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url));
const dir=path.join(root,'__home_fixture');
const shell=process.argv.includes('--shell');
const isolated=process.argv.includes('--standin');
if(shell && isolated)throw Error('Use the real shared state/surface to exercise full shell integration.');
// Before the common modules exist this explicit seam tests only the real home components.
// It does not imitate a film, spring, scroll sequence, WebGL renderer, or project form.
const standin={name:'section-host-contract-only',setup(b){
  b.onResolve({filter:/^(?:(?:\.\/src\/astro\/runtime\/|\.\/)(?:state|surface)|fixture:host|fixture:state)$/},a=>{
    if(a.importer.includes('node_modules'))return;
    return {path:a.path.replace(/^.*[/:]/,''),namespace:'contract-seam'};
  });
  b.onLoad({filter:/.*/,namespace:'contract-seam'},a=>({loader:'tsx',resolveDir:root,contents:{
    state:`import {initialMotion,rememberMotion} from './src/astro/MotionPreference';
      let current={motion:false,intro:false};const listeners=new Set();
      export const getState=()=>current, subscribe=f=>(listeners.add(f),()=>listeners.delete(f));
      const sync=()=>{const v=initialMotion(); if(v!==current.motion){current={motion:v,intro:false};for(const f of listeners)f();}document.querySelector('#root [data-motion]').dataset.motion=v?'on':'off';};
      export const toggleMotion=()=>{rememberMotion(!current.motion);sync()};
      export function initState(){sync();matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',sync);}`,
    surface:`export function enhance(target,load,when='near'){for(const el of typeof target==='string'?document.querySelectorAll(target):[target]){
      let started=false;const start=()=>{if(started)return;started=true;io?.disconnect();Promise.all([import('fixture:host'),load()]).then(([h,render])=>h.mount(el,render));};
      const io=when==='now'?null:new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))start()},{rootMargin:'240px'});
      if(io){io.observe(el);el.addEventListener('focusin',start,{once:true});el.addEventListener('pointerenter',start,{once:true});}else start();}}`,
    host:`import {useSyncExternalStore} from 'react';import {createRoot} from 'react-dom/client';import {flushSync} from 'react-dom';import {MotionConfig} from 'framer-motion';import {MotionEnabled} from './src/astro/MotionPreference';import {getState,subscribe} from 'fixture:state';
      export function mount(el,render){const wrap=document.createElement('span');wrap.style.display='contents';wrap.dataset.astroSurface='ready';el.replaceWith(wrap);
      function View(){const s=useSyncExternalStore(subscribe,getState,getState);return <MotionEnabled.Provider value={s.motion}><MotionConfig reducedMotion={s.motion?'never':'always'}>{render(s)}</MotionConfig></MotionEnabled.Provider>;}
      const root=createRoot(wrap);flushSync(()=>root.render(<View/>));}`,
  }[a.path]}));
}};
const code=`
  import { initState } from './src/astro/runtime/state';
  import { installHome } from './src/astro/runtime/home';
  ${shell?"import { installShell } from './src/astro/runtime/shell';":''}
  document.body.dataset.pageKind = 'home';
  initState(); ${shell?'installShell();':''} installHome();`;
const result=await build({absWorkingDir:root,stdin:{contents:code,sourcefile:'entry.ts',loader:'ts',resolveDir:root},outdir:dir,bundle:true,write:false,platform:'browser',format:'esm',jsx:'automatic',splitting:true,minify:true,entryNames:'entry',chunkNames:'[name]-[hash]',loader:{'.css':'empty'},plugins:isolated?[standin]:[],define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent'});
process.stdout.write(JSON.stringify(Object.fromEntries(result.outputFiles.filter(o=>o.path.endsWith('.js')).map(o=>['/__home_fixture/'+path.relative(dir,o.path).replaceAll('\\','/'),o.text]))));
