"""R4 independent-review reproduction. Reads the existing package as files; never starts it."""
import concurrent.futures as cf, datetime, hashlib, json, os, shutil, subprocess, sys, tempfile, uuid
from pathlib import Path
O=Path(__file__).resolve().parent;D=O.parent;P=D.parents[2];W=P/'motion-integration';I=D/'r4-independent';M=D/'r4-pricing/final/mini';B=D/'r4-worksheet'
R='048d12980ee8e27a6464d7ff27761f911294d46f';tfile=I/'worksheet/probe.py';pfile=I/'pricing/probe.cjs';H=lambda b:hashlib.sha256(b).hexdigest();utc=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
assert __debug__ and sys.flags.isolated and sys.dont_write_bytecode and os.name=='nt'
scratch=Path('C:/Users/Asus/AppData/Local/hermes/cache/scratch');assert scratch.is_dir() and shutil.disk_usage(scratch).free>1342177280+8*(1<<20)
expected={str(I/'pricing/REVIEW.md'):'979ad663c791d5dc16c1001e9be301764321367ef15e4e8d08bb150640843533',str(I/'worksheet/REVIEW.md'):'97522629881be6e1df3d1e9533803760468420f1fad3dc9f016abaf260125f36',str(pfile):'d6d460e6319c21c726ea207e73a7c75776ccfbf50861e203221ce77defd3e00f',str(tfile):'18256016752eea0c4fad4b762bdb80a20d8ba08b767f64af92f04868a137a205',str(I/'worksheet/observed.json'):'a67473b1a5b8e38e4d8cc5d4c992dc9a0bb265aa7eea622c3b06234feb7ddf7e',str(I/'pricing/probe.log'):'e18aefadd040bcaa58b3fe574877b7cf4cef921cd3bd82164adce4f0869a4dfa',str(I/'pricing/original.log'):'06c5c5bc7dd4dd81c63c647cbec860fd6cb022e5de6f04fbc8d730809f4bf802',str(D/'r4-pricing/pricing.patch'):'27b8151e63a4dd46035d98a4b2e58ad36534da96c80e955c49bbabe2a4ba08f1',str(B/'stream_diagnostic.py'):'b327760b0179f4003ad55af58527ed5b6a033229d32269b53e77676e50ba9bbc',str(B/'parent_canary.py'):'a8555514fdf5a345e2654ba03801927364ab96442af288f2b5b7a766926b2bd0',str(O/'no-sockets.cjs'):'2cb8a5bbb7cd2ea2aba298d87c20f9e56eb5be35d71cf77cbd314badc81b57f0',str(W/'scripts/astro/loopback-only.cjs'):'119c1944237e0a3bae3e314986f7c2c65361831088e7c35a64e8af45217dc9d1',str(W/'dist/client/pricing/index.html'):'b7ded2e8c1dfbd4b0279f59cceafdc30ae046f1210ab7aaad1fb8820760729c6',str(D.parent/'publication/pricing-fixture.json'):'5d1f506f98b60616bbd09f7e376ed38ea745ecc5b3ef8faabb00a6e5e8845f09'}
assert all(H(Path(k).read_bytes())==v for k,v in expected.items()),'changed input'
for line in (B/'SHA256SUMS.txt').read_text().splitlines():
 val,name=line.split();assert Path(name).name==name and H((B/name).read_bytes())==val
out=O/'review-runs'/str(uuid.uuid4());out.mkdir(parents=True,exist_ok=False);print('REVIEW',out,flush=True)
rep={'revision':R,'startedUTC':utc(),'failingIndependentProbesReproduced':False,'scope':'Offline assessment; no physical trial, clean application change, browser, listener, package or release. Source acquisition and draft retention are separate observations.','inputsSha256':{str(Path(k).relative_to(P)):v for k,v in expected.items()},'runs':{}}
with tempfile.TemporaryDirectory(dir=scratch,prefix='nt-review-') as ts:
    t=Path(ts);env={k:v for k,v in os.environ.items() if k.upper() in {'PATH','SYSTEMROOT','COMSPEC','WINDIR','PROCESSOR_ARCHITECTURE','PATHEXT','SYSTEMDRIVE','NUMBER_OF_PROCESSORS','PROGRAMFILES','PROGRAMFILES(X86)','COMMONPROGRAMFILES','COMMONPROGRAMFILES(X86)'}}
    for n in ('home','tmp','appdata','localappdata'): (t/n).mkdir()
    env.update(HOME=str(t/'home'),USERPROFILE=str(t/'home'),TMP=str(t/'tmp'),TEMP=str(t/'tmp'),TMPDIR=str(t/'tmp'),APPDATA=str(t/'appdata'),LOCALAPPDATA=str(t/'localappdata'),NODE_DISABLE_COMPILE_CACHE='1',CI='true',ASTRO_TELEMETRY_DISABLED='1',NPM_CONFIG_OFFLINE='true',NO_UPDATE_NOTIFIER='1',WRANGLER_SEND_METRICS='false',PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD='1',CLOUDFLARE_CF_FETCH_ENABLED='false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV='false',GIT_OPTIONAL_LOCKS='0',GIT_TERMINAL_PROMPT='0',NODE_PATH=str(W/'node_modules'),NODE_OPTIONS=f'--require="{(W/"scripts/astro/loopback-only.cjs").as_posix()}" --require="{(O/"no-sockets.cjs").as_posix()}"')
    def git(cwd,*a):return subprocess.run(['git','--no-optional-locks',*a],cwd=cwd,env=env,capture_output=True,check=True,timeout=10).stdout
    def clean():return git(W,'rev-parse','--verify','HEAD').decode().strip()==R and not git(W,'status','--porcelain=v1').strip() and not git(W,'remote').strip()
    def call(label,args,where):
        z=subprocess.run(args,cwd=where,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=30);assert len(z.stdout)<100000
        (out/(label+'.log')).write_bytes(z.stdout);rep['runs'][label]={'exit':z.returncode,'sha256':H(z.stdout)};return z.returncode,z.stdout.decode('utf8')
    def ws():
        rc,s=call('worksheet',[sys.executable,'-I','-B',str(tfile)],I/'worksheet');assert rc==1;rows=json.loads(s);assert rows==json.loads((I/'worksheet/observed.json').read_bytes());a={v['case']:v for v in rows};bad=set(k for k,x in a.items() if not x['matchesSpec']);assert len(a)==len(rows)==11 and bad=={'late duplicate wire','late duplicate finish','trace missing','trace duplicate','identified short'}
        for k,counts in [('late duplicate wire',(2,1)),('late duplicate finish',(1,2))]:
            v=a[k];assert (v['wire'],v['finish'])==counts and v['actualPredicate'] and v['state']=='VERIFIED' and v['firstResponseVerified'] and v['rowDigest']==v['diagnosticDigest'] and v['rowDigest']
        assert a['trace missing']['parentRowFingerprint']==a['trace duplicate']['parentRowFingerprint'] and a['identified short']['rowDigest'] is None and a['identified short']['state']=='UNVERIFIED';rep['worksheet']={'cases':len(a),'failedExpectations':sorted(bad),'independentRowResultsReproduced':True}
    def pricing():
        paths=[x.relative_to(M).as_posix() for prefix in ('src','shared') for x in (M/prefix).rglob('*') if x.is_file()]+['tsconfig.json','tests/astro/pricing_cold.test.mjs'];known=set(git(W,'ls-tree','-r','--name-only',R).decode().splitlines());fresh=t/'source';fresh.mkdir()
        for f in paths:
            if f in known:q=fresh/f;q.parent.mkdir(parents=True,exist_ok=True);q.write_bytes(git(W,'show',R+':'+f))
        flags=['-c','core.autocrlf=false','apply','--no-index','--whitespace=error-all'];patch=str(D/'r4-pricing/pricing.patch');git(fresh,*flags,'--check',patch);git(fresh,*flags,patch);assert len(paths)==35 and all((fresh/f).read_bytes()==(M/f).read_bytes() for f in paths)
        rc,s=call('pricing',['node',str(pfile)],W);assert rc==1;data=[(k,json.loads(v)) for k,v in (l.split(' ',1) for l in s.splitlines() if l.startswith(('PACKAGE ','CATEGORY ','COMPARE ','MARKET ')))];expectedRows=[(k,json.loads(v)) for k,v in (l.split(' ',1) for l in (I/'pricing/probe.log').read_text().splitlines() if l.startswith(('PACKAGE ','CATEGORY ','COMPARE ','MARKET ')))];assert data==expectedRows and [k for k,v in data]==['PACKAGE','CATEGORY','COMPARE','COMPARE','MARKET'];pack,cat,pa,full,market=[v for k,v in data];assert (pack['payloads'],pack['bytes'])==(84,1740771);assert cat['first']['price']=='$2,499' and cat['first']['href']==cat['afterReady']['href'];assert [pa[k]['focus'] for k in ('first','postTail','ready')]==['BODY']*3 and not pa['nextFocusedActivation'] and pa['second']['expanded']=='true';assert all(full[k]['focus']=='Compare' for k in ('first','postTail','ready','second')) and full['nextFocusedActivation'] and full['second']['expanded']=='false';assert all(not v[3] for v in cat['nativeDefaults']+market['nativeDefaults']);rep['pricing']={'sourceFilesFromGitOrPatch':len(paths),'partialCompareFocus':'BODY','secondActivationClosed':False,'postParseControlClosed':True,'earliestWebComplete':cat['first']['href'],'assetCount':pack['payloads'],'assetBytes':pack['bytes']}
    try:
        assert clean()
        with cf.ThreadPoolExecutor(max_workers=2) as pool:
            pending=[pool.submit(x) for x in (pricing,ws)];errors=[]
            for x in pending:
                try:x.result()
                except Exception as err:errors.append(repr(err))
        assert not errors,errors;assert clean();rep['failingIndependentProbesReproduced']=True
    except Exception as err:rep['error']=repr(err)[:800]
    finally:rep['finishedUTC']=utc();rep['integrationTreeClean']=clean();(out/'receipt.json').write_text(json.dumps(rep,indent=2)+'\n',encoding='utf8');print(json.dumps({k:v for k,v in rep.items() if k!='inputsSha256'}),flush=True)
sys.exit(0 if rep['failingIndependentProbesReproduced'] else 2)
