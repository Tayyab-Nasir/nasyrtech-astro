// Shared by the static privacy-page controls and the analytics controller. This
// module only manages a browser preference; importing it never sends an event.
export const preferenceKey='nasyrtech-optional-counts';
export const choiceEvent='nt:optional-counts-change';
// Early controls and the late analytics bundle share the same per-document
// veto. An unsavable opt-out must never fall back to an older stored 'on'.
declare global { interface Window { __ntCountsWriteFailed?: boolean } }
export type Choice='loading'|'on'|'off'|'blocked'|'unavailable';
export const choiceStatus:Record<Choice,string>={loading:'Checking your preference.',on:'On for this browser.',off:'Off for this browser.',blocked:'Off because your browser sends a privacy signal.',unavailable:'Off because your browser prevents us from saving an analytics preference.'};
export function privacySignal(){return (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true||navigator.doNotTrack==='1';}
export function browserChoice():Choice{
  if(privacySignal())return 'blocked';
  if(window.__ntCountsWriteFailed)return 'unavailable';
  try{const saved=localStorage.getItem(preferenceKey);if(saved==='on'||saved==='off')return saved;
    if(sessionStorage.getItem(preferenceKey)!=='off')return 'on';
    localStorage.setItem(preferenceKey,'off');return 'off';
  }catch{return 'unavailable';}
}
export function storeChoice(enabled:boolean):Choice{
  if(privacySignal())return 'blocked';
  let result:Choice=enabled?'on':'off';
  try{localStorage.setItem(preferenceKey,result);window.__ntCountsWriteFailed=false;}
  catch{window.__ntCountsWriteFailed=true;result='unavailable';}
  window.dispatchEvent(new Event(choiceEvent));return result;
}
