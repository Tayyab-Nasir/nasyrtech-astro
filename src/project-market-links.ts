import { createContext, useCallback, useContext, useSyncExternalStore } from 'react';
import { launchCampaign } from '../shared/workflow-campaign';
import { markets } from './market-index';
import type { Page } from './routes';
import { projectRoute, projectLinkFor, marketFromQuery, marketChange, redesignFromLocation, launchFromLocation } from './astro/project-navigation';
export { projectLinkFor } from './astro/project-navigation';
const identity = (path: string) => path;
export const ProjectLinkContext = createContext(identity);
export const useProjectLink = () => useContext(ProjectLinkContext);

const emptySelection = () => undefined;
function subscribe(listener: () => void) {
  window.addEventListener('popstate', listener);
  window.addEventListener(marketChange, listener);
  return () => {
    window.removeEventListener('popstate', listener);
    window.removeEventListener(marketChange, listener);
  };
}

export function useRequestedMarket() {
  return useSyncExternalStore(subscribe, marketFromQuery, emptySelection);
}

export function removeRequestedMarket() {
  const url = new URL(window.location.href);
  url.searchParams.delete('market');
  window.history.replaceState(window.history.state, '', url);
  window.dispatchEvent(new Event(marketChange));
}

export function usePageProjectLink(page: Pick<Page, 'path'|'kind'|'index'>) {
  const selected = useRequestedMarket();
  const redesignSource = useSyncExternalStore(subscribe, redesignFromLocation, emptySelection);
  const launchSource = useSyncExternalStore(subscribe, launchFromLocation, emptySelection);
  // A guide starts in its own city. Other project pages continue the city in
  // their own URL so changing guides, Back and removing the city stay local.
  const guideMarket = page.kind === 'market' ? markets[page.index!] : undefined;
  const market = projectRoute.test(page.path) ? selected : guideMarket;
  return useCallback((path: string) => projectLinkFor(path, market, page.path,
    launchSource ? {name: launchCampaign.name, source: launchSource} : redesignSource),
  [market, page.path, redesignSource, launchSource]);
}
