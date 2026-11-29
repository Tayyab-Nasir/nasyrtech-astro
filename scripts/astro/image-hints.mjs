import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'parse5';

const escape = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
// Astro's React renderer strips image hints from individual leaf renderings.
// Derive the document's hints from its actual native and island images once.
function hints(node, result) {
  if (node.tagName === 'template' || node.tagName === 'noscript') return;
  if (node.tagName === 'img') {
    const a=Object.fromEntries(node.attrs.map(({name,value})=>[name,value]));
    if (a.loading !== 'lazy' && a.fetchpriority !== 'low' && a.src?.startsWith('/')) {
      const attributes=a.srcset ? {imagesrcset:a.srcset,imagesizes:a.sizes} : {href:a.src};
      if(a.fetchpriority) attributes.fetchpriority=a.fetchpriority;
      const fields=Object.entries(attributes).filter(([,v])=>v).map(([k,v])=>k+'="'+escape(v)+'"').join(' ');
      result.add('<link rel="preload" as="image" '+fields+'>');
    }
  }
  for(const child of node.childNodes??[]) hints(child,result);
}
export async function addImageHints(dir) {
  for(const file of await readdir(dir,{recursive:true})) {
    if(!file.endsWith('.html')) continue;
    const name=join(dir,file), html=await readFile(name,'utf8'), images=new Set();
    hints(parse(html),images);
    if(!images.size) continue;
    let document=html;
    const links=[...images];
    if(/data-page-kind="(?:market|service-areas)"/.test(html)) {
      const first=links.findIndex(link=>link.includes('fetchpriority="high"'));
      if(first!==-1) document=document.replace(/<meta name="viewport"[^>]*>/,match=>match+links.splice(first,1)[0]);
    }
    document=document.replace('<div id="root">',match=>match+links.join(''));
    await writeFile(name,document);
  }
}
