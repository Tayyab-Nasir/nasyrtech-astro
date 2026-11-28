import { createContext, useContext } from 'react';
export const PageActive = createContext(true);
export const SiteScroll = createContext<(top:number)=>void>(top=>{if(typeof window!=='undefined')window.scrollTo({top,behavior:'instant'});});
export const usePageActive=()=>useContext(PageActive);
export const useSiteScroll=()=>useContext(SiteScroll);
