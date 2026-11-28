import type { ClientDirective } from 'astro';
import { exposePricing, requestedPricingSlug, type PricingIndex } from './pricing-intent';
import { projectLinkFromLocation } from './project-navigation';

// Astro calls this when the SSR island has finished parsing, BEFORE React owns
// it. The selected native view and the component module can arrive independently.
const pricingNative: ClientDirective = async (load, options, island) => {
  const loading = load();
  const entry = island.closest<HTMLElement>('[data-pricing-entry]');
  if (!entry) return (await loading)();
  const {index,integrity}: {index:PricingIndex;integrity:Record<string,string>} = JSON.parse(options.value);
  const first = index[0].offers[0];
  const section = island.querySelector<HTMLElement>('#packages')!;
  const original = section.cloneNode(true) as HTMLElement;
  const cache = new Map<string,Promise<HTMLElement>>();
  let active = true;
  Object.assign(entry,{pricingLink:projectLinkFromLocation});

  function view(slug:string):Promise<HTMLElement> {
    if (slug === first) return Promise.resolve(original);
    const prior = cache.get(slug);
    if (prior) return prior;
    const request = (async()=>{
      if (!Object.hasOwn(integrity,slug)) throw new Error('Unknown pricing asset');
      const response=await fetch(`/assets/pricing-views/${encodeURIComponent(slug)}.json`, {
        mode:'same-origin', credentials:'omit', redirect:'error', cache:'no-store', signal:AbortSignal.timeout(4000), integrity:integrity[slug],
      });
      if (!response.ok) throw new Error('Missing native pricing view');
      const data=await response.json(), template=document.createElement('template');
      if (data.slug!==slug || typeof data.html!=='string') throw new Error('Unexpected native pricing view');
      template.innerHTML=data.html; // Same-origin, build-pinned SRI bytes only.
      const result=template.content.firstElementChild as HTMLElement|null;
      if (template.content.childElementCount!==1 || result?.id!=='packages' || result.querySelector('script') ||
          result.querySelector('#pricing-plan-panel')?.getAttribute('aria-labelledby')!==`pricing-service-${slug}`) throw new Error('Wrong pricing selection');
      return result;
    })();
    cache.set(slug,request); return request;
  }
  let revision=0;
  async function select(slug:string) {
    const ticket=++revision;
    try {
      if (island.querySelector('#pricing-plan-panel')?.getAttribute('aria-labelledby')!==`pricing-service-${slug}`) {
        const next=await view(slug);
        if (!active || revision!==ticket) return;
        const focus=document.activeElement;
        const current=island.querySelector('#pricing-service-panel')!;
        const restore=current.contains(focus) ? focus?.id : '';
        const replacement=next.querySelector('#pricing-service-panel')!.cloneNode(true) as HTMLElement;
        exposePricing(replacement.querySelector<HTMLElement>('#pricing-plan-panel')!);
        for (const link of replacement.querySelectorAll('a[href^="/"]')) link.setAttribute('href',projectLinkFromLocation(link.getAttribute('href')!));
        for (const tab of island.querySelectorAll<HTMLButtonElement>('.pricing-category-tabs button')) {
          const selected=tab.id===replacement.getAttribute('aria-labelledby');
          tab.setAttribute('aria-selected',String(selected)); tab.tabIndex=selected?0:-1;
        }
        if (entry!.dataset.pricingLocked) replacement.querySelector<HTMLButtonElement>('.pricing-compare-toggle')!.disabled=true;
        current.replaceWith(replacement);
        if (restore) document.getElementById(restore)?.focus({preventScroll:true});
        entry!.dataset.pricingSeed=slug;
      }
    } catch { /* Leave the stale offer gated for URL reconciliation by React. */ }
  }
  const choice=()=>{ void select(entry.dataset.pricingChoice!); };
  entry.addEventListener('pricing:choice',choice);
  if (entry.inert) {
    const slug=requestedPricingSlug(index,new URLSearchParams(location.search));
    await select(slug);
    const seed=entry.dataset.pricingSeed ?? first;
    entry.dataset.pricingSeed=seed;
    for (const link of island.querySelectorAll('a[href^="/"]')) link.setAttribute('href',projectLinkFromLocation(link.getAttribute('href')!));
    entry.dataset.pricingLocked='true';
    island.querySelector<HTMLButtonElement>('.pricing-compare-toggle')!.disabled=true;
    if (seed===slug) exposePricing(entry);
  } else if (entry.dataset.pricingChoice) choice();
  const hydrate=await loading;
  active=false; entry.removeEventListener('pricing:choice',choice);
  await hydrate();
};
export default pricingNative;
