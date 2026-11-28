import {reconcileMeeting} from './booking';
import type {BookingRequest, BookingView, CalendarGateway} from './booking';
import {dispatchMeetingNotifications, notificationSettingsReady} from './notifications';
import type {NotificationSettings} from './notifications';

type BackgroundContext = {waitUntil(promise:Promise<unknown>):void};

function pending(view:BookingView):boolean {
  return view.state==='uncertain' || (view.state==='confirmed' && view.conference==='pending');
}

/**
 * Make a bounded, read-only check after a visitor has explicitly booked.
 * Google can create Meet links asynchronously; the visitor need not keep the
 * widget open for a short follow-up. This is best effort, not a durable job.
 */
export function followUpPendingMeeting(
  db:D1Database, gateway:CalendarGateway, request:BookingRequest, initial:BookingView,
  settings:NotificationSettings|undefined, ctx:BackgroundContext|undefined,
):void {
  if(!ctx || !pending(initial))return;
  const task=(async()=>{
    const now=Date.now();
    // A lease prevents duplicate button presses or concurrent status requests
    // from starting overlapping background pollers for the same booking.
    const lease=await db.prepare(`INSERT INTO assistant_limits (key,count,expires_at) VALUES (?,1,?)
      ON CONFLICT(key) DO UPDATE SET count=1,expires_at=excluded.expires_at
      WHERE assistant_limits.expires_at <= ? RETURNING count`)
      .bind(`booking-followup:${request.leadId}`,now+30_000,now).first<{count:number}>();
    if(!lease)return;
    const started=Date.now();
    for(const delay of [1000,2000]){
      if(Date.now()-started>4500)return;
      await new Promise<void>(resolve=>setTimeout(resolve,delay));
      if(Date.now()-started>6000)return;
      // A removed or expired enquiry must not initiate further provider work.
      const live=await db.prepare(`SELECT 1 AS present FROM assistant_leads WHERE id=? AND session_hash=?
        AND status='meeting_requested' AND consent_version!='' AND calendar_consent=1 AND expires_at>?`)
        .bind(request.leadId,request.sessionHash,Date.now()).first<{present:number}>();
      if(!live)return;
      const updated=await reconcileMeeting(db,gateway,request);
      if(updated.state==='confirmed' && updated.conference==='ready'){
        if(settings && notificationSettingsReady(settings))await dispatchMeetingNotifications(db,request.leadId,settings);
        return;
      }
      if(!pending(updated))return;
    }
  })().catch(()=>undefined);
  ctx.waitUntil(task);
}
