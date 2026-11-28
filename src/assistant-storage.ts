export const conversationStorageKey='nt-assistant-conversation-v1';
export const conversationLifetime=30*60*1000;
export const pendingBookingStorageKey='nt-assistant-pending-booking-v1';
export const pendingBookingLifetime=30*60*1000;

type BookingSpecialist='consultant'|'designer'|'developer'|'marketing'|'animation'|'ai';
export type PendingBooking={reference:string;start:number;specialist:BookingSpecialist;savedAt:number};
const specialists=new Set<BookingSpecialist>(['consultant','designer','developer','marketing','animation','ai']);
const referencePattern=/^NT-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const bookingChanged='nt-assistant-pending-booking-changed';
function announceBookingChange(){try{window.dispatchEvent(new Event(bookingChanged));}catch{/* storage remains optional */}}

// This marker contains no contact details, project brief, cookie or Meet URL.
// It is only a hint; the session-bound server remains authoritative.
export function readPendingBooking(now=Date.now()):PendingBooking|null {
  try {
    const raw=sessionStorage.getItem(pendingBookingStorageKey);if(!raw)return null;
    const item=JSON.parse(raw),age=now-item?.savedAt;
    if(!item||typeof item!=='object'||Array.isArray(item)||Object.keys(item).length!==4||!Number.isSafeInteger(now)
      ||typeof item.reference!=='string'||!referencePattern.test(item.reference)||!Number.isSafeInteger(item.start)
      ||typeof item.specialist!=='string'||!specialists.has(item.specialist as BookingSpecialist)
      ||!Number.isSafeInteger(item.savedAt)||age<0||age>=pendingBookingLifetime){
      sessionStorage.removeItem(pendingBookingStorageKey);return null;
    }
    return {reference:item.reference,start:item.start,specialist:item.specialist,savedAt:item.savedAt};
  }catch{try{sessionStorage.removeItem(pendingBookingStorageKey);}catch{/* storage is optional */}return null;}
}
export function savePendingBooking(reference:string,start:number,specialist:BookingSpecialist,now=Date.now()):boolean {
  if(!referencePattern.test(reference)||!Number.isSafeInteger(start)||!specialists.has(specialist)||!Number.isSafeInteger(now))return false;
  try{sessionStorage.setItem(pendingBookingStorageKey,JSON.stringify({reference,start,specialist,savedAt:now}));announceBookingChange();return true;}catch{return false;}
}
export function clearPendingBooking(expectedReference?:string) {
  try{
    if(expectedReference&&readPendingBooking()?.reference!==expectedReference)return;
    sessionStorage.removeItem(pendingBookingStorageKey);announceBookingChange();
  }catch{/* storage is optional */}
}

export function maintainPendingBookingStorage() {
  let timer:number|undefined;
  const check=()=>{
    if(timer!==undefined)window.clearTimeout(timer);timer=undefined;
    const item=readPendingBooking();if(!item)return;
    timer=window.setTimeout(check,Math.max(0,item.savedAt+pendingBookingLifetime-Date.now()));
  };
  const onVisible=()=>{if(document.visibilityState==='visible')check();};
  document.addEventListener('visibilitychange',onVisible);window.addEventListener(bookingChanged,check);check();
  return()=>{if(timer!==undefined)window.clearTimeout(timer);document.removeEventListener('visibilitychange',onVisible);window.removeEventListener(bookingChanged,check);};
}

// Run even before the panel is opened, so a conversation saved on an earlier
// page can expire while the visitor continues browsing the site.
export function maintainConversationStorage() {
  let timer:number|undefined;
  const check=()=>{
    if(timer!==undefined)window.clearTimeout(timer);
    timer=undefined;
    try {
      const raw=sessionStorage.getItem(conversationStorageKey);
      if(!raw)return;
      const saved=JSON.parse(raw);
      const age=Date.now()-saved?.savedAt;
      if(typeof saved?.savedAt!=='number'||!Number.isFinite(saved.savedAt)||!Array.isArray(saved.messages)||age<0||age>=conversationLifetime) {
        sessionStorage.removeItem(conversationStorageKey);
        return;
      }
      timer=window.setTimeout(check,conversationLifetime-age);
    }catch{
      try{sessionStorage.removeItem(conversationStorageKey);}catch{/* storage is optional */}
    }
  };
  const onVisible=()=>{if(document.visibilityState==='visible')check();};
  document.addEventListener('visibilitychange',onVisible);
  check();
  return()=>{if(timer!==undefined)window.clearTimeout(timer);document.removeEventListener('visibilitychange',onVisible);};
}
