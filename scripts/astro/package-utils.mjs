import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const client = resolve(root, 'dist/client'), server = resolve(root, 'dist/server');
export const sha = value => createHash('sha256').update(value).digest('hex');
export const hashFile = async path => sha(await readFile(path));
export const reviewBindings = Object.freeze({
  ASSISTANT_LEAD_CAPTURE_ENABLED:'true', ASSISTANT_CALENDAR_ENABLED:'false',
  ASSISTANT_GMAIL_ENABLED:'false', ASSISTANT_ZOHO_ENABLED:'false', ASSISTANT_ZOHO_RELAY_ENABLED:'false',
});
export async function fileTree(dir) {
  async function walk(sub) {
    const list = [];
    for (const item of await readdir(join(dir, sub), {withFileTypes:true})) {
      const name = sub ? `${sub}/${item.name}` : item.name;
      if (item.isDirectory()) list.push(...await walk(name));
      else if (item.isFile()) list.push(name);
      else throw new Error(`Unexpected non-file in build: ${name}`);
    }
    return list;
  }
  const files = (await walk('')).sort(), hash = createHash('sha256');
  for (const file of files) hash.update(file + '\0' + await hashFile(join(dir,file)) + '\n');
  return { count:files.length, sha256:hash.digest('hex') };
}
export function wranglerConfig() {
  return {name:'nasyrtech-astro-local-review', main:'index.js', compatibility_date:'2026-05-15',
    compatibility_flags:['nodejs_compat'], workers_dev:false, preview_urls:false,
    assets:{directory:'../client',binding:'ASSETS',not_found_handling:'404-page',run_worker_first:[
      '/api/project-films/*','/videos/gap-campaign.mp4','/videos/onenote-explainer.mp4',
      '/api/assistant/*','/api/site-count','/privacy','/privacy/','/assistant-inbox','/assistant-inbox/*',
      '/services/explainer-videos-toronto','/services/explainer-videos-toronto/','/first-workflow','/first-workflow/*','/game-brief','/game-brief/',
    ]},
    // An inert, local-only ID; never a production project or database binding.
    d1_databases:[{binding:'DB',database_name:'astro-review-disposable',database_id:'11111111-1111-4111-8111-111111111111',remote:false,migrations_dir:'drizzle'}],
    vars:reviewBindings, dev:{ip:'127.0.0.1',port:4871,local_protocol:'http'},
  };
}
