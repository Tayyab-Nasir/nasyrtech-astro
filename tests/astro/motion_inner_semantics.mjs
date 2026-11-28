// Compare sampled source-rendered inner editorial and fallback content, not framework markup or shell state.
// No HTTP request, listener, Astro build, original modification, or snapshot update.
import {build} from 'esbuild';
import {parseFragment} from 'parse5';
import fs from 'node:fs/promises';
import path from 'node:path';
import Module from 'node:module';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),root=path.dirname(repo),incumbent=path.join(root,'reference/92e3337'),out=path.join(root,'evidence/motion-release/inner');
const candidates=JSON.parse(gunzipSync(await fs.readFile(path.join(out,'fixture/pages.json.gz'))));
const original=await build({absWorkingDir:incumbent,stdin:{contents:`
  import React from 'react';import {renderToString} from 'react-dom/server';
  import {MotionExperience} from './src/MotionExperience';import InnerPages from './src/InnerPages';import {resolvePage} from './src/routes';
  export function page(path:string){return renderToString(<MotionExperience enabled={false}><div data-proof-root=""><InnerPages page={resolvePage(path)} ready/></div></MotionExperience>);}`,
  resolveDir:incumbent,sourcefile:'original-inner-in-memory.tsx',loader:'tsx'},bundle:true,write:false,jsx:'automatic',format:'cjs',platform:'node',target:'es2022',mainFields:['module','main'],external:['react','react-dom','react-dom/server','three','@react-three/fiber','fabric'],loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent'});
const fname=path.join(repo,'tests/astro/inner-semantic-in-memory.cjs'),m=new Module(fname);m.filename=fname;m.paths=Module._nodeModulePaths(repo);m._compile(original.outputFiles[0].text,fname);
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const norm=x=>x.replace(/\s+/g,' ').trim();
function locate(node,pred){if(pred(node))return node;for(const c of node.childNodes??[]){const found=locate(c,pred);if(found)return found;}}
const attr=(el,key)=>el.attrs?.find(a=>a.name===key)?.value;
const fields={a:['href','target','rel','download','aria-label','aria-describedby'],img:['src','srcset','sizes','alt','width','height','loading','decoding','fetchpriority'],video:['src','poster','controls','muted','loop','preload','playsinline','aria-label'],source:['src','type'],track:['kind','srclang','label','src','default'],button:['type','disabled','aria-label','aria-controls','aria-expanded','aria-pressed'],input:['type','name','value','checked','placeholder','aria-label','min','max','step','maxlength'],select:['name','aria-label'],option:['value','selected'],details:['open'],label:['for'],time:['datetime']};
function editorial(node){
  const data={text:[],controls:[],images:[],audioVideo:[],semantics:[],jsonLd:[]};
  function walk(n){const tag=n.tagName;if(tag==='script'){if(attr(n,'type')==='application/ld+json')data.jsonLd.push(JSON.parse(n.childNodes.map(x=>x.value??'').join('')));return;}if(['svg','style','noscript','link','template'].includes(tag))return;
    if(n.nodeName==='#text'){data.text.push(n.value);return;}
    if(tag&&fields[tag]){const row=[tag,...fields[tag].map(k=>attr(n,k)??null)];(tag==='img'?data.images:['video','source','track'].includes(tag)?data.audioVideo:data.controls).push(row);}
    if(tag&&(/^(h[1-6]|address|article|figure|figcaption|nav|summary|blockquote|table|th|caption)$/.test(tag)||attr(n,'role'))){data.semantics.push([tag,attr(n,'role')??null,attr(n,'aria-label')??null]);}
    for(const c of n.childNodes??[])walk(c);
  }walk(node);data.text=norm(data.text.join(' '));return data;
}
const rows=[];for(const [url,fixture] of Object.entries(candidates)){
  const old=parseFragment(m.exports.page(url)),next=parseFragment(`<div data-proof-root="">${fixture.markup}</div>`);
  // The project form is owned by Task 1. The sibling standard FAQ is the inner owner's boundary on /contact/.
  const pred=n=>url==='/contact/'?attr(n,'id')==='faq':attr(n,'data-proof-root')!==undefined;
  const l=locate(old,pred),r=locate(next,pred);assert.ok(l&&r,`missing scope ${url}`);
  const expected=editorial(l),actual=editorial(r),results={};
  for(const key of Object.keys(expected)){
    const a=expected[key],b=actual[key];const good=hash(a)===hash(b);
    results[key]={equal:good,reference:hash(a),candidate:hash(b),items:a.length};
    if(!good){if(typeof a==='string'){let i=0;while(i<Math.min(a.length,b.length)&&a[i]===b[i])i++;results[key].first={index:i,reference:a.slice(Math.max(0,i-25),i+55),candidate:b.slice(Math.max(0,i-25),i+55)};}else{const i=Array.from({length:Math.max(a.length,b.length)},(_,i)=>i).find(i=>JSON.stringify(a[i])!==JSON.stringify(b[i]));results[key].first={index:i,reference:a[i],candidate:b[i]};}}
  }
  rows.push({url,scope:url==='/contact/'?'#faq':'all inner route content',results});
}
const issues=rows.flatMap(x=>Object.entries(x.results).filter(([,r])=>!r.equal).map(([field,r])=>({url:x.url,field,first:r.first})));
await fs.writeFile(path.join(out,'sampled-source-semantics.json'),JSON.stringify({reference:'reference/92e3337',equal:!issues.length,paths:rows.length,fields:['static text','links & controls','responsive images','media/tracks','semantic tags & roles','parsed FAQ JSON-LD'],rows,issues},null,2));
console.log(`${rows.length} sampled paths, ${issues.length} semantic differences`);if(issues.length){console.error(JSON.stringify(issues.slice(0,4),null,2));process.exitCode=1;}
