"""One locked fresh browser capture. Only the supplement is writable; the R2 collector is imported read-only."""
import argparse, hashlib, importlib.metadata, json, os, re, subprocess, sys, threading, time
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
sys.dont_write_bytecode=True
H=Path(__file__).resolve().parent; R=H.parent/'astra-r2/lab'; SY=R/'scripts'; PROJECT=H.parents[1]
sys.path.insert(1,str(SY))
import lab, isolation, psutil
from playwright.sync_api import sync_playwright
P=json.loads((H/'protocol.json').read_bytes()); WINDOW=P['windowMs']; CHROME='158.0.8127.88'
PINS={'lab.py':'168567bbfe8db92f3712ed0fad3707faeaf13b5622ed03b218531dabdcf7b9e8','score.mjs':'af2ac6d7c5201cebc1fa6523cdc8398261a2780b698649bd1fc976feaa57f53d','isolation.py':'693b20ef38ad189ea4ecb24ce256a0fd7e134d5d35d7d4347b0aa7b32be1d31f','metrics.py':'71cb2be44ddc6246eb876310648b00ae8b2e078c36478aabaa4360cd193d6eb3'}
def digest(b): return hashlib.sha256(b).hexdigest()
def check_pins():
    assert WINDOW==45000 and all(digest((SY/k).read_bytes())==v for k,v in PINS.items()), 'Protocol or R2 input changed'
    assert importlib.metadata.version('playwright')=='1.62.0' and lab.CHROME.is_file() and isolation.LOCK.resolve()==(R.parent/'browser-lab.lock').resolve() and isolation.LOCK.is_file()
def proof(variant,dist):
    root=(lab.ORIGINAL/'dist/client').resolve(); dist=(dist or (root if variant=='original' else PROJECT/'site/dist/client')).resolve()
    if variant=='candidate' and root==dist: raise ValueError('candidate may not use the original package')
    if str(dist).startswith('\\\\'): raise ValueError('network directories are not allowed')
    if not (dist/'index.html').is_file(): raise RuntimeError('Packaged homepage missing; no request made: '+str(dist))
    port=4870 if variant=='original' else 4871; origin='http://127.0.0.1:'+str(port)
    listens=[x for x in psutil.net_connections('tcp4') if x.status=='LISTEN' and x.laddr.port==port]
    assert len(listens)==1 and listens[0].laddr.ip=='127.0.0.1','expected loopback-only Worker listener'
    listener=psutil.Process(listens[0].pid); assert listener.name().lower()=='workerd.exe'; local=False
    for p in listener.parents()[:4]:
        if p.name().lower()!='node.exe': continue
        argv=p.cmdline()
        if 'dev' in argv and '--local' in argv and '--remote' not in argv and any('wrangler' in x.lower() for x in argv): local=True; break
    assert local, 'local Wrangler ancestry not proven'; ref=json.loads((R/'original/origin.json').read_bytes()); assert ref['referenceCommit']==lab.COMMIT;commit=lab.COMMIT
    code,headers,body=lab.fetch(origin,'/'); htmlhash=digest(body); assert code==200 and any(k.lower()=='content-type' and 'text/html' in v for k,v in headers.items()) and body==(dist/'index.html').read_bytes(),'packaged home differs from served home'
    if variant=='original':
        assert htmlhash==ref['routes']['home']['sha256'],f"FROZEN_HOME_MISMATCH expected {ref['routes']['home']['sha256']}, received {htmlhash}"
        source=Path(subprocess.check_output(['git','--no-optional-locks','-C',str(dist),'rev-parse','--show-toplevel'],text=True).strip()).resolve(); commit=subprocess.check_output(['git','--no-optional-locks','-C',str(source),'rev-parse','HEAD'],text=True).strip();assert commit==lab.COMMIT,f'FROZEN_SOURCE_MISMATCH expected {lab.COMMIT}, got {commit}'; dirty=subprocess.check_output(['git','--no-optional-locks','-C',str(source),'status','--porcelain'],text=True).strip(); assert not dirty,'FROZEN_SOURCE_DIRTY: do not measure a modified checkout as 489e9e5'
    else: assert htmlhash!=ref['routes']['home']['sha256'],'refusing byte-identical original homepage on candidate port'
    assets={}
    for link in re.findall(r'(?:src|href)=["\']([^"\']+?\.(?:m?js|css)(?:\?[^"\']*)?)["\']',body.decode('utf8')):
        url=urljoin(origin+'/',link)
        if not lab.allowed(origin,url,'GET'):continue
        u=urlsplit(url); localfile=(dist/unquote(u.path).lstrip('/')).resolve(); assert localfile.is_relative_to(dist)
        if u.path in assets: continue
        status,_,asset=lab.fetch(origin,u.path+('?'+u.query if u.query else '')); assert status==200 and asset==localfile.read_bytes(),u.path; assets[u.path]=digest(asset)
        if variant=='original': assert assets[u.path]==ref['sameOriginLinkedScriptStyleHashes'][u.path]
    return {'utc':lab.utc(),'origin':origin,'variant':variant,'homeSha256':htmlhash,'homeETag':next((v for k,v in headers.items() if k.lower()=='etag'),None),'linkedLocalAssets':assets,'packagedClient':str(dist),'workerdPid':listener.pid,'workerdCreateTime':listener.create_time(),'localWrangler':local,'referenceCommit':commit}
def enriched_delta(before,after):
    d=isolation.cpu_delta(before,after); dt=after[0]-before[0]; n=d['logicalCPUs']; grouped={}
    for k,(name,end) in after[1].items():
        label=name.lower(); a=before[1].get(k)
        if not a or label not in {'node.exe','bun.exe','deno.exe','esbuild.exe','rollup.exe','npm.exe','pnpm.exe','cargo.exe','rustc.exe','tsc.exe','vite.exe','astro.exe','git.exe'}:continue
        sec=max(0,end-a[1]); category='unattributed toolchain process'
        try:
            pr=psutil.Process(k[0]); cwd=str(Path(pr.cwd())).lower(); args=' '.join(pr.cmdline()).lower().replace('\\','/'); proj=PROJECT.as_posix().lower(); inproject=Path(cwd).is_relative_to(PROJECT) or proj in args
            if 'wrangler' in args and '--local' in args: category='Wrangler local server/tooling'
            elif inproject and (any(x in args for x in (' build','astro','vite','rollup','esbuild','tsc','check','generate','npm-cli','pnpm')) or label in {'esbuild.exe','rustc.exe','cargo.exe'}): category='migration workspace build/tooling (heuristic)'
            elif inproject: category='migration workspace tool (role unproven)'
        except (OSError,psutil.Error):pass
        key=category+' | '+label; grouped[key]=grouped.get(key,0)+sec
    d['constructionContext']={k:{'cpuSeconds':round(v,4),'percentOfMachine':round(100*v/(n*dt),3)} for k,v in sorted(grouped.items())}; return d

def capture(variant,slot,attempt,dist,end):
    check_pins(); out=H/variant/'series'/slot/f'attempt-{attempt}'; out.mkdir(parents=True,exist_ok=False)
    now=lambda: end-time.time()
    def record(n,data): lab.save(out/n,data)
    try:
        proof0=proof(variant,dist); record('server.json',proof0)
        expected=H/variant/'registered-server.json'
        if expected.exists():
            prior=json.loads(expected.read_bytes()); assert [proof0[k] for k in ('homeSha256','linkedLocalAssets','workerdPid','workerdCreateTime')]==[prior[k] for k in ('homeSha256','linkedLocalAssets','workerdPid','workerdCreateTime')],'build/listener drift since cohort preflight'
        runtime=H/'.runtime'/variant; runtime.mkdir(parents=True,exist_ok=True); os.environ.update({k:str(runtime) for k in ('TMP','TEMP','TMPDIR')}); os.environ['PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD']='1'; lab.WINDOW_MS=WINDOW; lab.cpu_delta=enriched_delta
        # R2 itself owns lock file creation/byte position; never remove/truncate it.
        with sync_playwright() as pw:
            for j in range(1,5):
                if now()<70: raise TimeoutError('not enough remaining wall time for one full visit')
                os.environ['LAB_LOCK_WAIT_S']=str(min(40,max(1,now()-70)))
                with isolation.browser_slot(out/'admission',j):
                    b=isolation.cpu_snapshot(); time.sleep(3); d=enriched_delta(b,isolation.cpu_snapshot()); record(f'admission/probe-{j}.json',d)
                    if not d['contentionFlag']:
                        if now()<65: raise TimeoutError('too little wall time after lock acquisition')
                        print('ADMITTED',variant,slot,attempt,'external',d['persistentExternalProcessPercentOfMachine'],flush=True)
                        lab.perf_run(pw,proof0['origin'],'home','/',out,0 if slot=='pilot' else int(slot[-2:]))
                        raw=json.loads((out/'raw.json').read_bytes()); raw.update(batch=P['study'],variant=variant,slot=slot,attempt=attempt,observationTargetMs=WINDOW); record('raw.json',raw)
                        assert raw['chrome']==CHROME and raw['snapshot']['endMs']>=WINDOW,'browser version/window mismatch'
                        proof1=proof(variant,dist); record('server-after.json',proof1)
                        for k in ('homeSha256','homeETag','linkedLocalAssets','workerdPid','workerdCreateTime'): assert proof1[k]==proof0[k], 'build/listener drift during visit: '+k
                        import gzip
                        with gzip.open(out/'devtoolslog.json.gz','rt',encoding='utf8') as f: net=json.load(f)
                        docs=[r['params']['response'] for r in net if r['method']=='Network.responseReceived' and r['params'].get('type')=='Document' and r['params']['response']['url']==proof0['origin']+'/']; assert len(docs)==1 and docs[0]['status']==200
                        if proof0['homeETag']: assert next((v for k,v in docs[0]['headers'].items() if k.lower()=='etag'),None)==proof0['homeETag'],'browser document ETag mismatch'
                        record('capture.json',{'status':'contaminated' if raw['hostCPU']['contentionFlag'] else 'captured','utc':lab.utc()}); return 0
                if j<4: print('DEFERRED',slot,'external',d['persistentExternalProcessPercentOfMachine'],flush=True); time.sleep(10)
        raise TimeoutError('four high-CPU admission probes; no browser capture')
    except Exception as e:
        import traceback
        record('capture.json',{'status':'stopped' if isinstance(e,TimeoutError) else 'capture-failed','reason':str(e),'traceback':traceback.format_exc(),'utc':lab.utc()}); print('STOP',str(e),flush=True);return 3 if isinstance(e,TimeoutError) else 2

def hard_end():
    # Only kill descendants of this disposable worker, never the listener or other Chrome sessions.
    descendants=psutil.Process().children(recursive=True)
    for p in reversed(descendants):
        try:p.kill()
        except psutil.Error:pass
    os._exit(124)
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('variant',choices=['original','candidate']);ap.add_argument('slot',choices=['pilot']+[f'visit-{i:02}' for i in range(1,6)]);ap.add_argument('attempt',type=int,choices=[1,2]);ap.add_argument('--dist',type=Path);ap.add_argument('--end-epoch',type=float,required=True);a=ap.parse_args(); timer=threading.Timer(max(.01,min(180,a.end_epoch-time.time())),hard_end);timer.daemon=True;timer.start(); sys.exit(capture(a.variant,a.slot,a.attempt,a.dist,a.end_epoch))
