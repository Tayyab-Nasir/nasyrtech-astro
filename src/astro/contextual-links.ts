import { launchCampaign } from '../../shared/workflow-campaign';
import { launchFromLocation, redesignFromLocation, marketChange, marketFromQuery, projectLinkFor, projectRoute } from './project-navigation';

// Work on native hrefs, not click routing. Keyboard, copy link, open-in-new-tab,
// history and fragments keep their normal browser semantics. The pricing island
// owns its changing links; an explicit destination market always wins.
function enhanceContextualLinks() {
  const originals = new WeakMap<HTMLAnchorElement,string>();
  function apply(anchor: HTMLAnchorElement) {
    const href = originals.get(anchor) ?? anchor.getAttribute('href');
    if (!href || !projectRoute.test(href) || anchor.closest('astro-island') || new URL(href,location.origin).searchParams.has('market')) return;
    originals.set(anchor,href);
    const market = marketFromQuery();
    const launch = launchFromLocation();
    const campaign = launch ? { name: launchCampaign.name, source: launch } as const : redesignFromLocation();
    anchor.setAttribute('href',projectLinkFor(href, market, location.pathname,campaign));
  }
  const sync = () => document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]').forEach(apply);
  // Even an activation while HTML is still parsing, or copying a link before
  // DOMContentLoaded, gets the correct native href. Never cancel navigation.
  for (const name of ['pointerdown','focusin','click','auxclick','contextmenu']) document.addEventListener(name,e=>{
    const a=e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="/"]') : null;
    if (a) apply(a);
  },true);
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',sync,{once:true}); else sync();
  for (const event of [marketChange, 'popstate', 'pageshow']) window.addEventListener(event, sync);
}
const query=new URLSearchParams(location.search);
if (query.has('market') || query.has('utm_campaign')) enhanceContextualLinks();
