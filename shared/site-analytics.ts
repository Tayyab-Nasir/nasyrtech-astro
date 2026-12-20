import { campaignMedium, campaignSourceFor, campaignSources, isLaunchJourney, isRedesignJourney, isRedesignLanding, launchCampaign, redesignCampaign, workflowCampaignSource } from './workflow-campaign';

export const worksheetPath = '/services/workflow-automation/';
export const youtubeProfileChannel = 'channel_profile:youtube';
const youtubeProfileTags = {utm_source: 'youtube', utm_medium: campaignMedium, utm_campaign: 'channel_profile'};
export const analyticsEvents = ['page_open', 'worksheet_open', 'worksheet_download', 'worksheet_brief_start'] as const;
export type AnalyticsEvent = (typeof analyticsEvents)[number];
export const analyticsChannels = [
  'untagged', youtubeProfileChannel, ...campaignSources, ...campaignSources.map(source => `${redesignCampaign.name}:${source}` as const),
  ...campaignSources.map(source => `${launchCampaign.name}:${source}` as const),
] as const;
export type AnalyticsChannel = (typeof analyticsChannels)[number];

export function analyticsChannelFor(page: string, query: URLSearchParams): AnalyticsChannel {
  if (page === '/contact/' && Object.entries(youtubeProfileTags).every(([key, value]) => {
    const values = query.getAll(key);
    return values.length === 1 && values[0] === value;
  })) return youtubeProfileChannel;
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
