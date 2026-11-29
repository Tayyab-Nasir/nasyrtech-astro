import {getState,subscribe} from './state';
import {installFooterFilm} from './shell-static';

export function installHeroEffects(hero:HTMLElement){
  installFooterFilm(hero,'hero');
  const layer=hero.querySelector<HTMLElement>('.hero-parallax')!;
  const anchor=hero.querySelector<HTMLElement>('.hero-backdrop-anchor')!;
  const typed=hero.querySelector<HTMLElement>('[data-typed-word]')!;
  if(!layer||!anchor||!typed)return;
  const words=['matter','inspire','connect','perform'];
  let index=0,count=words[0].length,deleting=true,timer=0,frame=0,inView=false,backdropVisible=true,active=false;
  function tick(){
    if(document.hidden){timer=window.setTimeout(tick,500);return;}
    const word=words[index];count+=deleting?-1:1;typed.textContent=word.slice(0,count);
    let delay=deleting?65:115;
    if(!count){index=(index+1)%words.length;deleting=false;delay=280;}
    else if(count===word.length&&!deleting){deleting=true;delay=1900;}
    timer=window.setTimeout(tick,delay);
  }
  function paint(){
    frame=0;const {motion}=getState();
    if(!motion){layer.style.transform='none';return;}
    const {top,height}=anchor.getBoundingClientRect();
    const pct=Math.min(1,Math.max(0,-top/(height||1)));
    layer.style.transform='translateY('+(220*pct)+'px) scale('+(1.04+.16*pct)+')';
  }
  function queue(){if(!frame&&backdropVisible)frame=requestAnimationFrame(paint);}
  function sync(){
    const {motion,intro}=getState(),next=motion&&!intro&&inView;
    queue();
    if(next===active)return;
    active=next;clearTimeout(timer);index=0;count=words[0].length;deleting=true;typed.textContent=words[0];
    if(active)timer=window.setTimeout(tick,1900);
  }
  new IntersectionObserver(entries=>{inView=entries[entries.length-1].isIntersecting;sync();}).observe(typed);
  new IntersectionObserver(es=>{backdropVisible=es[es.length-1].isIntersecting;queue();}).observe(anchor);
  subscribe(sync);window.addEventListener('scroll',queue,{passive:true});window.addEventListener('resize',queue,{passive:true});
  const ticker=document.querySelector<HTMLElement>('.creative-ticker');
  if(ticker){let visible=false;const update=()=>{ticker.dataset.active=String(visible&&!getState().intro);};
    new IntersectionObserver(es=>{visible=es[es.length-1].isIntersecting;update();}).observe(ticker);subscribe(update);}
  paint();
}
