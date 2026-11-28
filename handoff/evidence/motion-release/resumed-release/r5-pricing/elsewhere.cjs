// Additional regression control, separate from the unmodified independent probe checks.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createRequire} = require('node:module');
const {pathToFileURL} = require('node:url');
const {createHash} = require('node:crypto');
const W = process.cwd(), M = path.join(__dirname,'final/mini');
const req = createRequire(path.join(W,'package.json'));
for (const guard of [path.join(W,'scripts/astro/loopback-only.cjs'),path.join(__dirname,'../r4-parent/no-sockets.cjs')]) assert.ok(require.cache[require.resolve(guard)]);
assert.equal(process.env.ASTRO_TELEMETRY_DISABLED,'1');
const {JSDOM,VirtualConsole} = req('jsdom'), {act} = req('react');
const doc = fs.readFileSync(path.join(W,'dist/client/pricing/index.html'),'utf8');
const start = doc.indexOf('<astro-island',doc.indexOf('data-pricing-entry'));
const island = doc.slice(start,doc.indexOf('</astro-island>',start)+15);
assert.equal(createHash('sha256').update(island).digest('hex'),'d297a86d31c67bf0b5b7d9e96f53d22c5eb6949f1154429186cfe897133b02fc');
const code = req('esbuild').buildSync({stdin:{resolveDir:M,contents:`export {nativePricingBoot} from './src/astro/pricing-views.server';export {default as Component} from './src/astro/PricingIsland';export {default as directive} from './src/astro/pricing-native';`},nodePaths:[path.join(W,'node_modules')],platform:'node',format:'cjs',jsx:'automatic',mainFields:['module','main'],external:['react','react-dom','esbuild'],bundle:true,write:false});
const m = {exports:{}};
// Evaluate only in-memory compiler output from the locally pinned source; no visitor-controlled code.
require('node:vm').compileFunction(code.outputFiles[0].text,['module','exports','require'])(m,m.exports,req);
const {nativePricingBoot,Component,directive} = m.exports;
const marker = '<div class="pricing-scope-note">', toggle = '.pricing-compare-toggle';
assert.equal(island.split(marker).length,2);
const html = '<button type="button" data-outside>Outside witness</button><div data-pricing-entry style="display:contents"><script>'+nativePricingBoot(M)+'</script>'+island.replace(marker,'<script>window.cut()</script>'+marker)+'<script>document.currentScript.parentElement.pricingInitialize()</script></div>';
(async()=>{
  const client = (await import(pathToFileURL(req.resolve('@astrojs/react/client.js')).href)).default;
  for (const [method,selector] of [['programmatic','[data-outside]'],['pointer','#pricing-category-0'],['programmatic','body'],['Space',toggle]]) {
    const errors=[],phases=[],compareFocusEvents=[]; const vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));
    const check = (d,phase)=>{const node=d.querySelector(selector);assert.equal(d.activeElement,node,phase+' current focus');assert.equal(d.activeElement===d.querySelector(toggle),method==='Space');assert.equal(d.querySelector(toggle).getAttribute('aria-expanded'),'true');phases.push([phase,node.matches(toggle)?'Compare':node.id||node.tagName]);};
    const space = w=>{const b=w.document.activeElement;assert.equal(b.tagName,'BUTTON');for(const type of ['keydown','keyup'])assert.ok(b.dispatchEvent(new w.KeyboardEvent(type,{key:' ',bubbles:true,cancelable:true})));b.click();};
    const dom = new JSDOM(html,{url:'http://127.0.0.1/pricing/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.cut=()=>{
      const d=w.document, old=d.querySelector(toggle);assert.equal(d.querySelector('.pricing-scope-note'),null);assert.equal(old.disabled,false);assert.equal(old.getAttribute('aria-expanded'),'false');
      d.querySelector(selector).focus();assert.equal(d.activeElement,d.querySelector(selector));
      d.addEventListener('focusin',e=>{if(e.target.matches(toggle))compareFocusEvents.push(e.target.getAttribute('aria-expanded'));});
      if(method==='Space')space(w);else if(method==='programmatic')old.click();else old.dispatchEvent(new w.MouseEvent('click',{button:0,detail:1,bubbles:true,cancelable:true}));
      assert.equal(old.isConnected,false);check(d,'first');
    };}});
    const w=dom.window,d=w.document,i=d.querySelector('astro-island');assert.deepEqual(errors,[]);check(d,'postTail');
    assert.equal(i.lastChild.nodeValue,'astro:end');i.lastChild.remove();w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=()=>{};
    const g={window:w,document:d,location:w.location,HTMLElement:w.HTMLElement,Element:w.Element,Event:w.Event,CustomEvent:w.CustomEvent,KeyboardEvent:w.KeyboardEvent,SVGElement:w.SVGElement,IntersectionObserver:class{observe(){}unobserve(){}disconnect(){}},requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w),getComputedStyle:w.getComputedStyle.bind(w),fetch:()=>new Promise(()=>{}),IS_REACT_ACT_ENVIRONMENT:true};
    const saved = new Map();for(const [k,v] of Object.entries(g)){saved.set(k,Object.getOwnPropertyDescriptor(globalThis,k));Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});}
    try {
      let ready=0;d.querySelector('[data-pricing-entry]').addEventListener('pricing:ready',()=>{ready++;check(d,'ready-event');});
      await act(async()=>directive(async()=>async()=>{await client(i)(Component,JSON.parse(i.getAttribute('props')),{},{client:i.getAttribute('client')});i.removeAttribute('ssr');},JSON.parse(i.getAttribute('opts')),i));
      assert.equal(ready,1);check(d,'afterReady');assert.deepEqual(errors,[]);assert.equal(phases.length,4);
      assert.deepEqual(compareFocusEvents,method==='Space'?['true']:[]);
      if(method==='Space'){await act(async()=>space(w));assert.equal(d.activeElement,d.querySelector(toggle));assert.equal(d.activeElement.getAttribute('aria-expanded'),'false');}
      console.log('FOCUS',JSON.stringify({method,selector,phases,compareFocusEvents}));await act(async()=>i.dispatchEvent(new w.Event('astro:unmount')));
    } finally {w.close();for(const [k,v] of saved)v?Object.defineProperty(globalThis,k,v):delete globalThis[k];}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
