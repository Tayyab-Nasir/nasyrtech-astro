import type { ClientDirective } from 'astro';
import type { PricingIndex } from './pricing-intent';

// Astro calls this when the SSR island has finished parsing, BEFORE React owns
// it. The selected native view and the component module can arrive independently.
const pricingNative: ClientDirective = async (load, options, island) => {
  const loading = load();
  const entry = island.closest<HTMLElement>('[data-pricing-entry]');
  if (!entry) return (await loading)();
  const {index,integrity}: {index:PricingIndex;integrity:Record<string,string>} = JSON.parse(options.value);
  const first = index[0].offers[0];
  const cache = new Map<string,Promise<void>>();
  // Verified responses seed later choices; never replace a focused/newer panel.
  function view(slug:string):Promise<void> {
    if (slug === first) return Promise.resolve();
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
      entry!.dispatchEvent(new CustomEvent('pricing:verified',{detail:{slug,panel:result.querySelector('#pricing-service-panel')!}}));
    })();
    cache.set(slug,request);
    request.catch(()=>cache.delete(slug)); // Retry on deliberate input, not a timer.
    return request;
  }
  const choice=()=>{const slug=entry.dataset.pricingChoice||entry.dataset.pricingSeed;if(slug) void view(slug).catch(()=>{});};
  entry.addEventListener('pricing:choice',choice);choice();
  const hydrate=await loading;
  entry.removeEventListener('pricing:choice',choice);
  await hydrate();
};
export default pricingNative;
