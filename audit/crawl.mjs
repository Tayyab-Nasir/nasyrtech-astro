import { parse } from "parse5";
function walk(node, predicate, found = []) {
  if (predicate(node)) found.push(node);
  for (const child of node.childNodes ?? []) walk(child, predicate, found);
  return found;
}
const attr = (node, name) => node.attrs?.find(a => a.name === name)?.value;

const origin = "https://www.nasyrtech.com";
const maxPages = 200;
const timeout = 15000;
async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeout), redirect: "manual" });
  return { response, body: await response.text() };
}
const sitemap = await get(origin + "/sitemap.xml");
if (!sitemap.response.ok) throw new Error(`Sitemap returned ${sitemap.response.status}`);
const locations = [...sitemap.body.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map(m => m[1].trim());
const urls = [...new Set(locations)].filter(s => {
  try { return new URL(s).origin === origin; } catch { return false; }
}).slice(0, maxPages);
const results = [];
for (const url of urls) {
  try {
    const { response, body } = await get(url);
    const html = parse(body);
    const canonical = attr(walk(html, n => n.tagName === "link" && attr(n, "rel") === "canonical")[0] || {}, "href") || null;
    const schemas = walk(html, n => n.tagName === "script" && attr(n, "type") === "application/ld+json");
    let schemaErrors = 0;
    for (const schema of schemas) {
      try { JSON.parse(schema.childNodes?.map(n => n.value || "").join("") || ""); } catch { schemaErrors++; }
    }
    const links = [...new Set(walk(html, n => n.tagName === "a" && attr(n, "href")).map(a => attr(a, "href")).filter(Boolean).map(h => {
      try { return new URL(h, url); } catch { return null; }
    }).filter(u => u && u.origin === origin && /^https?:$/.test(u.protocol)).map(u => u.pathname))];
    results.push({ url, status: response.status, finalUrl: response.url, canonical, canonicalMatches: canonical === url, schemaCount: schemas.length, schemaErrors, internalPaths: links });
  } catch (error) { results.push({ url, error: String(error) }); }
}
const checkedPages = new Map(results.map(result => [new URL(result.url).pathname, result]));
const internalPaths = [...new Set(results.flatMap(result => result.internalPaths ?? []))].sort();
const linkResults = [];
for (let first = 0; first < internalPaths.length; first += 8) {
  const batch = await Promise.all(internalPaths.slice(first, first + 8).map(async path => {
    const page = checkedPages.get(path);
    if (page) return { path, status: page.status, error: page.error, method: "GET" };
    if (/^\/(api|assistant-inbox)(\/|$)/.test(path)) return { path, skipped: "Private route" };
    try {
      const options = { redirect: "manual", signal: AbortSignal.timeout(timeout) };
      let method = "HEAD";
      let response = await fetch(origin + path, { ...options, method });
      if (response.status === 405 || response.status === 501) {
        method = "GET";
        response = await fetch(origin + path, options);
        await response.body?.cancel();
      }
      return { path, status: response.status, location: response.headers.get("location") ?? undefined, method };
    } catch (error) {
      return { path, error: String(error) };
    }
  }));
  linkResults.push(...batch);
}
console.log(JSON.stringify({
  checkedAt: new Date().toISOString(),
  sitemap: sitemap.response.url,
  sitemapStatus: sitemap.response.status,
  discovered: locations.length,
  limit: maxPages,
  checked: results.length,
  results,
  linkScope: "Distinct same-origin anchor paths from sampled sitemap pages, with queries and fragments removed.",
  linkResults,
}, null, 2));
