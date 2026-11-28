import {deliverMeetingNotification, notificationSettingsReady} from './notifications';
import type {NotificationSettings} from './notifications';
import {deliverRequestNotification} from './request-notifications';

// This is a traffic-triggered recovery pass, not a durable scheduler. A short
// D1 lease bounds work across isolates; each send also has its own atomic claim.
// We never replay a sending, uncertain, rejected or accepted notification.
export async function recoverPendingNotifications(db:D1Database,settings:NotificationSettings|undefined,clock=Date.now):Promise<void> {
  if(!settings||!notificationSettingsReady(settings))return;
  const now=clock();if(!Number.isSafeInteger(now))return;
  const lease=await db.prepare(`INSERT INTO assistant_limits (key,count,expires_at) VALUES ('notification-sweep',1,?)
    ON CONFLICT(key) DO UPDATE SET count=1,expires_at=excluded.expires_at
    WHERE assistant_limits.expires_at<=? RETURNING key`).bind(now+45000,now).first<{key:string}>();
  if(!lease)return;
  const pending=await db.prepare(`SELECT id,kind FROM assistant_notifications
    WHERE state='pending' AND kind IN ('meeting','request','enquiry') AND updated_at<=?
    ORDER BY updated_at ASC,id ASC LIMIT 2`).bind(now-30000).all<{id:string;kind:string}>();
  await Promise.allSettled(pending.results.map(async item=>{
    const result=item.kind==='meeting'?await deliverMeetingNotification(db,item.id,settings,clock):await deliverRequestNotification(db,item.id,settings,clock);
    // Invalid or temporarily unpreparable records must not permanently starve
    // other pending messages. They remain visible in the owner review queue.
    if(result.state==='unavailable'||result.state==='pending')
      await db.prepare("UPDATE assistant_notifications SET updated_at=? WHERE id=? AND state='pending'").bind(clock(),item.id).run();
  }));
}
