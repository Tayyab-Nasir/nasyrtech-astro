import { deflateRawSync } from 'node:zlib';
import { buildSync } from 'esbuild';
import { createHash } from 'node:crypto';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { markets } from '../market-index';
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

// Intern repeated SSR subtrees before DEFLATE: each cold choice is the actual
// published panel (including its icons, animated letters, details and anchors).
// Never maintain a parallel price list or inject untrusted location text as HTML.
let boot: string;
export function nativePricingBoot(root = process.cwd()) {
  if (boot) return boot;
  const atoms: (string | number[])[] = [], keys = new Map<string, number>();
  function intern(value: string | number[]) {
    const key = typeof value === 'string' ? ':' + value : value.join(',');
    let id = keys.get(key);
    if (id === undefined) { id = atoms.length; atoms.push(value); keys.set(key,id); }
    return id;
  }
  const roots = offerings.map(({slug}) => {
    const html = JSON.parse(nativePricingView(slug).json).html as string;
    const start = html.indexOf('<div id="pricing-service-panel"'), end = html.lastIndexOf('</section>');
    if (start < 0 || end < start) throw Error('Missing pricing panel: '+slug);
    const stack: number[][] = [[]];
    for (const token of html.slice(start,end).match(/<[^>]+>|[^<]+/g)!) {
      if (/^<[a-z]/i.test(token) && !token.endsWith('/>')) stack.push([]);
      stack[stack.length-1].push(intern(token));
      if (token.startsWith('</')) { const node = intern(stack.pop()!); stack[stack.length-1].push(node); }
    }
    if (stack.length !== 1 || stack[0].length !== 1) throw Error('Unbalanced pricing panel: '+slug);
    return stack[0][0];
  });
  const packed = deflateRawSync(JSON.stringify([atoms,roots]),{level:9}).toString('base64');
  const script = buildSync({absWorkingDir:root,entryPoints:['src/astro/pricing-first.ts'],bundle:true,platform:'browser',format:'iife',minify:true,write:false,legalComments:'none',define:{PRICING_TABLE:JSON.stringify(packed),PRICING_MARKETS:JSON.stringify(markets.map(m=>m.slug))}});
  return boot = script.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
}
