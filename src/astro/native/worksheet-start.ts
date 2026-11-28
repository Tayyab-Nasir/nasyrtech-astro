import { editColdWorksheet, handleColdWorksheetButton, prepareWorksheet, saveWorksheet } from './worksheet-handoff';
import { keepWorksheetForContact, requestedWorksheet } from '../../workflow-worksheet';

const whenParsed = (fn: () => void) => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn, {once:true}) : fn();
// An openerless tab does not inherit sessionStorage. Hand the already-saved
// note to that tab over an origin-scoped channel; never persist it in localStorage
// or include it in the URL. The original storage reader enforces its id/TTL/size.
function openChannel(id: string) {
  try { return new BroadcastChannel('nt:worksheet:' + id); } catch { return undefined; }
}
if (location.pathname === '/services/workflow-automation/') {
  let channel: BroadcastChannel | undefined;
  document.addEventListener('input', e => {
    const section = e.target instanceof HTMLInputElement && e.target.closest<HTMLElement>('#time-savings.workflow-worksheet');
    if (section) editColdWorksheet(section);
  }, true);
  document.addEventListener('click', e => {
    const button = e.target instanceof Element && e.target.closest<HTMLButtonElement>('.worksheet-picker button, .worksheet-remove, .worksheet-actions button');
    const section = button && button.closest<HTMLElement>('#time-savings.workflow-worksheet');
    // Consume only the button click actually handled here; React must not queue
    // the same discrete event during hydration. Keys and links keep their defaults.
    if (section && button && !e.defaultPrevented && handleColdWorksheetButton(section, button)) e.stopPropagation();
  }, true);
  const sync = () => { const section = document.querySelector<HTMLElement>('#time-savings.workflow-worksheet'); if (section) prepareWorksheet(section); };
  // Parser-time capture: no dependency on module delivery / DOMContentLoaded. Never
  // cancel, replay, redirect, or manufacture a click (Enter, context menu and auxclick stay native).
  for (const event of ['focusin','pointerdown','contextmenu','click','auxclick','dragstart']) document.addEventListener(event, e => {
    const link = e.target instanceof Element && e.target.closest('.worksheet-actions a');
    const section = link && link.closest<HTMLElement>('#time-savings.workflow-worksheet');
    if (!section) return;
    if (event === 'focusin') { prepareWorksheet(section); return; }
    const id = saveWorksheet(section, e);
    if (!channel) {
      channel = openChannel(id);
      if (channel) channel.onmessage = ({data}) => {
        if (data !== 'request') return;
        const note = requestedWorksheet(new URLSearchParams({worksheet:id,offering:'workflow-automation'}));
        if (note) channel?.postMessage({note});
      };
    }
  }, true);
  whenParsed(sync);
  window.addEventListener('pageshow', sync);
  window.addEventListener('pagehide', () => { channel?.close(); channel = undefined; });
} else if (location.pathname === '/contact/') {
  const query = new URLSearchParams(location.search), id = query.get('worksheet');
  if (query.get('offering') === 'workflow-automation' && id && /^[a-f\d-]{36}$/i.test(id)) {
    let edited = false;
    document.addEventListener('input', e => {
      if (e.target instanceof HTMLTextAreaElement && e.target.matches('#project-brief textarea[name="message"]')) {
        edited = true;
        // The existing contact effect checks for a nonempty field. An explicit
        // deletion before hydration must also win over the incoming draft.
        if (!e.target.value) keepWorksheetForContact(id, '');
      }
    }, true);
    const fill = () => {
      const input = document.querySelector<HTMLTextAreaElement>('#project-brief textarea[name="message"]');
      const note = requestedWorksheet(query);
      if (!edited && input && !input.value && note) input.value = note;
    };
    // DOMContentLoaded may itself be held by unrelated deferred modules: fill
    // as soon as the native field is parsed, without observing subsequent edits.
    const selector = '#project-brief textarea[name="message"]';
    if (document.querySelector(selector)) fill();
    else {
      const observer = new MutationObserver(() => { if (document.querySelector(selector)) { observer.disconnect(); fill(); } });
      observer.observe(document.documentElement,{childList:true,subtree:true});
      whenParsed(() => { observer.disconnect(); fill(); });
    }
    if (!requestedWorksheet(query)) {
      const channel = openChannel(id);
      if (channel) {
        const close = () => channel.close();
        channel.onmessage = ({data}) => {
          if (typeof data?.note !== 'string') return;
          if (!edited) { keepWorksheetForContact(id, data.note.slice(0,1600)); fill(); }
          close();
        };
        channel.postMessage('request');
        window.setTimeout(close, 10000);
        window.addEventListener('pagehide', close, {once:true});
      }
    }
  }
}
