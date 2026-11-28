// Compile only the shell test entry; no Astro build, listener, or shared dist.
import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const mode = process.argv[2] ?? 'real';
if (mode !== 'real') throw Error('The release fixture uses the real common state and React surface.');
const outdir = path.resolve(root, '../evidence/motion-release/shell/fixture-real');
const result = await build({absWorkingDir:root, outdir, entryNames:'entry',chunkNames:'[name]-[hash]',bundle:true,splitting:true,
 format:'esm',platform:'browser',target:'es2022',jsx:'automatic',minify:true,metafile:true,loader:{'.css':'empty'},
 define:{'process.env.NODE_ENV':'"production"'},
 stdin:{sourcefile:'entry.ts',resolveDir:root,contents:`import {initState} from './src/astro/runtime/state';import {installShell} from './src/astro/runtime/shell';export {scrollToY} from './src/astro/runtime/state';
 document.body.dataset.pageKind=location.pathname==='/'?'home':'inner';initState();installShell();`}});
await mkdir(outdir,{recursive:true});
const chunks=Object.entries(result.metafile.outputs).map(([file,v])=>({name:path.basename(file),bytes:v.bytes,imports:v.imports.map(i=>({name:path.basename(i.path),kind:i.kind})),libraries:[...new Set(Object.entries(v.inputs).filter(([,i])=>i.bytesInOutput>0).map(([n])=>n.match(/node_modules\/(react-dom|react|framer-motion|motion-dom|gsap|lenis|three|@react-three\/fiber)\//)?.[1]).filter(Boolean))],inputs:Object.keys(v.inputs).filter(n=>n.startsWith('src/astro/runtime/shell')||n.includes('BrandDepthScene.tsx')||n.includes('BrandIntro.tsx'))}));
await writeFile(path.join(outdir,'chunks.json'),JSON.stringify({mode,chunks},null,2));
console.log(JSON.stringify({mode,outdir,chunks:chunks.length,entryBytes:chunks.find(c=>c.name==='entry.js').bytes,bytes:chunks.reduce((n,c)=>n+c.bytes,0)}));
