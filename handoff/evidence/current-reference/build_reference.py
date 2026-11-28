"""Build from the independent clean mirror; never run inside the changing dependency owner's checkout."""
from pathlib import Path
import hashlib, json, os, shutil, subprocess, sys
E=Path(__file__).resolve().parent
ROOT=(E.parent.parent/'reference'/'92e3337').resolve()
DEP=Path('C:/Users/Asus/.codex/worktrees/nasyrtech-city-services/Brand Website')
PRIVATE=ROOT/'.sites-runtime'/'reference-qa'
EXPECTED='92e33375410cece68bb5a7cb776e7bf1292bd0d8'
H=lambda b:hashlib.sha256(b).hexdigest()
def dump(name, o): (E/name).write_text(json.dumps(o,indent=2,sort_keys=True)+'\n',encoding='utf-8')
def git(*args,cwd=ROOT):return subprocess.check_output(['git','--no-optional-locks',*args],cwd=cwd)
def space():
    n=shutil.disk_usage(ROOT).free
    if n<3*1024**3:raise SystemExit(f'STOP: free bytes {n}')
    return n
def cleanenv():
    # Explicit process allowlist: never pass provider, Wrangler, authentication or dotenv values from the host.
    keep={'PATH','PATHEXT','SYSTEMROOT','WINDIR','COMSPEC','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS','SYSTEMDRIVE','OS'}
    env={k:v for k,v in os.environ.items() if k.upper() in keep}
    home=PRIVATE/'tool-home';tmp=PRIVATE/'temp'; user=home/'user'; app=home/'app'; local=home/'local'
    for d in [home,user,app,local,tmp,home/'wrangler-logs']:d.mkdir(exist_ok=True,parents=True)
    env.update(PATH=env.get('PATH',os.environ.get('PATH','')),HOME=str(user),USERPROFILE=str(user),LOCALAPPDATA=str(local),APPDATA=str(app),TEMP=str(tmp),TMP=str(tmp),TMPDIR=str(tmp),CI='true',NO_COLOR='1',WRANGLER_SEND_METRICS='false',CLOUDFLARE_CF_FETCH_ENABLED='false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV='false',CLOUDFLARE_INCLUDE_PROCESS_ENV='false',WRANGLER_LOG_PATH=str(home/'wrangler-logs'),XDG_CONFIG_HOME=str(home/'xdg'),NPM_CONFIG_OFFLINE='true',NPM_CONFIG_AUDIT='false',NPM_CONFIG_FUND='false',NODE_OPTIONS='--require="'+(E/'network-guard.cjs').as_posix()+'"')
    return env

def preflight():
    assert ROOT.is_dir() and git('rev-parse','HEAD').decode().strip()==EXPECTED
    assert not git('status','--porcelain','--untracked-files=no').strip()
    assert not git('remote').strip()
    # Check names only; never read dotenv, per-user npmrc, or local credentials.
    assert not any(x.name.startswith(('.env','.dev.vars')) for x in ROOT.iterdir())
    assert not (ROOT/'.npmrc').exists()
    space()

def prepare():
    preflight();source=ROOT/'package-lock.json'; donor=DEP/'node_modules'; hlock=donor/'.package-lock.json'
    assert source.read_bytes()==(DEP/'package-lock.json').read_bytes(), 'donor checkout lock differs'
    assert git('rev-parse','HEAD:package-lock.json')==git('rev-parse',EXPECTED+':package-lock.json',cwd=DEP)
    lock=json.loads(source.read_bytes())['packages'];installed=json.loads(hlock.read_bytes())['packages']
    missing=sorted(k for k in lock.keys()-installed.keys() if k)
    assert all(lock[k].get('optional') for k in missing)
    assert installed.keys()<=lock.keys()
    for k,r in installed.items():
        assert (r.get('version'),r.get('integrity'))==(lock[k].get('version'),lock[k].get('integrity')),k
        assert json.loads((DEP/k/'package.json').read_bytes()).get('version')==r.get('version'),k
    # Private top-level dependency root, not a junction to another checkout's root.
    # Link only installed package directories; leave all tool caches and .bin private.
    nm=ROOT/'node_modules';nm.mkdir(exist_ok=True); assert not nm.is_symlink() and nm.resolve()==nm
    top={k.split('/')[1] if not k.split('/')[1].startswith('@') else '/'.join(k.split('/')[1:3]) for k in installed if k}
    for k in sorted(top):
        dest=nm/k;target=donor/k; dest.parent.mkdir(parents=True,exist_ok=True)
        if dest.exists(): assert dest.resolve()==target.resolve(),k;continue
        r=subprocess.run(['cmd.exe','/d','/c','mklink','/J',str(dest),str(target)],capture_output=True)
        assert r.returncode==0,(k,r.returncode)
    versions={k:installed['node_modules/'+k]['version'] for k in ['vite','typescript','@cloudflare/vite-plugin','wrangler','miniflare','workerd','react','react-dom','rollup','esbuild']}
    dump('source-dependencies.json',{'commit':EXPECTED,'tree':git('rev-parse','HEAD^{tree}').decode().strip(),'upstream_object_tree':git('rev-parse',EXPECTED+'^{tree}',cwd=DEP).decode().strip(),'mirror':str(ROOT),'tracked_dirty':False,'remotes':0,'lock_blob':git('rev-parse','HEAD:package-lock.json').decode().strip(),'lock_blob_sha256':H(git('cat-file','blob','HEAD:package-lock.json')),'lock_worktree_sha256':H(source.read_bytes()),'package_manifest_blob':git('rev-parse','HEAD:package.json').decode().strip(),'installed_hidden_lock_sha256':H(hlock.read_bytes()),'read_only_dependency_provider':str(donor),'dependency_provider_commit_at_preflight':git('rev-parse','HEAD',cwd=DEP).decode().strip(),'exact_lock_and_all_installed_versions_integrities_match':True,'checked_physical_package_versions':len(installed),'absent_optional_platform_packages':len(missing),'linked_top_level_packages':len(top),'versions':versions,'free_bytes_before_build':space(),'node':subprocess.check_output(['node','--version']).decode().strip(),'launch_mode':'private writable node_modules root, package-only junctions, no donor dist/config/.vars/caches/shims, no npm install network'})
    print('DEPENDENCIES OK',len(installed),'installed lock entries;',len(top),'package-only junctions',flush=True)

def runbuild():
    preflight();env=cleanenv(); npm=ROOT/'node_modules';node=shutil.which('node');assert node
    stages=[('tsc-client',[npm/'typescript/bin/tsc','-b']),('tsc-server',[npm/'typescript/bin/tsc','-p','tsconfig.server.json']),('vite',[npm/'vite/bin/vite.js','build']),('prerender',[ROOT/'scripts/prerender.mjs']),('release-secret-gate',[ROOT/'scripts/verify-release-secrets.mjs'])]
    if (ROOT/'dist').exists():raise SystemExit('Refusing to overwrite existing dist: retain separately first')
    # The repo build is exactly these five stages, using explicit pinned executables instead of another checkout's command shims.
    for label,args in stages:
        space();print('STAGE',label,flush=True); proc=subprocess.run([node,*map(str,args)],cwd=ROOT,env=env)
        if proc.returncode:raise SystemExit(proc.returncode)
    print('BUILD OK; free bytes',space(),flush=True)
if __name__=='__main__':
    if sys.argv[1:] not in (['prepare'],['build'],['all']):raise SystemExit('expected prepare|build|all')
    if sys.argv[1] in ('all','prepare'):prepare()
    if sys.argv[1] in ('all','build'):runbuild()
