import { useSyncExternalStore } from 'react';
import type { AnalyticsEvent } from '../shared/site-analytics';
import type { Choice } from './analytics-choice';

// An editor can subscribe without starting measurement. No storage, transport,
// sender import, or queue: actions before/without a controller are simply dropped.
type Settings = {choice: Choice; choose: (enabled: boolean) => void; count: (event: AnalyticsEvent) => void};
const idle: Settings = {choice: 'loading', choose: () => {}, count: () => {}};
let current = idle;
const listeners = new Set<() => void>();
function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export const useSiteCounts = () => useSyncExternalStore(subscribe, () => current, () => idle);
export function publishSiteCounts(settings: Settings | null) {
  current = settings ?? idle;
  for (const notify of listeners) notify();
}
