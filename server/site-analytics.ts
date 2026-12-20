import { pages } from '../src/routes';
import { analyticsChannels, analyticsEvents, countablePage, worksheetPath, youtubeProfileLinks } from '../shared/site-analytics';
import { isRedesignLanding, launchCampaign, redesignCampaign } from '../shared/workflow-campaign';
import { bodyJSON, HttpError } from './validation';

const publicPages = new Set(pages.map(page => page.path).filter(countablePage));
const events = new Set<string>(analyticsEvents);
const channels = new Set<string>(analyticsChannels);
const headers = {'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer'};

export async function recordSiteCount(request: Request, db: D1Database): Promise<Response> {
  const reply = (status: number) => new Response(null, {status, headers});
  if (request.method !== 'POST') return new Response(null, {status: 405, headers: {...headers, Allow: 'POST'}});
  const url = new URL(request.url);
  if (url.search || request.headers.get('Origin') !== url.origin ||
      (request.headers.has('Sec-Fetch-Site') && request.headers.get('Sec-Fetch-Site') !== 'same-origin')) return reply(403);
  if (request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1') return reply(204);

  try {
    const payload = await bodyJSON(request, 384);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return reply(400);
    const { consent, event, page, channel } = payload as Record<string, unknown>;
    // Older open tabs may still send the former opt-in field.
    const legacy = Object.hasOwn(payload, 'consent');
    if (legacy && consent !== true) return reply(204);
    if (Object.keys(payload).length !== (legacy ? 4 : 3) ||
        typeof event !== 'string' || !events.has(event) ||
        typeof page !== 'string' || !publicPages.has(page) ||
        typeof channel !== 'string' || !channels.has(channel)) return reply(400);
    if (event !== 'page_open' && page !== worksheetPath) return reply(400);
    const youtubeLink = youtubeProfileLinks.find(link => link.channel === channel);
    if (youtubeLink) {
      if (page !== youtubeLink.page || event !== 'page_open') return reply(400);
    } else if (channel !== 'untagged' && page !== '/contact/') {
      const campaign = channel.split(':')[0];
      const validLanding = campaign === launchCampaign.name ? page === launchCampaign.articlePath
        : campaign === redesignCampaign.name ? isRedesignLanding(page) : page === worksheetPath;
      if (!validLanding) return reply(400);
    }

    // Insert directly into the daily total. There is no individual event record.
    await db.batch([
      db.prepare(`INSERT INTO site_daily_counts (day, page, event, channel, total)
        VALUES (date('now'), ?, ?, ?, 1)
        ON CONFLICT (day, page, event, channel) DO UPDATE SET total = total + 1`).bind(page, event, channel),
      db.prepare("DELETE FROM site_daily_counts WHERE day < date('now', '-89 days')"),
    ]);
    return reply(204);
  } catch (error) {
    return reply(error instanceof HttpError ? error.status : 503);
  }
}
