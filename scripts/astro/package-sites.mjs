import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, link, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { client, server, root, sha, hashFile, fileTree, wranglerConfig } from './package-utils.mjs';
import { verifyReleaseSecrets } from '../verify-release-secrets.mjs';

// Offline packaging only. Sites binds its existing DB and provider credentials at release.
const receipt = JSON.parse(await readFile(join(server,'local-preview.json'),'utf8'));
assert.equal(await hashFile(join(server,'index.js')), receipt.workerSha256);
assert.deepEqual(await fileTree(client), receipt.clientTree);
assert.deepEqual(await fileTree(join(server,'drizzle')), receipt.migrations);
assert.deepEqual(JSON.parse(await readFile(join(server,'wrangler.json'),'utf8')),wranglerConfig());
const identity = JSON.parse(await readFile(join(root,'.openai/hosting.json'),'utf8'));
assert.equal(identity.project_id, 'appgprj_6ab9ffb129bc81918ade9ca3f962cf9d');
assert.equal(identity.d1, 'DB');
const output = join(root,'.sites-runtime');
await mkdir(output,{recursive:true});
const temp = await mkdtemp(join(output,'astro-release-'));
const stage = join(temp,'dist');
async function linkFiles(source,destination) {
  await mkdir(destination,{recursive:true});
  for (const item of await readdir(source,{withFileTypes:true})) {
    const from=join(source,item.name), to=join(destination,item.name);
    if (item.isDirectory()) await linkFiles(from,to);
    else {
      assert(item.isFile(),'Unexpected link in release assets');
      await link(from,to);
    }
  }
}
try {
  await linkFiles(client,join(stage,'client'));
  await mkdir(join(stage,'server'));
  await link(join(server,'index.js'),join(stage,'server/index.js'));
  await mkdir(join(stage,'.openai'));
  await cp(join(root,'.openai/hosting.json'),join(stage,'.openai/hosting.json'));
  await cp(join(root,'drizzle'),join(stage,'.openai/drizzle'),{recursive:true});
  for (const name of (await readdir(join(server,'drizzle'))).filter(n=>n.endsWith('.sql'))) {
    assert.equal(await hashFile(join(stage,'.openai/drizzle',name)),await hashFile(join(server,'drizzle',name)));
  }
  const {main,compatibility_date,compatibility_flags,assets} = wranglerConfig();
  const config = {name:'nasyrtech',main,compatibility_date,compatibility_flags,assets,
    d1_databases:[{binding:'DB',database_name:'nasyrtech-assistant',
      database_id:'00000000-0000-4000-8000-000000000000',migrations_dir:'../../drizzle'}],
    no_bundle:true, upload_source_maps:true, observability:{enabled:true}, vars:{}};
  await writeFile(join(stage,'server/wrangler.json'),JSON.stringify(config,null,2)+'\n');
  verifyReleaseSecrets(stage);
  const archive=join(temp,'release.tar.gz');
  execFileSync('tar',['-czf',archive,'-C',stage,'.openai','client','server'],{stdio:'inherit'});
  const destination=join(output,`nasyrtech-astro-${receipt.buildId.slice(0,12)}.tar.gz`);
  await rename(archive,destination);
  console.log('Sites package',destination,'SHA-256',sha(await readFile(destination)));
} finally {
  await rm(temp,{recursive:true,force:true});
}
