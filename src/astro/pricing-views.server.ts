import { buildSync } from 'esbuild';
import { createHash } from 'node:crypto';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { markets } from '../market-index';
import { offerings, offeringPath, offeringContact } from '../service-offerings';
import { pricingIntroduction, pricingTitle } from '../pricing-groups';
import { plansFor, money, billingLabel } from '../pricing-data';
import { standardPackageFeatures } from '../package-guarantees';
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

// One complete canonical section; only each family's service row and icon vary.
// Other offer fields come from the production catalog, including ALL comparison rows.
let boot: string;
export function nativePricingBoot(root = process.cwd()) {
  if (boot) return boot;
  const frames: [string,string][] = [], rows: Record<string,unknown> = {};
  const section = (slug: string) => JSON.parse(nativePricingView(slug).json).html as string;
  for (const offer of offerings) {
    if (!frames[offer.parent]) {
      const html = section(offer.slug);
      const start = html.indexOf('<div id="pricing-service-panel"');
      const end = html.indexOf('<div role="tabpanel" id="pricing-plan-panel"',start);
      const icon = html.match(/<div class="pricing-selected-service"><div>(<svg[\s\S]*?<\/svg>)/)?.[1];
      if (start<0 || end<start || !icon) throw Error('Missing pricing frame: '+offer.slug);
      frames[offer.parent] = [html.slice(start,end)+'</div>',icon];
    }
    const plans = plansFor(offer);
    // The parser script already carries shared inclusions once for all 255 plans.
    rows[offer.slug] = [offer.parent,pricingTitle(offer),pricingIntroduction(offer),offeringPath(offer),plans[0].note,plans.map(p=>[p.summary,money(p.price),billingLabel(p.billing),p.delivery,p.revisions,offeringContact(offer,p.name),p.features.filter(feature => !standardPackageFeatures.includes(feature))])];
  }
  const script = buildSync({absWorkingDir:root,entryPoints:['src/astro/pricing-first.ts'],bundle:true,platform:'browser',format:'iife',minify:true,charset:'utf8',write:false,legalComments:'none',define:{PRICING_SHELL:JSON.stringify(section(offerings[0].slug)),PRICING_FRAMES:JSON.stringify(frames),PRICING_ROWS:JSON.stringify(rows),PRICING_MARKETS:JSON.stringify(markets.map(m=>m.slug))}});
  return boot = script.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
}
