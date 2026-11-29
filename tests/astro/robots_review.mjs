// Use the same robots parser as Lighthouse. Longer matching path rules take precedence.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';

const requireLab=createRequire(resolve(process.env.LIGHTHOUSE_DIR || 'node_modules/lighthouse','package.json'));
const parse=requireLab('robots-parser');
const {origin,text,agents,paths}=JSON.parse(readFileSync(0,'utf8'));
const rules=parse(new URL('/robots.txt',origin).href,text);
const result=Object.fromEntries(agents.map(agent=>[agent,{
  allowed:paths.filter(path=>rules.isAllowed(new URL(path,origin).href,agent)===true),
  inboxExcluded:rules.isAllowed(new URL('/assistant-inbox/',origin).href,agent)===false,
  apiExcluded:rules.isAllowed(new URL('/api/assistant/config',origin).href,agent)===false
}]));
console.log(JSON.stringify({sitemaps:rules.getSitemaps(),agents:result}));
