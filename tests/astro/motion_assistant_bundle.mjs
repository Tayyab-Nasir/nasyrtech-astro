// Build only the small visitor fixture to memory. No Astro build, server, dist or cache writes.
import { build } from 'vite';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import config from '../../astro.config.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const [mode = 'candidate'] = process.argv.slice(2);
if (!['candidate', 'original'].includes(mode)) throw Error('Unknown fixture mode');
const src = path.resolve(root, mode === 'original' ? '../reference/92e3337/src' : 'src').replaceAll('\\', '/');
const runtime = src + '/astro/runtime';
const hasInstaller = ['.ts', '.tsx'].some(ext => existsSync(runtime + '/assistant' + ext));
// Inputs are separate chunks. Only the explicit worksheet fixture loads that React root.

const original = `import {createElement as h,useState} from 'react';import{createRoot}from'react-dom/client';import Launcher from '${src}/AssistantLauncher';import{SiteAnalytics,AnalyticsChoices}from'${src}/SiteAnalytics';
 function App(){const[intro,set]=useState(true);window.fixtureIntro=set;return h(SiteAnalytics,{page:location.pathname},h(Launcher,{ready:!intro}),...(document.body.dataset.pageKind==='privacy'?[h(AnalyticsChoices)]:[]))}createRoot(document.querySelector('#fixture-root')).render(h(App));`;
const active = mode === 'candidate' && hasInstaller;
const candidate = active ? `import {installAssistant} from '${runtime}/assistant';import {initState,setIntro} from '${runtime}/state';initState();setIntro(true);window.fixtureIntro=setIntro;window.fixtureInstall=installAssistant;installAssistant();` : 'window.fixtureIntro=()=>{};';
const entry = (mode === 'original' ? original : candidate) + `\nwindow.fixtureReady=true;`;
const worksheet = `import {createElement} from 'react';import{createRoot}from'react-dom/client';import{WorkflowWorksheet}from'${src}/WorkflowWorksheet';const slot=document.querySelector('#worksheet-fixture');createRoot(slot).render(createElement(WorkflowWorksheet,{contact:slot.dataset.innerContact}));`;
const plugin = {name:'assistant-fixture',enforce:'pre',resolveId(id){
 if (id.startsWith('fixture:')) return '\0'+id;
},load(id){return ({'\0fixture:entry':entry,'\0fixture:worksheet':worksheet})[id]}};
const input = {entry:'fixture:entry', ...(active?{worksheet:'fixture:worksheet'}:{})};
const result = await build({configFile:false,root,publicDir:false,logLevel:'error',plugins:[plugin,...(mode==='original'?[]:config.vite.plugins)],
 resolve:{dedupe:['react','react-dom','framer-motion']},build:{write:false,copyPublicDir:false,cssCodeSplit:true,minify:false,reportCompressedSize:false,rollupOptions:{input,output:{entryFileNames:'assets/[name].js',chunkFileNames:'assets/[name]-[hash].js'}}}});
const out=Array.isArray(result)?result[0].output:result.output;
const files = Object.fromEntries(out.map(o=>['/'+o.fileName,Buffer.from(o.type==='asset'?o.source:o.code).toString('base64')]));
const panel = out.filter(o=>o.type==='chunk'&&Object.keys(o.modules).some(m=>m.replaceAll('\\','/').endsWith('/src/AssistantPanel.tsx'))).map(o=>'/'+o.fileName);
const panelCSS = out.filter(o=>o.type==='asset'&&o.fileName.endsWith('.css')&&/\.nt-panel-header\s*\{/.test(String(o.source))).map(o=>'/'+o.fileName);
const unrelated = out.filter(o=>o.type==='chunk'&&Object.keys(o.modules).some(m=>/\/node_modules\/(gsap|three|fabric)\/|\/src\/(App|HomePage|InnerPages|content|service-offerings|showcase-content)\.[jt]sx?$/.test(m.replaceAll('\\','/')))).map(o=>'/'+o.fileName);
console.log(JSON.stringify({files,panel,panelCSS,unrelated,mode,hasInstaller:active,entryCSS:[...(out.find(o=>o.name==='entry')?.viteMetadata?.importedCss??[])]}));
