"""Offline integrity/provenance for the same-lock read-only dependency provider; no npm or external requests."""
import base64,hashlib,json,shutil,sys,tarfile
from pathlib import Path
from build_reference import ROOT,DEP,E,space,H
CACHE=Path.home()/'AppData'/'Local'/'npm-cache'/'_cacache'/'content-v2';RECEIPT=E/'dependency-integrity.json'
# Critical compiler/runtime entrypoints and the exact Windows executable used by Wrangler's nested workerd.
EXACT={'node_modules/vite':['bin/vite.js','dist/node/index.js','dist/node/cli.js'],'node_modules/typescript':['bin/tsc','lib/_tsc.js'],'node_modules/rollup':['dist/rollup.js'],'node_modules/esbuild':['lib/main.js'],'node_modules/@esbuild/win32-x64':['esbuild.exe'],'node_modules/@rollup/rollup-win32-x64-msvc':['rollup.win32-x64-msvc.node'],'node_modules/react':['index.js','cjs/react.production.js'],'node_modules/react-dom':['client.js','cjs/react-dom-client.production.js'],'node_modules/wrangler':['wrangler-dist/cli.js','bin/wrangler.js'],'node_modules/wrangler/node_modules/miniflare':['dist/src/index.js'],'node_modules/wrangler/node_modules/workerd':['lib/main.js'],'node_modules/wrangler/node_modules/@cloudflare/workerd-windows-64':['bin/workerd.exe']}
def sha_file(p,alg='sha256'):
    with p.open('rb') as h:return hashlib.file_digest(h,alg).hexdigest()
def archive(s):
    alg,v=s.split('-',1);want=base64.b64decode(v).hex();return alg,want,CACHE/alg/want[:2]/want[2:4]/want[4:]
def quick():
    r=json.loads(RECEIPT.read_bytes());lock=ROOT/'package-lock.json'; assert H(lock.read_bytes())==r['working_lock_sha256'] and H((DEP/'node_modules/.package-lock.json').read_bytes())==r['installed_lock_sha256']
    assert H((DEP/'package-lock.json').read_bytes())==r['working_lock_sha256'];node=Path(shutil.which('node'));assert sha_file(node)==r['node_executable_sha256']
    for k,h in r['critical_files_sha256'].items():assert sha_file(ROOT/k)==h,('dependency content drift',k)
    print('Pinned compiler/runtime guard OK:',len(r['critical_files_sha256']),'package files + node binary',flush=True)
def record():
    space(); assert not RECEIPT.exists();lock=json.loads((ROOT/'package-lock.json').read_bytes())['packages']; hidden=DEP/'node_modules/.package-lock.json';installed=json.loads(hidden.read_bytes())['packages']; receipts={}; totals=0
    for k,o in installed.items():
        assert o['version']==lock[k]['version'] and o['integrity']==lock[k]['integrity']; assert json.loads((ROOT/k/'package.json').read_bytes())['version']==o['version']
        algo,want,p=archive(o['integrity']);assert p.is_file() and sha_file(p,algo)==want,k;totals+=p.stat().st_size
        if k not in EXACT:continue
        with tarfile.open(p,'r:gz') as f:
            # Never extract to disk or follow archive paths. Hash selected regular member streams only.
            items={n.name.split('/',1)[-1]:n for n in f.getmembers() if n.isfile()}
            for rel in EXACT[k]:
                assert rel in items,(k,rel); stream=f.extractfile(items[rel]);assert stream; h=hashlib.file_digest(stream,'sha256').hexdigest();assert sha_file(ROOT/k/rel)==h,(k,rel);receipts[k+'/'+rel]=h
    assert len(receipts)==sum(map(len,EXACT.values())); r={'method':'440 installed lock entries checked against source versions/integrity, their cached compressed npm archives rehashed against registry SRI offline; explicit installed critical compiler/runtime files compared to authenticated archive members. No install, download, or donor filesystem writes.','cached_archives_verified':len(installed),'sum_cached_compressed_bytes':totals,'working_lock_sha256':H((ROOT/'package-lock.json').read_bytes()),'installed_lock_sha256':H(hidden.read_bytes()),'critical_files_sha256':receipts,'node_executable_sha256':sha_file(Path(shutil.which('node'))),'runtime_versions':{s:installed['node_modules/wrangler/node_modules/'+s]['version'] for s in ['miniflare','workerd']},'runtime_from_wranger_nested_lock_not_root_miniflare':True}
    with RECEIPT.open('x',encoding='utf8',newline='\n') as h:json.dump(r,h,sort_keys=True,indent=2);h.write('\n')
    quick();print('Offline cache integrity verified:',len(installed),'archives,',totals,'compressed bytes',flush=True)
if __name__=='__main__':
    if sys.argv[1:]==['--record']:record()
    elif sys.argv[1:]==['--check']:quick()
    else:raise SystemExit('usage: --record|--check')
