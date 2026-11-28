import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';

export const MotionEnabled = createContext(true);
export const useSiteMotion = () => useContext(MotionEnabled);
const preferenceKey = "nasyrtech-motion";

export function initialMotion() {
  if (typeof window === "undefined") return false;
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved !== null) return saved === "on";
  } catch {
    /* Storage is optional. */
  }
  return !matchMedia("(prefers-reduced-motion: reduce)").matches;
}
export function rememberMotion(enabled: boolean) {
  try {
    localStorage.setItem(preferenceKey, enabled ? "on" : "off");
  } catch {
    /* Private browsing may block storage. */
  }
}

// Observe the existing preference without instantiating page scroll or cursor effects.
export function ScopedMotion({children}: PropsWithChildren) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const pref = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setEnabled(initialMotion());
    sync();
    pref.addEventListener('change', sync);
    window.addEventListener('storage', sync);
    return () => { pref.removeEventListener('change', sync); window.removeEventListener('storage', sync); };
  }, []);
  return <MotionEnabled.Provider value={enabled}>{children}</MotionEnabled.Provider>;
}
