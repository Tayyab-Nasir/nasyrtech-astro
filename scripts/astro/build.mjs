import { execFileSync } from 'node:child_process';
import { mkdir, rm, cp, readdir, writeFile, readFile, stat } from 'node:fs/promises';
import { projectFilmBytes } from '../../shared/project-films.ts';
import { join, resolve } from 'node:path';
import { build as bundle } from 'esbuild';
import { root, client, server, sha, hashFile, fileTree, reviewBindings, wranglerConfig } from './package-utils.mjs';
import { verifyReleaseSecrets } from '../verify-release-secrets.mjs';

process.chdir(root);
// Invalidate any older receipt before Astro starts rewriting package bytes.
await rm(join(server,'local-preview.json'),{force:true});
process.env.ASTRO_TELEMETRY_DISABLED = '1';
const { build } = await import('astro');
await build({ root }); // The actual Astro static renderer, not a replacement Vite entry.
for (const [path, expected] of Object.entries(projectFilmBytes)) {
  if ((await stat(join(client,path))).size !== expected) throw new Error('Published film size differs: '+path);
}
// The football demo is a standalone Astro site with its own base path. Build it
// from the same locked Astro/Three dependencies and include it in this package.
const matchdayRoot=resolve(root,'labs/matchday-pass');
await build({root:matchdayRoot});
await mkdir(join(client,'labs'),{recursive:true});
await cp(join(matchdayRoot,'dist'),join(client,'labs/matchday-pass'),{recursive:true});
await rm(server, {recursive:true,force:true});
await mkdir(join(server,'drizzle'), {recursive:true});
const source = 'worker/index.ts';
const bundled = await bundle({entryPoints:[source], outfile:join(server,'index.js'),bundle:true,format:'esm',
  platform:'neutral',target:'es2022',conditions:['workerd','worker','browser'],external:['node:*','cloudflare:*'],
  metafile:true,legalComments:'inline',minify:false,logLevel:'warning',
});
const entry = Object.values(bundled.metafile.outputs).find(x => x.entryPoint);
if (entry?.entryPoint !== source || entry.imports.some(x => !/^(node|cloudflare):/.test(x.path))) throw new Error('Worker package has an unexpected entry or external dependency');
for (const name of (await readdir('drizzle')).filter(n => n.endsWith('.sql')).sort()) await cp(join('drizzle',name),join(server,'drizzle',name));
const write = (name, data) => writeFile(join(server,name), JSON.stringify(data,null,2)+'\n');
await write('wrangler.json',wranglerConfig());
const artifact = {clientTree:await fileTree(client), workerSha256:await hashFile(join(server,'index.js')),
  migrations:await fileTree(join(server,'drizzle')), wranglerSha256:await hashFile(join(server,'wrangler.json'))};
let revision=null, dirty=null;
try { revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
  dirty=Boolean(execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim()); } catch { /* archives build without Git */ }
const lock=JSON.parse(await readFile(resolve(root,'package-lock.json'),'utf8'));
const versions=Object.fromEntries(['astro','@astrojs/react','react','react-dom','vite','esbuild','wrangler','miniflare'].map(n=>[n,lock.packages['node_modules/'+n].version]));
const receipt={scope:'loopback-only-production-build',host:'127.0.0.1',port:4871,assets:'../client',
  source,sourceSha256:await hashFile(resolve(root,source)),...artifact, buildId:sha(JSON.stringify(artifact)),
  sourceRevision:revision,sourceDirtyAtBuild:dirty,node:process.version,versions,bindings:reviewBindings};
// Sites remote builds read their manifest and migrations from the finished dist directory.
const hostingOutput = join(root, 'dist', '.openai');
await mkdir(hostingOutput, {recursive:true});
await cp(join(root, '.openai', 'hosting.json'), join(hostingOutput, 'hosting.json'));
await rm(join(hostingOutput, 'drizzle'), {recursive:true,force:true});
await cp(join(root, 'drizzle'), join(hostingOutput, 'drizzle'), {recursive:true});
verifyReleaseSecrets(join(root,'dist'));
await write('local-preview.json',receipt);
console.log('Release preflight passed before the package was marked ready.');
console.log(`Astro production build ${receipt.buildId}; ${artifact.clientTree.count} client files; unchanged ${source} → dist/server/index.js; ${artifact.migrations.count} SQL migrations.`);
