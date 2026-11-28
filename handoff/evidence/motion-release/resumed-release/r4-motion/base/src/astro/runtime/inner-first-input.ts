import { getState, subscribe } from './state';

// These semantic controls own their original buttons for their entire lifetime.
// Enter and Space already synthesize a click: do not also listen to keydown.
const wired = new WeakSet<Element>();
export function own(main: Element, selector: string, install: (root: HTMLElement) => void) {
  for (const root of main.querySelectorAll<HTMLElement>(selector)) {
    if (wired.has(root) || root.closest('astro-island') || root.querySelector('astro-island')) continue;
    wired.add(root); install(root);
  }
}
const buttons = (root: Element, selector: string) => [...root.querySelectorAll<HTMLButtonElement>(selector)];
function select(list: HTMLButtonElement[], index: number, name = 'is-active') {
  list.forEach((b,i) => { b.setAttribute('aria-pressed',String(i===index)); b.classList.toggle(name,i===index); });
}
export function method(root: HTMLElement) {
  const list=buttons(root,'.method-steps button');
  list.forEach((b,i)=>b.addEventListener('click',()=>select(list,i)));
}
export function specificFaq(root: HTMLElement) {
  const list=buttons(root,'article h3 button');
  const glyph=(state: boolean)=>root.querySelector(`button[aria-expanded="${state}"] svg path`)?.getAttribute('d');
  const minus=glyph(true),plus=glyph(false);
  list.forEach(b=>b.addEventListener('click',()=>{
    const opening=b.getAttribute('aria-expanded')!=='true';
    for(const item of list){
      const selected=opening&&item===b, answer=document.getElementById(item.getAttribute('aria-controls')!);
      item.setAttribute('aria-expanded',String(selected)); if(answer)answer.hidden=!selected;
      const d=selected?minus:plus; if(d)item.querySelector('svg path')?.setAttribute('d',d);
    }
  }));
}
export type GridFilter = {current: string; paint?: (filter: string)=>void};
export function exhibition(root: HTMLElement, mount: (grid:HTMLElement, cards:HTMLElement[], filter:GridFilter)=>void) {
  const grid=root.querySelector<HTMLElement>('.portfolio-exhibition-grid')!, list=buttons(root,'.portfolio-filters button');
  const cards=[...grid.querySelectorAll<HTMLElement>('[data-inner-card]')];
  const entries=cards.map(el=>({el,categories:JSON.parse(el.dataset.innerCard!).categories as string[]}));
  const status=root.querySelector<HTMLElement>('[role=status]')!, filter:GridFilter={current:list[0].textContent!};
  list.forEach((b,i)=>b.addEventListener('click',()=>{
    const label=b.textContent!; if(label===filter.current)return;
    filter.current=label;select(list,i,'is-selected');
    const visible=entries.filter(e=>i===0||e.categories.includes(label));
    if(filter.paint) filter.paint(label);
    else grid.replaceChildren(...visible.map(e=>e.el));
    status.textContent=`${visible.length} ${visible.length===1?'project':'projects'}`;
  }));
  mount(grid,cards,filter);
}
export type Stage = {title:string;copy:string;detail:string};
export function workflow(root: HTMLElement) {
  const stages:Stage[]=JSON.parse(root.dataset.innerStages!);
  const list=buttons(root,'.workflow-steps button'),panel=root.querySelector<HTMLElement>('.workflow-stage')!;
  const next=panel.querySelector<HTMLButtonElement>('button')!, label=[...next.childNodes].find(n=>n.nodeType===Node.TEXT_NODE)!;
  // Same regular Phosphor Check as the original, in the original size-18 SVG.
  const check=list[0].querySelector('svg')!.cloneNode(true) as SVGSVGElement;
  check.querySelector('path')!.setAttribute('d','M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z');
  let step=0,animation:Animation|undefined;
  const play=()=>{animation?.cancel(); if(getState().motion&&!getState().intro)animation=panel.animate?.([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:400,easing:'ease-out'});};
  function show(i:number){
    if(i===step)return; step=i;select(list,i);
    list.forEach((b,n)=>b.querySelector('span')!.replaceChildren(n<i?check.cloneNode(true):String(n+1).padStart(2,'0')));
    panel.querySelector('.workflow-stage-number')!.textContent=`STAGE ${i+1} / ${stages.length}`;
    panel.querySelector('h3')!.textContent=stages[i].title; panel.querySelector('blockquote')!.textContent=stages[i].copy;
    panel.querySelector('p')!.textContent=stages[i].detail; label.textContent=i===stages.length-1?'Replay the example':'Next stage'; play();
  }
  list.forEach((b,i)=>b.addEventListener('click',()=>show(i)));next.addEventListener('click',()=>show((step+1)%stages.length));
  // The original played the first panel on near-view mount, not on page load.
  if('IntersectionObserver' in window){const observer=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){observer.disconnect();if(step===0)play();}},{rootMargin:'320px 0px'});observer.observe(root);}
  subscribe(()=>{if(!getState().motion||getState().intro)animation?.cancel();});
}
