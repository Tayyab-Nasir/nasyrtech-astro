import type { ClientDirective } from 'astro';
import { exposePricing, requestedPricingSlug, type PricingIndex } from './pricing-intent';
import { projectLinkFromLocation } from './project-navigation';

// Astro calls this when the SSR island has finished parsing, BEFORE React owns
// it. The selected native view and the component module can arrive independently.
const pricingNative: ClientDirective = async (load, options, island) => {
  const loading = load();
  const entry = island.closest<HTMLElement>('[data-pricing-entry]');
  if (entry?.inert) {
    const {index,integrity}: {index:PricingIndex;integrity:Record<string,string>} = JSON.parse(options.value);
    const desired = requestedPricingSlug(index, new URLSearchParams(location.search));
    let seed = index[0].offers[0];
    if (desired !== seed) {
      try {
        if (!Object.hasOwn(integrity, desired)) throw new Error('Unknown pricing asset');
        const response = await fetch(`/assets/pricing-views/${encodeURIComponent(desired)}.json`, {
          mode: 'same-origin', credentials: 'omit', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(4000),
          integrity: integrity[desired],
        });
        if (!response.ok) throw new Error('Missing native pricing view');
        const view = await response.json();
        const template = document.createElement('template');
        if (view.slug !== desired || typeof view.html !== 'string') throw new Error('Unexpected native pricing view');
        template.innerHTML = view.html; // Browser verified this build's JSX bytes via SRI; never query HTML.
        const section = template.content.firstElementChild;
        if (template.content.childElementCount !== 1 || section?.id !== 'packages' || section.querySelector('script') ||
            section.querySelector('#pricing-plan-panel')?.getAttribute('aria-labelledby') !== `pricing-service-${desired}`) throw new Error('Wrong pricing selection');
        island.replaceChildren(template.content);
        seed = desired;
      } catch {
        // Never expose the canonical fallback as the requested offer. React can
        // still reconcile the intact SSR view if this optional asset is missing.
      }
    }
    for (const link of island.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')) {
      link.setAttribute('href', projectLinkFromLocation(link.getAttribute('href')!));
    }
    // Tabs and compare require React. Only native links should be operable in
    // the provisional view; React enables its buttons on its first commit.
    for (const button of island.querySelectorAll('button')) button.disabled = true;
    entry.dataset.pricingSeed = seed;
    if (seed === desired) exposePricing(entry);
  }
  const hydrate = await loading;
  await hydrate();
};
export default pricingNative;
