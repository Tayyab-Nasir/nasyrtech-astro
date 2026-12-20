import { campaignMedium, campaignSourceFor, campaignSources, isLaunchJourney, isRedesignJourney, isRedesignLanding, launchCampaign, redesignCampaign, workflowCampaignSource } from './workflow-campaign';

export const worksheetPath = '/services/workflow-automation/';
export const youtubeProfileLinks = [
  {page: '/contact/', campaign: 'channel_profile', channel: 'channel_profile:youtube'},
  {page: '/labs/', campaign: 'interactive_demos', channel: 'interactive_demos:youtube'},
] as const;
export const analyticsEvents = ['page_open', 'worksheet_open', 'worksheet_download', 'worksheet_brief_start'] as const;
export type AnalyticsEvent = (typeof analyticsEvents)[number];
export const analyticsChannels = [
  'untagged', ...youtubeProfileLinks.map(link => link.channel), ...campaignSources, ...campaignSources.map(source => `${redesignCampaign.name}:${source}` as const),
  ...campaignSources.map(source => `${launchCampaign.name}:${source}` as const),
] as const;
export type AnalyticsChannel = (typeof analyticsChannels)[number];

export function analyticsChannelFor(page: string, query: URLSearchParams): AnalyticsChannel {
  const youtubeLink = youtubeProfileLinks.find(link => link.page === page);
  if (youtubeLink) {
    const tags = {utm_source: 'youtube', utm_medium: campaignMedium, utm_campaign: youtubeLink.campaign};
    if (Object.entries(tags).every(([key, value]) => {
      const values = query.getAll(key);
      return values.length === 1 && values[0] === value;
    })) return youtubeLink.channel;
  }
  if (isLaunchJourney(page, query)) {
    const source = campaignSourceFor(query, launchCampaign.name);
    if (source) return `${launchCampaign.name}:${source}`;
  }
  if ((isRedesignLanding(page) || page === '/contact/') && isRedesignJourney(page, query)) {
    const source = campaignSourceFor(query, redesignCampaign.name);
    if (source) return `${redesignCampaign.name}:${source}`;
  }
  if (page === worksheetPath || page === '/contact/') return workflowCampaignSource(query) ?? 'untagged';
  return 'untagged';
}

export function countablePage(path: string) {
  return path !== '/privacy-policy/' && path !== '/terms-and-conditions/' && path !== '/404/';
}
