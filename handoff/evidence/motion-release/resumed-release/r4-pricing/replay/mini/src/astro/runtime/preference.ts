// Shared by SSR, the independent Astro widgets, and the browser-only motion coordinator.
export const preferenceKey = 'nasyrtech-motion';
export function initialMotion(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = window.localStorage.getItem(preferenceKey);
    if (saved !== null) return saved === 'on';
  } catch { /* Storage can be disabled; use the device preference. */ }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
export function rememberMotion(enabled: boolean): void {
  try { window.localStorage.setItem(preferenceKey, enabled ? 'on' : 'off'); }
  catch { /* An in-page toggle still works without persistent storage. */ }
}
