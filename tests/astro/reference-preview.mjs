// Run a built Sites release against isolated local bindings for matched comparisons.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { unstable_getMiniflareWorkerOptions } from 'wrangler';
import { reviewBindings, wranglerConfig } from '../../scripts/astro/package-utils.mjs';

const [distPath, portArg = '4873'] = process.argv.slice(2);
assert(distPath, 'Pass the extracted dist directory of the reference release');
const port = Number(portArg);
assert(Number.isInteger(port) && port > 1024 && port < 65536);
const server = resolve(distPath, 'server');
const config = JSON.parse(await readFile(join(server, 'wrangler.json'), 'utf8'));
const identity = JSON.parse(await readFile(resolve(distPath, '.openai/hosting.json'), 'utf8'));
assert.equal(identity.project_id, 'appgprj_6ab9ffb129bc81918ade9ca3f962cf9d');
assert.equal(identity.d1, 'DB');
assert.equal(config.main, 'index.js');
assert.deepEqual(config.assets, wranglerConfig().assets);
assert.equal(config.d1_databases[0].binding, 'DB');
if (Object.keys(config.vars ?? {}).length) assert.deepEqual(config.vars, reviewBindings);
const files = ['index.js'];
for (const dir of await readdir(server, {withFileTypes:true})) {
  if (dir.isDirectory() && dir.name === 'assets') {
    for (const name of await readdir(join(server, dir.name))) {
      if (name.endsWith('.js')) files.push(join(dir.name, name));
    }
  }
}
const modules = await Promise.all(files.map(async name => ({
  type:'ESModule', path:join(server, name), contents:await readFile(join(server, name), 'utf8'),
})));
const state = await mkdtemp(join(tmpdir(), 'nasyrtech-reference-'));
const {workerOptions, externalWorkers} = unstable_getMiniflareWorkerOptions(join(server, 'wrangler.json'), undefined,
  {overrides:{assets:{directory:resolve(distPath, 'client')}, enableContainers:false}});
assert.deepEqual(externalWorkers, []);
const {modulesRules, ...runtime} = workerOptions;
const mf = new Miniflare(convertV4MiniflareOptions({
  ...runtime, modules, modulesRoot:server, host:'127.0.0.1', port, name:config.name,
  compatibilityDate:config.compatibility_date, compatibilityFlags:config.compatibility_flags,
  d1Databases:{DB:'reference-local'}, bindings:reviewBindings, cf:false, logRequests:false,
  resourcePersistencePath:state, outboundService:async () => new Response(null, {status:503}),
}));
try {
  const url = await mf.ready;
  const db = await mf.getD1Database('DB', config.name);
  const migrations = resolve(distPath, '.openai/drizzle');
  for (const name of (await readdir(migrations)).filter(n => n.endsWith('.sql')).sort()) {
    const sql = await readFile(join(migrations, name), 'utf8');
    for (const statement of sql.split('--> statement-breakpoint').map(s => s.trim()).filter(Boolean)) {
      await db.prepare(statement).run();
    }
  }
  console.log(`Ready at ${url.origin} with local D1 and disabled external transports.`);
} catch (error) {
  await mf.dispose();
  throw error;
}
for (const signal of ['SIGINT','SIGTERM']) process.once(signal, () => mf.dispose().then(() => process.exit(0)));
