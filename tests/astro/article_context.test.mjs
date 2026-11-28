// Use the published HTML and its actual parser script. No system, provider or network requests.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';
import {JSDOM} from 'jsdom';

const client=path.resolve(process.env.ASTRO_ARTICLE_CLIENT ?? fileURLToPath(new URL('../../dist/client/',import.meta.url)));
const base='https://example.invalid';
const articles=[
  {slug:'regional-launch-checklist',name:'product_launch_checklist',offering:'go-to-market',service:'marketing-growth',label:'Discuss your project'},
  {slug:'website-redesign-handover',name:'website_redesign_brief',offering:'website-design',service:'websites-ecommerce',label:'start a website redesign enquiry'},
];
function openArticle(slug, query){
  const dir=path.join(client,'resources',slug);
  const dom=new JSDOM(readFileSync(path.join(dir,'index.html'),'utf8'),{runScripts:'outside-only',url:`${base}/resources/${slug}/?${new URLSearchParams(query)}`});
  const w=dom.window,d=w.document;
  const scripts=[...d.querySelectorAll('script[data-project-link-context]')];
  assert.ok(scripts.length<=1,'only one parser-time owner');
  for(const s of scripts){
    const loc=new URL(s.src); assert.equal(loc.origin,base); assert.match(loc.pathname,/^\/assets\/project-context-[a-f0-9]+\.js$/); assert.ok(d.head.contains(s));
    new Script(readFileSync(path.join(client,loc.pathname.slice(1)),'utf8'),{filename:loc.pathname}).runInContext(dom.getInternalVMContext());
  }
  return {dom,d,w};
}
const tag=(s,c)=>({utm_source:s,utm_medium:'organic_social',utm_campaign:c});
const params=a=>Object.fromEntries(new URL(a.href).searchParams);
for(const a of articles){
  test(a.slug+' preserves a genuine copyable native brief link before hydration',()=>{
    const {dom,d,w}=openArticle(a.slug,{...tag('linkedin',a.name),market:'toronto'});
    try{
      const links=[...d.querySelectorAll('article a')];const cta=links.find(x=>x.textContent===a.label);assert.ok(cta,'actual published article CTA');
      const expected={service:a.service,offering:a.offering,...tag('linkedin',a.name)};
      for(const name of ['contextmenu','focusin','pointerdown','auxclick']){
        const e=new w.Event(name,{bubbles:true,cancelable:true});cta.dispatchEvent(e);
        assert.equal(e.defaultPrevented,false,'never intercept native navigation or copying');
        assert.deepEqual(params(cta),expected,'actual native href at '+name);assert.equal(new URL(cta.href).hash,'#project-brief');
      }
      d.dispatchEvent(new w.Event('DOMContentLoaded'));w.dispatchEvent(new w.Event('pageshow'));
      assert.deepEqual(params(cta),expected,'repeat sync does not duplicate/remove parameters');
      if(a.offering==='website-design'){
        const brief=links.find(x=>x.pathname==='/services/website-design/');assert.ok(brief);assert.deepEqual(params(brief),tag('linkedin',a.name));
      }
      for(const x of links.filter(x=>x.hasAttribute('download')||x.origin!==base||x.pathname.startsWith('/resources/')||x.pathname==='/services/go-to-market/'))assert.deepEqual(params(x),{},'do not tag unrelated links or attach article market: '+x.pathname);
    }finally{dom.window.close();}
  });
  test(a.slug+' rejects unknown, mismatched or incomplete campaign tags',()=>{
    const other=articles.find(x=>x!==a).name;
    for(const q of [{},tag('private-contact-string',a.name),tag('linkedin',other),{...tag('linkedin',a.name),utm_medium:'email'}]){
      const {d,dom,w}=openArticle(a.slug,{...q,market:'toronto'});
      try{const cta=[...d.querySelectorAll('article a')].find(x=>x.textContent===a.label);cta.dispatchEvent(new w.Event('focusin',{bubbles:true}));assert.deepEqual(params(cta),{service:a.service,offering:a.offering});}finally{dom.window.close();}
    }
  });
}
test('unrelated editorial pages do not need a project-context download',()=>{
  const {d,dom}=openArticle('sports-club-website-redesign',tag('linkedin','website_redesign_brief'));
  try{assert.equal(d.querySelectorAll('script[data-project-link-context]').length,0);}finally{dom.window.close();}
});
