import { readFile, readdir } from 'node:fs/promises';

const origin = 'https://www.nasyrtech.com';
const endpoint = 'https://api.indexnow.org/indexnow';
const args = process.argv.slice(2);
const all = args.includes('--all');
const dryRun = args.includes('--dry-run');
const paths = [...new Set(args.filter(arg => !['--all', '--dry-run'].includes(arg)))];
if ((all && paths.length) || (!all && !paths.length)) {
  throw new Error('Use --all for an entire site release, or list changed canonical paths. Add --dry-run to verify without sending.');
}

async function readLive(url, type) {
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(40_000) });
  if (response.status !== 200 || !response.headers.get('content-type')?.includes(type)) {
    throw new Error('Unexpected public response at ' + url + ' (' + response.status + ').');
  }
  return response.text();
}

const sitemap = await readLive(origin + '/sitemap.xml', 'xml');
const canonicals = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
const catalog = new Set(canonicals);
if (!catalog.size || catalog.size !== canonicals.length) throw new Error('The live sitemap must contain unique URLs.');
for (const entry of catalog) {
  const url = new URL(entry);
  if (url.origin !== origin || url.search || url.hash || url.username || url.password ||
      !url.pathname.endsWith('/') || /^\/(?:api|assistant-inbox)(?:\/|$)/.test(url.pathname)) {
    throw new Error('Unexpected entry in the public sitemap.');
  }
}
const targets = all ? canonicals : paths.map(path => {
  if (!path.startsWith('/') || !catalog.has(origin + path)) throw new Error('Use an exact public sitemap path: ' + path);
  return origin + path;
});

// Fetch the HTML that an engine will receive, including its canonical and crawl instructions.
for (let start = 0; start < targets.length; start += 5) {
  await Promise.all(targets.slice(start, start + 5).map(async url => {
    const page = await readLive(url, 'text/html');
    if (!page.includes('rel="canonical" href="' + url + '"') || /<meta\b[^>]*name="(?:robots|bingbot|googlebot)"[^>]*content="[^"]*\bnoindex\b/i.test(page)) {
      throw new Error('Missing self-canonical or noindex at ' + url);
    }
  }));
}

const publicDir = new URL('../public/', import.meta.url);
const proofFiles = (await readdir(publicDir)).filter(name => /^[a-f0-9]{32}\.txt$/.test(name));
if (proofFiles.length !== 1) throw new Error('Expected one root IndexNow ownership file.');
const proof = proofFiles[0];
const key = (await readFile(new URL(proof, publicDir), 'utf8')).trim();
const keyLocation = origin + '/' + proof;
if (proof !== key + '.txt' || (await readLive(keyLocation, 'text/plain')).trim() !== key) {
  throw new Error('The public IndexNow ownership proof does not match this release.');
}
if (dryRun) {
  console.log('Verified ' + targets.length + ' live canonical pages and the public ownership file.');
} else {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(origin).hostname, key, keyLocation, urlList: targets }),
    signal: AbortSignal.timeout(60_000),
  });
  const retryAfter = response.headers.get('retry-after');
  if (![200, 202].includes(response.status)) {
    throw new Error('IndexNow returned HTTP ' + response.status + (retryAfter ? '. Retry-After: ' + retryAfter : '') + '.');
  }
  console.log(JSON.stringify({ checkedAt: new Date().toISOString(), endpoint, urlCount: targets.length, status: response.status }));
}
