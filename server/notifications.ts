/**
 * Optional meeting email outbox. The Worker can inject an explicitly enabled,
 * owner-authorized transport. Provider acceptance is never presented as delivery.
 */
import { catalogBySlug } from './catalog';
import { teamEmailConsentVersion } from '../shared/enquiry-consent';

export type NotificationRole = 'visitor' | 'owner';
export type NotificationMessage = {idempotencyKey:string;from:string;to:string;subject:string;text:string;html:string};
// "rejected" is only a definite non-acceptance. Timeouts, malformed replies,
// and any outcome after which a send may have succeeded must be "unknown".
export type NotificationResult = {kind:'accepted';reference?:string}|{kind:'rejected'|'unknown'};
export type NotificationGateway = {send(message:NotificationMessage):Promise<NotificationResult>};
export type NotificationSettings = {senderAddress:string;ownerAddress:string;gateway:NotificationGateway};
export type NotificationState = 'pending'|'sending'|'accepted'|'uncertain'|'rejected'|'cancelled'|'not_found'|'unavailable';

type NoticeRow = {
  id:string; booking_id:string; recipient_role:NotificationRole; state:NotificationState;
  booking_state:string; conference:string; meet_url:string; start_at:number; end_at:number;
  first_name:string|null; last_name:string|null; email:string|null; phone:string|null; company:string|null; brief:string|null;
  offering:string|null; specialist:string|null; timezone:string|null; consent_version:string|null; calendar_consent:number|null; email_consent:number|null; expires_at:number|null;
};
const roles:NotificationRole[]=['visitor','owner'];
const idPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const escape=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const line=(value:string)=>value.replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim();
function email(value:unknown):value is string {
  return typeof value==='string' && value.length<=254 && /^[^\s@<>,;:"\\]+@[^\s@<>,;:"\\]+\.[^\s@<>,;:"\\]+$/.test(value);
}
export function notificationSettingsReady(settings:NotificationSettings|undefined):boolean {
  return Boolean(settings&&email(settings.senderAddress)&&email(settings.ownerAddress)&&settings.gateway&&typeof settings.gateway.send==='function');
}

// Older forms used one opt-in for both recipients. New forms record the team
// disclosure separately, so the visitor can decline their own copy.
export function canEmailRecipient(row: Pick<NoticeRow, 'recipient_role' | 'email_consent' | 'consent_version'>) {
  return row.email_consent === 1 || (row.recipient_role === 'owner' && row.consent_version === teamEmailConsentVersion);
}
export function recipientConsentSql(role: '?' | 'assistant_notifications.recipient_role') {
  return `(l.email_consent=1 OR (${role}='owner' AND l.consent_version='${teamEmailConsentVersion}'))`;
}

export function ownerContactDetails(name: string, address: string, phone: string | null, company: string | null) {
  const number = line(phone || '');
  const telephone = number.replace(/[^+\d]/g, '');
  const companyName = line(company || '');
  const mailto = 'mailto:' + encodeURIComponent(address).replace('%40', '@');
  const phoneLink = telephone ? `<a href="tel:${escape(telephone)}">${escape(number)}</a>` : 'Not provided';
  return {
    text: `Visitor: ${name}\nPhone: ${number || 'Not provided'}\nEmail: ${address}${companyName ? '\nCompany: '+companyName : ''}`,
    html: `<div style="border-left:4px solid #2447ff;background:#f2f4ff;padding:16px 20px;font-size:16px;line-height:1.6">
      <h2 style="font-size:18px;margin:0 0 8px">Visitor details</h2>
      <strong>Name:</strong> ${escape(name)}<br><strong>Phone:</strong> ${phoneLink}
      <br><strong>Email:</strong> <a href="${escape(mailto)}">${escape(address)}</a>
      ${companyName ? '<br><strong>Company:</strong> '+escape(companyName) : ''}</div>`,
  };
}
function meetLink(value:unknown):string {
  if(typeof value!=='string')return '';
  try{const url=new URL(value);return url.protocol==='https:'&&url.hostname==='meet.google.com'&&!url.username&&!url.password&&!url.port?url.href:'';}catch{return '';}
}
function readableTime(value:number,zone:string) {
  return new Intl.DateTimeFormat('en-US',{timeZone:zone,weekday:'long',year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'shortOffset'}).format(value);
}
function compose(row:NoticeRow,settings:NotificationSettings):NotificationMessage {
  if(!email(settings.senderAddress)||!email(settings.ownerAddress)||!email(row.email)||!row.first_name||!row.last_name||!row.timezone)throw new Error('Notification data unavailable.');
  const meeting=meetLink(row.meet_url);
  if(!meeting||!Number.isSafeInteger(row.start_at)||!Number.isSafeInteger(row.end_at)||row.end_at<=row.start_at)throw new Error('Notification data unavailable.');
  const first=line(row.first_name),name=line(`${row.first_name} ${row.last_name}`);
  if(!first||!name)throw new Error('Notification data unavailable.');
  const service=catalogBySlug.get(row.offering||'')?.title||'Project consultation';
  const roleNames:Record<string,string>={consultant:'Project consultant',designer:'Designer',developer:'Developer',marketing:'Marketing specialist',animation:'Animation specialist',ai:'AI specialist'};
  const specialist=roleNames[row.specialist||'']||'Project consultant';
  const start=readableTime(row.start_at,row.timezone),end=readableTime(row.end_at,row.timezone);
  const utc=new Date(row.start_at).toISOString().replace('T',' ').replace('.000Z',' UTC');
  const isVisitor=row.recipient_role==='visitor';
  const subject=isVisitor?`NasyrTech: ${service} meeting confirmed`:`NasyrTech: ${service} meeting booked`;
  const intro=isVisitor?`Hi ${first}, your NasyrTech meeting is on the calendar.`:`A NasyrTech meeting is on the calendar with ${name}.`;
  const contact=isVisitor?undefined:ownerContactDetails(name,row.email,row.phone,row.company);
  const brief=(row.brief||'').trim();
  const text=`${contact?contact.text+'\n\n':''}${intro}\n\nService: ${service}\nSpecialist: ${specialist}\nStart: ${start} (${row.timezone})\nEnd: ${end} (${row.timezone})\nUTC: ${utc}\nGoogle Meet: ${meeting}${isVisitor?'':'\nProject: '+brief}\nThis message relates to a meeting requested through NasyrTech.`;
  const details=isVisitor?'':`<p style="white-space:pre-wrap"><strong>Project:</strong> ${escape(brief)}</p>`;
  const html=`<!doctype html><html><body style="margin:0;background:#f5f6fa;color:#11172b;font-family:Arial,sans-serif"><div style="max-width:600px;margin:32px auto;padding:32px;background:#fff"><p style="color:#2447ff;font-weight:bold;letter-spacing:2px">NASYRTECH</p><h1 style="font-size:28px;line-height:1.15">${isVisitor?'Your next conversation.':'New meeting booking'}</h1>${contact?.html||''}<p>${escape(intro)}</p><div style="background:#f2f4ff;padding:20px;line-height:1.7"><strong>Service:</strong> ${escape(service)}<br><strong>Specialist:</strong> ${escape(specialist)}<br><strong>Start:</strong> ${escape(start)} (${escape(row.timezone)})<br><strong>End:</strong> ${escape(end)} (${escape(row.timezone)})<br><strong>UTC:</strong> ${escape(utc)}</div><p><a href="${escape(meeting)}" style="display:inline-block;background:#2447ff;color:#fff;padding:14px 20px;text-decoration:none">Open Google Meet</a></p>${details}<p style="font-size:12px;color:#687085">This message relates to a meeting requested through NasyrTech.</p></div></body></html>`;
  return {idempotencyKey:row.id,from:settings.senderAddress,to:isVisitor?row.email:settings.ownerAddress,subject,text,html};
}

/** Queue each recipient once, only for an upcoming confirmed event with a Meet link. */
export async function queueMeetingNotifications(db:D1Database,bookingId:string,now=Date.now()):Promise<number> {
  if(!idPattern.test(bookingId)||!Number.isSafeInteger(now))return 0;
  const statements=roles.map(role=>db.prepare(`INSERT INTO assistant_notifications (id,booking_id,recipient_role,state,created_at,updated_at)
    SELECT ?,b.id,?,'pending',?,? FROM assistant_bookings b JOIN assistant_leads l ON l.id=b.id AND l.session_hash=b.session_hash
    WHERE b.id=? AND b.state='confirmed' AND b.conference='ready' AND b.meet_url != '' AND b.start_at > ?
      AND l.status='meeting_requested' AND l.consent_version != '' AND l.calendar_consent=1 AND ${recipientConsentSql('?')} AND l.expires_at > ?
    ON CONFLICT(booking_id,recipient_role) DO NOTHING`).bind(crypto.randomUUID(),role,now,now,bookingId,now,role,now));
  const results=await db.batch(statements);
  return results.reduce((total,result)=>total+(result.meta.changes||0),0);
}

async function rowFor(db:D1Database,id:string) {
  return db.prepare(`SELECT n.id,n.booking_id,n.recipient_role,n.state,b.state AS booking_state,b.conference,b.meet_url,b.start_at,b.end_at,
    l.first_name,l.last_name,l.email,l.phone,l.company,l.brief,l.offering,l.specialist,l.timezone,l.consent_version,l.calendar_consent,l.email_consent,l.expires_at
    FROM assistant_notifications n JOIN assistant_bookings b ON b.id=n.booking_id
    LEFT JOIN assistant_leads l ON l.id=b.id AND l.session_hash=b.session_hash WHERE n.id=? AND n.kind='meeting'`)
    .bind(id).first<NoticeRow>();
}

/** One claimed send; failures after submission remain uncertain and are not retried. */
export async function deliverMeetingNotification(db:D1Database,id:string,settings:NotificationSettings,clock=Date.now):Promise<{state:NotificationState}> {
  if(!idPattern.test(id))return {state:'not_found'};
  if(!notificationSettingsReady(settings))return {state:'unavailable'};
  const row=await rowFor(db,id);
  if(!row)return {state:'not_found'};
  if(row.state!=='pending')return {state:row.state};
  const now=clock();
  if(!Number.isSafeInteger(now)||row.booking_state!=='confirmed'||row.conference!=='ready'||row.start_at<=now
    ||!row.consent_version||row.calendar_consent!==1||!canEmailRecipient(row)||!row.expires_at||row.expires_at<=now||!roles.includes(row.recipient_role)){
    await db.prepare("UPDATE assistant_notifications SET state='cancelled',updated_at=? WHERE id=? AND state='pending'").bind(now,id).run();
    return {state:'cancelled'};
  }
  let message:NotificationMessage;
  try{message=compose(row,settings);}catch{return {state:'unavailable'};}
  const claimed=await db.prepare(`UPDATE assistant_notifications SET state='sending',updated_at=? WHERE id=? AND state='pending'
    AND EXISTS(SELECT 1 FROM assistant_bookings b JOIN assistant_leads l ON l.id=b.id AND l.session_hash=b.session_hash
      WHERE b.id=assistant_notifications.booking_id AND b.state='confirmed' AND b.conference='ready' AND b.start_at>?
        AND l.status='meeting_requested' AND l.consent_version!='' AND l.calendar_consent=1 AND ${recipientConsentSql('assistant_notifications.recipient_role')} AND l.expires_at>?)`).bind(now,id,now,now).run();
  if(!claimed.meta.changes){const current=await rowFor(db,id);return {state:current?.state||'not_found'};}
  let response:NotificationResult;
  try{response=await settings.gateway.send(message);}catch{response={kind:'unknown'};}
  const state:NotificationState=response?.kind==='accepted'?'accepted':response?.kind==='rejected'?'rejected':'uncertain';
  const reference=response?.kind==='accepted'&&typeof response.reference==='string'&&/^[A-Za-z0-9._-]{1,200}$/.test(response.reference)?response.reference:'';
  await db.prepare("UPDATE assistant_notifications SET state=?,provider_reference=?,updated_at=? WHERE id=? AND state='sending'")
    .bind(state,reference,clock(),id).run();
  return {state};
}

/** Dispatch only queued records. This must be invoked after an explicit booking action. */
export async function dispatchMeetingNotifications(db:D1Database,bookingId:string,settings:NotificationSettings,clock=Date.now):Promise<void> {
  if(!notificationSettingsReady(settings))return;
  await queueMeetingNotifications(db,bookingId,clock());
  const pending=await db.prepare("SELECT id FROM assistant_notifications WHERE booking_id=? AND kind='meeting' AND state='pending' LIMIT 2").bind(bookingId).all<{id:string}>();
  await Promise.allSettled(pending.results.map(item=>deliverMeetingNotification(db,item.id,settings,clock)));
}
