import { cp, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Git normalizes text on commit/checkout. Publish the original download wire
// format from the current source content, independent of core.autocrlf. Never
// normalize binary assets or edit public/. New/unlisted files pass through.
const unix = new Set([
  'downloads/game-ui-ux-screen-brief.txt','downloads/toronto-reconciliation-production-brief.txt',
  'downloads/website-redesign-brief.txt','downloads/website-redesign-url-map.csv',
  'videos/game-ui-ux-footbridge.vtt','videos/toronto-reconciliation.vtt','licenses/caveat-ofl.txt','llms.txt',
]);
const dos = new Set([
  '_headers','archivo-license.txt','downloads/regional-launch-brief.txt','licenses/vengeance-ui.txt','robots.txt',
  'assistant-inbox/inbox.css','assistant-inbox/inbox.js','downloads/game-hud-state-matrix.csv',
  'downloads/workflow-pilot-scorecard.csv','favicon.svg','images/locations-atlas.svg','images/locations/world-land.svg',
]);
function wireText(name, original) {
  const lf=original.replaceAll('\r\n','\n');
  // This caption master has a CRLF WEBVTT preamble and LF cue records.
  if (name==='videos/first-workflow.vtt') return lf.replace(/^WEBVTT\n\n/,'WEBVTT\r\n\r\n');
  if (unix.has(name)) return lf;
  return lf.replaceAll('\n','\r\n');
}
export async function publishAssets(source, destination) {
  // Exclude only the template sitemap: three static Astro endpoints own XML.
  await cp(source,destination,{recursive:true,filter:file=>file!==join(source,'sitemap.xml')});
  async function apply(sub) {
    for (const item of await readdir(join(source,sub),{withFileTypes:true})) {
      const name=sub?`${sub}/${item.name}`:item.name;
      if (item.isDirectory()) { await apply(name); continue; }
      if (!(unix.has(name)||dos.has(name)||name==='videos/first-workflow.vtt'||/^images\/.*\.json$/.test(name))) continue;
      const text=await readFile(join(source,name),'utf8'), wire=wireText(name,text);
      if (wire!==text) await writeFile(join(destination,name),wire,'utf8');
    }
  }
  await apply('');
  // Same serving guard as the original asset package; no old-host CLI/plugin.
  await writeFile(join(destination,'.assetsignore'),'wrangler.json\n.dev.vars\n','utf8');
}
