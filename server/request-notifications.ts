/**
 * Optional notifications for project enquiries and unreserved meeting preferences.
 * The outbox stores no contact details and never automatically replays a send
 * whose provider outcome is uncertain.
 */
import {studioContact} from '../shared/studio-locations';
import {catalogBySlug} from './catalog';
import {canEmailRecipient, notificationSettingsReady, ownerContactDetails, recipientConsentSql} from './notifications';
import type {NotificationMessage,NotificationResult,NotificationRole,NotificationSettings,NotificationState} from './notifications';
import {zonedTimestamp} from './validation';

type RequestNotice = {
  id:string;booking_id:string;recipient_role:NotificationRole;kind:'request'|'enquiry';state:NotificationState;
  first_name:string|null;last_name:string|null;email:string|null;phone:string|null;company:string|null;brief:string|null;
  offering:string|null;plan:string|null;specialist:string|null;timezone:string|null;preferred_time:string|null;
  preferred_at:number|null;status:string|null;consent_version:string|null;calendar_consent:number|null;
  email_consent:number|null;expires_at:number|null;
};
const roles:NotificationRole[]=['visitor','owner'];
const idPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const escape=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const line=(value:string)=>value.replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim();
function email(value:unknown):value is string {
  return typeof value==='string' && value.length<=254 && /^[^\s@<>,;:"\\]+@[^\s@<>,;:"\\]+\.[^\s@<>,;:"\\]+$/.test(value);
}
function eligible(row:RequestNotice,now:number) {
  try{
    const validKind=row.kind==='enquiry'
      ? row.status==='received'&&row.preferred_time===''
      : row.kind==='request'&&row.status==='meeting_requested'&&Boolean(row.preferred_time&&row.timezone&&zonedTimestamp(row.preferred_time,row.timezone)>now);
    return Number.isSafeInteger(now)&&validKind&&Boolean(row.consent_version)
      &&row.calendar_consent===0&&canEmailRecipient(row)&&row.preferred_at===null
      &&Boolean(row.expires_at&&row.expires_at>now)&&roles.includes(row.recipient_role);
  }catch{return false;}
}

/** Prepare both queue inserts so they can share the lead's atomic D1 batch. */
export function requestQueueStatements(db:D1Database,sessionHash:string,idempotencyKey:string,now:number) {
  if(!/^[a-f0-9]{64}$/.test(sessionHash)||!/^[a-f0-9-]{36}$/i.test(idempotencyKey)||!Number.isSafeInteger(now))return [];
  return roles.map(role=>db.prepare(`INSERT INTO assistant_notifications (id,booking_id,recipient_role,kind,state,created_at,updated_at)
    SELECT ?,l.id,?,CASE WHEN l.status='received' THEN 'enquiry' ELSE 'request' END,'pending',?,? FROM assistant_leads l
    WHERE l.session_hash=? AND l.idempotency_key=?
      AND ((l.status='meeting_requested' AND l.preferred_time!='') OR (l.status='received' AND l.preferred_time=''))
      AND l.preferred_at IS NULL AND l.consent_version!=''
      AND l.calendar_consent=0 AND ${recipientConsentSql('?')} AND l.expires_at>?
    ON CONFLICT(booking_id,recipient_role) DO NOTHING`).bind(crypto.randomUUID(),role,now,now,sessionHash,idempotencyKey,role,now));
}

function compose(row:RequestNotice,settings:NotificationSettings):NotificationMessage {
  if(!email(settings.senderAddress)||!email(settings.ownerAddress)||!email(row.email)||!row.first_name||!row.last_name
    ||!row.timezone||(row.kind==='request'&&(!row.preferred_time||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(row.preferred_time))))throw new Error('Request data unavailable.');
  const first=line(row.first_name),name=line(`${row.first_name} ${row.last_name}`);
  const service=catalogBySlug.get(row.offering||'')?.title||'Project consultation';
  const roleNames:Record<string,string>={consultant:'Project consultant',designer:'Designer',developer:'Developer',marketing:'Marketing specialist',animation:'Animation specialist',ai:'AI specialist'};
  const specialist=roleNames[row.specialist||'']||'Project consultant';
  const preferred=row.kind==='request'?`${row.preferred_time!.replace('T',' ')} (${line(row.timezone)})`:'';
  const reference=`NT-${row.booking_id}`,isVisitor=row.recipient_role==='visitor';
  const subject=row.kind==='enquiry'?(isVisitor?'NasyrTech: your project enquiry':'NasyrTech: new project enquiry'):(isVisitor?'NasyrTech: your meeting request':'NasyrTech: new meeting request');
  const intro=row.kind==='enquiry'?(isVisitor?`Hi ${first}, we have received your project enquiry.`:`A project enquiry was received from ${name}.`):(isVisitor?`Hi ${first}, we have received your request for a conversation.`:`A meeting request was received from ${name}.`);
  const disclaimer=row.kind==='request'?'This time is a preference, not a confirmed appointment. Availability has not been checked.':'The NasyrTech team can review your enquiry and follow up about the next step.';
  const contact=isVisitor?undefined:ownerContactDetails(name,row.email,row.phone,row.company);
  const brief=(row.brief||'').trim();
  const title=isVisitor?'Your next conversation.':row.kind==='enquiry'?'New project enquiry':'New meeting request';
  const studioSignature = `NasyrTech · ${studioContact.email} · ${studioContact.phone}`;
  const footer = `<p>NasyrTech<br><a href="mailto:${studioContact.email}">${studioContact.email}</a><br><a href="tel:${studioContact.telephone}">${studioContact.phone}</a></p>`;
  const text=[
    contact?.text, intro, `Service: ${service}`, row.plan&&`Package: ${row.plan}`,
    `Specialist: ${specialist}`, preferred&&`Preferred time: ${preferred}`,
    `Reference: ${reference}`, !isVisitor&&`Project: ${brief}`, disclaimer, studioSignature,
  ].filter(Boolean).join('\n\n');
  const html=`<!doctype html><html><body style="margin:0;background:#f5f6fa;color:#11172b;font-family:Arial,sans-serif">
    <div style="max-width:600px;margin:32px auto;padding:32px;background:#fff">
      <p style="color:#2447ff;font-weight:bold;letter-spacing:2px">NASYRTECH</p>
      <h1 style="font-size:28px;line-height:1.15">${title}</h1>${contact?.html||''}
      <p>${escape(intro)}</p><div style="line-height:1.7"><strong>Service:</strong> ${escape(service)}
      ${row.plan?`<br><strong>Package:</strong> ${escape(row.plan)}`:''}<br><strong>Specialist:</strong> ${escape(specialist)}
      ${preferred?`<br><strong>Preferred time:</strong> ${escape(preferred)}`:''}<br><strong>Reference:</strong> ${escape(reference)}</div>
      ${isVisitor?'':`<p style="white-space:pre-wrap"><strong>Project:</strong> ${escape(brief)}</p>`}
      <p>${escape(disclaimer)}</p>${footer}</div></body></html>`;
  return {idempotencyKey:row.id,from:settings.senderAddress,to:isVisitor?row.email:settings.ownerAddress,subject,text,html};
}
async function rowFor(db:D1Database,id:string) {
  return db.prepare(`SELECT n.id,n.booking_id,n.recipient_role,n.kind,n.state,l.first_name,l.last_name,l.email,l.phone,l.company,l.brief,
    l.offering,l.plan,l.specialist,l.timezone,l.preferred_time,l.preferred_at,l.status,l.consent_version,l.calendar_consent,l.email_consent,l.expires_at
    FROM assistant_notifications n LEFT JOIN assistant_leads l ON l.id=n.booking_id WHERE n.id=? AND n.kind IN ('request','enquiry')`).bind(id).first<RequestNotice>();
}

export async function deliverRequestNotification(db:D1Database,id:string,settings:NotificationSettings,clock=Date.now):Promise<{state:NotificationState}> {
  if(!idPattern.test(id))return {state:'not_found'};
  if(!notificationSettingsReady(settings))return {state:'unavailable'};
  const row=await rowFor(db,id);
  if(!row)return {state:'not_found'};
  if(row.state!=='pending')return {state:row.state};
  const now=clock();
  if(!eligible(row,now)){
    await db.prepare("UPDATE assistant_notifications SET state='cancelled',updated_at=? WHERE id=? AND state='pending'").bind(now,id).run();
    return {state:'cancelled'};
  }
  let message:NotificationMessage;
  try{message=compose(row,settings);}catch{return {state:'unavailable'};}
  const claimed=await db.prepare(`UPDATE assistant_notifications SET state='sending',updated_at=? WHERE id=? AND kind IN ('request','enquiry') AND state='pending'
    AND EXISTS(SELECT 1 FROM assistant_leads l WHERE l.id=assistant_notifications.booking_id
      AND ((assistant_notifications.kind='request' AND l.status='meeting_requested' AND l.preferred_time!='')
        OR (assistant_notifications.kind='enquiry' AND l.status='received' AND l.preferred_time=''))
      AND l.preferred_at IS NULL AND l.consent_version!=''
      AND l.calendar_consent=0 AND ${recipientConsentSql('assistant_notifications.recipient_role')} AND l.expires_at>?)`).bind(now,id,now).run();
  if(!claimed.meta.changes){const current=await rowFor(db,id);return {state:current?.state||'not_found'};}
  let response:NotificationResult;
  try{response=await settings.gateway.send(message);}catch{response={kind:'unknown'};}
  const state:NotificationState=response?.kind==='accepted'?'accepted':response?.kind==='rejected'?'rejected':'uncertain';
  const reference=response?.kind==='accepted'&&typeof response.reference==='string'&&/^[A-Za-z0-9._-]{1,200}$/.test(response.reference)?response.reference:'';
  await db.prepare("UPDATE assistant_notifications SET state=?,provider_reference=?,updated_at=? WHERE id=? AND state='sending'").bind(state,reference,clock(),id).run();
  return {state};
}

export async function dispatchRequestNotifications(db:D1Database,leadId:string,settings:NotificationSettings):Promise<void> {
  if(!idPattern.test(leadId)||!notificationSettingsReady(settings))return;
  const pending=await db.prepare("SELECT id FROM assistant_notifications WHERE booking_id=? AND kind IN ('request','enquiry') AND state='pending' LIMIT 2").bind(leadId).all<{id:string}>();
  await Promise.allSettled(pending.results.map(item=>deliverRequestNotification(db,item.id,settings)));
}
