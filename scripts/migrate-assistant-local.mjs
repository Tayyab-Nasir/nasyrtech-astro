import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
// Use the same persistence directory as the Vite Cloudflare preview. Wrangler
// otherwise resolves its default relative to dist/server/wrangler.json.
const result=spawnSync(process.execPath,[resolve('node_modules/wrangler/bin/wrangler.js'),'d1','migrations','apply','DB','--local','--config','dist/server/wrangler.json','--persist-to',resolve('.wrangler/state')],{stdio:'inherit'});
process.exit(result.status??1);
