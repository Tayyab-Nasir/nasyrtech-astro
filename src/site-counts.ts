import { analyticsChannelFor, countablePage, worksheetPath, type AnalyticsEvent } from '../shared/site-analytics';
import { browserChoice, choiceEvent, storeChoice } from './analytics-choice';
import { publishSiteCounts } from './counts-store';

// Preserve dedupe across bfcache and a React strict-effect remount. A consumer
// never queues actions for later delivery.
const ledgers = new WeakMap<Document, Map<string, Set<AnalyticsEvent>>>();
const refusedTransport = new WeakSet<Document>();
export function installSiteCounts(page: string) {
  const doc = document;
  let pages = ledgers.get(document);
  if (!pages) ledgers.set(document, pages = new Map());
  let events = pages.get(page);
  if (!events) pages.set(page, events = new Set());
  const sent = events;
  let active = true;
  async function count(event: AnalyticsEvent) {
    if (!active || refusedTransport.has(doc) || browserChoice() !== 'on' || document.visibilityState !== 'visible' ||
        !countablePage(page) || sent.has(event) || (event !== 'page_open' && page !== worksheetPath)) return;
    sent.add(event); // At most one attempt, including a rejected request.
    const channel = analyticsChannelFor(page, new URLSearchParams(location.search));
    try {
      const response = await fetch('/api/site-count', {
        method: 'POST', mode: 'same-origin', credentials: 'omit', referrerPolicy: 'no-referrer',
        cache: 'no-store', redirect: 'error', keepalive: true, headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({event, page, channel}),
      });
      if (!response.ok) refusedTransport.add(doc);
    } catch { refusedTransport.add(doc); } // No retry, alternate transport or endpoint.
  }
  const opened = () => count('page_open');
  const worksheet = page === worksheetPath ? doc.querySelector<HTMLElement>('[data-worksheet-native]') : null;
  const worksheetVisible = () => {
    if (!worksheet || browserChoice() !== 'on') return;
    const bounds = worksheet.getBoundingClientRect();
    if (bounds.height && bounds.top < innerHeight && bounds.bottom > 0) void count('worksheet_open');
  };
  const worksheetAction = (event: MouseEvent) => {
    const action = event.target instanceof Element && event.target.closest('.worksheet-actions button,.worksheet-actions a');
    if (action && worksheet?.contains(action) && !event.defaultPrevented)
      void count(action.matches('button') ? 'worksheet_download' : 'worksheet_brief_start');
  };
  const visibility = worksheet && new IntersectionObserver(worksheetVisible);
  if (worksheet) {
    visibility?.observe(worksheet);
    doc.addEventListener('click', worksheetAction, true);
    doc.addEventListener('visibilitychange', worksheetVisible);
  }
  const restore = () => {
    const choice = browserChoice();
    publishSiteCounts({choice, choose: storeChoice, count});
    if (choice === 'on') { opened(); worksheetVisible(); }
  };
  window.addEventListener('pageshow', restore);
  window.addEventListener('storage', restore);
  window.addEventListener(choiceEvent, restore);
  document.addEventListener('visibilitychange', opened);
  restore();
  return () => {
    active = false;
    window.removeEventListener('pageshow', restore);
    window.removeEventListener('storage', restore);
    window.removeEventListener(choiceEvent, restore);
    document.removeEventListener('visibilitychange', opened);
    visibility?.disconnect();
    doc.removeEventListener('click', worksheetAction, true);
    doc.removeEventListener('visibilitychange', worksheetVisible);
    publishSiteCounts(null);
  };
}
