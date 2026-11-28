// Same browser ESM split as the home fixture. CSS is tested by the separate real Vite build.
import {build} from 'esbuild';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url));
const entry=`import {installAssistant} from './src/astro/runtime/assistant';import {initState,setIntro} from './src/astro/runtime/state';
  initState();setIntro(true);window.fixtureIntro=setIntro;installAssistant();window.fixtureReady=true;
  window.fixtureReactShape=async()=>{const m=await import('react');return{keys:Object.keys(m),named:typeof m.createElement,viaDefault:typeof m.default?.createElement}};`;
const result=await build({absWorkingDir:root,stdin:{contents:entry,sourcefile:'entry.ts',loader:'ts',resolveDir:root},outdir:path.join(root,'__assistant_memory_only'),bundle:true,write:false,platform:'browser',format:'esm',jsx:'automatic',splitting:true,minify:true,entryNames:'entry',chunkNames:'[name]-[hash]',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent'});
const files=Object.fromEntries(result.outputFiles.map(o=>['/assets/'+path.basename(o.path),Buffer.from(o.contents).toString('base64')]));
console.log(JSON.stringify({files,mode:'split-esm',hasInstaller:true,panel:[],panelCSS:[],unrelated:[],entryCSS:[]}));
