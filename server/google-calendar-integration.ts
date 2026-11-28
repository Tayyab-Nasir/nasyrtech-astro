import {CalendarUnavailable, insertEvent, isMeetingPolicy, queryFreeBusy, reconcileEvent} from './google-calendar';
import type {MeetingPolicy} from './google-calendar';
import type {CalendarGateway} from './booking';
import type {SchedulingDependencies} from './runtime';
import type {Specialist} from '../shared/assistant';
import {specialists} from './validation';
import {googleAccessToken,validGoogleCredential} from './google-oauth';

/** Server-only values supplied by the studio owner through hosted settings. */
export type GoogleCalendarEnv = {
  ASSISTANT_CALENDAR_ENABLED?: string;
  ASSISTANT_GOOGLE_CLIENT_ID?: string;
  ASSISTANT_GOOGLE_CLIENT_SECRET?: string;
  ASSISTANT_GOOGLE_REFRESH_TOKEN?: string;
  ASSISTANT_GOOGLE_CALENDARS?: string;
};

type CalendarSetting = {calendarId:string; ownerEmail:string; policy:MeetingPolicy};

function record(value:unknown): Record<string,unknown>|null {
  return value && typeof value==='object' && !Array.isArray(value) ? value as Record<string,unknown> : null;
}
function calendarSetting(value:unknown): CalendarSetting|null {
  const item=record(value);
  if (!item || !validGoogleCredential(item.calendarId,255) || item.calendarId.toLowerCase()==='primary'
    || typeof item.ownerEmail!=='string' || item.ownerEmail.length>254
    || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(item.ownerEmail) || !isMeetingPolicy(item.policy)) return null;
  return {calendarId:item.calendarId,ownerEmail:item.ownerEmail,policy:item.policy};
}

/**
 * Builds per-request dependencies only after an explicit owner opt-in and
 * complete configuration. Credentials never go to the browser or a URL.
 * The authorization grant must belong to the studio, not the visitor.
 */
export function googleCalendarScheduling(env:GoogleCalendarEnv, transport:typeof fetch=fetch): SchedulingDependencies|undefined {
  if (env.ASSISTANT_CALENDAR_ENABLED!=='true'
    || !validGoogleCredential(env.ASSISTANT_GOOGLE_CLIENT_ID,512)
    || !validGoogleCredential(env.ASSISTANT_GOOGLE_CLIENT_SECRET)
    || !validGoogleCredential(env.ASSISTANT_GOOGLE_REFRESH_TOKEN)
    || typeof env.ASSISTANT_GOOGLE_CALENDARS!=='string' || env.ASSISTANT_GOOGLE_CALENDARS.length>12_000) return undefined;

  let parsed:Record<string,unknown>|null;
  try { parsed=record(JSON.parse(env.ASSISTANT_GOOGLE_CALENDARS)); } catch { return undefined; }
  const entries=parsed ? Object.entries(parsed) : [];
  if (!entries.length || entries.length>specialists.length || entries.some(([key])=>!specialists.includes(key as Specialist))) return undefined;
  const settings:Partial<Record<Specialist,CalendarSetting>>={};
  for (const [key,value] of entries) {
    const setting=calendarSetting(value);
    if (!setting) return undefined;
    settings[key as Specialist]=setting;
  }
  const allowedCalendars=new Set(Object.values(settings).map(setting=>setting.calendarId));

  // A token promise belongs to this request, never to a worker-global cache.
  const accessToken=googleAccessToken({clientId:env.ASSISTANT_GOOGLE_CLIENT_ID,clientSecret:env.ASSISTANT_GOOGLE_CLIENT_SECRET,refreshToken:env.ASSISTANT_GOOGLE_REFRESH_TOKEN},transport);
  const token=async()=>{try{return await accessToken();}catch{throw new CalendarUnavailable();}};
  const googleTransport:typeof fetch=(input,init)=>{
    const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;
    const parsedUrl=new URL(url);
    if (parsedUrl.origin!=='https://www.googleapis.com' || !parsedUrl.pathname.startsWith('/calendar/v3/')) throw new CalendarUnavailable();
    return transport(input,{...init,redirect:'manual'});
  };
  const gateway:CalendarGateway={
    async busy(id,range) {
      if (!allowedCalendars.has(id)) throw new CalendarUnavailable();
      return queryFreeBusy(id,range,await token(),googleTransport);
    },
    async insert(id,booking) {
      if (!allowedCalendars.has(id)) return {kind:'rejected'};
      // If token acquisition fails, no event request was sent to Google.
      let access:string;try { access=await token(); } catch { return {kind:'rejected'}; }
      return insertEvent(id,booking,access,googleTransport);
    },
    async reconcile(id,booking) {
      if (!allowedCalendars.has(id)) return {kind:'unknown'};
      let access:string;try { access=await token(); } catch { return {kind:'unknown'}; }
      return reconcileEvent(id,booking,access,googleTransport);
    },
  };
  const configured:SchedulingDependencies['specialists']={};
  for (const specialist of specialists) {
    const setting=settings[specialist];
    if (setting) configured[specialist]={...setting,gateway};
  }
  return {specialists:configured};
}
