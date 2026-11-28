// Offline: compile the actual route's pricing wrapper, run its parser script, hold
// the real directive's loader, then hydrate the real SSR component in a DOM.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {compileFunction} from 'node:vm';
import {createHash} from 'node:crypto';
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
const code=await build({stdin:{contents:`export {default as Pricing} from './src/astro/PricingIsland'; export {default as directive} from './src/astro/pricing-native'; export {pricingIndex as index} from './src/astro/pricing-index'; export {nativePricingBoot,nativePricingView,nativePricingIntegrity} from './src/astro/pricing-views.server';`,resolveDir:repo},platform:'node',format:'cjs',jsx:'automatic',mainFields:['module','main'],external:['react','react-dom','esbuild'],bundle:true,write:false});
const {Pricing,directive,index,nativePricingBoot,nativePricingView,nativePricingIntegrity}=load(code.outputFiles[0].text);
const integrity=nativePricingIntegrity();
const markup=renderToString(createElement(Pricing));
const webMarkup=renderToString(createElement(Pricing,{initialSlug:'website-design'}));
const route=await readFile(new URL('../../src/pages/[...path].astro',import.meta.url),'utf8');
const wrapper=route.match(/<div data-pricing-entry\b[\s\S]*?<\/div>/)[0];
const widget=/<PricingIsland\s+client:pricing=[\s\S]*?\/>/;
assert.match(wrapper,widget);
const fragment=wrapper.replace("nativePricingBoot()","Astro.props.boot").replace(widget,'<Fragment set:html={Astro.props.widget} />');
const compiled=await astroCompile(fragment,{filename:'cold-pricing-fixture.astro',compressHTML:true,resolvePath:id=>id});
const component=load((await transform(compiled.code,{format:'cjs',loader:'ts'})).code).default;
const container=await Container.create();
const html=await container.renderToString(component,{props:{boot:nativePricingBoot(repo),widget:`<astro-island ssr opts='${JSON.stringify({name:"PricingIsland",value:JSON.stringify({index})})}'>${markup}</astro-island>`}});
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
  const start=()=>{done=directive(()=>held.promise,{value:JSON.stringify({index,integrity})},island);};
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
  start();assert.equal(entry.inert,false);assert.equal(quote(),'$2,499');assert.equal($('.pricing-plan.is-featured a').getAttribute('href'),href);
  assert.equal(request.url,'/assets/pricing-views/website-design.json');assert.equal(request.opts.mode,'same-origin');assert.equal(request.opts.integrity,integrity['website-design']);
  asset.resolve({ok:true,json:async()=>({slug:'website-design',html:webMarkup})});await new Promise(setImmediate);
  assert.equal(entry.inert,false);assert.equal($('.pricing-compare-toggle').disabled,false);
  assert.equal(quote(),'$2,499');const link=$('.pricing-plan.is-featured a');assert.equal(link.getAttribute('href'),href);
  const native=[];w.document.addEventListener('click',e=>{if(e.target===link){native.push(e.defaultPrevented);e.preventDefault();}});
  for(const mod of [{},{ctrlKey:true},{metaKey:true}])click(link,mod);assert.deepEqual(native,[false,false,false]);
  await mount();assert.equal($('.pricing-compare-toggle').disabled,false);assert.equal(quote(),'$2,499');assert.equal($('.pricing-plan.is-featured a').getAttribute('href'),href);
});

test('failed native view cannot expose the wrong offer while React is held',async t=>{
  const {$,entry,start,mount}=await fixture(t,query,async()=>({ok:false}));start();await new Promise(setImmediate);
  assert.equal(entry.inert,false);assert.equal($('#pricing-plan-panel').getAttribute('aria-labelledby'),'pricing-service-website-design');assert.equal($('.pricing-plan.is-featured .pricing-quote strong').textContent,'$2,499');
  await mount();assert.equal(entry.inert,false);assert.equal($('#pricing-plan-panel').getAttribute('aria-labelledby'),'pricing-service-website-design');assert.equal($('.pricing-plan.is-featured .pricing-quote strong').textContent,'$2,499');
});

test('no JavaScript leaves the original brand offer and native tier links without a gate',()=>{
  const doc=new JSDOM(html,{url:canonical+query}).window.document;
  assert.equal(doc.querySelector('[data-pricing-entry]').hasAttribute('inert'),false);
  assert.equal(doc.querySelector('#pricing-plan-panel').getAttribute('aria-labelledby'),'pricing-service-brand-strategy');
  assert.equal(doc.querySelector('.pricing-plan.is-featured a').getAttribute('href'),'/contact/?service=branding-design&offering=brand-strategy&package=Complete#project-brief');
});

// The existing press() models the UA's uncancelled Enter/Space click. Observe the
// selected state and native URLs immediately, without sleeps or ready-status polling.
const brandPath='/pricing/?category=branding-design&service=brand-strategy#packages';
const brandContact='/contact/?service=branding-design&offering=brand-strategy&package=Complete#project-brief';
function observeHistory(w){
  const writes=[];
  const replace=w.history.replaceState.bind(w.history);
  w.history.replaceState=(state,title,url)=>{writes.push(String(url));return replace(state,title,url);};
  return writes;
}
for(const [phase,control,activation] of [
  ['parser','#pricing-category-0','Enter'], ['held','#pricing-category-0','Enter'],
  ['held','#pricing-service-brand-strategy',' '], ['parser','#pricing-category-0','Home'],
  ['held','#pricing-service-brand-strategy','pointer'],
]){
  test(`selected cold ${control} ${JSON.stringify(activation)} publishes the URL in the ${phase} phase`,async t=>{
    const {$,w,start,press,click,mount}=await fixture(t);
    if(phase==='held')start();
    const tab=$(control),quote=$('.pricing-plan.is-featured a');
    const writes=observeHistory(w),length=w.history.length;
    assert.equal(tab.getAttribute('aria-selected'),'true');
    assert.equal(w.location.href,canonical,'a passive visit must remain canonical');
    assert.equal(quote.getAttribute('href'),brandContact);
    if(activation==='pointer')click(tab);else press(tab,activation);
    assert.equal(tab.getAttribute('aria-selected'),'true');
    assert.equal(w.location.pathname+w.location.search+w.location.hash,brandPath,'selected before hydration: URL must already identify the offer');
    assert.equal($('#pricing-plan-panel').getAttribute('aria-labelledby'),'pricing-service-brand-strategy');
    assert.equal(quote.getAttribute('href'),brandContact);
    await mount();
    assert.equal(w.location.pathname+w.location.search+w.location.hash,brandPath);
    assert.equal($('.pricing-plan.is-featured a').getAttribute('href'),brandContact);
    assert.deepEqual(writes,[brandPath],'one activation must not replay a second replace');
    assert.equal(w.history.length,length,'selection replaces, never pushes');
  });
}

test('cold reselect supersedes pending selections and compare, but not a later compare',async t=>{
  const {$,w,press,start,mount}=await fixture(t);start();
  const compare=$('.pricing-compare-toggle'),brand=$('#pricing-category-0');
  press(compare,' ');press($('#pricing-category-1'),'Enter');
  assert.equal(new URLSearchParams(w.location.search).get('service'),'website-design');
  assert.deepEqual(snapshot(w.document),snapshot(expectedView('website-design')));
  const writes=observeHistory(w);
  press(brand,'Enter');
  assert.equal(w.location.pathname+w.location.search+w.location.hash,brandPath);
  const liveCompare=$('.pricing-compare-toggle');press(liveCompare,' ');await mount();
  assert.equal($('#pricing-category-0').getAttribute('aria-selected'),'true');
  assert.equal(liveCompare.getAttribute('aria-expanded'),'true');
  assert.equal($('.pricing-plan.is-featured a').getAttribute('href'),brandContact);
  assert.deepEqual(writes,[brandPath],'no older queued action changes the later explicit selection');
});

test('hydration never overwrites a later native fragment after a cold reselect',async t=>{
  const {$,w,press,mount}=await fixture(t);const length=w.history.length;
  press($('#pricing-category-0'),'Enter');
  assert.equal(w.history.length,length);
  w.location.hash='faq'; // Native fragment navigation after the activation creates an entry.
  await mount();assert.equal(w.location.hash,'#faq');assert.equal(w.history.length,length+1);
  const back=new Promise(resolve=>w.addEventListener('popstate',resolve,{once:true}));
  w.history.back();await back;
  assert.equal(w.location.pathname+w.location.search+w.location.hash,brandPath);
});

test('selected tab remains passive on focus, Tab, modified or nonprimary activation, and mount',async t=>{
  const {$,w,start,key,click,mount}=await fixture(t);start();
  const tab=$('#pricing-category-0'),writes=observeHistory(w);tab.focus();
  for(const [k,mod] of [['Tab',{}],['Home',{ctrlKey:true}],['Enter',{altKey:true}]])assert.equal(key(tab,k,mod),true);
  for(const mod of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{button:1},{button:2}])assert.equal(click(tab,mod),true);
  await mount();assert.equal(w.location.href,canonical);assert.deepEqual(writes,[]);
});

const journeyFamilies=[['branding-design','brand-strategy'],['websites-ecommerce','website-design'],['apps-products','product-discovery'],['marketing-growth','seo'],['animation-video','2d-animation'],['games-experiences','game-concepts'],['ai-automation','custom-ai-solutions']];
for(const phase of ['parser','held','live'])test(`frozen keyboard sequence: all categories, tiers, roving focus (${phase})`,async t=>{
  const {$,w,start,press,mount}=await fixture(t);
  if(phase==='held')start();else if(phase==='live')await mount();
  const length=w.history.length;
  assert.equal(w.document.querySelectorAll('.pricing-category-tabs [role=tab]').length,journeyFamilies.length);
  for(const [i,[category,service]] of journeyFamilies.entries()){
    const tab=$(`#pricing-category-${i}`);
    if(i===0&&phase!=='live')press(tab,'Enter');else await act(async()=>press(tab,'Enter'));
    // Same ordering as journeys.py: no wait for mount/URL before reading selected tab + URL.
    assert.equal(tab.getAttribute('aria-selected'),'true');
    assert.equal(w.location.pathname+w.location.search+w.location.hash,`/pricing/?category=${category}&service=${service}#packages`);
    assert.equal($('#pricing-plan-panel').getAttribute('aria-labelledby'),`pricing-service-${service}`);
    const cards=[...w.document.querySelectorAll('.pricing-plan')];assert.equal(cards.length,3);
    for(const card of cards)assert.equal(card.querySelector('a').getAttribute('href'),`/contact/?service=${category}&offering=${service}&package=${card.querySelector('h4').textContent}#project-brief`);
    if(i===0&&phase!=='live')await mount();
  }
  for(const [from,key,destination] of [
    ['#pricing-category-6','Home','pricing-category-0'],['#pricing-category-0','End','pricing-category-6'],
    ['#pricing-category-6','ArrowRight','pricing-category-0'],['#pricing-service-brand-strategy','End','pricing-service-art-direction'],
    ['#pricing-service-art-direction','Home','pricing-service-brand-strategy'],
  ]){
    await act(async()=>press($(from),key));
    assert.equal(w.document.activeElement.id,destination);assert.equal($(`#${destination}`).getAttribute('aria-selected'),'true');
  }
  assert.equal(w.location.pathname+w.location.search+w.location.hash,brandPath);assert.equal(w.history.length,length);
});

for(const assetOK of [true,false])test(`native query with market and campaign: ${assetOK?'available':'missing'} dynamic offer`,async t=>{
  const tags='&utm_source=linkedin&utm_medium=organic_social&utm_campaign=website_redesign_brief';
  const search=query+tags+'#packages';const asset=Promise.withResolvers();
  const {$,entry,w,start,press,mount}=await fixture(t,search,()=>asset.promise);
  const link=()=>$('.pricing-plan.is-featured a').getAttribute('href');
  const contact='/contact/?service=websites-ecommerce&offering=website-design&package=Complete&market=toronto'+tags+'#project-brief';
  start();assert.equal(entry.inert,false);assert.equal(link(),contact);
  asset.resolve(assetOK?{ok:true,json:async()=>({slug:'website-design',html:webMarkup})}:{ok:false});
  await new Promise(setImmediate);assert.equal(entry.inert,false);assert.equal(link(),contact);
  await mount();assert.equal(entry.inert,false);assert.equal(link(),contact);
  await act(async()=>press($('#pricing-category-1'),'Enter'));
  assert.equal(w.location.pathname+w.location.search+w.location.hash,'/pricing/'+search);assert.equal(link(),contact);
  await act(async()=>press($('#pricing-category-0'),'Enter'));
  assert.equal(w.location.search,'?category=branding-design&service=brand-strategy&market=toronto');
  assert.equal(link(),brandContact.replace('#project-brief','&market=toronto#project-brief'));
});
// A different family must be the *first* action on a fresh SSR document.
// Check the actual DOM default at click/auxclick, not a handler's intended URL.
const expectedView=slug=>new JSDOM(renderToString(createElement(Pricing,{initialSlug:slug}))).window.document;
const snapshot=doc=>[...doc.querySelectorAll('.pricing-plan')].map(card=>[card.querySelector('h4').textContent,card.querySelector('.pricing-quote strong').textContent,card.querySelector('.pricing-fit').textContent,card.querySelector('a').getAttribute('href')]);
const viewResponse=slug=>{const {json}=nativePricingView(slug);if(integrity[slug])assert.equal('sha256-'+createHash('sha256').update(json).digest('base64'),integrity[slug]);return {ok:true,json:async()=>JSON.parse(json)};};
const gated=el=>!!el.closest('[inert]')||!!el.closest('[style*="visibility: hidden"]');
for(const [i,[family,slug]] of journeyFamilies.entries())for(const phase of ['parser','held'])test(`first ${phase} category ${family}: no actionable previous quote`,async t=>{
  const view=Promise.withResolvers(),requests=[];
  const {$,w,start,press,click,mount}=await fixture(t,'',(url,opts)=>{requests.push([url,opts.integrity]);return view.promise;});
  const writes=observeHistory(w),len=w.history.length,tab=$(`#pricing-category-${i}`);if(phase==='held')start();
  press(tab,i%2?'Enter':' ');
  const link=()=>$('.pricing-plan.is-featured a');
  assert.equal(gated(link()),false);assert.deepEqual(snapshot(w.document),snapshot(expectedView(slug)));
  if(phase==='parser')start();view.resolve(viewResponse(slug));await new Promise(setImmediate);
  assert.equal(gated(link()),false);assert.equal(tab.getAttribute('aria-selected'),'true');assert.equal(w.document.activeElement.id,tab.id);
  assert.equal($('#pricing-plan-panel').getAttribute('aria-labelledby'),`pricing-service-${slug}`);
  const expected=expectedView(slug);assert.equal($('.pricing-selected-service h3').textContent,expected.querySelector('.pricing-selected-service h3').textContent);
  assert.deepEqual(snapshot(w.document),snapshot(expected));
  assert.deepEqual(requests,i?[[`/assets/pricing-views/${slug}.json`,integrity[slug]]]:[]);
  const events=[];const capture=e=>{events.push([e.defaultPrevented,e.target.getAttribute('href')]);e.preventDefault();};
  link().addEventListener('click',capture);link().addEventListener('auxclick',capture);
  for(const mod of [{},{ctrlKey:true},{metaKey:true},{shiftKey:true}])click(link(),mod);
  link().dispatchEvent(new w.MouseEvent('auxclick',{button:1,bubbles:true,cancelable:true}));
  assert.deepEqual(events,Array(5).fill([false,expected.querySelector('.pricing-plan.is-featured a').getAttribute('href')]));
  await mount();assert.deepEqual(snapshot(w.document),snapshot(expected));assert.equal(w.history.length,len);assert.deepEqual(writes,[`/pricing/?category=${family}&service=${slug}#packages`]);
});

test('cold service first, repeated activation and out-of-order family views retain last intent',async t=>{
  const waiting=new Map(),requests=[];
  const {$,w,start,press,mount}=await fixture(t,'',url=>{const slug=url.split('/').pop().split('.')[0];requests.push(slug);const r=Promise.withResolvers();waiting.set(slug,r);return r.promise;});
  start();const writes=observeHistory(w);const select=id=>press($('#'+id),'Enter');
  select('pricing-service-logo-design');assert.deepEqual(snapshot(w.document),snapshot(expectedView('logo-design')));select('pricing-service-logo-design');
  waiting.get('logo-design').resolve(viewResponse('logo-design'));await new Promise(setImmediate);assert.deepEqual(snapshot(w.document),snapshot(expectedView('logo-design')));assert.equal(w.document.activeElement.id,'pricing-service-logo-design');
  select('pricing-category-1');select('pricing-category-2');waiting.get('product-discovery').resolve(viewResponse('product-discovery'));await new Promise(setImmediate);
  waiting.get('website-design').resolve(viewResponse('website-design'));await new Promise(setImmediate);assert.deepEqual(snapshot(w.document),snapshot(expectedView('product-discovery')));
  assert.equal(w.document.activeElement.id,'pricing-category-2');await mount();assert.deepEqual(snapshot(w.document),snapshot(expectedView('product-discovery')));
  assert.deepEqual(requests,['logo-design','website-design','product-discovery']);assert.deepEqual(writes.map(p=>new URL(p,canonical).searchParams.get('service')),['logo-design','logo-design','website-design','product-discovery']);
});


test('outgoing cold selection from a campaign arrival keeps only applicable context',async t=>{
  const tags='&utm_source=linkedin&utm_medium=organic_social&utm_campaign=website_redesign_brief';
  const requests=[];const {$,w,start,press,mount}=await fixture(t,query+tags,url=>{const slug=url.split('/').pop().split('.')[0];requests.push(slug);return Promise.resolve(viewResponse(slug));});
  start();await new Promise(setImmediate);const writes=observeHistory(w);press($('#pricing-category-1'),'Enter');
  assert.ok($('.pricing-plan.is-featured a').getAttribute('href').includes('&market=toronto'+tags));
  press($('#pricing-category-0'),' ');assert.equal(gated($('.pricing-plan.is-featured a')),false);assert.equal($('.pricing-plan.is-featured a').getAttribute('href'),brandContact.replace('#','&market=toronto#'));await new Promise(setImmediate);
  assert.equal($('.pricing-plan.is-featured a').getAttribute('href'),brandContact.replace('#','&market=toronto#'));assert.equal(gated($('.pricing-plan.is-featured a')),false);
  await mount();assert.deepEqual(requests,['website-design']);assert.deepEqual(writes,['/pricing/'+query+tags+'#packages',brandPath.replace('#','&market=toronto#')]);
});

test('pending optional selection stays actionable on failure and cannot overwrite a live choice',async t=>{
  const pending=Promise.withResolvers();const {$,w,start,press,mount}=await fixture(t,'',url=>url.includes('website-design')?Promise.resolve({ok:false}):pending.promise);
  start();press($('#pricing-category-1'),'Enter');await new Promise(setImmediate);assert.equal(gated($('.pricing-plan.is-featured a')),false);assert.deepEqual(snapshot(w.document),snapshot(expectedView('website-design')));
  press($('#pricing-category-2'),'Enter');await mount();assert.deepEqual(snapshot(w.document),snapshot(expectedView('product-discovery')));
  await act(async()=>press($('#pricing-category-0'),'Enter'));pending.resolve(viewResponse('product-discovery'));await new Promise(setImmediate);
  assert.equal($('.pricing-plan.is-featured a').getAttribute('href'),brandContact);assert.equal(gated($('.pricing-plan.is-featured a')),false);
});

// Cold correctness is the same DOM contract as the actual SSR offer, not merely the absence of a wrong URL.
function immediatePanel(doc,slug){
  const panel=doc.querySelector('#pricing-service-panel'), wanted=expectedView(slug).querySelector('#pricing-service-panel');
  assert.equal(panel.textContent,wanted.textContent,slug+' all visible/editorial text');
  assert.equal(panel.outerHTML,wanted.outerHTML,slug+' markup, SVGs, animation scaffolding, all plans, revisions and native hrefs');
  assert.equal(gated(panel.querySelector('a')),false);
}
for(const phase of ['parser','held'])test('synchronous all 85 offers, second choice, focus and all plan fields: '+phase,async t=>{
 const {$,w,start,press}=await fixture(t,'',()=>new Promise(()=>{}));if(phase==='held')start();const writes=observeHistory(w),len=w.history.length;
 for(const [i,group] of index.entries()){
   const cat=$('#pricing-category-'+i);press(cat,'Enter');immediatePanel(w.document,group.offers[0]);assert.equal(w.document.activeElement,cat);
   for(const slug of group.offers){press($('#pricing-service-'+slug),' ');immediatePanel(w.document,slug);assert.equal(w.document.activeElement.id,'pricing-service-'+slug);}
 }
 assert.equal(writes.length,index.length+index.flatMap(g=>g.offers).length);assert.equal(w.history.length,len);
});

// Real parser reentrancy: the sentinel issues input inside the original stream,
// before the service panel's opening tag. It does not provide any missing UI.
for(const keepOpen of [false,true])test(`partial SSR choice, native defaults, second offer and Compare handoff (${keepOpen})`,async t=>{
 const marker='<div id="pricing-service-panel"';assert.equal(html.split(marker).length,2);
 const snapshots=[],writes=[],defaults=[],second=index[1].offers[1];let pending;
 const expected=JSON.parse(nativePricingView(second).json).html;
 const expectedDoc=new JSDOM(expected).window.document;
 const href=expectedDoc.querySelector('.is-featured a').getAttribute('href');
 const state=w=>{const d=w.document,plans=[...d.querySelectorAll('.pricing-plan')];return {slug:d.querySelector('#pricing-plan-panel')?.getAttribute('aria-labelledby'),links:plans.map(p=>p.querySelector('a').getAttribute('href')),expanded:d.querySelector('.pricing-compare-toggle')?.getAttribute('aria-expanded'),rows:plans.map(p=>p.querySelectorAll('li').length),focus:d.activeElement?.id};};
 const dom=new JSDOM(html.replace(marker,'<script>window.checkpoint()</script>'+marker),{url:canonical,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.checkpoint=()=>{const d=w.document,b=d.querySelector('#pricing-category-1');const hist=w.history.replaceState.bind(w.history);w.history.replaceState=(s,t,url)=>{writes.push(String(url));return hist(s,t,url)};b.focus();b.click();snapshots.push(state(w));const target=d.querySelector('#pricing-service-'+second);if(!target)return;target.focus();target.click();const a=d.querySelector('.is-featured a');for(const [type,button,ctrlKey] of [['click',0,false],['click',0,true],['auxclick',1,false]]){d.addEventListener(type,e=>{defaults.push([e.defaultPrevented,e.target.getAttribute('href')]);e.preventDefault()},{once:true});a.dispatchEvent(new w.MouseEvent(type,{bubbles:true,cancelable:true,button,ctrlKey}));}const toggle=d.querySelector('.pricing-compare-toggle');toggle.click();snapshots.push(state(w));toggle.click();snapshots.push(state(w));if(keepOpen)toggle.click();};}});
 const w=dom.window,d=w.document,island=d.querySelector('astro-island');w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=()=>{};
 const globals={window:w,document:d,location:w.location,HTMLElement:w.HTMLElement,Element:w.Element,Event:w.Event,CustomEvent:w.CustomEvent,KeyboardEvent:w.KeyboardEvent,SVGElement:w.SVGElement,IntersectionObserver:class{observe(){}unobserve(){}disconnect(){}},requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w),getComputedStyle:w.getComputedStyle.bind(w),fetch:()=>{pending=Promise.withResolvers();return pending.promise},IS_REACT_ACT_ENVIRONMENT:true};const saved=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));for(const [k,v] of Object.entries(globals))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
 let mounted=false;t.after(async()=>{if(mounted)await act(async()=>island.dispatchEvent(new w.Event('astro:unmount')));w.close();expectedDoc.defaultView.close();for(const [k,v] of saved)if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k]});
 assert.equal(snapshots[0].slug,'pricing-service-website-design');assert.equal(snapshots[0].links[1],'/contact/?service=websites-ecommerce&offering=website-design&package=Complete#project-brief');assert.equal(snapshots[0].focus,'pricing-category-1');assert.equal(snapshots[1].slug,'pricing-service-'+second);assert.equal(snapshots[1].expanded,'true');assert.equal(snapshots[2].expanded,'false');assert.ok(snapshots[1].rows.some((n,i)=>n>snapshots[2].rows[i]));assert.deepEqual(defaults,Array(3).fill([false,href]));
 const postTail=state(w);assert.equal(d.querySelectorAll('#packages').length,1);assert.equal(d.querySelectorAll('#pricing-plan-panel').length,1);assert.deepEqual(postTail,keepOpen?snapshots[1]:snapshots[2]);assert.deepEqual(postTail.links,[...expectedDoc.querySelectorAll('.pricing-plan a')].map(a=>a.getAttribute('href')));assert.equal(postTail.focus,'pricing-service-'+second);
 const held=Promise.withResolvers(),done=directive(()=>held.promise,{value:JSON.stringify({index,integrity})},island);assert.ok(pending);await act(async()=>{held.resolve(async()=>{await reactClient(island)(Pricing,{},{},{client:'pricing'});island.removeAttribute('ssr');mounted=true});await done});assert.deepEqual(state(w),postTail);assert.equal(writes.length,2);
 const toggle=d.querySelector('.pricing-compare-toggle');await act(async()=>toggle.click());assert.equal(toggle.getAttribute('aria-expanded'),String(!keepOpen));assert.deepEqual(state(w).rows,keepOpen?snapshots[2].rows:snapshots[1].rows);await act(async()=>toggle.click());assert.deepEqual(state(w),postTail);pending.resolve(viewResponse(second));await new Promise(setImmediate);assert.deepEqual(state(w),postTail);assert.equal(writes.length,2);
});

// Independent regression witness. Use original recorded visitor outcome, not patch-generated expectations.
const oracle=JSON.parse(await readFile(new URL('../../../../../../visitor-qa/runs/first-native-quote-88abdf57/result.json',import.meta.url))).cases.original;
const offerState=($,w)=>{const tab=$('#pricing-category-1'),panel=$('#pricing-plan-panel'),link=$('.pricing-plan.is-featured a');let gate=false;for(let n=link;n;n=n.parentElement)if(n.inert||n.hasAttribute('inert')||n.style?.visibility==='hidden'||n.hidden)gate=true;return {path:w.location.pathname+w.location.search+w.location.hash,selected:tab.getAttribute('aria-selected'),panel:panel.getAttribute('aria-labelledby'),price:$('.pricing-plan.is-featured .pricing-quote strong').textContent,href:link.getAttribute('href'),actionable:!gate};};
test('independent a later deliberate retry can recover after a transient rejected view',async t=>{let attempts=0;const {$,w,press,start}=await fixture(t,'',async()=>{if(++attempts===1)throw Error('offline once');return viewResponse('website-design');});start();press($('#pricing-category-1'),'Enter');await new Promise(setImmediate);press($('#pricing-category-0'),'Enter');await new Promise(setImmediate);press($('#pricing-category-1'),'Enter');await new Promise(setImmediate);console.log('RETRY',JSON.stringify({attempts,...offerState($,w)}));assert.equal(offerState($,w).actionable,true,'Explicit retry after recovery still has no accessible selected offer');assert.deepEqual(offerState($,w),expectedCold);});
test('independent second Website service is reachable before first asset resolves',async t=>{const held=new Promise(()=>{});const {$,start,press}=await fixture(t,'',()=>held);start();press($('#pricing-category-1'),'Enter');const next=index[1].offers[1],before=$('#pricing-service-'+next);console.log('SECOND',JSON.stringify({next,found:!!before,serviceList:$('.pricing-service-tabs').getAttribute('aria-label'),explore:$('#pricing-service-panel .text-link').getAttribute('href')}));assert.ok(before,'A second choice in the selected Website family must be present and reachable');});
const expectedCold={...Object.fromEntries(['path','selected','panel','price','href'].map(k=>[k,oracle.afterFirstEnter[k]])),actionable:oracle.afterFirstEnter.shown&&!oracle.afterFirstEnter.inert};
for(const [phase,activation,failure] of [['parser','Enter',false],['held','pointer',false],['held','Enter',true]])test(`independent immediate ${phase} ${activation} ${failure?'rejected':'delayed'}`,async t=>{
 const asset=Promise.withResolvers();const {$,w,start,press,click}=await fixture(t,'',()=>asset.promise);const writes=observeHistory(w);if(phase==='held')start();const tab=$('#pricing-category-1');if(activation==='pointer')click(tab);else press(tab,'Enter');if(failure){asset.reject(Error('offline'));await new Promise(setImmediate);}const actual=offerState($,w);console.log('COLD',phase,activation,failure?'rejected':'delayed',JSON.stringify(actual));assert.deepEqual(writes,[expectedCold.path]);assert.deepEqual(actual,expectedCold,'Original immediate accessible Website Complete; React is never released');
});
test('independent accepted selected view native click, Ctrl/middle defaults; second choice and hydration',async t=>{const pending=new Map();const {$,w,start,press,click,mount}=await fixture(t,'',url=>{const key=url.split('/').pop().split('.')[0];const p=Promise.withResolvers();pending.set(key,p);return p.promise;});start();const writes=observeHistory(w);press($('#pricing-category-1'),'Enter');pending.get('website-design').resolve(viewResponse('website-design'));await new Promise(setImmediate);assert.deepEqual(offerState($,w),expectedCold);const link=$('.pricing-plan.is-featured a');const defaults=[];for(const type of ['click','auxclick'])w.document.addEventListener(type,e=>{if(e.target===link){defaults.push([e.type,e.button,e.ctrlKey,e.defaultPrevented,e.target.getAttribute('href')]);e.preventDefault();}});press(link,'Enter');click(link,{ctrlKey:true});link.dispatchEvent(new w.MouseEvent('auxclick',{bubbles:true,cancelable:true,button:1}));assert.deepEqual(defaults,[['click',0,false,false,oracle.actualTarget],['click',0,true,false,oracle.actualTarget],['auxclick',1,false,false,oracle.actualTarget]]);press($('#pricing-category-2'),'Enter');await mount();assert.equal($('#pricing-plan-panel').getAttribute('aria-labelledby'),'pricing-service-product-discovery');await act(async()=>press($('#pricing-category-0'),'Enter'));pending.get('product-discovery').resolve(viewResponse('product-discovery'));await new Promise(setImmediate);assert.equal($('.pricing-plan.is-featured a').getAttribute('href'),brandContact);assert.deepEqual(writes.map(p=>new URL(p,canonical).searchParams.get('service')),['website-design','product-discovery','brand-strategy']);console.log('NATIVE',JSON.stringify(defaults),'WRITES',JSON.stringify(writes));});
test('independent unrecognized query not carried into selected contacts or history',async t=>{const {$,w,start,press,mount}=await fixture(t,'?category=branding-design&market=unlisted&other=canary&utm_source=unapproved&utm_campaign=unapproved',async()=>viewResponse('website-design'));start();await new Promise(setImmediate);const writes=observeHistory(w);press($('#pricing-category-1'),'Enter');await new Promise(setImmediate);assert.equal($('.pricing-plan.is-featured a').getAttribute('href'),oracle.actualTarget);assert.deepEqual(writes,[expectedCold.path]);await mount();assert.equal($('.pricing-plan.is-featured a').getAttribute('href'),oracle.actualTarget);assert.deepEqual(writes,[expectedCold.path]);});
test('independent real pricing response: exactly all 84 published names bytes and SRI',async()=>{const fixtureURL=new URL('../../../../../../publication/pricing-fixture.json',import.meta.url);const fixtureBytes=await readFile(fixtureURL),pin=JSON.parse(fixtureBytes),fixtureSHA=createHash('sha256').update(fixtureBytes).digest('hex');assert.equal(fixtureSHA,'5d1f506f98b60616bbd09f7e376ed38ea745ecc5b3ef8faabb00a6e5e8845f09');const route=await build({stdin:{contents:`export {GET,getStaticPaths} from './src/pages/assets/pricing-views/[slug].json.ts';`,resolveDir:repo},platform:'node',format:'cjs',jsx:'automatic',mainFields:['module','main'],external:['react','react-dom'],bundle:true,write:false});const {GET,getStaticPaths}=load(route.outputFiles[0].text);const names=getStaticPaths().map(x=>x.params.slug+'.json').sort();assert.equal(names.length,84);assert.deepEqual(names,Object.keys(pin).sort());assert.deepEqual(names,Object.keys(integrity).map(s=>s+'.json').sort());let bytes=0;for(const name of names){const slug=name.slice(0,-5),response=GET({params:{slug}}),body=Buffer.from(await response.arrayBuffer()),hash=createHash('sha256').update(body).digest();assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'application/json');assert.equal(hash.toString('hex'),pin[name],name+' byte contract');assert.equal('sha256-'+hash.toString('base64'),integrity[slug],name+' SRI');assert.equal(JSON.parse(body).slug,slug);bytes+=body.length;}console.log('FIXTURE',JSON.stringify({names:names.length,bytes,matched:84,sri:84,fixtureSHA}));});

// Real parser reentrancy: the sentinel issues input inside the original stream,
// before the service panel's opening tag. It does not provide any missing UI.
for(const keepOpen of [false,true])test(`partial SSR choice, native defaults, second offer and Compare handoff (${keepOpen})`,async t=>{
 const marker='<div id="pricing-service-panel"';assert.equal(html.split(marker).length,2);
 const snapshots=[],writes=[],defaults=[],second=index[1].offers[1];let pending;
 const expected=JSON.parse(nativePricingView(second).json).html;
 const expectedDoc=new JSDOM(expected).window.document;
 const href=expectedDoc.querySelector('.is-featured a').getAttribute('href');
 const state=w=>{const d=w.document,plans=[...d.querySelectorAll('.pricing-plan')];return {slug:d.querySelector('#pricing-plan-panel')?.getAttribute('aria-labelledby'),links:plans.map(p=>p.querySelector('a').getAttribute('href')),expanded:d.querySelector('.pricing-compare-toggle')?.getAttribute('aria-expanded'),rows:plans.map(p=>p.querySelectorAll('li').length),focus:d.activeElement?.id};};
 const dom=new JSDOM(html.replace(marker,'<script>window.checkpoint()</script>'+marker),{url:canonical,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.checkpoint=()=>{const d=w.document,b=d.querySelector('#pricing-category-1');const hist=w.history.replaceState.bind(w.history);w.history.replaceState=(s,t,url)=>{writes.push(String(url));return hist(s,t,url)};b.focus();b.click();snapshots.push(state(w));const target=d.querySelector('#pricing-service-'+second);if(!target)return;target.focus();target.click();const a=d.querySelector('.is-featured a');for(const [type,button,ctrlKey] of [['click',0,false],['click',0,true],['auxclick',1,false]]){d.addEventListener(type,e=>{defaults.push([e.defaultPrevented,e.target.getAttribute('href')]);e.preventDefault()},{once:true});a.dispatchEvent(new w.MouseEvent(type,{bubbles:true,cancelable:true,button,ctrlKey}));}const toggle=d.querySelector('.pricing-compare-toggle');toggle.click();snapshots.push(state(w));toggle.click();snapshots.push(state(w));if(keepOpen)toggle.click();};}});
 const w=dom.window,d=w.document,island=d.querySelector('astro-island');w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=()=>{};
 const globals={window:w,document:d,location:w.location,HTMLElement:w.HTMLElement,Element:w.Element,Event:w.Event,CustomEvent:w.CustomEvent,KeyboardEvent:w.KeyboardEvent,SVGElement:w.SVGElement,IntersectionObserver:class{observe(){}unobserve(){}disconnect(){}},requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w),getComputedStyle:w.getComputedStyle.bind(w),fetch:()=>{pending=Promise.withResolvers();return pending.promise},IS_REACT_ACT_ENVIRONMENT:true};const saved=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));for(const [k,v] of Object.entries(globals))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
 let mounted=false;t.after(async()=>{if(mounted)await act(async()=>island.dispatchEvent(new w.Event('astro:unmount')));w.close();expectedDoc.defaultView.close();for(const [k,v] of saved)if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k]});
 assert.equal(snapshots[0].slug,'pricing-service-website-design');assert.equal(snapshots[0].links[1],'/contact/?service=websites-ecommerce&offering=website-design&package=Complete#project-brief');assert.equal(snapshots[0].focus,'pricing-category-1');assert.equal(snapshots[1].slug,'pricing-service-'+second);assert.equal(snapshots[1].expanded,'true');assert.equal(snapshots[2].expanded,'false');assert.ok(snapshots[1].rows.some((n,i)=>n>snapshots[2].rows[i]));assert.deepEqual(defaults,Array(3).fill([false,href]));
 const postTail=state(w);assert.equal(d.querySelectorAll('#packages').length,1);assert.equal(d.querySelectorAll('#pricing-plan-panel').length,1);assert.deepEqual(postTail,keepOpen?snapshots[1]:snapshots[2]);assert.deepEqual(postTail.links,[...expectedDoc.querySelectorAll('.pricing-plan a')].map(a=>a.getAttribute('href')));assert.equal(postTail.focus,'pricing-service-'+second);
 const held=Promise.withResolvers(),done=directive(()=>held.promise,{value:JSON.stringify({index,integrity})},island);assert.ok(pending);await act(async()=>{held.resolve(async()=>{await reactClient(island)(Pricing,{},{},{client:'pricing'});island.removeAttribute('ssr');mounted=true});await done});assert.deepEqual(state(w),postTail);assert.equal(writes.length,2);
 const toggle=d.querySelector('.pricing-compare-toggle');await act(async()=>toggle.click());assert.equal(toggle.getAttribute('aria-expanded'),String(!keepOpen));assert.deepEqual(state(w).rows,keepOpen?snapshots[2].rows:snapshots[1].rows);await act(async()=>toggle.click());assert.deepEqual(state(w),postTail);pending.resolve(viewResponse(second));await new Promise(setImmediate);assert.deepEqual(state(w),postTail);assert.equal(writes.length,2);
});
