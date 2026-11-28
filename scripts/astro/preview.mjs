import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, readFile, cp, writeFile, readdir, link, copyFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { join, relative as pathRelative } from 'node:path';
import { root, server, client, sha, hashFile, fileTree, wranglerConfig } from './package-utils.mjs';
import { verifyReleaseSecrets } from '../verify-release-secrets.mjs';

const args=process.argv.slice(2);
const reuseAt=args.indexOf('--reuse-data');
let previous;
if (reuseAt >= 0) {
  const [, id] = args.splice(reuseAt, 2);
  assert(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id ?? ''), 'Expected a local review UUID');
  previous = join(root, '.astro-local', id);
}
const port=args.length===0 ? 4871 : Number(args[1]);
if(args.length && !(args.length===2 && args[0]==='--port' && /^\d{5}$/.test(args[1]) && port>=49152 && port<=65535)) throw new Error('Local review accepts only an optional high loopback --port (49152–65535).');
// Reject even a perfectly rehashed package (including unmounted sidecars) if
// release inspection fails. Do not probe a port, apply SQL or start Wrangler.
verifyReleaseSecrets(join(root,'dist'));
const receipt=JSON.parse(await readFile(join(server,'local-preview.json'),'utf8'));
assert.deepEqual([receipt.scope,receipt.host,receipt.port],['loopback-only-production-build','127.0.0.1',4871]);

// Freeze an exact package for this review. A later rebuild cannot silently switch
// the pages underneath a benchmark, or change the Worker used with this database.
const run=join(root,'.astro-local',randomUUID()), buildDir=join(run,'package'), cwd=join(buildDir,'server');
let state=join(run,'d1');
if (previous) {
  const prior=JSON.parse(await readFile(join(previous,'review.json'),'utf8'));
  // Only a database initialized by this checkout's loopback launcher is eligible.
  const stateRoot=join(root,'.astro-local');
  const relative=pathRelative(stateRoot,prior.disposableD1).split(/[\\/]/);
  assert(relative.length===2 && /^[0-9a-f-]{36}$/.test(relative[0]) && relative[1]==='d1');
  assert.equal(prior.url,`http://127.0.0.1:${port}`, 'Stop the previous listener on this same port first');
  state=join(stateRoot,...relative);
}
const home=join(run,'home'), temp=join(run,'temp');
await Promise.all([mkdir(cwd,{recursive:true}),mkdir(state,{recursive:true}),mkdir(home,{recursive:true}),mkdir(temp,{recursive:true})]);
async function snapshotClient(source,destination,prior) {
  await mkdir(destination,{recursive:true});
  for(const item of await readdir(source,{withFileTypes:true})) {
    const from=join(source,item.name), to=join(destination,item.name);
    const old=prior && join(prior,item.name);
    if(item.isDirectory()) { await snapshotClient(from,to,old); continue; }
    assert(item.isFile(),'Unexpected non-file in asset tree');
    if(old) {
      try {
        if(await hashFile(from)===await hashFile(old)) { await link(old,to); continue; }
      } catch(error) {
        if(!['ENOENT','EXDEV','EPERM','ENOTSUP','EMLINK'].includes(error.code)) throw error;
      }
    }
    await copyFile(from,to);
  }
}
await snapshotClient(client,join(buildDir,'client'),previous && join(previous,'package','client'));
for(const name of ['index.js','wrangler.json','local-preview.json','drizzle']) await cp(join(server,name),join(cwd,name),{recursive:true});
const config=JSON.parse(await readFile(join(cwd,'wrangler.json'),'utf8'));
assert.deepEqual(config,wranglerConfig(),'Refusing an altered or non-local Worker configuration');
const artifact={clientTree:await fileTree(join(buildDir,'client')),workerSha256:await hashFile(join(cwd,'index.js')),
  migrations:await fileTree(join(cwd,'drizzle')),wranglerSha256:await hashFile(join(cwd,'wrangler.json'))};
assert.equal(sha(JSON.stringify(artifact)),receipt.buildId,'Packaged bytes changed since build');
verifyReleaseSecrets(buildDir); // The exact private copy Wrangler will mount.
const probe=createServer(); probe.listen(port,'127.0.0.1'); await once(probe,'listening'); await new Promise(resolve=>probe.close(resolve));
const keep=/^(Path|PATHEXT|SystemRoot|SystemDrive|WINDIR|COMSPEC|ProgramFiles(?:\(x86\))?|PROCESSOR_ARCHITECTURE|NUMBER_OF_PROCESSORS)$/i;
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>keep.test(key)));
Object.assign(env,{HOME:home,USERPROFILE:home,LOCALAPPDATA:home,APPDATA:home,XDG_CONFIG_HOME:home,XDG_CACHE_HOME:home,
  TMP:temp,TEMP:temp,TMPDIR:temp,CI:'true',NO_COLOR:'1',ASTRO_TELEMETRY_DISABLED:'1',NO_UPDATE_NOTIFIER:'1',
  WRANGLER_SEND_METRICS:'false',CLOUDFLARE_CF_FETCH_ENABLED:'false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV:'false',
  NODE_OPTIONS:`--require "${join(root,'scripts/astro/loopback-only.cjs').replaceAll('\\','/')}"`});
const bin=join(root,'node_modules/wrangler/bin/wrangler.js');
const scope=['--local','--config',join(cwd,'wrangler.json'),'--persist-to',state];
let child;
const stop=()=>child?.kill('SIGTERM');
process.once('SIGINT',stop);process.once('SIGTERM',stop);
async function runLocal(args) {
  child=spawn(process.execPath,[bin,...args],{cwd,env,stdio:['ignore','inherit','inherit'],windowsHide:true});
  const [code,signal]=await once(child,'exit'); child=undefined;
  if(code!==0) throw new Error(`Local Wrangler exited: ${signal || code}`);
}
await runLocal(['d1','migrations','apply','DB',...scope]);
const url=`http://127.0.0.1:${port}`;
console.log(`Serving immutable Astro build ${receipt.buildId} at ${url}\nSource revision: ${receipt.sourceRevision}; dirty at build: ${receipt.sourceDirtyAtBuild}\nDisposable review: ${run}\nNo HMR, tunnel, remote bindings, or provider credentials.`);
await writeFile(join(run,'review.json'),JSON.stringify({url,buildId:receipt.buildId,workerSha256:receipt.workerSha256,sourceRevision:receipt.sourceRevision,disposableD1:state},null,2)+'\n');
await runLocal(['dev',...scope,'--ip','127.0.0.1','--port',String(port),'--inspector-ip','127.0.0.1','--inspector-port','0','--no-live-reload','--no-bundle','--no-show-interactive-dev-session','--no-tunnel']);
