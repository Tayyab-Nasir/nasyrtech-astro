import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getState, subscribe } from './state';

// The LocationsPage map owns a separate renderer. These are its two original
// page-specific GSAP effects; do not mount the directory or active hash target.
export function installLocationMotion(main: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger);
  let context: gsap.Context | undefined;
  const sync = () => {
    const {motion,intro}=getState();
    if (!motion || intro) {context?.revert();context=undefined;return;}
    if(context)return;
    context=gsap.context(()=>{
      const strip=main.querySelector('.location-ticker');
      if(strip)gsap.fromTo(strip.querySelector('.location-ticker-track'),{x:0},{x:()=>-Math.min(innerWidth*.55,650),ease:'none',scrollTrigger:{trigger:strip,start:'top bottom',end:'bottom top',scrub:.5,invalidateOnRefresh:true}});
      for(const card of main.querySelectorAll('.location-address-card'))gsap.from(card,{y:26,duration:.7,ease:'power3.out',clearProps:'transform',scrollTrigger:{trigger:card,start:'top 96%',once:true}});
    },main);
  };
  subscribe(sync);sync();
}
