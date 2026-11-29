import { createContext, useContext, useSyncExternalStore, type PropsWithChildren } from 'react';
import { getState, getServerState, initState, subscribe } from './runtime/state';
export { initialMotion, rememberMotion } from './runtime/preference';
export const MotionEnabled=createContext(false);
export const HydratedWords=createContext(false);
export const useSiteMotion=()=>useContext(MotionEnabled);

function watch(fn:()=>void){initState();return subscribe(fn);}
// Pricing/contact keep their independent React roots and canonical SSR snapshot.
// All islands nevertheless see the same live pause switch, even with storage disabled.
export function ScopedMotion({children}:PropsWithChildren){
  const state=useSyncExternalStore(watch,getState,getServerState);
  return <HydratedWords.Provider value={true}><MotionEnabled.Provider value={state.motion}>{children}</MotionEnabled.Provider></HydratedWords.Provider>;
}
