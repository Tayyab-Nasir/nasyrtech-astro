import { createContext, useContext, type ReactNode } from 'react';

// Build-time slot from Astro. Legacy server rendering can still render the same
// real widget directly; the browser never receives the page or shell component.
export const WidgetContext = createContext<ReactNode>(null);
export function WidgetSlot({ fallback }: { fallback: ReactNode }) {
  return useContext(WidgetContext) ?? fallback;
}
