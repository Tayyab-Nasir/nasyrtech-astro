import { createContext, useCallback, useContext, useSyncExternalStore } from 'react';
import { campaignMedium, campaignSourceFor, isLaunchJourney, isRedesignJourney, launchCampaign, redesignCampaign, type CampaignSource, type CampaignTag } from '../shared/workflow-campaign';
import { markets, requestedMarket, withProjectMarket, type Market } from './market-index';
import { origin, type Page } from './routes';

const identity = (path: string) => path;
export const ProjectLinkContext = createContext(identity);
export const useProjectLink = () => useContext(ProjectLinkContext);

const projectRoute = /^\/(?:services|pricing|portfolio|case-studies|contact)\//;
const emptySelection = () => undefined;
const marketFromQuery = () => requestedMarket(new URLSearchParams(window.location.search));
const redesignFromLocation = () => {
  const {pathname, search} = window.location;
  const query = new URLSearchParams(search);
  if (isRedesignJourney(pathname, query)) return campaignSourceFor(query, redesignCampaign.name);
};
const launchFromLocation = () => {
  const {pathname, search} = window.location;
  const query = new URLSearchParams(search);
  if (isLaunchJourney(pathname, query)) return campaignSourceFor(query, launchCampaign.name);
};
const marketChange = 'project-market-change';
function subscribe(listener: () => void) {
  window.addEventListener('popstate', listener);
  window.addEventListener(marketChange, listener);
  return () => {
    window.removeEventListener('popstate', listener);
    window.removeEventListener(marketChange, listener);
  };
}

export function projectLinkFor(path: string, market?: Market, currentPath?: string, campaign?: CampaignSource | CampaignTag) {
  // Both sections share the live form. A fragment jump keeps its draft,
  // selected package and city in the same document.
  if (currentPath === '/contact/' && path.startsWith('/contact/#')) return path.slice(currentPath.length);
  if (!projectRoute.test(path)) return path;
  const target = withProjectMarket(path, market);
  if (!campaign) return target;
  const url = new URL(target, origin);
  const {name, source} = typeof campaign === 'string' ? {name: redesignCampaign.name, source: campaign} : campaign;
  const matched = name === launchCampaign.name ? isLaunchJourney(url.pathname, url.searchParams)
    : name === redesignCampaign.name && isRedesignJourney(url.pathname, url.searchParams);
  if (!matched) return target;
  url.searchParams.set('utm_source', source);
  url.searchParams.set('utm_medium', campaignMedium);
  url.searchParams.set('utm_campaign', name);
  return url.pathname + url.search + url.hash;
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

export function usePageProjectLink(page: Page) {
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
