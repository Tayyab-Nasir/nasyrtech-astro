import { useEffect, type ReactNode } from 'react';
import { analyticsChannelFor, countablePage, worksheetPath, type AnalyticsEvent } from '../shared/site-analytics';
import { browserChoice, choiceEvent, choiceStatus, storeChoice } from './analytics-choice';
import { publishSiteCounts, useSiteCounts } from './worksheet-events';
import './site-analytics.css';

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
  const restore = () => {
    const choice = browserChoice();
    publishSiteCounts({choice, choose: storeChoice, count});
    if (choice === 'on') opened();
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
    publishSiteCounts(null);
  };
}

// Keep the original App's SSR interface. Astro starts measurement outside
// every visible surface, so a missing sender cannot take their UI down.
export function SiteAnalytics({page, children}: {page: string; children: ReactNode}) {
  useEffect(() => installSiteCounts(page), [page]);
  return <>{children}</>;
}

export function AnalyticsChoices() {
  const {choice, choose} = useSiteCounts();

  return <div className="counts-settings">
    <p role="status"><strong>Usage counts</strong> {choiceStatus[choice]}</p>
    {choice !== 'blocked' && choice !== 'unavailable' && <div className="counts-actions" role="group" aria-label="Analytics preference for this browser">
      <button type="button" disabled={choice === 'loading'} aria-pressed={choice === 'on'} onClick={() => choose(true)}>Turn counts on</button>
      <button type="button" disabled={choice === 'loading'} aria-pressed={choice === 'off'} onClick={() => choose(false)}>Turn counts off</button>
    </div>}
    <noscript>Optional analytics stay off while JavaScript is unavailable.</noscript>
  </div>;
}
