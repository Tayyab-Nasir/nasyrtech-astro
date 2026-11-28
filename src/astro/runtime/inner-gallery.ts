import { animate } from 'framer-motion/dom';
import gsap from 'gsap';
import { getState, subscribe } from './state';

// /services/ uses ServicesGallery(heading=false): unlike the homepage these
// seven rails respond to selection/hover/focus and never enter scroll mode.
// All seven complete copy regions and their native market-aware links are SSR.
export function installServiceGallery(main: HTMLElement) {
  const sequence=main.querySelector<HTMLElement>('#services .service-scroll-sequence');if(!sequence)return;
  const panels=[...sequence.querySelectorAll<HTMLElement>('.service-panel')];
  const copies=[...sequence.querySelectorAll<HTMLElement>('.service-gallery-detail')];
  const tabs=[...sequence.querySelectorAll<HTMLButtonElement>('.service-sequence-mobile-controls button')];
  if(!panels.length||panels.length!==copies.length||panels.length!==tabs.length)return;
  let active=-1,timer:ReturnType<typeof setTimeout>|undefined;
  const tweens=new Map<HTMLElement,ReturnType<typeof animate>>();
  let detail: gsap.core.Tween|undefined;
  const moving=()=>getState().motion&&!getState().intro;
  function choose(index:number,force=false) {
    if(index===active&&!force)return;
    active=index;
    panels.forEach((panel,i)=>{
      const selected=i===index,rail=panel.querySelector<HTMLButtonElement>('.service-rail')!,body=panel.querySelector<HTMLElement>('.service-panel-body')!;
      panel.classList.toggle('is-expanded',selected);rail.setAttribute('aria-expanded',String(selected));
      body.inert=!selected;body.setAttribute('aria-hidden',String(!selected));
      tabs[i].setAttribute('aria-pressed',String(selected));copies[i].hidden=!selected;
      tweens.get(panel)?.stop();
      if(moving()&&!force)tweens.set(panel,animate(panel,{flexGrow:selected?1:0},{type:'spring',stiffness:115,damping:25}));
      else panel.style.flexGrow=String(selected?1:0);
    });
    sequence!.dataset.activeService=copies[index].id.replace(/^service-copy-/,'');
    detail?.kill();copies.forEach(c=>c.style.removeProperty('transform'));
    if(moving())detail=gsap.fromTo(copies[index],{y:12},{y:0,duration:.4,ease:'power3.out',clearProps:'transform'});
    const strip=tabs[index].parentElement!;
    if(strip.scrollWidth>strip.clientWidth)strip.scrollTo({left:tabs[index].offsetLeft-(strip.clientWidth-tabs[index].offsetWidth)/2,behavior:'instant'});
  }
  panels.forEach((p,i)=>{
    const b=p.querySelector<HTMLButtonElement>('.service-rail')!;
    b.addEventListener('focus',()=>choose(i));b.addEventListener('click',()=>choose(i));tabs[i].addEventListener('click',()=>choose(i));
    p.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&matchMedia('(hover: hover)').matches){clearTimeout(timer);timer=setTimeout(()=>choose(i),100);}});
    p.addEventListener('pointerleave',()=>clearTimeout(timer));
  });
  choose(0,true);subscribe(()=>choose(active,true));
}
