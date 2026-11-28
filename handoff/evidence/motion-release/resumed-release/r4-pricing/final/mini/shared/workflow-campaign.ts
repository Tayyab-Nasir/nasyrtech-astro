export const campaignName = 'first-workflow';
export const campaignMedium = 'organic_social';
export const redesignCampaign = {
  name: 'website_redesign_brief',
  path: '/services/website-design/',
  articlePath: '/resources/website-redesign-handover/',
  offering: 'website-design',
} as const;
export const launchCampaign = {
  name: 'product_launch_checklist',
  articlePath: '/resources/regional-launch-checklist/',
  offering: 'go-to-market',
} as const;
export const campaignSources = ['linkedin', 'facebook', 'instagram', 'threads', 'youtube', 'reddit', 'quora', 'stackoverflow'] as const;
export type CampaignSource = (typeof campaignSources)[number];
export type CampaignTag = {name: typeof campaignName | typeof redesignCampaign.name | typeof launchCampaign.name; source: CampaignSource};

export function campaignSourceFor(query: URLSearchParams, name: CampaignTag['name']): CampaignSource | undefined {
  // A published Threads preview retained this original tag after its text link was corrected.
  const threadsChecklist = name === redesignCampaign.name && query.get('utm_campaign') === 'redesign_checklist' && query.get('utm_source') === 'threads';
  if ((query.get('utm_campaign') !== name && !threadsChecklist) || query.get('utm_medium') !== campaignMedium) return;
  return campaignSources.find(source => source === query.get('utm_source'));
}

export function workflowCampaignSource(query: URLSearchParams) {
  return campaignSourceFor(query, campaignName);
}

export function isRedesignLanding(path: string) {
  return path === redesignCampaign.path || path === redesignCampaign.articlePath;
}

export function isRedesignJourney(path: string, query: URLSearchParams) {
  return isRedesignLanding(path) ||
    (path === '/pricing/' && query.get('service') === redesignCampaign.offering) ||
    (path === '/contact/' && query.get('offering') === redesignCampaign.offering);
}

export function isLaunchJourney(path: string, query: URLSearchParams) {
  return path === launchCampaign.articlePath ||
    (path === '/contact/' && query.get('offering') === launchCampaign.offering);
}

export function campaignBriefLine({name, source}: CampaignTag) {
  return `Campaign link: ${name} / ${source}`;
}
