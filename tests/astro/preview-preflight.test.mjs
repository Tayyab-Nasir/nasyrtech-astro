import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { root, sha, fileTree, hashFile, wranglerConfig } from '../../scripts/astro/package-utils.mjs';

// A harmless synthetic package whose manifest genuinely matches its bytes. No
// credentials, existing dist, Wrangler, sibling config or private files needed.
for (const marker of ['client/.env.harmless-test', 'server/.dev.vars.harmless-test']) {
  test(`standalone preview rejects ${marker} before network or Wrangler`, async () => {
    const owned = join(root,'.astro-evidence');await mkdir(owned,{recursive:true});
    const dir=await mkdtemp(join(owned,'preflight-'));
    try {
      const server=join(dir,'dist/server'),client=join(dir,'dist/client');
      await mkdir(join(server,'drizzle'),{recursive:true});await mkdir(client,{recursive:true});
      await cp(join(root,'scripts/astro'),join(dir,'scripts/astro'),{recursive:true});
      await cp(join(root,'scripts/verify-release-secrets.mjs'),join(dir,'scripts/verify-release-secrets.mjs'));
      await writeFile(join(client,'index.html'),'Local test document.');await writeFile(join(server,'index.js'),'export default {};');
      await writeFile(join(server,'wrangler.json'),JSON.stringify(wranglerConfig()));
      await writeFile(join(dir,'dist',marker),'HARMLESS LOCAL TEST MARKER: no credentials.');
      const artifact={clientTree:await fileTree(client),workerSha256:await hashFile(join(server,'index.js')),migrations:await fileTree(join(server,'drizzle')),wranglerSha256:await hashFile(join(server,'wrangler.json'))};
      await writeFile(join(server,'local-preview.json'),JSON.stringify({scope:'loopback-only-production-build',host:'127.0.0.1',port:4871,...artifact,buildId:sha(JSON.stringify(artifact))}));
      // Tripwires observe ordering, without ever trying to bind a protected port
      // or invoke a real process when the regression is present.
      const sentinel=join(dir,'tripwire.cjs');await writeFile(sentinel,`const fs=require('node:fs');const trap=()=>{fs.writeFileSync('attempted-io','tripwire');throw Error('PREMATURE_IO')}; require('node:net').Server.prototype.listen=trap;require('node:child_process').spawn=trap;require('node:module').syncBuiltinESMExports();`);
      const child=spawnSync(process.execPath,['--require',sentinel,join(dir,'scripts/astro/preview.mjs')],{cwd:dir,encoding:'utf8',timeout:15000});
      assert.notEqual(child.status,0);assert.match(child.stderr,/Build output contains local environment files/);assert.doesNotMatch(child.stderr,/PREMATURE_IO/);
      await assert.rejects(readFile(join(dir,'attempted-io')),{code:'ENOENT'});
    } finally {await rm(dir,{recursive:true,force:true});}
  });
}
