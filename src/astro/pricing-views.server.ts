import { createHash } from 'node:crypto';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { offerings } from '../service-offerings';
import PricingIsland from './PricingIsland';

// Build-only: native and hydrated views share one component and one catalog.
// Bind each optional fragment to this page's exact build; stale or altered
// response bytes must never be inserted or become an actionable quotation.
const cache = new Map<string, {json: string; integrity: string}>();
export function nativePricingView(slug: string) {
  const prior = cache.get(slug);
  if (prior) return prior;
  const html = renderToString(createElement<{initialSlug?: string}>(PricingIsland, {initialSlug:slug}));
  const json = JSON.stringify({slug, html});
  const data = {json, integrity:'sha256-'+createHash('sha256').update(json).digest('base64')};
  cache.set(slug,data);
  return data;
}
export function nativePricingIntegrity() {
  return Object.fromEntries(offerings.slice(1).map(({slug})=>[slug,nativePricingView(slug).integrity]));
}
