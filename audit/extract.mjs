import { readFile } from 'node:fs/promises';
import { parse } from 'parse5';

const routes = process.argv.slice(2);
if (!routes.length) throw new Error('Pass one or more built routes, such as /services/website-design/.');

function elements(node, tagName) {
  return [
    ...(node.tagName === tagName ? [node] : []),
    ...(node.childNodes ?? []).flatMap(child => elements(child, tagName)),
  ];
}

function visibleText(node) {
  if (['script', 'style', 'template'].includes(node.tagName)) return '';
  if (node.attrs?.some(({ name, value }) => name === 'hidden' || (name === 'aria-hidden' && value === 'true'))) return '';
  return node.value ?? (node.childNodes ?? []).map(visibleText).join(' ');
}

for (const route of routes) {
  if (!/^\/(?:[a-z0-9-]+\/)*$/.test(route)) throw new Error(`Invalid route: ${route}`);
  const document = parse(await readFile(`dist/client${route}index.html`, 'utf8'));
  const main = elements(document, 'main')[0];
  if (!main) throw new Error(`Missing main content: ${route}`);
  const schema = elements(document, 'script')
    .filter(node => node.attrs.some(attr => attr.name === 'type' && attr.value === 'application/ld+json'))
    .map(node => JSON.parse(node.childNodes.map(child => child.value).join('')));
  console.log(JSON.stringify({ route, text: visibleText(main).replace(/\s+/g, ' ').trim(), schema }));
}
