// Offline: compile the actual route's pricing wrapper, run its parser script, hold
// the real directive's loader, then hydrate the real SSR component in a DOM.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {compileFunction} from 'node:vm';
import {transform as astroCompile} from '@astrojs/compiler';
import {experimental_AstroContainer as Container} from 'astro/container';
import {build,transform} from 'esbuild';
import {JSDOM} from 'jsdom';
import {act,createElement} from 'react';
import {renderToString} from 'react-dom/server';
import reactClient from '@astrojs/react/client.js';

const repo=fileURLToPath(new URL('../../',import.meta.url));
const require=createRequire(import.meta.url);
function load(code){const m={exports:{}};compileFunction(code,['module','exports','require'])(m,m.exports,require);return m.exports;}
const code=await build({stdin:{contents:`export {default as Pricing} from './src/astro/PricingIsland'; export {default as directive} from './src/astro/pricing-native'; export {pricingIndex as index} from './src/astro/pricing-index';`,resolveDir:repo},platform:'node',format:'cjs',jsx:'automatic',mainFields:['module','main'],external:['react','react-dom'],bundle:true,write:false});
const {Pricing,directive,index}=load(code.outputFiles[0].text);
const markup=renderToString(createElement(Pricing));
const webMarkup=renderToString(createElement(Pricing,{initialSlug:'website-design'}));
const route=await readFile(new URL('../../src/pages/[...path].astro',import.meta.url),'utf8');
const wrapper=route.match(/<div data-pricing-entry\b[\s\S]*?<\/div>/)[0];
const widget=/<PricingIsland\s+client:pricing=[\s\S]*?\/>/;
assert.match(wrapper,widget);
const fragment=wrapper.replace(widget,'<Fragment set:html={Astro.props.widget} />');
const compiled=await astroCompile(fragment,{filename:'cold-pricing-fixture.astro',compressHTML:true,resolvePath:id=>id});
const component=load((await transform(compiled.code,{format:'cjs',loader:'ts'})).code).default;
const container=await Container.create();
const html=await container.renderToString(component,{props:{widget:`<astro-island ssr>${markup}</astro-island>`}});
const canonical='https://example.invalid/pricing/';
const query='?category=websites-ecommerce&service=website-design&market=toronto';

async function fixture(t,search='',fetchView=()=>{throw Error('unexpected fetch')}){
  const dom=new JSDOM(html,{url:canonical+search,runScripts:'dangerously',pretendToBeVisual:true});
  const w=dom.window;w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  const globals={window:w,document:w.document,location:w.location,HTMLElement:w.HTMLElement,Element:w.Element,Event:w.Event,CustomEvent:w.CustomEvent,KeyboardEvent:w.KeyboardEvent,SVGElement:w.SVGElement,IntersectionObserver:class{observe(){} unobserve(){} disconnect(){}},requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w),getComputedStyle:w.getComputedStyle.bind(w),fetch:fetchView,IS_REACT_ACT_ENVIRONMENT:true};
  const saved=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  for(const [k,v] of Object.entries(globals))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
  const doc=w.document,entry=doc.querySelector('[data-pricing-entry]'),island=doc.querySelector('astro-island');
  let mounted=false;
  const held=Promise.withResolvers();
  let done;
  const start=()=>{done=directive(()=>held.promise,{value:JSON.stringify({index,integrity:{'website-design':'fixture'}})},island);};
  const mount=async()=>{if(!done)start();await act(async()=>{held.resolve(async()=>{await reactClient(island)(Pricing,{},{},{client:'pricing'});island.removeAttribute('ssr');mounted=true;});await done;});};
  t.after(async()=>{if(mounted)await act(async()=>island.dispatchEvent(new w.Event('astro:unmount')));dom.window.close();for(const [k,d] of saved){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}});
  const $=s=>doc.querySelector(s);
  const key=(el,key,mod={})=>el.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...mod}));
  const click=(el,mod={})=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,button:0,...mod}));
  // jsdom doesn't synthesize a button click from Enter/Space. Model the UA
  // default only when keydown was not canceled (Space activates on keyup).
  const press=(el,k)=>{el.focus();const allow=key(el,k);if(allow&&k==='Enter')el.click();const up=el.dispatchEvent(new w.KeyboardEvent('keyup',{key:k,bubbles:true,cancelable:true}));if(allow&&up&&k===' ')el.click();};
  return {$,entry,w,start,mount,key,click,press};
}

test('cold website category Enter before even the directive starts survives React commit',async t=>{
  const {$,w,press,mount}=await fixture(t);
  const category=$('#pricing-category-1');press(category,'Enter');
  await mount();
  assert.equal(category.getAttribute('aria-selected'),'true','first Enter must select website family');
  assert.equal($('#pricing-plan-panel').getAttribute('aria-labelledby'),'pricing-service-website-design');
  assert.equal($('.pricing-plan.is-featured .pricing-quote strong').textContent,'$2,499');
  assert.equal(new URLSearchParams(w.location.search).get('service'),'website-design');
  assert.equal($('.pricing-plan.is-featured a').getAttribute('href'),'/contact/?service=websites-ecommerce&offering=website-design&package=Complete#project-brief');
});

test('cold primary pointer on service tab while the directive loader is held',async t=>{
  const {$,start,click,mount}=await fixture(t);start();click($('#pricing-service-logo-design'));await mount();
  assert.equal($('#pricing-service-logo-design').getAttribute('aria-selected'),'true');
});

test('a cold activation follows its control if the SSR nodes are replaced at handoff',async t=>{
  const {$,press,mount}=await fixture(t);press($('#pricing-category-1'),'Enter');
  const section=$('#packages');section.replaceWith(section.cloneNode(true));await mount();
  assert.equal($('#pricing-category-1').getAttribute('aria-selected'),'true');
});

test('cold comparison Space expands exactly once and next live activation collapses',async t=>{
  const {$,press,mount}=await fixture(t);const toggle=$('.pricing-compare-toggle');const rows=()=>$('.pricing-plan-grid').querySelectorAll('li').length;const before=rows();
  press(toggle,' ');await mount();assert.equal(toggle.getAttribute('aria-expanded'),'true');assert.ok(rows()>before);
  await act(async()=>toggle.click());assert.equal(toggle.getAttribute('aria-expanded'),'false');assert.equal(rows(),before);
});

test('cold roving tab key selects the next category and keeps keyboard focus',async t=>{
  const {$,w,press,mount}=await fixture(t);press($('#pricing-category-0'),'ArrowRight');await mount();
  assert.equal($('#pricing-category-1').getAttribute('aria-selected'),'true');assert.equal(w.document.activeElement.id,'pricing-category-1');
});

test('cold Tab, modified keys, nonprimary clicks and native package links are not consumed',async t=>{
  const {$,w,key,click,mount}=await fixture(t);const cat=$('#pricing-category-1'),link=$('.pricing-plan.is-featured a');
  for(const [k,mod] of [['Tab',{}],['Tab',{shiftKey:true}],['ArrowRight',{ctrlKey:true}],['Home',{metaKey:true}],['Enter',{altKey:true}]])assert.equal(key(cat,k,mod),true);
  for(const mod of [{shiftKey:true},{metaKey:true},{ctrlKey:true},{altKey:true},{button:1},{button:2}])assert.equal(click(cat,mod),true);
  // Observe the native default at the end of propagation; don't navigate the fixture.
  const events=[];w.document.addEventListener('click',e=>{if(e.target===link){events.push(e.defaultPrevented);e.preventDefault();}});
  for(const mod of [{},{ctrlKey:true},{metaKey:true},{shiftKey:true}])click(link,mod);
  assert.deepEqual(events,[false,false,false,false]);await mount();assert.equal(cat.getAttribute('aria-selected'),'false');assert.equal(w.location.href,canonical);
});

// Sealed /pricing/ has no intervening text node between these neighboring
// sections. Join text nodes verbatim, rather than introducing spaces at tags.
for(const [edge,expected] of [['left','worldwide.Find'],['right','begins.Have']]){
  test(`verbatim ${edge} pricing section boundary`,()=>{
    const doc=new JSDOM(`<p>worldwide.</p>${html}<h2>Have</h2>`).window.document;
    for(const el of doc.querySelectorAll('script,style'))el.remove();
    const text=doc.body.textContent.replace(/\s+/g,' ');
    const at=text.indexOf(expected.split('.')[0]+'.');
    assert.equal(text.slice(at,at+expected.length),expected);
  });
}

test('query keeps wrong fallback inert; the native website quote and modified link work before React',async t=>{
  const asset=Promise.withResolvers();let request;
  const {$,entry,w,start,click,mount}=await fixture(t,query,(url,opts)=>{request={url,opts};return asset.promise;});
  const quote=()=>$('.pricing-plan.is-featured .pricing-quote strong').textContent;
  const href='/contact/?service=websites-ecommerce&offering=website-design&package=Complete&market=toronto#project-brief';
  start();assert.equal(entry.inert,true);assert.equal(entry.style.visibility,'hidden');
  assert.equal(request.url,'/assets/pricing-views/website-design.json');assert.equal(request.opts.mode,'same-origin');assert.equal(request.opts.integrity,'fixture');
  asset.resolve({ok:true,json:async()=>({slug:'website-design',html:webMarkup})});await new Promise(setImmediate);
  assert.equal(entry.inert,false);assert.equal($('.pricing-compare-toggle').disabled,true);
  assert.equal(quote(),'$2,499');const link=$('.pricing-plan.is-featured a');assert.equal(link.getAttribute('href'),href);
  const native=[];w.document.addEventListener('click',e=>{if(e.target===link){native.push(e.defaultPrevented);e.preventDefault();}});
  for(const mod of [{},{ctrlKey:true},{metaKey:true}])click(link,mod);assert.deepEqual(native,[false,false,false]);
  await mount();assert.equal($('.pricing-compare-toggle').disabled,false);assert.equal(quote(),'$2,499');assert.equal($('.pricing-plan.is-featured a').getAttribute('href'),href);
});

test('failed native view cannot expose the wrong offer while React is held',async t=>{
  const {$,entry,start,mount}=await fixture(t,query,async()=>({ok:false}));start();await new Promise(setImmediate);
  assert.equal(entry.inert,true);assert.equal(entry.style.visibility,'hidden');assert.equal($('#pricing-plan-panel').getAttribute('aria-labelledby'),'pricing-service-brand-strategy');
  await mount();assert.equal(entry.inert,false);assert.equal($('#pricing-plan-panel').getAttribute('aria-labelledby'),'pricing-service-website-design');assert.equal($('.pricing-plan.is-featured .pricing-quote strong').textContent,'$2,499');
});

test('no JavaScript leaves the original brand offer and native tier links without a gate',()=>{
  const doc=new JSDOM(html,{url:canonical+query}).window.document;
  assert.equal(doc.querySelector('[data-pricing-entry]').hasAttribute('inert'),false);
  assert.equal(doc.querySelector('#pricing-plan-panel').getAttribute('aria-labelledby'),'pricing-service-brand-strategy');
  assert.equal(doc.querySelector('.pricing-plan.is-featured a').getAttribute('href'),'/contact/?service=branding-design&offering=brand-strategy&package=Complete#project-brief');
});
