import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { setTimeout as delay } from 'node:timers/promises';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { installInner } from '../../src/astro/runtime/inner.ts';
import { setMotion, setIntro } from '../../src/astro/runtime/state.ts';

// Node does not execute stylesheet imports. SSR and interaction registration
// are real; only viewport geometry and the browser animation timeline are ports.
registerHooks({load(url, context, next){return url.split('?')[0].endsWith('.css')
  ? {format:'module',source:'export {};',shortCircuit:true} : next(url,context);}});
const {ConceptIdentity}=await import('../../src/ConceptIdentity.tsx');
const {MotionEnabled}=await import('../../src/astro/MotionPreference.tsx');
const selector='.concept-wordmark-panel img';
async function until(check){for(let n=0;n<200;n++){if(check())return;await delay(5);}assert.ok(check(),'optional registration never became observable');}
function fixture(index=0) {
  const html=renderToStaticMarkup(h(MotionEnabled.Provider,{value:false},h(ConceptIdentity,{index})));
  const dom=new JSDOM(`<body data-page-kind="case" data-page-index="${index}"><main id="main">${html}</main></body>`,{url:'https://local.invalid/case-studies/',pretendToBeVisual:true});
  const w=dom.window, doc=w.document, ios=[], calls=[];
  class Observer {
    targets=new Set(); constructor(fn,options={}){this.fn=fn;this.options=options;ios.push(this);}
    observe=el=>this.targets.add(el); unobserve=el=>this.targets.delete(el); disconnect=()=>this.targets.clear();
  }
  w.IntersectionObserver=Observer;
  w.matchMedia=q=>({matches:false,media:q,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});
  for(const k of ['Element','HTMLElement','SVGElement','HTMLInputElement','HTMLTextAreaElement','HTMLSelectElement','Node','Event','MouseEvent','KeyboardEvent','document','location','localStorage','IntersectionObserver'])globalThis[k]=w[k];
  Object.assign(globalThis,{window:w,getComputedStyle:w.getComputedStyle.bind(w),requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w)});
  w.Element.prototype.animate=function(frames,options){const a={node:this,frames,options,cancelled:false,cancel(){this.cancelled=true;}};calls.push(a);return a;};
  const saved=doc.querySelector(selector), section=saved.closest('section');
  const emit=ratio=>{for(const io of [...ios])for(const el of [...io.targets])io.fn([{target:el,isIntersecting:ratio>0,intersectionRatio:ratio}],io);};
  return {doc,saved,section,calls,ios,emit,registered:()=>ios.some(io=>io.targets.has(saved)||io.targets.has(section)),snapshot:()=>{const current=doc.querySelector(selector);return {connected:saved.isConnected,same:saved===current,currentConnected:current?.isConnected,matchingSource:saved.getAttribute('src')===current?.getAttribute('src'),originalAnimations:calls.filter(a=>a.node===saved).length};}};
}

test('VORA first entry: original img stays connected and receives the authored one-shot reveal',async()=>{
  const f=fixture(), before=f.section.outerHTML; setMotion(true);setIntro(false);installInner();await until(f.registered);
  f.emit(.69); f.emit(.7); await until(()=>!f.saved.isConnected || f.calls.some(a=>a.node===f.saved));
  const state=f.snapshot(); console.log('concept first entry:',JSON.stringify(state));
  assert.deepEqual(state,{connected:true,same:true,currentConnected:true,matchingSource:true,originalAnimations:1});
  const a=f.calls.find(a=>a.node===f.saved);
  assert.deepEqual(a.frames.map(k=>Number(k.opacity)),[0,1]);
  assert.deepEqual(a.frames.map(k=>k.transform),['translateY(28px)','translateY(0px)']);
  assert.equal(a.options.duration,1400); assert.equal(a.options.easing.replace(/\s/g,''),'cubic-bezier(0.22,1,0.36,1)');
  f.emit(0); f.emit(1); assert.equal(f.calls.length,1,'scrolling back must not restart');
  assert.equal(f.section.outerHTML,before,'copy, markup, image attributes and resting style must not change');
  setMotion(false);assert.ok(a.cancelled,'pause must return the original still');
});

test('below threshold, OS/site still mode and intro never start a wordmark animation',async()=>{
  const f=fixture(1);setMotion(true);setIntro(false);installInner();await until(f.registered);
  f.emit(.69);assert.equal(f.calls.length,0);setMotion(false);f.emit(1);assert.equal(f.calls.length,0);
  f.emit(0);setIntro(true);setMotion(true);f.emit(1);assert.equal(f.calls.length,0);
  setIntro(false);await until(()=>f.calls.some(a=>a.node===f.saved));assert.equal(f.calls.length,1);setMotion(false);
});
