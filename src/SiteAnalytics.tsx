import { useEffect, type ReactNode } from 'react';
import { choiceStatus } from './analytics-choice';
import { useSiteCounts } from './worksheet-events';
import { installSiteCounts } from './site-counts';
import './site-analytics.css';
export { installSiteCounts } from './site-counts';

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
