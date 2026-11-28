// Compile the real route, split installer/atlas/renderer and read-only reference in memory.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { compileFunction } from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { uiPrelude } from '../../scripts/astro/ui-prelude.mjs';

const repo=fileURLToPath(new URL('../../',import.meta.url));
const ref=path.resolve(repo,'../reference/92e3337');
const reviewed=process.argv.includes('--reviewed');
const coldReviewed=process.argv.includes('--baseline-06adced');
assert.ok(!(reviewed && coldReviewed),'choose one historical baseline');
const old=reviewed?'3c86c359a943b0aaedd5ce59b186818ca914fb12':coldReviewed?'06adced10e4757076c18c1a2188b5cf96fca56b5':null;
const originalFile=rel=>execFileSync('git',['show',`${old}:${rel}`],{cwd:repo,encoding:'utf8'});
const plugins=old?[{name:'reviewed-atlas',setup(b){b.onLoad({filter:/[\\/](?:ServiceAreasPage|inner-area-atlas)\.tsx$/},a=>({contents:originalFile(path.relative(repo,a.path).replaceAll('\\','/')),loader:'tsx',resolveDir:path.dirname(a.path)}));}}]:[];
const common={bundle:true,write:false,jsx:'automatic',target:'es2022',logLevel:'silent',plugins,loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}};
async function nodeSource(contents,resolveDir){
  const r=await build({...common,stdin:{contents,resolveDir,loader:'tsx'},platform:'node',format:'cjs',mainFields:['module','main'],external:['react','react-dom','three','fabric','@react-three/fiber']});
  const m={exports:{}};compileFunction(r.outputFiles[0].text,['module','exports','require'])(m,m.exports,createRequire(import.meta.url));return m.exports;
}
const {expected}=await nodeSource(`import {markets,marketCountries,marketPath} from './src/market-index';import {marketCoordinates} from './src/market-geography';import {coordinateLabel} from './src/location-cartography';
export const expected=marketCountries.flatMap(country=>markets.filter(m=>m.country===country).map(m=>({slug:m.slug,href:marketPath(m.slug),name:'Explore guide for '+m.city,place:m.city+' / '+country,focus:m.focus,coordinates:(coordinateLabel(marketCoordinates[m.slug])+' · GeoNames, '+m.city+' coordinates').replace(/\\s+/g,' '),citation:'https://www.geonames.org/'+marketCoordinates[m.slug].geoname+'/'})));`,ref);
const {render}=await nodeSource(`import {renderToString} from 'react-dom/server';import {resolvePage} from './src/routes';import InnerPages from './src/InnerPages';import {MotionEnabled} from './src/astro/MotionPreference';
export function render(path){return renderToString(<MotionEnabled.Provider value={false}><InnerPages page={resolvePage(path)} ready/></MotionEnabled.Provider>)}`,repo);
const route='/service-areas/',pages=Object.fromEntries([route,route+'dubai/',route+'toronto/'].map(p=>[p,render(p)]));
const split=await build({...common,absWorkingDir:repo,stdin:{contents:`import './src/astro/runtime/boot';`,resolveDir:repo,sourcefile:'entry.ts'},platform:'browser',format:'esm',splitting:true,minify:true,metafile:true,outdir:'in-memory',entryNames:'entry',chunkNames:'[name]-[hash]'});
const assets=Object.fromEntries(split.outputFiles.map(f=>[path.basename(f.path),f.text]));
const leaf=Object.entries(split.metafile.outputs).filter(([,v])=>v.entryPoint==='src/astro/runtime/inner-area-atlas.tsx').map(([p])=>path.basename(p));
assert.equal(leaf.length,1,'hold the atlas component itself, not the globe renderer');
// The reviewed candidate has no parser-time entry: exercise that behavior, not a missing-file exception.
const prelude=reviewed?'':coldReviewed?(await build({...common,stdin:{contents:originalFile('src/astro/native/atlas-start.ts'),resolveDir:repo,loader:'ts'},format:'iife',platform:'browser',minify:true})).outputFiles[0].text:await uiPrelude('atlas-start');
const css=(await Promise.all(['locations.css','service-areas.css'].map(f=>readFile(path.join(repo,'src',f),'utf8')))).join('\n');
process.stdout.write(JSON.stringify({pages,assets,leaf:leaf[0],prelude,expected,css}));
