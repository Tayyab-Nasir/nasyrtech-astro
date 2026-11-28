// No installs, listeners or writes. Compare actual generated source HTML and the real esbuild import graph.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';
import path from 'node:path';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(import.meta.url);
const baseline = '89bd1e255c9c5facbb2c38ce4e4913ccc60421e6';
const noCSS = { name:'existing-source-css', setup(b){
  b.onResolve({ filter:/\.css$/ },() => ({path:'original-site-css',namespace:'css-in-document'}));
  b.onLoad({filter:/.*/,namespace:'css-in-document'},()=>({contents:'',loader:'js'}));
} };

test('source home still produces the same full fallback tree with the untouched project form slot', async () => {
  const previous = execFileSync('git',['show',`${baseline}:src/HomePage.tsx`],{cwd:root,encoding:'utf8'});
  const oldHome = { name:'accepted-home',setup(b){
    b.onResolve({filter:/^accepted-home$/},()=>({path:'HomePage.tsx',namespace:'accepted-home'}));
    b.onLoad({filter:/.*/,namespace:'accepted-home'},()=>({contents:previous,loader:'tsx',resolveDir:path.join(root,'src')}));
  }};
  const {outputFiles}=await build({absWorkingDir:root,stdin:{contents:`
    import {renderToString} from 'react-dom/server';
    import AcceptedHome from 'accepted-home';
    import Home from './src/HomePage';
    import {MotionEnabled} from './src/astro/MotionPreference';
    import {WidgetContext} from './src/astro/WidgetSlot';
    export const render=()=>[AcceptedHome,Home].map(Body=>renderToString(<MotionEnabled.Provider value={false}><WidgetContext.Provider value={<template data-project-widget=""/>}><Body intro={false} motion={false} toggleMotion={()=>{}}/></WidgetContext.Provider></MotionEnabled.Provider>));`, loader:'tsx',resolveDir:root},bundle:true,jsx:'automatic',write:false,platform:'node',format:'cjs',external:['react','react-dom','three','@react-three/fiber'],plugins:[oldHome,noCSS],logLevel:'silent'});
  // Only locally compiled project bytes and the pinned git blob execute; no HTTP or user-supplied code.
  const mod={exports:{}};compileFunction(outputFiles[0].text,['require','module','exports'])(require,mod,mod.exports);
  const [before,after]=mod.exports.render();
  assert.ok(after===before,`The complete source-rendered home changed. First difference: ${[...before].findIndex((c,i)=>after[i]!==c)}.`);
  assert.equal(after.split('<template data-project-widget=""></template>').length,2);
  assert.ok(after.includes('id="hero-title"')&&after.includes('id="service-copy-ai-automation"')&&after.includes('id="faq-question-1"'));
});

// Colon-separated display classes are not chunk boundaries. Follow actual ESM *static* edges.
function staticInputs(outputs, first) {
  const seen=new Set(), inputs=new Set();
  function visit(key){if(seen.has(key))return;seen.add(key);const o=outputs[key];assert.ok(o,key);
    for(const [p,v] of Object.entries(o.inputs))if(v.bytesInOutput>0)inputs.add(p);
    for(const i of o.imports)if(!i.external&&i.kind!=='dynamic-import')visit(i.path);
  } visit(first);return [...inputs].map(p=>p.replaceAll('\\','/'));
}
const catalogue=/src\/(?:routes|content|service-offerings|pricing-data|showcase-content|market-index|market-photos|project-expansion)\.ts$/;
const belowfold=/src\/(?:CaseStudies|ServicesGallery|AboutSection|ScrollSignature|InteractiveBrand|BrandDepthScene|ProcessSection|FAQSection|ContactSection)\.tsx$/;

test('home installer is dormant off-route and keeps the hero and ticker independent of below-fold collections', async () => {
  const entry='src/astro/runtime/home.ts';
  assert.ok(existsSync(path.join(root,entry)),'Static home markup exists but has no scoped home runtime.');
  // Observe registration only. Do not substitute renderers, original components, or media in behavioral tests.
  const capture={name:'capture-registration',setup(b){
    b.onResolve({filter:/^\.\/surface$/},()=>({path:'surface',namespace:'registration'}));
    b.onLoad({filter:/.*/,namespace:'registration'},()=>({contents:'export function enhance(target, load, when="near") { globalThis.__homeRegistrations.push([target,load,when]); }'}));
  }};
  const stubState={name:'common-state-contract',setup(b){
    b.onResolve({filter:/^\.\/state$/},()=>({path:'state',namespace:'state-contract'}));
    b.onLoad({filter:/.*/,namespace:'state-contract'},()=>({contents:'export function toggleMotion(){}; export const getState=()=>({motion:true,intro:false}); export const subscribe=()=>()=>{};'}));
  }};
  const data=await build({absWorkingDir:root,entryPoints:{installer:entry},outdir:'.in-memory-home-contract',bundle:true,write:false,platform:'browser',format:'esm',splitting:true,minify:true,jsx:'automatic',metafile:true,plugins:[capture,stubState,noCSS],logLevel:'silent'});
  const outputs=data.metafile.outputs, list=Object.entries(outputs), byEntry=s=>list.find(([,v])=>v.entryPoint?.replaceAll('\\','/').endsWith(s))?.[0];
  const installer=byEntry('/home.ts');assert.ok(installer);
  const initial=staticInputs(outputs,installer);
  assert.ok(!initial.some(x=>x.startsWith('node_modules/react')||catalogue.test(x)||belowfold.test(x)),`Installer pulled content or UI eagerly: ${initial}`);
  for(const part of ['/home-hero.tsx','/home-ticker.tsx']){
    const chunk=byEntry(part);assert.ok(chunk,`Missing real independent boundary for ${part}`);
    const bad=staticInputs(outputs,chunk).filter(x=>catalogue.test(x)||belowfold.test(x));assert.deepEqual(bad,[],`Visible ${part} pulled in deferred content`);
  }
  for(const file of ['CaseStudies','ServicesGallery','AboutSection','ScrollSignature','ProcessSection','FAQSection'])assert.ok(byEntry('/'+file+'.tsx'),`${file} has no independent dynamic boundary`);
  for(const p of Object.keys(data.metafile.inputs))assert.doesNotMatch(p.replaceAll('\\','/'),/src\/(?:HomePage|App|InnerPages|ContactSection|astro\/ContactForm)\.tsx$/);
  // Evaluate the installer with a non-home document only. No React imports or real DOM may be needed to return.
  const cjs=await build({absWorkingDir:root,entryPoints:[entry],bundle:true,format:'cjs',platform:'node',packages:'external',write:false,plugins:[capture,stubState,noCSS],jsx:'automatic',logLevel:'silent'});
  const g={__homeRegistrations:[]},d={body:{dataset:{pageKind:'resource-article'}}};const mod={exports:{}};
  compileFunction(cjs.outputFiles[0].text,['require','module','exports','globalThis','document'])(require,mod,mod.exports,g,d);
  mod.exports.installHome();assert.deepEqual(g.__homeRegistrations,[]);
});
