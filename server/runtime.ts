import type { AssistantConfig, LeadInput, LeadReceipt, Specialist } from '../shared/assistant';
import { teamEmailConsentVersion } from '../shared/enquiry-consent';
import { answerChat, configuredProvider, groqFallbackReady } from './provider';
import { findStudioContactAnswer } from './knowledge';
import { answerGuide } from './guide';
import { bookMeeting, calendarKey, findMeetingSlots, reconcileMeeting } from './booking';
import { followUpPendingMeeting } from './booking-followup';
import type { CalendarGateway } from './booking';
import type { MeetingPolicy } from './google-calendar';
import { deliverMeetingNotification, dispatchMeetingNotifications, notificationSettingsReady } from './notifications';
import type { NotificationSettings } from './notifications';
import { deliverRequestNotification, dispatchRequestNotifications, requestQueueStatements } from './request-notifications';
import { recoverPendingNotifications } from './notification-sweep';
import type { ProviderEnv } from './provider';
import { bodyJSON, HttpError, specialists, validateChat, validateLead } from './validation';
import { catalog, catalogBySlug, specialistFor } from './catalog';
import { saveLeadQualification } from './lead-qualification';

export type AssistantEnv = ProviderEnv & {
  DB: D1Database; ASSETS: Fetcher;
  ASSISTANT_OWNER_USER_ID?: string;
  ASSISTANT_LEAD_CAPTURE_ENABLED?: string;
  ASSISTANT_ZOHO_ENABLED?: string;
  CHAT_DAILY_LIMIT?: string;
  GROQ_DAILY_LIMIT?: string;
};
type Session = {hash: string; csrf: string; expiresAt: number};
// Only the server may inject trusted, owner-authorized calendar services.
export type SchedulingDependencies = {specialists: Partial<Record<Specialist,{calendarId:string; ownerEmail:string; policy:MeetingPolicy; gateway:CalendarGateway}>>};
const cookieName = 'nt_assistant';
const sessionMs = 8 * 3600000;
const encoder = new TextEncoder();
export const json = (body: unknown, status = 200, headers: Record<string,string> = {}) => new Response(JSON.stringify(body), {status, headers:{'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff', ...headers}});
export async function hash(value: string) {
  const bytes = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return Array.from(new Uint8Array(bytes), part=>part.toString(16).padStart(2,'0')).join('');
}
function token() { return Array.from(crypto.getRandomValues(new Uint8Array(24)), part=>part.toString(16).padStart(2,'0')).join(''); }
function requireSameOrigin(request: Request) {
  const origin = request.headers.get('Origin');
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site' || (origin && origin !== new URL(request.url).origin)) throw new HttpError(403,'origin_rejected','Please open the assistant on the NasyrTech website.');
}
async function consume(db: D1Database, key: string, maximum: number, window: number, now: number) {
  const bucket = `${key}:${Math.floor(now/window)}`;
  const row = await db.prepare('INSERT INTO assistant_limits (key, count, expires_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count').bind(bucket, now + window * 2).first<{count:number}>();
  if (!row || row.count > maximum) throw new HttpError(429,'rate_limit','You have reached the message limit for now. Please try later, or use our contact page.');
}
async function getSession(request: Request, env: AssistantEnv, now: number) {
  const raw = request.headers.get('Cookie')?.split(';').map(item=>item.trim()).find(item=>item.startsWith(`${cookieName}=`))?.slice(cookieName.length+1);
  if (!raw || !/^[a-f0-9]{48}$/.test(raw)) return null;
  const tokenHash = await hash(raw);
  const row = await env.DB.prepare('SELECT csrf, expires_at FROM assistant_sessions WHERE token_hash = ? AND expires_at > ?').bind(tokenHash, now).first<{csrf:string; expires_at:number}>();
  return row ? {hash:tokenHash, csrf:row.csrf, expiresAt:row.expires_at} : null;
}
async function requireSession(request: Request, env: AssistantEnv, now: number) {
  const session = await getSession(request, env, now);
  if (!session || request.headers.get('X-Assistant-CSRF') !== session.csrf) throw new HttpError(401,'session_expired','Your chat session expired. Please reopen the assistant and try again.');
  return session;
}
function receipt(id: string, status: string): LeadReceipt {
  return {reference:`NT-${id}`, status:status==='meeting_requested'?'meeting_requested':'received',
    message:status==='meeting_requested' ? 'Your meeting request is saved. Your preferred time awaits team confirmation; it is not booked yet. Email delivery is not confirmed.' : 'Your project enquiry is saved for the NasyrTech team. Email delivery is not confirmed. Keep this reference or download your request.',
  };
}
type SavedLead = {id:string;status:string;first_name:string;last_name:string;email:string;phone:string;company:string;website:string;offering:string;plan:string;specialist:string;brief:string;timezone:string;preferred_time:string;preferred_at:number|null;calendar_consent:number;email_consent:number;consent_version:string};
async function findSavedLead(db:D1Database,sessionHash:string,idempotencyKey:string) {
  return db.prepare(`SELECT id,status,first_name,last_name,email,phone,company,website,offering,plan,specialist,brief,timezone,preferred_time,preferred_at,calendar_consent,email_consent,consent_version
    FROM assistant_leads WHERE session_hash = ? AND idempotency_key = ?`).bind(sessionHash,idempotencyKey).first<SavedLead>();
}
function requireSameLead(saved:SavedLead,lead:LeadInput) {
  const actual=[saved.first_name,saved.last_name,saved.email,saved.phone,saved.company,saved.website,saved.offering,saved.plan,saved.specialist,saved.brief,saved.timezone,saved.preferred_time,saved.preferred_at,saved.calendar_consent,saved.email_consent];
  const submitted=[lead.firstName,lead.lastName,lead.email,lead.phone,lead.company,lead.website,lead.offering,lead.plan,lead.specialist,lead.brief,lead.timezone,lead.preferredTime,lead.preferredInstant??null,lead.calendarConsent?1:0,lead.emailConsent?1:0];
  const consentChanged=(saved.consent_version===teamEmailConsentVersion)!==Boolean(lead.teamEmailConsent);
  if(consentChanged||actual.some((value,index)=>value!==submitted[index]))throw new HttpError(409,'request_changed',`An earlier version was already saved as NT-${saved.id}. To send your changes, start a new request.`);
}
async function createLead(request: Request, env: AssistantEnv, session: Session, ip: string, now: number, settings?:NotificationSettings, ctx?:{waitUntil(promise:Promise<unknown>):void}) {
  const lead = validateLead(await bodyJSON(request),now);
  const queue=()=>notificationSettingsReady(settings)||env.ASSISTANT_ZOHO_ENABLED==='true'
    ?requestQueueStatements(env.DB,session.hash,lead.idempotencyKey,now):[];
  const dispatch=async(id:string)=>{
    if(!settings||!notificationSettingsReady(settings))return;
    const task=dispatchRequestNotifications(env.DB,id,settings).catch(()=>undefined);
    if(ctx)ctx.waitUntil(task);else await task;
  };
  const existing = await findSavedLead(env.DB,session.hash,lead.idempotencyKey);
  if (existing) {
    requireSameLead(existing,lead);
    const statements=queue();if(statements.length)await env.DB.batch(statements);
    await dispatch(existing.id);
    return json(receipt(existing.id,existing.status));
  }
  await consume(env.DB,`lead:${ip}`,5,3600000,now);
  const id = crypto.randomUUID();
  const status = lead.preferredTime ? 'meeting_requested' : 'received';
  const insert=env.DB.prepare(`INSERT INTO assistant_leads (id, session_hash, idempotency_key, first_name, last_name, email, phone, company, website, offering, plan, specialist, brief, timezone, preferred_time, preferred_at, status, consent_version, calendar_consent, email_consent, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(session_hash, idempotency_key) DO NOTHING`)
    .bind(id,session.hash,lead.idempotencyKey,lead.firstName,lead.lastName,lead.email,lead.phone,lead.company,lead.website,lead.offering,lead.plan,lead.specialist,lead.brief,lead.timezone,lead.preferredTime,lead.preferredInstant,status,lead.teamEmailConsent?teamEmailConsentVersion:'2026-10-29',lead.calendarConsent?1:0,lead.emailConsent?1:0,now,now+90*86400000);
  // Commit the request and each authorized recipient together.
  const [inserted]=await env.DB.batch([insert,...queue()]);
  const saved = await findSavedLead(env.DB,session.hash,lead.idempotencyKey);
  if (!saved) throw new HttpError(503,'save_failed','Your request was not saved. Please try again.');
  requireSameLead(saved,lead);
  await dispatch(saved.id);
  return json(receipt(saved.id,saved.status),inserted.meta.changes?201:200);
}
async function cleanup(env: AssistantEnv, now: number) {
  const expired=['assistant_sessions','assistant_limits','assistant_leads'].map(table=>env.DB.prepare(`DELETE FROM ${table} WHERE rowid IN (SELECT rowid FROM ${table} WHERE expires_at < ? LIMIT 100)`).bind(now));
  const cancelPending=env.DB.prepare(`UPDATE assistant_notifications SET state='cancelled',updated_at=? WHERE rowid IN
    (SELECT n.rowid FROM assistant_notifications n WHERE n.state='pending' AND NOT EXISTS
      (SELECT 1 FROM assistant_leads l WHERE l.id=n.booking_id AND l.expires_at > ?) LIMIT 100)`).bind(now,now);
  const settled=env.DB.prepare(`DELETE FROM assistant_bookings WHERE rowid IN (SELECT b.rowid FROM assistant_bookings b
    WHERE (b.state IN ('confirmed','cancelled','rejected','unavailable','expired') OR (b.state = 'held' AND b.hold_until < ?))
    AND b.updated_at < ? AND b.end_at < ? AND NOT EXISTS (SELECT 1 FROM assistant_leads l WHERE l.id = b.id)
    AND NOT EXISTS (SELECT 1 FROM assistant_notifications n WHERE n.booking_id=b.id AND n.state IN ('pending','sending','uncertain')) LIMIT 100)`)
    .bind(now,now-90*86400000,now-90*86400000);
  const notices=env.DB.prepare(`DELETE FROM assistant_notifications WHERE rowid IN (SELECT n.rowid FROM assistant_notifications n
    WHERE n.state IN ('accepted','rejected','cancelled') AND n.updated_at < ?
    AND NOT EXISTS (SELECT 1 FROM assistant_leads l WHERE l.id=n.booking_id) LIMIT 100)`).bind(now-90*86400000);
  await env.DB.batch([...expired,cancelPending,notices,settled]);
}
async function maybeDispatchNotifications(db:D1Database,bookingId:string,settings:NotificationSettings|undefined,ctx?:{waitUntil(promise:Promise<unknown>):void}) {
  if(!settings||!notificationSettingsReady(settings))return;
  const task=dispatchMeetingNotifications(db,bookingId,settings).catch(()=>undefined);
  if(ctx)ctx.waitUntil(task);else await task;
}
export function ownerIdentity(request: Request, env: AssistantEnv) {
  // These identity headers are set by Sites dispatch after ChatGPT sign-in.
  // Hosted QA must verify dispatch strips any client-supplied copies.
  const id=request.headers.get('oai-authenticated-user-id')?.trim()||'';
  const email=request.headers.get('oai-authenticated-user-email')?.trim()||'';
  const signedIn=Boolean(id&&email);
  const ownerId=env.ASSISTANT_OWNER_USER_ID?.trim()||'';
  const authorized=Boolean(signedIn&&ownerId&&id===ownerId);
  return {signedIn,configured:Boolean(ownerId),authorized,...(signedIn&&!ownerId?{userId:id}:{})};
}
type LeadRow = {id:string;created_at:number;[key:string]:unknown};
type ReviewRow = {id:string;start_at:number;end_at:number;state:string;conference:string;updated_at:number;has_enquiry:number};
async function listOwnerEnquiryTotals(db: D1Database, now: number) {
  const dayMs = 86400000;
  const end = Math.floor(now / dayMs) * dayMs;
  const currentStart = end - 28 * dayMs;
  const previousStart = currentStart - 28 * dayMs;
  const { results } = await db.prepare(`
    WITH periods(label, start_at, end_at) AS (
      VALUES ('previous', ?, ?), ('current', ?, ?)
    ), periodEnquiries AS (
      SELECT p.*, l.id, l.status, q.qualification, q.campaign_source
      FROM periods p
      LEFT JOIN assistant_leads l ON l.created_at >= p.start_at AND l.created_at < p.end_at AND l.expires_at > ?
      LEFT JOIN assistant_lead_reviews q ON q.lead_id = l.id
    ), campaignTotals AS (
      SELECT label, campaign_source AS source,
        COUNT(id) AS taggedEnquiries,
        COUNT(*) FILTER (WHERE qualification = 'qualified') AS qualified,
        COUNT(*) FILTER (WHERE qualification = 'excluded') AS excluded,
        COUNT(*) FILTER (WHERE qualification = 'unreviewed') AS unreviewed
      FROM periodEnquiries
      WHERE campaign_source IS NOT NULL
      GROUP BY label, campaign_source
    )
    SELECT p.label AS period,
      date(p.start_at / 1000, 'unixepoch') AS startDate,
      date(p.end_at / 1000, 'unixepoch', '-1 day') AS endDate,
      COUNT(p.id) AS saved,
      COUNT(*) FILTER (WHERE p.status = 'received') AS projectEnquiries,
      COUNT(*) FILTER (WHERE p.status = 'meeting_requested') AS meetingRequests,
      COUNT(*) FILTER (WHERE p.qualification = 'qualified') AS qualified,
      COUNT(*) FILTER (WHERE p.qualification = 'excluded') AS excluded,
      COUNT(*) FILTER (WHERE p.id IS NOT NULL AND
        (p.qualification IS NULL OR p.qualification = 'unreviewed')) AS unreviewed,
      COUNT(*) FILTER (WHERE p.id IS NOT NULL AND p.campaign_source IS NULL) AS withoutReviewedCampaignSource,
      (SELECT json_group_array(json_object('source', source, 'taggedEnquiries', taggedEnquiries,
        'qualified', qualified, 'excluded', excluded, 'unreviewed', unreviewed) ORDER BY source)
        FROM campaignTotals c WHERE c.label = p.label) AS campaignSources
    FROM periodEnquiries p
    GROUP BY p.label, p.start_at, p.end_at
    ORDER BY p.start_at
  `).bind(previousStart, currentStart, currentStart, end, now).all<{ campaignSources: string }>();
  const periods = results.map(({ campaignSources, ...totals }) => ({ ...totals, campaignSources: JSON.parse(campaignSources) }));
  return { timeZone: 'UTC', periods };
}

type NotificationReviewRow = {id:string;booking_id:string;recipient_role:string;kind:string;state:string;updated_at:number;has_enquiry:number};
async function listOwnerLeads(request: Request, db: D1Database, now: number) {
  const cursor=new URL(request.url).searchParams.get('cursor');
  let params: (number|string)[]=[now];
  let filter='';
  if(cursor){
    const match=cursor.match(/^(\d{1,16})\.([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i);
    const at=match?Number(match[1]):NaN;
    if(!match||!Number.isSafeInteger(at))throw new HttpError(400,'invalid_cursor','The inbox page is unavailable. Refresh and try again.');
    filter=' AND (l.created_at < ? OR (l.created_at = ? AND l.id < ?))';params=[now,at,at,match[2]];
  }
  const result=await db.prepare(`SELECT l.id, l.first_name, l.last_name, l.email, l.phone, l.company, l.website, l.offering, l.plan, l.specialist, l.brief, l.timezone, l.preferred_time, l.preferred_at, l.status, l.consent_version, l.created_at,
    COALESCE(q.qualification, 'unreviewed') AS qualification,
    b.state AS booking_state, b.hold_until AS booking_hold_until, b.conference AS booking_conference, b.meet_url AS booking_meet_url,
    (SELECT state FROM assistant_notifications n WHERE n.booking_id=l.id AND n.recipient_role='visitor') AS visitor_email_state,
    (SELECT state FROM assistant_notifications n WHERE n.booking_id=l.id AND n.recipient_role='owner') AS owner_email_state
    FROM assistant_leads l LEFT JOIN assistant_bookings b ON b.id = l.id AND b.session_hash = l.session_hash
    LEFT JOIN assistant_lead_reviews q ON q.lead_id = l.id
    WHERE l.expires_at > ?${filter} ORDER BY l.created_at DESC, l.id DESC LIMIT 51`).bind(...params).all<LeadRow>();
  const rows=result.results.slice(0,50);
  const last=rows.at(-1);
  return {leads:rows.map(row=>({...row,offering_title:typeof row.offering==='string'?catalogBySlug.get(row.offering)?.title||'':''})),nextCursor:result.results.length>50&&last?`${last.created_at}.${last.id}`:null};
}
async function listBookingReview(request: Request, db: D1Database, now: number) {
  const cursor=new URL(request.url).searchParams.get('cursor');
  const params:(number|string)[]=[now];let filter='';
  if(cursor){
    const match=cursor.match(/^(\d{1,16})\.([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/i);
    const at=match?Number(match[1]):NaN;
    if(!match||!Number.isSafeInteger(at))throw new HttpError(400,'invalid_cursor','The review page is unavailable. Refresh and try again.');
    filter=' AND (b.updated_at < ? OR (b.updated_at = ? AND b.id < ?))';params.push(at,at,match[2]);
  }
  const result=await db.prepare(`SELECT b.id, b.start_at, b.end_at, b.state, b.conference, b.updated_at,
    CASE WHEN l.id IS NOT NULL AND l.expires_at > ? THEN 1 ELSE 0 END AS has_enquiry
    FROM assistant_bookings b LEFT JOIN assistant_leads l ON l.id = b.id AND l.session_hash = b.session_hash
    WHERE (b.state IN ('submitting','uncertain') OR (b.state = 'confirmed' AND b.conference != 'ready'))${filter}
    ORDER BY b.updated_at DESC, b.id DESC LIMIT 51`).bind(...params).all<ReviewRow>();
  const rows=result.results.slice(0,50),last=rows.at(-1);
  return {bookings:rows.map(({id,start_at,end_at,state,conference,updated_at,has_enquiry})=>({reference:`NT-${id}`,start:start_at,end:end_at,state,conference,updatedAt:updated_at,hasEnquiry:Boolean(has_enquiry)})),
    nextCursor:result.results.length>50&&last?`${last.updated_at}.${last.id}`:null};
}
async function listNotificationReview(request: Request, db: D1Database, now: number) {
  const cursor=new URL(request.url).searchParams.get('cursor');
  const params:(number|string)[]=[now];let filter='';
  if(cursor){
    const match=cursor.match(/^(\d{1,16})\.([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/i);
    const at=match?Number(match[1]):NaN;
    if(!match||!Number.isSafeInteger(at))throw new HttpError(400,'invalid_cursor','The review page is unavailable. Refresh and try again.');
    filter=' AND (n.updated_at < ? OR (n.updated_at = ? AND n.id < ?))';params.push(at,at,match[2]);
  }
  const result=await db.prepare(`SELECT n.id,n.booking_id,n.recipient_role,n.kind,n.state,n.updated_at,
    CASE WHEN l.id IS NOT NULL AND l.expires_at > ? THEN 1 ELSE 0 END AS has_enquiry
    FROM assistant_notifications n LEFT JOIN assistant_leads l ON l.id=n.booking_id
    WHERE n.state IN ('pending','sending','uncertain','rejected')${filter}
    ORDER BY n.updated_at DESC,n.id DESC LIMIT 51`).bind(...params).all<NotificationReviewRow>();
  const rows=result.results.slice(0,50),last=rows.at(-1);
  return {notifications:rows.map(({booking_id,recipient_role,kind,state,updated_at,has_enquiry})=>({reference:`NT-${booking_id}`,recipientRole:recipient_role,kind,state,updatedAt:updated_at,hasEnquiry:Boolean(has_enquiry)})),
    nextCursor:result.results.length>50&&last?`${last.updated_at}.${last.id}`:null};
}

export async function handleAssistant(request: Request, env: AssistantEnv, ctx?: {waitUntil(promise: Promise<unknown>): void}, fetcher: typeof fetch = fetch, scheduling?: SchedulingDependencies, notifications?:NotificationSettings): Promise<Response> {
  const path = new URL(request.url).pathname;
  const now = Date.now();
  try {
    requireSameOrigin(request);
    if (!env.DB) throw new HttpError(503,'storage_unavailable','The assistant is being connected. Please use our contact page for now.');
    const address=request.headers.get('CF-Connecting-IP');
    // Some proxy environments omit client IPs. Never collapse all chat users
    // into a single per-IP bucket: fall back to their private session instead.
    const ip=address?await hash(address):'';
    if (path==='/api/assistant/config' && request.method==='GET') {
      await consume(env.DB,`session:${ip||'no-address'}`,ip?50:2000,3600000,now);
      let session = await getSession(request,env,now); let setCookie = '';
      if (!session) {
        const raw = token(); session={hash:await hash(raw),csrf:token(),expiresAt:now+sessionMs};
        await env.DB.prepare('INSERT INTO assistant_sessions (token_hash, csrf, expires_at, locked_until) VALUES (?, ?, ?, 0)').bind(session.hash,session.csrf,session.expiresAt).run();
        setCookie=`${cookieName}=${raw}; Path=/api/assistant; HttpOnly; SameSite=Lax; Max-Age=${sessionMs/1000}${new URL(request.url).protocol==='https:'?'; Secure':''}`;
      }
      if (ctx) {
        ctx.waitUntil(cleanup(env,now).catch(()=>undefined));
        if(notificationSettingsReady(notifications))ctx.waitUntil(recoverPendingNotifications(env.DB,notifications).catch(()=>undefined));
      }
      const leadCapture=env.ASSISTANT_LEAD_CAPTURE_ENABLED==='true';
      const schedulingSpecialists=leadCapture?specialists.filter(specialist=>Boolean(scheduling?.specialists[specialist])):[];
      const aiProvider=configuredProvider(env);
      const config: AssistantConfig={csrf:session.csrf,aiAvailable:Boolean(aiProvider),aiProvider,groqFallbackAvailable:groqFallbackReady(env),leadCapture,calendarConnected:schedulingSpecialists.length>0,emailConnected:leadCapture&&notificationSettingsReady(notifications),schedulingSpecialists,sessionExpiresAt:session.expiresAt,offerings:catalog.map(({slug,title,family})=>({slug,title,specialist:specialistFor(family)}))};
      return json(config,200,setCookie?{'Set-Cookie':setCookie}:{});
    }
    if (path==='/api/assistant/admin/session' && request.method==='GET') {
      const identity=ownerIdentity(request,env);
      return json(identity.authorized?{...identity,calendarConnected:Boolean(scheduling&&specialists.some(specialist=>Boolean(scheduling.specialists[specialist]))),emailConnected:notificationSettingsReady(notifications)}:identity);
    }
    if ((request.method==='GET'&&['/api/assistant/admin/leads','/api/assistant/admin/enquiry-totals','/api/assistant/admin/booking-review','/api/assistant/admin/notification-review'].includes(path))
      ||(request.method==='POST'&&['/api/assistant/admin/reconcile','/api/assistant/admin/send-pending-notification','/api/assistant/admin/lead-qualification'].includes(path))) {
      const identity=ownerIdentity(request,env);
      if(!identity.authorized){
        await consume(env.DB,`admin-denied:${ip||'no-address'}`,20,900000,now);
        throw new HttpError(identity.signedIn?403:401,'forbidden','This inbox is available only to the approved studio account.');
      }
      if(path==='/api/assistant/admin/leads'&&request.method==='GET')return json(await listOwnerLeads(request,env.DB,now));
      if(path==='/api/assistant/admin/enquiry-totals')return json(await listOwnerEnquiryTotals(env.DB,now),200,{'X-Robots-Tag':'noindex'});
      if(path==='/api/assistant/admin/lead-qualification'&&request.method==='POST'){
        if(request.headers.get('Origin')!==new URL(request.url).origin)throw new HttpError(403,'origin_rejected','Please open the studio inbox on the NasyrTech website.');
        await requireSession(request,env,now);
        return json(await saveLeadQualification(env.DB, await bodyJSON(request), now));
      }
      if(path==='/api/assistant/admin/booking-review'&&request.method==='GET')return json(await listBookingReview(request,env.DB,now));
      if(path==='/api/assistant/admin/notification-review'&&request.method==='GET')return json(await listNotificationReview(request,env.DB,now));
      if(path==='/api/assistant/admin/send-pending-notification'&&request.method==='POST'){
        if(request.headers.get('Origin')!==new URL(request.url).origin)throw new HttpError(403,'origin_rejected','Please open the studio inbox on the NasyrTech website.');
        await requireSession(request,env,now);
        if(!notifications||!notificationSettingsReady(notifications))throw new HttpError(503,'email_unavailable','The studio email sender is not connected yet.');
        const body=await bodyJSON(request) as Record<string,unknown>;
        const reference=body&&typeof body==='object'?body.reference:undefined;
        const recipientRole=body&&typeof body==='object'?body.recipientRole:undefined;
        if(typeof reference!=='string'||!/^NT-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(reference)||typeof recipientRole!=='string'||!['visitor','owner'].includes(recipientRole))throw new HttpError(400,'invalid_input','Choose a valid pending notification.');
        await consume(env.DB,'admin-email:owner',30,3600000,now);
        const row=await env.DB.prepare('SELECT id,kind,state FROM assistant_notifications WHERE booking_id=? AND recipient_role=?')
          .bind(reference.slice(3).toLowerCase(),recipientRole).first<{id:string;kind:string;state:string}>();
        if(!row)throw new HttpError(404,'notification_not_found','This notification is no longer available.');
        if(row.state!=='pending')throw new HttpError(409,'notification_not_pending','This notification is no longer pending. Refresh its status before taking action.');
        if(row.kind!=='meeting'&&row.kind!=='request'&&row.kind!=='enquiry')throw new HttpError(409,'notification_unavailable','This notification cannot be sent.');
        const result=row.kind==='meeting'?await deliverMeetingNotification(env.DB,row.id,notifications):await deliverRequestNotification(env.DB,row.id,notifications);
        return json(result);
      }
      if(path==='/api/assistant/admin/reconcile'&&request.method==='POST'){
        if(request.headers.get('Origin')!==new URL(request.url).origin)throw new HttpError(403,'origin_rejected','Please open the studio inbox on the NasyrTech website.');
        await requireSession(request,env,now);
        if(!scheduling)throw new HttpError(503,'calendar_unavailable','The studio calendar is not connected yet.');
        const body=await bodyJSON(request) as Record<string,unknown>;
        const reference=body&&typeof body==='object'?body.reference:undefined;
        if(typeof reference!=='string'||!/^NT-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(reference))throw new HttpError(400,'invalid_input','Choose a valid booking to check.');
        await consume(env.DB,`admin-calendar:${identity.authorized?'owner':ip||'no-address'}`,30,3600000,now);
        const row=await env.DB.prepare('SELECT id, session_hash, calendar_key, start_at, end_at FROM assistant_bookings WHERE id = ?')
          .bind(reference.slice(3).toLowerCase()).first<{id:string;session_hash:string;calendar_key:string;start_at:number;end_at:number}>();
        if(!row)throw new HttpError(404,'request_not_found','This booking is no longer available.');
        const choices=specialists.flatMap(specialist=>scheduling.specialists[specialist]?[scheduling.specialists[specialist]!]:[]);
        let selected:typeof choices[number]|undefined;
        for(const choice of choices)if(await calendarKey(choice.calendarId)===row.calendar_key){selected=choice;break;}
        if(!selected)throw new HttpError(503,'calendar_unavailable','The calendar for this booking is not connected.');
        const requestForBooking={leadId:row.id,sessionHash:row.session_hash,calendarId:selected.calendarId,ownerEmail:selected.ownerEmail,
          slot:{start:row.start_at,end:row.end_at},policy:selected.policy,visitorConfirmed:true};
        const result=await reconcileMeeting(env.DB,selected.gateway,requestForBooking,Date.now,true);
        if(result.state==='confirmed'&&result.conference==='ready')await maybeDispatchNotifications(env.DB,row.id,notifications,ctx);
        return json(result);
      }
      return json({error:'not_found',message:'That assistant endpoint is unavailable.'},404);
    }
    if (request.method==='POST' && path==='/api/assistant/chat') {
      const session=await requireSession(request,env,now);
      const {messages,page}=validateChat(await bodyJSON(request));
      await consume(env.DB,`chat-ip:${ip||`session:${session.hash}`}`,20,3600000,now);
      await consume(env.DB,`chat-session:${session.hash}`,40,sessionMs,now);
      const leadCapture=env.ASSISTANT_LEAD_CAPTURE_ENABLED==='true';
      const capabilities={leadCapture,calendarConnected:leadCapture&&Boolean(scheduling&&specialists.some(specialist=>Boolean(scheduling.specialists[specialist]))),emailConnected:leadCapture&&notificationSettingsReady(notifications)};
      const aiProvider=configuredProvider(env);
      if (!aiProvider || findStudioContactAnswer(messages[messages.length - 1].content)) return json(answerGuide(messages,page,capabilities.calendarConnected,leadCapture));
      const maximum = Math.max(1, Math.min(2000,Math.floor(Number(env.CHAT_DAILY_LIMIT)|| (aiProvider==='openrouter'?45:250))));
      if(aiProvider==='openai') {
        await consume(env.DB,`chat-global:${aiProvider}`,maximum,86400000,now);
      }
      // Account limits apply to provider attempts, including fallback retries.
      const limitedFetcher:typeof fetch=aiProvider!=='openai'?async(input,init)=>{
        const attemptTime=Date.now();
        const isGroq=String(input)==='https://api.groq.com/openai/v1/chat/completions';
        const provider=isGroq?'groq':'openrouter';
        const limit=isGroq?Math.max(1,Math.min(1000,Math.floor(Number(env.GROQ_DAILY_LIMIT)||45))):maximum;
        await consume(env.DB,`chat-global:${provider}`,limit,86400000,attemptTime);
        await consume(env.DB,`chat-global:${provider}-minute`,isGroq?10:18,60000,attemptTime);
        return fetcher(input,init);
      }:fetcher;
      const lock = await env.DB.prepare('UPDATE assistant_sessions SET locked_until = ? WHERE token_hash = ? AND locked_until < ?').bind(now+35000,session.hash,now).run();
      if (!lock.meta.changes) throw new HttpError(409,'reply_pending','Please wait for the current reply.');
      try { return json(await answerChat(env,messages,page,limitedFetcher,capabilities)); }
      catch (error) {
        // Keep the catalog available if the model is unreachable, out of quota,
        // or returns an unusable reply. The response is explicitly labelled as a
        // guide; app rate limits and unexpected server errors still apply.
        if (error instanceof HttpError && (['ai_unavailable','ai_timeout','invalid_reply'].includes(error.code) || (aiProvider!=='openai'&&error.code==='rate_limit'))) {
          return json(answerGuide(messages,page,capabilities.calendarConnected,leadCapture));
        }
        throw error;
      }
      finally { await env.DB.prepare('UPDATE assistant_sessions SET locked_until = 0 WHERE token_hash = ?').bind(session.hash).run(); }
    }
    if (request.method==='POST' && path==='/api/assistant/leads') {
      const session=await requireSession(request,env,now);
      if(env.ASSISTANT_LEAD_CAPTURE_ENABLED!=='true')throw new HttpError(503,'lead_capture_unavailable','Project and meeting requests are not connected yet. Please try again later.');
      return await createLead(request,env,session,ip||`session:${session.hash}`,now,notifications,ctx);
    }
    if (request.method==='POST' && ['/api/assistant/slots','/api/assistant/book','/api/assistant/booking-status'].includes(path)) {
      const session=await requireSession(request,env,now);
      if(path!=='/api/assistant/booking-status'&&env.ASSISTANT_LEAD_CAPTURE_ENABLED!=='true')throw new HttpError(503,'lead_capture_unavailable','Meeting requests are not connected yet.');
      if (!scheduling) throw new HttpError(503,'calendar_unavailable','Calendar booking is not connected yet. You can still request a meeting.');
      const body=await bodyJSON(request);
      if (!body || typeof body!=='object' || Array.isArray(body)) throw new HttpError(400,'invalid_input','Please check your meeting details.');
      const input=body as Record<string,unknown>;
      const specialist=typeof input.specialist==='string'&&specialists.includes(input.specialist as Specialist)?input.specialist as Specialist:null;
      const service=specialist?scheduling.specialists[specialist]:undefined;
      if (!service) throw new HttpError(503,'calendar_unavailable','This specialist’s calendar is not connected yet. You can still request a meeting.');
      await consume(env.DB,`calendar:${ip||`session:${session.hash}`}`,30,3600000,now);
      if (path==='/api/assistant/slots') {
        const days=typeof input.days==='number'&&Number.isInteger(input.days)&&input.days>=1&&input.days<=31?input.days:null;
        const start=days===null?input.start:now, end=days===null?input.end:now+days*86400000;
        if (typeof start!=='number'||typeof end!=='number'||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)
          ||start<now-60000||start>now+366*86400000||end<=start||end-start>31*86400000)
          throw new HttpError(400,'invalid_time','Choose a date range within the next year.');
        const result=await findMeetingSlots(env.DB,service.gateway,service.calendarId,service.policy,{start,end},now);
        return json({slots:result.slots,truncated:result.truncated});
      }
      if (typeof input.reference!=='string'||!/^NT-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(input.reference)
        ||typeof input.start!=='number'||!Number.isSafeInteger(input.start)) throw new HttpError(400,'invalid_input','Please check your meeting details.');
      const leadId=input.reference.slice(3).toLowerCase();
      if(path==='/api/assistant/book') {
        if(input.confirm!==true)throw new HttpError(400,'consent_required','Please confirm that you want to book this meeting.');
        const lead=await env.DB.prepare('SELECT specialist, preferred_at FROM assistant_leads WHERE id = ? AND session_hash = ? AND expires_at > ?').bind(leadId,session.hash,now).first<{specialist:string;preferred_at:number|null}>();
        if(!lead||lead.specialist!==specialist)throw new HttpError(404,'request_not_found','This meeting request is not available in the current chat session.');
        if(lead.preferred_at!==input.start)throw new HttpError(400,'invalid_time','Choose and confirm the same available time in your request.');
      }
      const bookingRequest={leadId,sessionHash:session.hash,calendarId:service.calendarId,ownerEmail:service.ownerEmail,
        slot:{start:input.start,end:input.start+service.policy.durationMinutes*60000},policy:service.policy,visitorConfirmed:true};
      const result=path==='/api/assistant/book'
        ?await bookMeeting(env.DB,service.gateway,bookingRequest)
        :await reconcileMeeting(env.DB,service.gateway,bookingRequest);
      if(result.state==='confirmed'&&result.conference==='ready')await maybeDispatchNotifications(env.DB,leadId,notifications,ctx);
      else followUpPendingMeeting(env.DB,service.gateway,bookingRequest,result,notifications,ctx);
      return json(result);
    }
    if (request.method==='DELETE' && /^\/api\/assistant\/leads\/NT-[a-f0-9-]{36}$/i.test(path)) {
      const session=await requireSession(request,env,now);
      const id=path.split('/').at(-1)!.slice(3);
      const [,,removed]=await env.DB.batch([
        env.DB.prepare("UPDATE assistant_bookings SET state='cancelled',updated_at=? WHERE id=? AND session_hash=? AND state='held'").bind(now,id,session.hash),
        env.DB.prepare(`UPDATE assistant_notifications SET state='cancelled',updated_at=? WHERE state='pending' AND booking_id IN
          (SELECT id FROM assistant_leads WHERE id=? AND session_hash=?)`).bind(now,id,session.hash),
        env.DB.prepare('DELETE FROM assistant_leads WHERE id = ? AND session_hash = ?').bind(id,session.hash),
      ]);
      if(!removed.meta.changes)throw new HttpError(404,'request_not_found','This request is not available in the current chat session.');
      return json({deleted:true});
    }
    return json({error:'not_found',message:'That assistant endpoint is unavailable.'},404);
  } catch (error) {
    if (error instanceof HttpError) return json({error:error.code,message:error.message},error.status,error.status===429?{'Retry-After':'60'}:{});
    // Do not log message content, provider responses, contact data or credentials.
    console.error('assistant_request_failed', {path,code:'internal_error'});
    return json({error:'temporarily_unavailable',message:'The assistant is temporarily unavailable. Please try again or use the contact page.'},503);
  }
}
