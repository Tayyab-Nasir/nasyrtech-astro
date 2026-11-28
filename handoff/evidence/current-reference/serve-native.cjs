'use strict';
// Native local Cloudflare Assets + actual built Worker: no reverse proxy, Vite dev server, or upstream origin.
const assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path');
const {createRequire}=require('node:module');
const [ROOT,dist,stateDir,evidence,id]=process.argv.slice(2);
const load=createRequire(path.join(ROOT,'package.json'));
const {unstable_getMiniflareWorkerOptions}=load('wrangler');
// Use Wrangler's own pinned simulator and workerd, as `wrangler dev --local` would.
const wrLoad=createRequire(load.resolve('wrangler/package.json'));
const {Miniflare,convertV4MiniflareOptions}=wrLoad('miniflare');
const cf=path.join(dist,'server','wrangler.json'),cfg=JSON.parse(fs.readFileSync(cf,'utf8'));
const assetDir=path.resolve(path.dirname(cf),cfg.assets.directory),work=path.resolve(path.dirname(cf),cfg.main);
const MIG=path.join(dist,'.openai','drizzle');
assert.equal(assetDir,path.join(dist,'client'));assert.equal(work,path.join(dist,'server','index.js'));
assert.deepEqual(Object.keys(cfg.vars||{}),[]);assert.equal(cfg.d1_databases[0].database_id,'00000000-0000-4000-8000-000000000000');assert.equal(cfg.d1_databases[0].binding,'DB');
assert.equal(process.env.CLOUDFLARE_CF_FETCH_ENABLED,'false');assert.equal(process.env.WRANGLER_SEND_METRICS,'false');
const {workerOptions:w,externalWorkers,define}=unstable_getMiniflareWorkerOptions(cf,undefined,{overrides:{assets:{directory:assetDir},enableContainers:false}});
assert.deepEqual(externalWorkers,[]);assert.deepEqual(Object.keys(define||{}),[]);assert.deepEqual(Object.keys(w.bindings||{}),[]);
assert.deepEqual(Object.keys(w.d1Databases||{}),['DB']);assert.ok(!w.remoteProxyConnectionString);
assert.equal(w.assets.directory,assetDir);assert.equal(w.assets.binding,'ASSETS');assert.deepEqual(w.assets.run_worker_first,cfg.assets.run_worker_first);
// The v5 native converter accepts an explicit release module manifest, not
// Wrangler's v4 module-discovery globs. Load every emitted JS module, not source.
const {modulesRules:discoveryOnly,...native}=w;
const modDir=path.dirname(work), extra=fs.readdirSync(path.join(modDir,'assets')).filter(n=>n.endsWith('.js')).sort();
const modules=[work,...extra.map(n=>path.join(modDir,'assets',n))].map(f=>({type:'ESModule',path:f,contents:fs.readFileSync(f,'utf8')}));
assert.ok(cfg.no_bundle && discoveryOnly && modules.length>0);
const ops=convertV4MiniflareOptions({...native,name:cfg.name,modules,modulesRoot:modDir,host:'127.0.0.1',port:4873,cf:false,logRequests:false,resourcePersistencePath:stateDir,isolatedResourcePersistencePath:path.join(stateDir,'isolated'),resourceTmpPath:path.join(path.dirname(stateDir),'resource-tmp'),outboundService:async()=>new Response('External service disabled',{status:503})});
assert.equal(ops.host,'127.0.0.1');assert.equal(ops.port,4873);assert.equal(ops.cf,false);assert.equal(ops.resourcePersistencePath,stateDir);assert.equal(ops.workers.length,1);assert.equal(ops.workers[0].dev.outboundService.type,'fetcher');
const boundNames=Object.keys(ops.workers[0].config.env||{}).sort();assert.ok(boundNames.includes('DB') && boundNames.every(x=>['ASSETS','DB'].includes(x)));
const mf=new Miniflare(ops);
async function main(){
  const url=await mf.ready;assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'4873');
  const db=await mf.getD1Database('DB',cfg.name);
  await db.prepare("CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)").run();
  const files=fs.readdirSync(MIG).filter(n=>/^\d{4}_[a-z_]+\.sql$/.test(n)).sort();assert.equal(files.length,11);
  const previous=(await db.prepare('SELECT name FROM d1_migrations ORDER BY id').all()).results.map(x=>x.name);assert.deepEqual(previous,files.slice(0,previous.length));
  for(const file of files.slice(previous.length)){
    const statements=fs.readFileSync(path.join(MIG,file),'utf8').split('--> statement-breakpoint').map(x=>x.trim()).filter(Boolean);assert.ok(statements.length);
    assert.ok(statements.every(x=>/^(?:CREATE|ALTER)\s/i.test(x) && x.match(/;/g)?.length===1));
    await db.batch([...statements.map(s=>db.prepare(s)),db.prepare('INSERT INTO d1_migrations (name) VALUES (?)').bind(file)]);
  }
  const applied=(await db.prepare('SELECT name FROM d1_migrations ORDER BY id').all()).results.map(r=>r.name);assert.deepEqual(applied,files);
  const empty={};for(const t of ['assistant_leads','assistant_sessions','assistant_bookings','assistant_notifications','site_daily_counts'])empty[t]=(await db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first()).n;
  // A restart never deletes rows. Report aggregate counts only; no row data or credentials.
  const receipt={at_utc:new Date().toISOString(),launcher_node_pid:process.pid,package_sha256:id,url:url.origin,server_engine:'pinned Wrangler config conversion -> native Miniflare/workerd Worker + Assets; direct visitor port',server_file:work,assets_directory:assetDir,compatibility_date:cfg.compatibility_date,compatibility_flags:cfg.compatibility_flags,worker_first_paths:cfg.assets.run_worker_first,not_found_handling:cfg.assets.not_found_handling,resource_persistence:ops.resourcePersistencePath,binding_names:['ASSETS','DB'],provider_var_count:0,worker_outbound:'denied without forwarding',node_network:'loopback-only',control_plane:false,remote_binding_count:externalWorkers.length,sqlite_migrations:applied,table_counts_at_ready:empty};
  fs.writeFileSync(path.join(evidence,'runtime.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log('READY',url.origin,'package',id,'migrations',applied.length,'outbound blocked');
}
for(const s of ['SIGTERM','SIGINT'])process.once(s,()=>mf.dispose().finally(()=>process.exit(0)));
main().catch(async e=>{console.error(e.message);await mf.dispose().catch(()=>{});process.exitCode=1;});
