"""Parent offline replay; never start the app/browser, alter a handoff or grant launch permission."""
import collections, concurrent.futures, datetime, hashlib, json, os, re, shutil, stat, subprocess, sys, tempfile, uuid
from pathlib import Path

O=Path(__file__).resolve().parent; D=O.parent; P=D.parents[2]; W=P/'motion-integration'
R=D/'r4-pricing'; F=D/'r5-pricing'; T=D/'r5-worksheet'; G=D/'r4-parent'; I=D/'r4-independent/pricing'; M=F/'final/mini'; A=R/'final/mini'
REV='048d12980ee8e27a6464d7ff27761f911294d46f'; scratch=Path('C:/Users/Asus/AppData/Local/hermes/cache/scratch')
H=lambda b:hashlib.sha256(b).hexdigest(); now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat(); load=lambda p:json.loads(p.read_bytes())
assert __debug__ and sys.flags.isolated and sys.dont_write_bytecode and os.name=='nt'
assert sys.argv[1:] in ([],['--complete-existing']), 'only named offline modes are permitted'
resume=O/'runs/008444ef-704a-4940-98ff-57b3dce6e539' if sys.argv[1:] else None
assert shutil.disk_usage(scratch).free > 1342177280+(8<<20)
out=O/'runs'/str(uuid.uuid4());out.mkdir(parents=True,exist_ok=False)
rep=dict(startedUTC=now(),revision=REV,scope='In-process pricing DOM and synthetic worksheet fixtures only; not a package, real gesture, performance run or launch permit.',runs={},qualifiedOfflineOnly=False)
print('RUN',out,flush=True)
pins={G/'review-runs/dfc76dd3-0c20-47cc-a237-1788966a17be/receipt.json':'01dbfbb993d14816bb97b7487c27b0e87a4d8f3faa99d921fe9f7a639bcb388f',G/'runs/98bbd6da-0586-42b9-b6ab-7f7e2adab83d/receipt.json':'d86a902cc731748fa076ccc3cef508eedadd1d59a6b0c99ba09a5355a9f39329',F/'pricing.patch':'19b1c0b76bd070ed666a41e3262c7bbd505825f3b409b22b7ca006292c5a7944',F/'probe.cjs':'88aea03ab614b89d4a6207ebe116b530a5a28e84c46d316bdd957b2e04fc8f65',F/'elsewhere.cjs':'0ec932350ed7af1b569076756cd833e9606361424070a3b6774fbc48e641b56a',F/'resolve.cjs':'a59fe1203d99b111c2f303ecd45c886a691841a3538fd46c4a3b29e1f59a8e38',F/'bridge.mjs':'c4979324529482d049b23a1cfdc427b011b77082d790c08b49decfd3bb357f7d',F/'green.log':'0d61d53d2ee9fde06d47804b4b01e5f55a76791a7c53beada56ed13685ae9809',F/'elsewhere.log':'f8cc8c2b43bc5796d350d185ca4d466d12cc89cdf70a841459425c0357d0d422',T/'SHA256SUMS.txt':'a7c2ae72393df1033f0e5613f8e74dfa06de7c601fbc817b7a8be64d44b6925a',A/'tests/astro/independent.test.mjs':'3c73eee8032d850a27b04eac91f102190a202971e0e9a73ccd4b74739a493ffb',A/'measure.mjs':'8600f8aab8834ed1e0d1272168519eeea319241cefeb76ebdd6de1bc6d19c05c'}
prior,prior_suite=list(pins)[:2]
def checked(p):
    assert P in p.parents and not any(q.lstat().st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT for q in (p,*p.parents)),p.name
    return p.read_bytes()
def verify():
    for p,h in pins.items(): assert re.fullmatch('[0-9a-f]{64}',h) and H(checked(p))==h,p.name

def tree(p):
    return {q.relative_to(p).as_posix():H(checked(q)) for q in p.rglob('*') if q.is_file()}
try:
    verify(); previous=load(prior); assert previous['revision']==REV and previous['failingIndependentProbesReproduced']; pins.update({P/k:v for k,v in previous['inputsSha256'].items()}); pins[R/'typecheck.cjs']=load(prior_suite)['hashes']['r4-pricing/typecheck.cjs']
    expected={'candidate.json','controls.json','extra.json','final_boundary.py','HANDOFF.md','offline_slice.py','r4.json','replay.py'}; entries={}
    # Accept CRLF/LF only as manifest delimiters. Hash each payload's unmodified bytes.
    for ln in checked(T/'SHA256SUMS.txt').splitlines():
        m=re.fullmatch(rb'([a-f0-9]{64})  ([\w.-]+)',ln,re.ASCII);assert m; digest,name=(x.decode('ascii') for x in m.groups());assert name in expected and name not in entries;entries[name]=digest
    assert set(entries)==expected and {q.name for q in T.iterdir()}==expected|{'SHA256SUMS.txt'};pins.update({T/n:h for n,h in entries.items()}); verify()
    rep['pins']={q.relative_to(P).as_posix():h for q,h in pins.items()};before4=tree(A);before5=tree(M)
    if resume:
        artifact=resume/'receipt.json'; assert H(checked(artifact))=='5d539634521c6586c20beebfb7936165f6e1bb54ab48bea5a93989588d802097'; saved=load(artifact)
        assert saved['revision']==REV and saved['pins']==rep['pins'] and saved['sharedClean'] and saved['sourceMinisUnchanged'] and not saved['qualifiedOfflineOnly'] and 'JSONDecodeError' in saved['error'];rep['reconciles']=resume.name
    original=checked(I/'probe.cjs');old=b"M=p.join(D,'r4-pricing/final/mini')";new=b"M=p.join(D,'r5-pricing/final/mini')";assert original.count(old)==1 and original.replace(old,new,1)==checked(F/'probe.cjs')
    with tempfile.TemporaryDirectory(dir=scratch,prefix='nt-r5-offline-') as here:
        t=Path(here); env={k:v for k,v in os.environ.items() if k.upper() in {'PATH','SYSTEMROOT','COMSPEC','WINDIR','PROCESSOR_ARCHITECTURE','PATHEXT','SYSTEMDRIVE','NUMBER_OF_PROCESSORS','PROGRAMFILES','PROGRAMFILES(X86)','COMMONPROGRAMFILES','COMMONPROGRAMFILES(X86)'}}
        for n in ('home','tmp','appdata','localappdata'): (t/n).mkdir()
        env.update(HOME=str(t/'home'),USERPROFILE=str(t/'home'),TMP=str(t/'tmp'),TEMP=str(t/'tmp'),TMPDIR=str(t/'tmp'),APPDATA=str(t/'appdata'),LOCALAPPDATA=str(t/'localappdata'),NODE_DISABLE_COMPILE_CACHE='1',CI='true',ASTRO_TELEMETRY_DISABLED='1',NPM_CONFIG_OFFLINE='true',NO_UPDATE_NOTIFIER='1',WRANGLER_SEND_METRICS='false',PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD='1',CLOUDFLARE_CF_FETCH_ENABLED='false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV='false',GIT_OPTIONAL_LOCKS='0',GIT_TERMINAL_PROMPT='0',NODE_PATH=(W/'node_modules').as_posix(),R4_MODULES=(W/'node_modules').as_posix())
        req=lambda p:' --require="'+p.as_posix()+'"'; env['NODE_OPTIONS']=(req(W/'scripts/astro/loopback-only.cjs')+req(G/'no-sockets.cjs')).strip()
        def git(cwd,*args):return subprocess.run(['git','--no-optional-locks',*args],cwd=cwd,env=env,capture_output=True,check=True,timeout=12).stdout
        def pristine():return git(W,'rev-parse','--verify','HEAD').decode().strip()==REV and not git(W,'status','--porcelain=v1').strip() and not git(W,'remote').strip()
        assert pristine(); paths=sorted(k for k in before4 if k.startswith(('src/','shared/')) or k in ('tsconfig.json','tests/astro/pricing_cold.test.mjs')); assert len(paths)==35 and before4.keys()==before5.keys()==set(paths)|{'measure.mjs','tests/astro/independent.test.mjs'}
        known=set(git(W,'ls-tree','-r','--name-only',REV,'--','src','shared','tests/astro/pricing_cold.test.mjs','tsconfig.json').decode().splitlines());fresh=t/'blobs';fresh.mkdir()
        for f in paths:
            if f in known:dest=fresh/f;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(git(W,'show',REV+':'+f))
        flags=('-c','core.autocrlf=false','apply','--no-index','--whitespace=error-all');
        for patch,treehash in [(R/'pricing.patch',before4),(F/'pricing.patch',before5)]:
            git(fresh,*flags,'--check',str(patch));git(fresh,*flags,str(patch));assert {q.relative_to(fresh).as_posix():H(q.read_bytes()) for q in fresh.rglob('*') if q.is_file()}=={k:treehash[k] for k in paths}
        changed=[k for k in before4 if before4[k]!=before5[k]];assert changed==['src/astro/pricing-first.ts'];rep['source']={'strictBothPatches':True,'sourceFiles':len(paths),'changedByIncrement':changed,'priorProbeOnlyPathChanged':True}
        def run(label,args,cwd,rc,bridge=False):
            if resume and label!='worksheet-controls':
                v=saved['runs'][label]; data=checked(resume/(label+'.log')); assert len(data)==v['bytes'] and H(data)==v['sha256'] and rc==v['exit']; rep['runs'][label]={**v,'origin':resume.name};return data
            e=dict(env);e['NODE_OPTIONS']+=req(F/'resolve.cjs') if bridge else ''
            worksheet_output=label.startswith('worksheet-');z=subprocess.run(args,cwd=cwd,env=e,stdout=subprocess.PIPE,stderr=subprocess.PIPE if worksheet_output else subprocess.STDOUT,timeout=80)
            assert len(z.stdout)+len(z.stderr or b'')<128*1024,(label,'output too large');(out/(label+'.log')).write_bytes(z.stdout);rep['runs'][label]={'exit':z.returncode,'bytes':len(z.stdout),'sha256':H(z.stdout),'origin':out.name};
            if worksheet_output:
                (out/(label+'.stderr.log')).write_bytes(z.stderr);rep['runs'][label].update(stderrBytes=len(z.stderr),stderrSha256=H(z.stderr))
                # Keep incidental asyncio slow-callback timing, but never parse around a traceback or non-JSON stdout.
                assert all(re.fullmatch(rb'Executing <(?:Task|TimerHandle|Handle) [^\r\n]+> took [0-9.]+ seconds',line) for line in z.stderr.splitlines()),(label,'unexpected stderr')
            assert z.returncode==rc,(label,z.returncode);return z.stdout
        def price():
            red=run('pricing-r4',['node',str(I/'probe.cjs')],W,1);assert H(red)==previous['runs']['pricing']['sha256']
            green=run('pricing-r5',['node',str(F/'probe.cjs')],W,0);assert H(green)==pins[F/'green.log']; data=[(k,json.loads(v)) for k,v in (l.split(' ',1) for l in green.decode().splitlines())];assert [k for k,v in data]==['PACKAGE','CATEGORY','COMPARE','COMPARE','MARKET']; pack,cat,partial,full,market=[v for k,v in data];
            assert (pack['payloads'],pack['bytes'])==(84,1740771); assert cat['first']['price']=='$2,499' and cat['first']['href']==previous['pricing']['earliestWebComplete']
            for i,x in enumerate((partial,full)):
                assert x['partial']==x['oldDetached']==(i==0) and x['semantic'] and all(x[k]['focus']=='Compare' and x[k]['expanded']=='true' and x[k]['rows']==[3,4,5] for k in ('first','postTail','ready')) and x['nextFocusedActivation'] and x['second']['focus']=='Compare' and x['second']['expanded']=='false' and x['second']['rows']==[3,4,4]
            assert all(not v[3] for v in cat['nativeDefaults']+market['nativeDefaults']); ext=run('pricing-focus',['node',str(F/'elsewhere.cjs')],W,0); assert H(ext)==pins[F/'elsewhere.log']; focus=[json.loads(s.split(' ',1)[1]) for s in ext.decode().splitlines()];assert len(focus)==4 and [len(v['compareFocusEvents']) for v in focus]==[0,0,0,1]
            rep['pricing']={'r4LostFocus':'BODY','r5Focus':['Compare']*3,'secondSpaceClosed':True,'otherFocusControls':3,'nativeDefaults':'not prevented; no browser navigation','firstWebComplete':cat['first']['href'],'frozenViews':pack['payloads'],'frozenViewBytes':pack['bytes']}
            log=run('pricing-suite',['node','--test','--test-reporter=spec','tests/astro/independent.test.mjs'],M,0,True).decode('utf8');stats={k:int(n) for k,n in re.findall(r'\b(tests|pass|fail|cancelled|skipped|todo) (\d+)\s*$',log,re.M)};assert stats=={'tests':53,'pass':53,'fail':0,'cancelled':0,'skipped':0,'todo':0},stats;rep['pricing']['suite']=stats
            types=run('pricing-types',['node',str(R/'typecheck.cjs'),str(M)],W,0).decode().strip();assert types.endswith('targeted 4 [] FULL worktree src config overlaid: 0');rep['pricing']['types']=types
            measure=run('pricing-size',['node','measure.mjs'],M,0,True).decode();assert '"pricingWrapper":[228601,40095,31307]' in measure;rep['pricing']['wrapperBytesRawGzip9Brotli']=[228601,40095,31307]
        def worksheet():
            sets={}
            for mode in ('r4','candidate','extra','controls'):
                rc=int(mode=='r4');x=json.loads(run('worksheet-'+mode,[sys.executable,'-I','-B',str(T/'replay.py'),mode],T,rc));ref=load(T/(mode+'.json'));assert x['exit']==rc and x['actualDeniedAttempts']==[] and x['mode']==mode
                if mode=='controls':
                    for item in (x,ref):
                        s=item['results']['unitLog'];text,n=re.subn(r'(Ran 28 tests in )\d+\.\d+(s)',r'\1<duration>\2',s);assert n==1;item['results']['unitLog']=text
                assert x==ref,mode;sets[mode]=x['results']
            bad=sorted(z['case'] for z in sets['r4'] if not z['matchesSpec']); assert set(bad)=={'late duplicate finish','late duplicate wire','trace missing','trace duplicate','identified short'}
            assert [len(sets[k]) for k in ('candidate','extra')]==[11,12];assert all(z['matchesSpec'] and not z['digestAtHook'] for k in ('candidate','extra') for z in sets[k]);rows={z['case']:z for z in sets['candidate']};assert [k for k,v in rows.items() if v['actualPredicate']]==['ordinary','unrelated session after read']
            for k in ('late duplicate finish','late duplicate wire'):assert rows[k]['rowDigest'] is rows[k]['diagnosticDigest'] is None and not rows[k]['firstResponseVerified'];
            assert rows['identified short']['state']=='MISMATCH' and rows['trace missing']['trace']['request']==0 and rows['trace duplicate']['trace']['request']==2; ctr=sets['controls'];assert ctr['tests']==28 and ctr['skipped']==0 and len(ctr['integrated'])==19
            rep['worksheet']={'r4Failed':bad,'unchangedIndependentCases':11,'additionalSchedules':12,'unitMethods':28,'skips':0,'integratedStates':dict(collections.Counter(x['state'] for x in ctr['integrated'].values())),'lateConflictClearsDigests':True,'completeShort':'MISMATCH','physicalAllowance':False,'previousLeafTimingWaived':False}
        with concurrent.futures.ThreadPoolExecutor(2) as pool:
            futures=[pool.submit(fn) for fn in (price,worksheet)]; errors=[]
            for fut in futures:
                try:fut.result()
                except Exception as exc:errors.append(repr(exc))
        rep['sharedClean']=pristine();rep['sourceMinisUnchanged']=tree(M)==before5 and tree(A)==before4;verify();assert not errors and rep['sharedClean'] and rep['sourceMinisUnchanged'],errors
    assert not t.exists();rep['privateTempRemoved']=True;rep['qualifiedOfflineOnly']=True
except Exception as exc:rep['error']=repr(exc)[:1100]
finally:
    rep['endedUTC']=now();(out/'receipt.json').write_text(json.dumps(rep,indent=2)+'\n',encoding='utf8');print(json.dumps({k:v for k,v in rep.items() if k not in ('pins','runs')}),flush=True)
sys.exit(0 if rep['qualifiedOfflineOnly'] else 2)
