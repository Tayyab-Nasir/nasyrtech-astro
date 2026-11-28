import { Component, useSyncExternalStore, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { MotionConfig } from 'framer-motion';
import { ProjectLinkContext, usePageProjectLink } from '../../project-market-links';
import type { Page } from '../../routes';
import { MotionEnabled } from '../MotionPreference';
import { PageActive, SiteScroll } from './contexts';
import { getState, getServerState, scrollToY, subscribe, type RuntimeState } from './state';

export type RenderSurface = (s:RuntimeState)=>ReactNode;
function Surface({render}:{render:RenderSurface}){
  const state=useSyncExternalStore(subscribe,getState,getServerState);
  const {pageKind,pageIndex}=document.body.dataset;
  const links=usePageProjectLink({path:location.pathname,kind:pageKind as Page['kind'],index:pageIndex===undefined?undefined:Number(pageIndex)},true);
  return <ProjectLinkContext.Provider value={links}><MotionEnabled.Provider value={state.motion}><PageActive.Provider value={!state.intro}><SiteScroll.Provider value={scrollToY}><MotionConfig reducedMotion={state.motion?'never':'always'}>{render(state)}</MotionConfig></SiteScroll.Provider></PageActive.Provider></MotionEnabled.Provider></ProjectLinkContext.Provider>;
}
// If an optional component cannot render, the native DOM is put back. Neither
// other islands nor the rest of a readable document depend on this React root.
class SurfaceBoundary extends Component<{children:ReactNode;fail:()=>void},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.fail();}
  render(){return this.state.failed?null:this.props.children;}
}
export function mountSurface(host:HTMLElement,render:RenderSurface,fail:()=>void){
  const root=createRoot(host);
  try { flushSync(()=>root.render(<SurfaceBoundary fail={fail}><Surface render={render}/></SurfaceBoundary>)); }
  catch(error){root.unmount();throw error;}
  return ()=>root.unmount();
}
