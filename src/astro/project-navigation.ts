import { campaignMedium, campaignSourceFor, isLaunchJourney, isRedesignJourney, launchCampaign, redesignCampaign, type CampaignSource, type CampaignTag } from '../../shared/workflow-campaign';
import { requestedMarket, withProjectMarket, type Market } from '../market-index';

export const projectRoute = /^\/(?:services|pricing|portfolio|case-studies|contact)\//;
// A campaign article can be the origin of a project link, not a project destination.
export const needsProjectLinkContext = (path: string) => projectRoute.test(path) ||
  path === launchCampaign.articlePath || path === redesignCampaign.articlePath;
export const marketFromQuery = () => requestedMarket(new URLSearchParams(window.location.search));
export const redesignFromLocation = () => {
  const {pathname, search} = window.location;
  const query = new URLSearchParams(search);
  if (isRedesignJourney(pathname, query)) return campaignSourceFor(query, redesignCampaign.name);
};
export const launchFromLocation = () => {
  const {pathname, search} = window.location;
  const query = new URLSearchParams(search);
  if (isLaunchJourney(pathname, query)) return campaignSourceFor(query, launchCampaign.name);
};
export const marketChange = 'project-market-change';

export function projectLinkFromLocation(path: string) {
  const launch=launchFromLocation();
  const current=location.pathname;
  // The original provider accepts a requested market only on project pages.
  return projectLinkFor(path,projectRoute.test(current) ? marketFromQuery() : undefined,current,
    launch ? {name:launchCampaign.name,source:launch} : redesignFromLocation());
}

export function projectLinkFor(path: string, market?: Market, currentPath?: string, campaign?: CampaignSource | CampaignTag) {
  // Both sections share the live form. A fragment jump keeps its draft,
  // selected package and city in the same document.
  if (currentPath === '/contact/' && path.startsWith('/contact/#')) return path.slice(currentPath.length);
  if (!projectRoute.test(path)) return path;
  const target = withProjectMarket(path, market);
  if (!campaign) return target;
  const url = new URL(target, 'https://relative.invalid');
  const {name, source} = typeof campaign === 'string' ? {name: redesignCampaign.name, source: campaign} : campaign;
  const matched = name === launchCampaign.name ? isLaunchJourney(url.pathname, url.searchParams)
    : name === redesignCampaign.name && isRedesignJourney(url.pathname, url.searchParams);
  if (!matched) return target;
  url.searchParams.set('utm_source', source);
  url.searchParams.set('utm_medium', campaignMedium);
  url.searchParams.set('utm_campaign', name);
  return url.pathname + url.search + url.hash;
}
