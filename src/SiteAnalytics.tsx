import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { analyticsChannelFor, countablePage, worksheetPath, type AnalyticsEvent } from '../shared/site-analytics';
import './site-analytics.css';

type Choice = 'loading' | 'on' | 'off' | 'blocked' | 'unavailable';
type Settings = {choice: Choice; choose: (enabled: boolean) => void; count: (event: AnalyticsEvent) => void};
// One controller owns the original per-page event set and privacy decisions. A
// worksheet or preference widget in a different React root reads that same controller.
const initial: Settings = {choice: 'loading', choose: () => {}, count: () => {}};
let currentSettings = initial;
const subscribers = new Set<() => void>();
const subscribe = (fn: () => void) => { subscribers.add(fn); return () => { subscribers.delete(fn); }; };
const getSettings = () => currentSettings;
const serverSettings = () => initial;
function publish(settings: Settings) {
  currentSettings = settings;
  subscribers.forEach(notify => notify());
}
const preferenceKey = 'nasyrtech-optional-counts';

function privacySignal() {
  const browser = navigator as Navigator & {globalPrivacyControl?: boolean};
  return browser.globalPrivacyControl === true || browser.doNotTrack === '1';
}

function browserChoice(): Choice {
  if (privacySignal()) return 'blocked';
  try {
    const value = localStorage.getItem(preferenceKey);
    if (value === 'on' || value === 'off') return value;
    if (sessionStorage.getItem(preferenceKey) !== 'off') return 'on';
    // Carry forward a visitor's opt-out from the previous per-tab setting.
    localStorage.setItem(preferenceKey, 'off');
    return 'off';
  } catch { return 'unavailable'; }
}

export function SiteAnalytics({page, children}: {page: string; children: ReactNode}) {
  const [choice, setChoice] = useState<Choice>('loading');
  const current = useRef<Choice>('loading');
  const sent = useRef({page, events: new Set<AnalyticsEvent>()});
  useEffect(() => {
    const restore = () => {
      current.current = browserChoice();
      setChoice(current.current);
    };
    restore();
    window.addEventListener('pageshow', restore);
    window.addEventListener('storage', restore);
    return () => {
      window.removeEventListener('pageshow', restore);
      window.removeEventListener('storage', restore);
    };
  }, []);

  const choose = useCallback((enabled: boolean) => {
    let value: Choice = privacySignal() ? 'blocked' : enabled ? 'on' : 'off';
    if (value !== 'blocked') {
      try { localStorage.setItem(preferenceKey, value); }
      catch { value = 'unavailable'; }
    }
    current.current = value;
    setChoice(value);
  }, []);

  const count = useCallback((event: AnalyticsEvent) => {
    if (current.current !== 'on' || privacySignal() || document.visibilityState !== 'visible' ||
        !countablePage(page)) return;
    if (sent.current.page !== page) sent.current = {page, events: new Set<AnalyticsEvent>()};
    if (sent.current.events.has(event)) return;
    if (event !== 'page_open' && page !== worksheetPath) return;
    sent.current.events.add(event);
    const channel = analyticsChannelFor(page, new URLSearchParams(location.search));
    void fetch('/api/site-count', {
      method: 'POST', mode: 'same-origin', credentials: 'omit', referrerPolicy: 'no-referrer',
      cache: 'no-store', redirect: 'error', keepalive: true, headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({event, page, channel}),
    }).catch(() => { /* Measurement never blocks the visit, download or enquiry. */ });
  }, [page]);

  useEffect(() => {
    if (choice !== 'on') return;
    const opened = () => count('page_open');
    opened();
    document.addEventListener('visibilitychange', opened);
    return () => document.removeEventListener('visibilitychange', opened);
  }, [choice, count]);

  useEffect(() => {
    const settings = {choice, choose, count};
    publish(settings);
    return () => { if (currentSettings === settings) publish(initial); };
  }, [choice, choose, count]);
  return <>{children}</>;
}

export const useSiteCounts = () => useSyncExternalStore(subscribe, getSettings, serverSettings);

export function AnalyticsChoices() {
  const {choice, choose} = useSiteCounts();
  const status: Record<Choice, string> = {
    loading: 'Checking your preference.',
    on: 'On for this browser.',
    off: 'Off for this browser.',
    blocked: 'Off because your browser sends a privacy signal.',
    unavailable: 'Off because your browser prevents us from saving an analytics preference.',
  };
  return <div className="counts-settings">
    <p role="status"><strong>Usage counts</strong> {status[choice]}</p>
    {choice !== 'blocked' && choice !== 'unavailable' && <div className="counts-actions" role="group" aria-label="Analytics preference for this browser">
      <button type="button" disabled={choice === 'loading'} aria-pressed={choice === 'on'} onClick={() => choose(true)}>Turn counts on</button>
      <button type="button" disabled={choice === 'loading'} aria-pressed={choice === 'off'} onClick={() => choose(false)}>Turn counts off</button>
    </div>}
    <noscript>Optional analytics stay off while JavaScript is unavailable.</noscript>
  </div>;
}
