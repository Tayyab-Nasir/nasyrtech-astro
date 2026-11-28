"""Parent's offline R4 workflow regression. Only this evidence folder gets retained output."""
from pathlib import Path
import datetime, hashlib, json, os, re, shutil, subprocess, sys, tempfile, uuid

O=Path(__file__).resolve().parent; D=O.parent; P=D.parents[2]; W=P/'motion-integration'; B=D/'r4-motion'
REV='048d12980ee8e27a6464d7ff27761f911294d46f'; PATCH='7c40e25a11967284d54beb9d5c01fa6843a40bba305ac0413c4a35d11a140a64'
OLD='7935d83f71131ad1c5a45db62560269aa202a57c2121fe808aed09854d20f648'
TEST='tests/astro/use_case_ownership.test.cjs'; CTRL='src/astro/runtime/inner-use-case-controls.ts'
SRC='''shared/studio-locations.ts shared/workflow-campaign.ts src/completed-projects.ts src/market-index.ts src/markets-commonwealth.ts src/markets-gcc-sea.ts src/project-expansion.ts src/project-market-links.ts src/showcase-content.ts src/astro/MotionPreference.tsx src/astro/project-navigation.ts src/astro/WordMotion.tsx src/astro/runtime/contexts.ts src/astro/runtime/inner-case-arrival.ts src/astro/runtime/inner-first-input.ts src/astro/runtime/inner-use-case.tsx src/astro/runtime/inner.ts src/astro/runtime/preference.ts src/astro/runtime/state.ts src/astro/runtime/surface-react.tsx src/astro/runtime/surface-recovery.ts src/astro/runtime/surface.ts scripts/astro/loopback-only.cjs tests/astro/motion_runtime.test.mjs tests/astro/surface-fixture.tsx'''.split()
sha=lambda b:hashlib.sha256(b).hexdigest(); utc=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
assert os.name=='nt' and __debug__ and sys.flags.isolated and sys.dont_write_bytecode
scratch=Path('C:/Users/Asus/AppData/Local/hermes/cache/scratch');assert scratch.is_dir() and not scratch.is_symlink() and shutil.disk_usage(scratch).free>1342177280+8*1048576
pin=B/'workflow-orbit.patch'; guard=O/'no-sockets.cjs'; esm=B/'legacy-deps.mjs'; predecessor=D/'r3-release-review/parent-motion-entry/runs/e5eb7903-88c7-4485-9ed7-725880ab18f5/receipt.json'
for path,digest in [(pin,PATCH),(B/'receipt.json','b3f70a9c844630338393c75a0dc810186e0458dba248cb88f83a93368a7b9c07'),(guard,'2cb8a5bbb7cd2ea2aba298d87c20f9e56eb5be35d71cf77cbd314badc81b57f0'),(esm,'ec9690362b3b7d8c09e5f9e5c497498a9c75e2b3fd5a7369936733711be4195e'),(predecessor,OLD)]:assert sha(path.read_bytes())==digest,path.name
old=json.loads(predecessor.read_bytes()); assert old['exit']==1 and old['guardVerified'] and old['comparison']['outcome']=='repeatable-candidate-only-ring-restart' and old['pin']['revision']==REV
out=O/'orbit-runs'/str(uuid.uuid4());out.mkdir(parents=True,exist_ok=False); print('PARENT ORBIT',out,flush=True)
results={}; rep=dict(base=REV,patchSha256=PATCH,priorPhysicalSha256=OLD,startUTC=utc(),results=results,qualifiedOfflineOnly=False,scope='Installer DOM/animation-call fixtures and scoped type check only; no R4 browser clocks, package, listener, install, or shared app change.')
with tempfile.TemporaryDirectory(prefix='nt-orbit-',dir=scratch) as td:
    t=Path(td); fresh=t/'fixture'; fresh.mkdir()
    for n in ('home','tmp','appdata','localappdata'): (t/n).mkdir()
    env={k:v for k,v in os.environ.items() if k.upper() in {'PATH','SYSTEMROOT','COMSPEC','WINDIR','PROCESSOR_ARCHITECTURE','PATHEXT','SYSTEMDRIVE','NUMBER_OF_PROCESSORS','PROGRAMFILES','PROGRAMFILES(X86)','COMMONPROGRAMFILES','COMMONPROGRAMFILES(X86)'}}
    env.update(HOME=str(t/'home'),USERPROFILE=str(t/'home'),TMP=str(t/'tmp'),TEMP=str(t/'tmp'),TMPDIR=str(t/'tmp'),APPDATA=str(t/'appdata'),LOCALAPPDATA=str(t/'localappdata'),NODE_DISABLE_COMPILE_CACHE='1',CI='true',ASTRO_TELEMETRY_DISABLED='1',NPM_CONFIG_OFFLINE='true',NO_UPDATE_NOTIFIER='1',WRANGLER_SEND_METRICS='false',CLOUDFLARE_CF_FETCH_ENABLED='false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV='false',PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD='1',GIT_OPTIONAL_LOCKS='0',GIT_TERMINAL_PROMPT='0',NODE_PATH=str(W/'node_modules'),NODE_OPTIONS=f'--require="{(W/"scripts/astro/loopback-only.cjs").as_posix()}" --require="{guard.as_posix()}"')
    def git(cwd,*args):return subprocess.run(['git','--no-optional-locks',*args],cwd=cwd,env=env,capture_output=True,timeout=12,check=True).stdout
    def unchanged():return git(W,'rev-parse','HEAD').decode().strip()==REV and not git(W,'status','--porcelain=v1').strip() and not git(W,'remote').strip()
    def cmd(label,args,expected=0,tap=None):
        r=subprocess.run(args,cwd=fresh,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=45); data=r.stdout;assert len(data)<76800
        (out/(label+'.log')).write_bytes(data); text=data.decode('utf8',errors='replace'); meta=results[label]={'cmd':args,'exit':r.returncode,'sha256':sha(data)}
        assert r.returncode==expected,(label,r.returncode,text[-700:])
        if tap:
            for name in ('tests','pass','fail','skipped','cancelled'):
                meta[name]=int(re.search('^# '+name+r' (\d+)\s*$',text,re.M)[1]);
            assert tuple(meta[k] for k in ('tests','pass','fail','skipped','cancelled'))==tap,(label,meta)
        return text
    try:
        assert unchanged() and len(SRC)==len(set(SRC)); assert git(W,'rev-parse',REV+':src/showcase.css').decode().strip()=='7e0540435334a8dd66d564dd1c49078d348adf49'
        git(W,'apply','--check','--whitespace=error-all',str(pin)); rep['staticApplyCheck']=True
        for s in SRC:
            q=fresh/s;q.parent.mkdir(exist_ok=True,parents=True);q.write_bytes(git(W,'show',REV+':'+s))
        # Load the exact Git blob. The clean Windows checkout has CRLF; keep both byte identities.
        g=fresh/'scripts/astro/loopback-only.cjs'; assert sha(g.read_bytes())=='a59ab97881623f825864cb1716884b37393f23b21d4d6cd8b1922e887b9bd5fb'
        rep['guardGitSha256']=sha(g.read_bytes());rep['guardCheckoutSha256']=sha((W/'scripts/astro/loopback-only.cjs').read_bytes())
        env['NODE_OPTIONS']=f'--require="{g.as_posix()}" --require="{guard.as_posix()}"'
        rep['baseBlobFiles']=len(SRC); flags=['-c','core.autocrlf=false','apply','--no-index','--whitespace=error-all']; git(fresh,*flags,'--check',str(pin));git(fresh,*flags,'--include='+TEST,str(pin));ts=sha((fresh/TEST).read_bytes())
        rr=['node','--test','--test-reporter=tap',TEST];red=cmd('base',rr,1,(7,0,7,0,0)); assert all(s+' replaced existing orbit nodes' in red for s in ('near','focus','hover','current option')) and red.count("error: 'button lost focus before keyup'")==3
        git(fresh,*flags,'--exclude='+TEST,str(pin)); assert sha((fresh/TEST).read_bytes())==ts and (fresh/CTRL).is_file()
        files={f:sha((fresh/f).read_bytes()) for f in [*SRC,TEST,CTRL]}; assert all((fresh/f).read_bytes()==(B/'stage'/f).read_bytes() for f in files);rep['comparedFiles']=len(files);rep['testSha256']=ts
        cmd('candidate',rr,0,(7,7,0,0,0)); cmd('surface',['node','--import',esm.as_uri(),'--test','--test-reporter=tap','tests/astro/motion_runtime.test.mjs'],0,(1,1,0,0,0));
        cmd('controller-tsc',['node',str(W/'node_modules/typescript/bin/tsc'),'--noEmit','--strict','--skipLibCheck','--target','ES2022','--module','ESNext','--moduleResolution','bundler','--lib','ES2022,DOM,DOM.Iterable',CTRL]); assert unchanged()
        rep['qualifiedOfflineOnly']=True
    except Exception as ex:rep['error']=repr(ex)[:1200]
    finally:rep['sharedTreeRemainsClean']=unchanged();rep['finishedUTC']=utc();(out/'receipt.json').write_text(json.dumps(rep,indent=2)+'\n',encoding='utf8');print(json.dumps(rep,ensure_ascii=True),flush=True)
sys.exit(0 if rep['qualifiedOfflineOnly'] and rep['sharedTreeRemainsClean'] else 2)
