import { launchCampaign } from '../../shared/workflow-campaign';
import { launchFromLocation, redesignFromLocation, marketChange, marketFromQuery, projectLinkFor, projectRoute } from './project-navigation';

// Work on native hrefs, not click routing. Keyboard, copy link, open-in-new-tab,
// history and fragments keep their normal browser semantics. The pricing island
// owns its changing links; an explicit destination market always wins.
export function enhanceContextualLinks() {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')).flatMap(anchor => {
    const href = anchor.getAttribute('href')!;
    return !anchor.closest('astro-island') && projectRoute.test(href) && !new URL(href, location.origin).searchParams.has('market') ? [{ anchor, href }] : [];
  });
  function sync() {
    const market = projectRoute.test(location.pathname) ? marketFromQuery() : undefined;
    const launch = launchFromLocation();
    const campaign = launch ? { name: launchCampaign.name, source: launch } as const : redesignFromLocation();
    for (const { anchor, href } of links) anchor.setAttribute('href', projectLinkFor(href, market, location.pathname, campaign));
  }
  sync();
  for (const event of [marketChange, 'popstate', 'pageshow']) window.addEventListener(event, sync);
}
