// Serverless feature fixture: React SSR of selected ORIGINAL route components,
// plus the candidate's inner installer and actual shared surface/state modules.
// Not an Astro build, deployment, listener, golden snapshot or performance test.
import {build} from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import Module from 'node:module';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';

const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const root=path.dirname(repo),evidence=path.join(root,'evidence/motion-release/inner'),out=path.join(evidence,'fixture');
const sample=['/locations/','/service-areas/','/portfolio/','/services/','/services/game-ui-ux/','/services/workflow-automation/','/services/ai-automation/','/services/3d-product-animation/','/case-studies/tesla-cybertruck/','/case-studies/email-outreach/','/service-areas/toronto/','/case-studies/','/service-areas/austin/','/about/','/contact/','/resources/sports-club-website-redesign/','/resources/regional-launch-checklist/'];
await fs.mkdir(out,{recursive:true});
const common={absWorkingDir:repo,bundle:true,logLevel:'silent',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},loader:{'.css':'empty'},target:'es2022'};
async function moduleFor(source,dirname=repo){
  const result=await build({...common,stdin:{contents:source,resolveDir:dirname,sourcefile:'inner-ssr.tsx',loader:'tsx'},write:false,platform:'node',format:'cjs',external:['react','react-dom','react-dom/server','three','@react-three/fiber','fabric'],mainFields:['module','main']});
  const file=path.join(repo,'tests/astro/inner-in-memory.cjs'),m=new Module(file);m.filename=file;m.paths=Module._nodeModulePaths(repo);m._compile(result.outputFiles[0].text,file);return m.exports;
}
const manifestSource=`import {pages,resolvePage} from './src/routes'; export const manifest=[...pages,resolvePage('/404/')].map(({path,kind,index})=>({path,kind,index}));`;
const ref=(await moduleFor(manifestSource,path.join(root,'reference/92e3337'))).manifest;
const mod=await moduleFor(`${manifestSource}
 import React from 'react'; import { renderToString } from 'react-dom/server';
 import InnerPages from './src/InnerPages';import {MotionEnabled} from './src/astro/MotionPreference';
 export function render(path:string){const page=resolvePage(path);return {kind:page.kind,index:page.index,markup:renderToString(<MotionEnabled.Provider value={false}><InnerPages page={page} ready/></MotionEnabled.Provider>)};}`);
assert.deepEqual(mod.manifest,ref,'independent incumbent canonical kind/index differs');
const selected=Object.fromEntries(sample.map(p=>[p,mod.render(p)]));
await fs.writeFile(path.join(out,'pages.json.gz'),gzipSync(JSON.stringify(selected)));
await fs.writeFile(path.join(evidence,'routes.json'),JSON.stringify(ref.filter(x=>x.kind!=='home'),null,2));
const result=await build({...common,stdin:{contents:`import {initState} from './src/astro/runtime/state'; import {installInner} from './src/astro/runtime/inner';initState();installInner();`,resolveDir:repo,sourcefile:'inner-fixture-entry.ts'},platform:'browser',format:'esm',splitting:true,minify:true,write:false,metafile:true,outdir:path.join(out,'assets'),entryNames:'entry',chunkNames:'[name]-[hash]'});
await fs.mkdir(path.join(out,'assets'),{recursive:true});
const meta={};for(const [name,value] of Object.entries(result.metafile.outputs)){const key=path.basename(name);meta[key]={bytes:value.bytes,imports:value.imports.map(x=>({...x,path:path.basename(x.path)})),inputs:Object.entries(value.inputs).filter(([,v])=>v.bytesInOutput>0).map(([name])=>name.replaceAll('\\','/'))};}
for(const file of result.outputFiles)await fs.writeFile(path.join(out,'assets',path.basename(file.path)+'.gz'),gzipSync(file.contents));
const forbidden=[...new Set(Object.values(meta).flatMap(c=>c.inputs).filter(i=>/(?:^|\/)src\/(?:InnerPages\.tsx|routes\.ts|App\.tsx|CatalogPages\.tsx|pricing-data\.ts|service-offerings\.ts|market-briefs\.ts|content\.ts|showcase-content\.ts|project-expansion\.ts|media-catalog\.ts)$/.test(i)))];
await fs.writeFile(path.join(out,'chunks.json.gz'),gzipSync(JSON.stringify(meta)));
assert.deepEqual(forbidden,[],'a client chunk includes a whole route/catalog: '+forbidden.join(', '));
const summary={renderer:'real shared state + surface, local SSR fixture, no listener',canonical:ref.length-1,notFound:1,sampled:sample.length,clientChunks:Object.keys(meta).length,entryImports:meta['entry.js'].imports.filter(i=>i.kind==='import-statement'),forbiddenClientModules:[]};
await fs.writeFile(path.join(evidence,'fixture-build.json'),JSON.stringify(summary,null,2));console.log(summary);
