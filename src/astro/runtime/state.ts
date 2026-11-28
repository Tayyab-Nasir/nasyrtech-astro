import { initialMotion, preferenceKey, rememberMotion } from './preference';

export type RuntimeState = Readonly<{motion:boolean; intro:boolean}>;
const serverState: RuntimeState = Object.freeze({motion:false, intro:false});
let state = serverState;
const listeners = new Set<()=>void>();
let installed = false;
let driver: ((top:number)=>void)|null = null;
export const getState = ():RuntimeState => state;
export const getServerState = ():RuntimeState => serverState;
export function subscribe(fn:()=>void) { listeners.add(fn); return ()=>{listeners.delete(fn);}; }
function syncPage() {
  const shell=document.querySelector<HTMLElement>('#root > [data-motion]');
  if (!shell) return;
  shell.dataset.motion=state.motion?'on':'off';
  shell.inert=state.intro;
  if(state.intro) shell.setAttribute('aria-hidden','true'); else shell.removeAttribute('aria-hidden');
}
function publish(motion:boolean,intro:boolean) {
  if (motion===state.motion && intro===state.intro) return;
  state=Object.freeze({motion,intro});
  syncPage();
  for(const fn of [...listeners]) fn();
}
export function setMotion(enabled:boolean){ rememberMotion(enabled); publish(enabled,state.intro); }
export function toggleMotion(){ setMotion(!state.motion); }
export function setIntro(visible:boolean){ publish(state.motion,visible); }
export function requestIntro(){ setIntro(true); }
export function setScrollDriver(fn:((top:number)=>void)|null){ driver=fn; }
export function scrollToY(top:number){ if(driver) driver(top);else window.scrollTo({top,behavior:'instant'}); }
export function initState(){
  if(installed || typeof window==='undefined') return;
  installed=true;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>publish(initialMotion(),state.intro);
  sync();syncPage();
  motion.addEventListener('change',sync);
  window.addEventListener('storage',e=>{if(e.key===preferenceKey||e.key===null)sync();});
  // A bfcache entry can resume with a new preference; do not start a second app.
  window.addEventListener('pageshow',e=>{if(e.persisted)sync();});
}
