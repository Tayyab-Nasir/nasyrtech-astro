import { handleAssistant } from '../server/runtime';
import type { AssistantEnv } from '../server/runtime';
import { googleCalendarScheduling } from '../server/google-calendar-integration';
import type { GoogleCalendarEnv } from '../server/google-calendar-integration';
import { gmailNotifications } from '../server/gmail-integration';
import type { GmailEnv } from '../server/gmail-integration';
import { zohoMailNotifications } from '../server/zoho-mail-integration';
import { zohoRelayTransport } from '../server/zoho-relay-transport';
import type { ZohoMailEnv } from '../server/zoho-mail-integration';
import { inboxHtml } from '../server/inbox-html';
import { campaignName, campaignSources } from '../shared/workflow-campaign';
import { recordSiteCount } from '../server/site-analytics';
import { filmResponse } from './film-response';
import { projectFilmBytes, projectFilmEndpoint } from '../shared/project-films';

export default {
  async fetch(request: Request, env: AssistantEnv & GoogleCalendarEnv & GmailEnv & ZohoMailEnv, ctx: ExecutionContext) {
    const url = new URL(request.url);
    const path = url.pathname;
    // The production static host handles existing URLs before the Worker.
    // Give native players a dedicated endpoint that can honor byte ranges.
    const filmAsset = path.startsWith(projectFilmEndpoint) ? path.replace(projectFilmEndpoint, '/videos/') : path;
    if (Object.hasOwn(projectFilmBytes, filmAsset)) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response(null, {status:405, headers:{Allow:'GET, HEAD'}});
      }
      const upstream = new Request(new URL(filmAsset, url), {method:request.method, headers:{'Accept-Encoding':'identity'}});
      return filmResponse(request, await env.ASSETS.fetch(upstream), projectFilmBytes[filmAsset]);
    }
    if (path === '/privacy' || path === '/privacy/') {
      return Response.redirect(url.origin + '/privacy-policy/', 308);
    }
    if (path === '/game-brief' || path === '/game-brief/') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}});
      }
      return new Response(null, {status: 308, headers: {Location: `/services/game-ui-ux/${url.search}#game-interface-brief`}});
    }
    if (path === '/api/site-count') return recordSiteCount(request, env.DB);
    const worksheetPath = path.match(/^\/first-workflow(?:\/([a-z]+))?\/?$/);
    const worksheetSource = worksheetPath && campaignSources.find(source => source === worksheetPath[1] || (source === 'instagram' && worksheetPath[1] === 'ig'));
    if (worksheetPath && (!worksheetPath[1] || worksheetSource)) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}});
      if (worksheetSource) {
        url.searchParams.set('utm_campaign', campaignName);
        url.searchParams.set('utm_medium', 'organic_social');
        url.searchParams.set('utm_source', worksheetSource);
      }
      return new Response(null, {status: 308, headers: {Location: `/services/workflow-automation/${url.search}#time-savings`}});
    }
    if (path === '/services/explainer-videos-toronto' || path === '/services/explainer-videos-toronto/') {
      return new Response(null, {status: 308, headers: {Location: `/service-areas/toronto/${url.search}#animation`}});
    }
    if (path.startsWith('/api/assistant/')) {
      // An explicitly selected but incomplete Zoho setup stays disabled; it
      // must never silently fall back to another mailbox.
      const relay=env.ASSISTANT_ZOHO_RELAY_ENABLED==='true' ? zohoRelayTransport(env) : fetch;
      const notifications = env.ASSISTANT_ZOHO_ENABLED === 'true' ? relay && zohoMailNotifications(env,relay) : gmailNotifications(env);
      return handleAssistant(request,env,ctx,fetch,googleCalendarScheduling(env),notifications);
    }
    if (path === '/assistant-inbox' || path.startsWith('/assistant-inbox/')) {
      const isDocument = ['/assistant-inbox', '/assistant-inbox/', '/assistant-inbox/index.html'].includes(path);
      const response = isDocument ? null : await env.ASSETS.fetch(request);
      const headers = new Headers(response?.headers);
      headers.set('Cache-Control', 'private, no-store');
      headers.set('Referrer-Policy', 'no-referrer');
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('X-Frame-Options', 'DENY');
      headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      if (isDocument) {
        headers.set('Content-Security-Policy', "frame-ancestors 'none'");
        if (!['GET', 'HEAD'].includes(request.method)) {
          headers.set('Allow', 'GET, HEAD');
          return new Response(null, {status: 405, headers});
        }
        if (path !== '/assistant-inbox/') {
          headers.set('Location', '/assistant-inbox/');
          return new Response(null, {status: 308, headers});
        }
        headers.set('Content-Type', 'text/html; charset=utf-8');
        return new Response(request.method === 'HEAD' ? null : inboxHtml, {status: 200, headers});
      }
      return new Response(response!.body, {status: response!.status, statusText: response!.statusText, headers});
    }
    return env.ASSETS.fetch(request);
  },
};
