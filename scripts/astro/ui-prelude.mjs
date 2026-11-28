import { build } from 'esbuild';

const cache=new Map();
// Small parser-time scripts, not React or a route bundle. Keep them local to the
// documents with the matching controls; browser globals are not needed at build time.
export function uiPrelude(name) {
  if(!['cold-buttons','privacy-start','worksheet-start','atlas-start'].includes(name))throw new Error('Unknown UI prelude');
  // build.mjs pins cwd to the project. import.meta.url belongs to Astro's
  // generated SSR chunk during prerender, not to this source directory.
  if(!cache.has(name)) cache.set(name,build({entryPoints:[`src/astro/native/${name}.ts`],bundle:true,write:false,format:'iife',platform:'browser',target:'es2022',minify:true,legalComments:'none',logLevel:'silent'}).then(r=>{
    const source=r.outputFiles[0].text.trim();if(/<\/script/i.test(source)) throw new Error('Unsafe inline script delimiter');return source;
  }));
  return cache.get(name);
}
