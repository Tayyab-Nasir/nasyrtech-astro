export type PricingIndex = { category: string; offers: string[] }[];

// Neither this lookup nor an asset path trusts raw query text. A valid offering
// wins over a conflicting category, exactly as in the original configurator.
export function requestedPricingSlug(index: PricingIndex, query: URLSearchParams) {
  const requested = query.get('service');
  if (requested && index.some(group => group.offers.includes(requested))) return requested;
  return (index.find(group => group.category === query.get('category')) ?? index[0]).offers[0];
}
export function pricingEntry() {
  return typeof document !== 'undefined' ? document.querySelector<HTMLElement>('[data-pricing-entry]') : null;
}
export function exposePricing(entry: HTMLElement) {
  entry.style.removeProperty('visibility');
  entry.inert = false;
}
