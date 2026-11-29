import { useSyncExternalStore } from 'react';
import { subscribe, getCounts, getServerCounts } from './counts-store';
export { publishSiteCounts } from './counts-store';
export const useSiteCounts = () => useSyncExternalStore(subscribe, getCounts, getServerCounts);
