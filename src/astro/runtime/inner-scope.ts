import { animate } from 'framer-motion/dom';
import { getState, subscribe } from './state';

// OfferingPage's scope tile spring. No offering or price data in the client.
export function installScope(main: HTMLElement) {
  const tiles=main.querySelectorAll<HTMLElement>('.offering-scope-grid > div');
  for(const tile of tiles){
    let active:ReturnType<typeof animate>|undefined;
    const move=(y:number)=>{active?.stop();if(!getState().motion||getState().intro){tile.style.removeProperty('transform');return;}
      active=animate(tile,{y},{type:'spring',stiffness:160,damping:21});};
    tile.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')move(-5);});
    tile.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')move(0);});
    subscribe(()=>{if(!getState().motion||getState().intro)move(0);});
  }
}
