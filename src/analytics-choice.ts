// Shared by the static privacy-page controls and the analytics controller. This
// module only manages a browser preference; importing it never sends an event.
export const preferenceKey='nasyrtech-optional-counts';
export const choiceEvent='nt:optional-counts-change';
// Early controls and the late analytics bundle share the same per-document
// veto. An unsavable opt-out must never fall back to an older stored 'on'.
const sessionVeto = preferenceKey + '-write-veto';
declare global { interface Window { __ntCountsWriteFailed?: boolean } }
export type Choice='loading'|'on'|'off'|'blocked'|'unavailable';
export const choiceStatus:Record<Choice,string>={loading:'Checking your preference.',on:'On for this browser.',off:'Off for this browser.',blocked:'Off because your browser sends a privacy signal.',unavailable:'Off because your browser prevents us from saving an analytics preference.'};
export function privacySignal(){return (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true||navigator.doNotTrack==='1';}
export function browserChoice(): Choice {
  if (privacySignal()) return 'blocked';
  if (window.__ntCountsWriteFailed) return 'unavailable';
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved === 'off') return 'off';
    // A failed write must beat even an old explicit On; ordinary legacy values
    // keep their original lower precedence.
    if (sessionStorage.getItem(sessionVeto) === 'off') return 'unavailable';
    if (saved === 'on' || sessionStorage.getItem(preferenceKey) !== 'off') return 'on';
    localStorage.setItem(preferenceKey, 'off');
    return 'off';
  } catch { return 'unavailable'; }
}
export function storeChoice(enabled: boolean): Choice {
  if (privacySignal()) return 'blocked';
  try {
    localStorage.setItem(preferenceKey, enabled ? 'on' : 'off');
    window.__ntCountsWriteFailed = false;
    if (enabled) sessionStorage.removeItem(sessionVeto);
  } catch {
    window.__ntCountsWriteFailed = true;
    try { sessionStorage.setItem(sessionVeto, 'off'); } catch { /* Only this document can retain the veto. */ }
  }
  window.dispatchEvent(new Event(choiceEvent));
  return browserChoice();
}
