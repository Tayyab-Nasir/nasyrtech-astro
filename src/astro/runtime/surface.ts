import type { RenderSurface } from './surface-react';
import { installSurfaceRecovery, surfaceFailed, surfaceRecovered } from './surface-recovery';

type When='now'|'near'|'intent';
type Loader=()=>Promise<RenderSurface>;
const registered=new WeakSet<Element>();
const control='button, a[href], input, select, textarea, summary, [role="button"], [role="tab"], [role="option"], [tabindex]';
function controls(root:Element){return [root,...root.querySelectorAll(control)].filter(n=>n.matches(control));}
function locate(root:Element,target:Element){
  const selected=target.closest(control);
  if(!selected||!root.contains(selected))return null;
  const list=controls(root); const index=list.indexOf(selected);
  const tag=selected.localName, attrs=['id','aria-label','name','data-action','role'].map(k=>[k,selected.getAttribute(k)] as const).filter(([,v])=>Boolean(v));
  const href=selected.getAttribute('href');
  return (next:Element)=>{
    const choices=controls(next); const match=(e:Element)=>e.localName===tag && attrs.every(([k,v])=> e.getAttribute(k)===v) && (href===null || e.getAttribute('href')===href);
    if(choices[index]&&match(choices[index]))return choices[index] as HTMLElement;
    const hits=choices.filter(match);return hits.length===1?hits[0] as HTMLElement:null;
  };
}
type Handoff=(fallback:boolean)=>void;
function ownsKey(button:Element,e:KeyboardEvent){
  // Mirrors InteractiveBrand and AtlasViewport. Neither a tabindex nor a
  // button role gives an element ownership of the browser's scrolling keys.
  if(e.target!==button || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)return false;
  const arrow=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key);
  if(button.matches('button.brand-object-control:enabled'))return arrow || e.key==='Home';
  return arrow && button.matches('.atlas-viewport[data-mode="globe"][data-ready="true"]');
}
function registration(el:Element,load:Loader,when:When,handoff?:Handoff){
  // An independently owned widget must never disappear with an enhanced ancestor.
  if(registered.has(el)||el.matches('html,body,main,#root,astro-island')||el.closest('astro-island')||el.querySelector('astro-island'))return;
  registered.add(el);
  let busy=false,observer:IntersectionObserver|undefined;
  type Address=NonNullable<ReturnType<typeof locate>>;
  type Action={address:Address; key?:string; code?:string; alt:boolean; ctrl:boolean; meta:boolean; shift:boolean};
  const queued:Action[]=[];
  const on=(event:string,fn:EventListener)=>el.addEventListener(event,fn,true);
  const off=(event:string,fn:EventListener)=>el.removeEventListener(event,fn,true);
  function clear(){observer?.disconnect();for(const n of ['pointerover','pointerdown','focusin'])off(n,warm);off('click',act);off('keydown',act);}
  const warm=()=>{void activate();};
  function act(e:Event){
    if(!(e.target instanceof Element))return;
    const address=locate(el,e.target);if(!address){warm();return;}
    const button=e.target.closest<HTMLElement>(control); if(!button){warm();return;}
    // Do not intercept real native navigation (including Ctrl/middle-click),
    // details, scrolling, selection, typing, or a submit action.
    const native=button.matches('a[href],summary,select,textarea,input:not([type="button"]),button[type="submit"]');
    const key=e.type==='keydown'?(e as KeyboardEvent).key:undefined;
    // Enter/Space on a real button produce a native click. Never queue both.
    const wantsKey=key!==undefined && ownsKey(button,e as KeyboardEvent);
    if(!native && (e.type==='click'||wantsKey) && !e.defaultPrevented){
      const m=e as MouseEvent|KeyboardEvent;
      e.preventDefault();e.stopImmediatePropagation();
      if(queued.length<16)queued.push({address,key,code:key?(e as KeyboardEvent).code:undefined,alt:m.altKey,ctrl:m.ctrlKey,meta:m.metaKey,shift:m.shiftKey});
    }
    warm();
  }
  async function activate(){
    if(busy||!el.isConnected)return;
    busy=true;observer?.disconnect();
    let wrapper:HTMLElement|undefined,unmount:(()=>void)|undefined,failed=false;
    const fail=()=>{
      if(failed)return;failed=true;
      if(wrapper?.isConnected)wrapper.replaceWith(el);
      queued.length=0;clear(); if(unmount)queueMicrotask(unmount);
      handoff?.(true); busy=false;
      if(el.isConnected)surfaceFailed(el,()=>{if(!busy){listen();warm();}});
    };
    try {
      const [render,{mountSurface}]=await Promise.all([load(),import('./surface-react')]);
      // Preserve a native player started before the portfolio motion code arrived.
      // Filtering out its card or closing the film lets the grid take over.
      if (el.matches('.portfolio-exhibition-grid') && el.querySelector('details.portfolio-film[open]')) {
        await new Promise<void>(resolve => {
          const observer = new window.MutationObserver(() => {
            if (el.querySelector('details.portfolio-film[open]')) return;
            observer.disconnect();
            resolve();
          });
          observer.observe(el, {subtree:true, childList:true, attributes:true, attributeFilter:['open']});
        });
      }
      if(!el.isConnected){clear();return;}
      const focused=document.activeElement && el.contains(document.activeElement)?locate(el,document.activeElement):null;
      const drafts=[...el.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select')].filter(e=>!e.matches('[type="password"],[type="file"],[type="hidden"]')).map(field=>({address:locate(el,field),value:field.value,checked:field instanceof HTMLInputElement?field.checked:undefined}));
      const openDetails=[...el.querySelectorAll('details')].map(d=>d.open);
      wrapper=document.createElement('div');wrapper.style.display='contents';wrapper.dataset.astroSurface='mounting';
      el.replaceWith(wrapper);
      unmount=mountSurface(wrapper,render,fail);
      if(failed){queueMicrotask(unmount);return;}
      wrapper.dataset.astroSurface='ready';clear();
      for(const d of drafts){
        const field=d.address?.(wrapper);
        if(!(field instanceof HTMLInputElement||field instanceof HTMLTextAreaElement||field instanceof HTMLSelectElement))continue;
        if(field.value!==d.value){
          // Use the native setter so React's value tracker can see the change.
          Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field),'value')?.set?.call(field,d.value);
          field.dispatchEvent(new Event(field instanceof HTMLSelectElement?'change':'input',{bubbles:true}));
        }
        if(field instanceof HTMLInputElement && d.checked!==undefined && /^(checkbox|radio)$/.test(field.type) && field.checked!==d.checked)field.click();
      }
      [...wrapper.querySelectorAll('details')].forEach((d,i)=>{if(openDetails[i]!==undefined)d.open=openDetails[i];});
      focused?.(wrapper)?.focus({preventScroll:true});
      for(const a of queued.splice(0)){
        const element=a.address(wrapper);if(!element||!element.isConnected)continue;
        const init={bubbles:true,cancelable:true,altKey:a.alt,ctrlKey:a.ctrl,metaKey:a.meta,shiftKey:a.shift};
        if(a.key)element.dispatchEvent(new KeyboardEvent('keydown',{...init,key:a.key,code:a.code}));
        else element.dispatchEvent(new MouseEvent('click',{...init,button:0}));
      }
      if(!failed){handoff?.(false);surfaceRecovered(el);}
    } catch { fail(); }
  }
  function listen(){for(const n of ['pointerover','pointerdown','focusin'])on(n,warm);on('click',act);on('keydown',act);}
  listen();
  if(when==='now')warm();
  else if(when==='near'){
    if('IntersectionObserver' in window){observer=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))warm();},{rootMargin:'320px 0px'});observer.observe(el);}
    else warm();
  }
}
export function enhance(target:Element|string,load:Loader,when:When='near',handoff?:Handoff){
  // The assistant is registered synchronously by boot, before route imports.
  installSurfaceRecovery();
  if(typeof target==='string')document.querySelectorAll(target).forEach(el=>registration(el,load,when,handoff));
  else registration(target,load,when,handoff);
}
