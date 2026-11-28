import { build } from 'esbuild';
import { createHash } from 'node:crypto';

let compiled;
// Standalone classic script, installed before a project link can be used.
// Compile the same real market/campaign helpers as the React widgets, not a
// second inlined table or second implementation of their URL rules.
export function contextAsset() {
  return compiled ??= build({entryPoints:['src/astro/contextual-links.ts'], bundle:true,write:false,
    format:'iife',platform:'browser',target:'es2022',minify:true,logLevel:'silent'}).then(result=>{
    const bytes=result.outputFiles[0].contents;
    const hash=createHash('sha256').update(bytes).digest('hex').slice(0,16);
    return {name:`project-context-${hash}.js`,bytes};
  });
}
