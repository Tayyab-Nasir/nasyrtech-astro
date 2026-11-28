"""NT-ASTRO-1128: replay an incremental pricing fix and an evidence limitation, offline only."""
import concurrent.futures, datetime, hashlib, json, os, re, shutil, stat, subprocess, sys, tempfile, uuid
from pathlib import Path

O=Path(__file__).resolve().parent; D=O.parent; P=D.parents[2]; W=P/'motion-integration'
A=D/'r6-pricing'; B=D/'r6-worksheet'; M=D/'r5-pricing/final/mini'; I=D/'r5-independent/pricing'
BASE='048d12980ee8e27a6464d7ff27761f911294d46f'; FILE='src/astro/pricing-first.ts'
OLD=D/'r5-parent/review-runs/03f5adf5-10c2-4e15-9151-1e21f23acdf1/receipt.json'
PY=Path('C:/Users/Asus/AppData/Local/hermes/hermes-agent/venv/Scripts/python.exe'); scratch=Path('C:/Users/Asus/AppData/Local/hermes/cache/scratch')
H=lambda b: hashlib.sha256(b).hexdigest(); stamp=lambda: datetime.datetime.now(datetime.timezone.utc).isoformat(); canonical=lambda x: json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=True,allow_nan=False).encode('ascii')
assert __debug__ and sys.flags.isolated and sys.dont_write_bytecode and os.name=='nt' and len(sys.argv)==1 and Path(sys.executable).resolve()==PY.resolve() and Path.cwd()==O
assert shutil.disk_usage(scratch).free>1342177280+(8<<20)

def raw(p):
    assert P in p.parents and not any(q.lstat().st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT for q in (p,*p.parents)),p
    return p.read_bytes()
def pin(p,h):
    b=raw(p);assert H(b)==h,('input digest',p.name);return b
def manifest(root,expected,n):
    data=pin(root/'SHA256SUMS.txt',expected);out={}
    for l in data.splitlines():
        m=re.fullmatch(rb'([0-9a-f]{64})  ([a-zA-Z0-9./_-]+)',l);assert m,l
        h,key=(k.decode('ascii') for k in m.groups());p=Path(key);assert not p.is_absolute() and not p.drive and '..' not in p.parts and key not in out
        pin(root/key,h);out[key]=h
    assert len(out)==n;return out
def once(b,a,c):
    assert b.count(a)==1 and c not in b;return b.replace(a,c,1)
def put(path,content):
    path.parent.mkdir(parents=True,exist_ok=True)
    with path.open('xb') as f:f.write(content)

o=O/'runs'/str(uuid.uuid4());o.mkdir(parents=True,exist_ok=False)
rep=dict(startedUTC=stamp(),revision=BASE,scope='Fresh, in-process replay with sealed markup/synthetic worksheet bytes; no physical or packaged trial.',parentOfflineChecksPassed=False,physicalAllowance=False,collectorQualified=False,runs={})
try:
    prior=json.loads(pin(OLD,'4a3259231575bf1ff08f371ab7ab733b9b21270784b06b9db6509e993a6474a5'));assert prior['revision']==BASE and prior['bothReproduced'] and not prior['physicalAllowance']; pins=prior['pins']
    def old(p):return pin(p,pins[p.relative_to(P).as_posix()])
    am='8d54b6ba8e6d23ce0438846897e76df37d614f45986c3dba5a53ad816cc3fde9';bm='1f6735d04d1b009f6b6258930922e2ae7d6f0f246ffeb9e7466d8da796bc2049'
    a=manifest(A,am,29);b=manifest(B,bm,3);rep['handoffManifests']={'pricing':[am,len(a)],'worksheet':[bm,len(b)]};rep['priorAdverseReceiptSha256']=H(raw(OLD))
    rgreen=json.loads(raw(A/'logs/green/receipt.json'));rred=json.loads(raw(A/'logs/red-final/receipt.json'));first=json.loads(raw(A/'logs/red/receipt.json'))
    assert not first['ok'] and first.get('error') and rred['ok'] and rgreen['ok']; rep['initialFailedAuthorDiagnosticRetained']=True
    for archive,label in [(rred,'red-final'),(rgreen,'green')]:
        for key,r in archive['runs'].items():
            for stream in ('stdout','stderr'):
                data=raw(A/'logs'/label/(key+'.'+stream));assert len(data)==r[stream+'Bytes'] and H(data)==r[stream+'Sha256']
    oldred=old(I/'reach.log');assert oldred==raw(A/'logs/red-final/reviewer.stdout') and H(oldred)==prior['runs']['pricing']['stdoutSha256'] and rred['runs']['reviewer']['rc']==1
    assert rgreen['suite']=={'tests':53,'pass':53,'fail':0,'cancelled':0,'skipped':0,'todo':0}
    rep['archivedChecksNotRerun']={'r5AdverseOutputExact':True,'r5PricingMatched':rred['reviewerMatched'],'r5SupplementalMatched':rred['supplemental']['passed'],'r6PricingSuite':rgreen['suite'],'targetedTypes':raw(A/'logs/green/types.stdout').decode().strip(),'componentWrapperDeltaRawGzipBrotli':rgreen['size']['delta']['pricingWrapper']}
    with tempfile.TemporaryDirectory(prefix='nt-r6-parent-',dir=scratch) as td:
        t=Path(td);mini=t/'mini';mini.mkdir(); keep={'PATH','SYSTEMROOT','WINDIR','SYSTEMDRIVE','COMSPEC','PATHEXT','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE','PROGRAMFILES','PROGRAMFILES(X86)','COMMONPROGRAMFILES','COMMONPROGRAMFILES(X86)'}
        env={k.upper():v for k,v in os.environ.items() if k.upper() in keep};assert Path(env['SYSTEMROOT']).is_dir() and env['SYSTEMDRIVE'].lower()==W.drive.lower()
        home=t/'home';tmp=t/'temp';ap=t/'appdata';loc=t/'local';[p.mkdir() for p in (home,tmp,ap,loc)]
        env.update(HOME=str(home),USERPROFILE=str(home),APPDATA=str(ap),LOCALAPPDATA=str(loc),TMP=str(tmp),TEMP=str(tmp),TMPDIR=str(tmp),XDG_CACHE_HOME=str(home),XDG_CONFIG_HOME=str(home),CI='true',ASTRO_TELEMETRY_DISABLED='1',NPM_CONFIG_OFFLINE='true',NODE_DISABLE_COMPILE_CACHE='1',NO_UPDATE_NOTIFIER='1',DO_NOT_TRACK='1',WRANGLER_SEND_METRICS='false',CLOUDFLARE_CF_FETCH_ENABLED='false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV='false',PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD='1',GIT_OPTIONAL_LOCKS='0',GIT_TERMINAL_PROMPT='0',GIT_CONFIG_NOSYSTEM='1',NODE_PATH=(W/'node_modules').as_posix(),NT_R5_SOURCE=str(W),NT_R5_EVIDENCE=str(D),NT_R6_MINI=str(mini),NT_R6_UP=str(t/'up.cjs'))
        guards=(W/'scripts/astro/loopback-only.cjs',D/'r4-parent/no-sockets.cjs');[old(x) for x in guards];env['NODE_OPTIONS']=' '.join('--require="'+x.as_posix()+'"' for x in guards)
        def git(root,*args):return subprocess.run(['git','--no-optional-locks','-C',str(root),*args],cwd=t,env=env,check=True,capture_output=True,timeout=15).stdout
        def state():
            assert git(W,'rev-parse','HEAD').decode().strip()==BASE and not git(W,'remote').strip() and not git(W,'diff','--no-ext-diff','--name-only','HEAD','--') and not git(W,'diff','--cached','--name-only','--');return git(W,'status','--porcelain=v1','--branch').decode().splitlines()
        rep['gitBefore']=state();assert rep['gitBefore']==prior['gitAfter']
        paths=sorted(p.relative_to(M).as_posix() for p in M.rglob('*') if p.is_file() and (p.relative_to(M).parts[0] in ('src','shared') or p.relative_to(M).as_posix() in ('tsconfig.json','tests/astro/pricing_cold.test.mjs')));assert len(set(paths))==len(paths)==35
        tracked=set(git(W,'ls-tree','-r','--name-only',BASE,'--','src','shared','tsconfig.json','tests/astro/pricing_cold.test.mjs').decode().splitlines());
        for name in paths:
            if name in tracked:put(mini/name,git(W,'show',BASE+':'+name))
        def apply(p):
            args=('-c','core.autocrlf=false','apply','--no-index','--whitespace=error-all');git(mini,*args,'--check',str(p));git(mini,*args,str(p))
        def tree():return {p.relative_to(mini).as_posix():H(p.read_bytes()) for p in mini.rglob('*') if p.is_file()}
        four=D/'r4-pricing/pricing.patch';five=D/'r5-pricing/pricing.patch';six=A/'pricing.patch';old(four);old(five);apply(four);apply(five)
        r5={n:H(raw(M/n)) for n in paths};assert tree()==r5 and r5[FILE]=='b567b2841f9601a3c38a01c4cbd0cad4dbed658c57faf68a2d3aeeaccdc5e723';apply(six);r6=tree()
        assert set(r6)==set(r5) and [n for n in paths if r5[n]!=r6[n]]==[FILE] and r6[FILE]=='afe04d6ee180f09a52b218fadb5afa1aef95d4f2c606b2f91352ecf81f93d756'
        rep['source']={'files':len(r6),'changed':[FILE],'r5':r5[FILE],'r6':r6[FILE],'patchOrder':[H(raw(p)) for p in (four,five,six)],'canonicalBlobs':True};old(W/'dist/client/pricing/index.html');old(D.parent/'publication/pricing-fixture.json')
        up0=old(D/'r5-pricing/probe.cjs');up=once(once(up0,b'W=process.cwd(),',b'W=process.env.NT_R5_SOURCE,'),b"M=p.join(D,'r5-pricing/final/mini')",b'M=process.env.NT_R6_MINI');reach=once(old(I/'reach.cjs'),b"W=process.cwd(),D=p.resolve(__dirname,'../..'),up=p.join(D,baseline?'r4-independent/pricing/probe.cjs':'r5-pricing/probe.cjs')",b"W=process.env.NT_R5_SOURCE,D=process.env.NT_R5_EVIDENCE,up=p.join(__dirname,'up.cjs')");reach=once(reach,H(up0).encode(),H(up).encode());assert {'up':H(up),'reach':H(reach)}==rgreen['locatorOnly'];put(t/'up.cjs',up);put(t/'reach.cjs',reach)
        node=shutil.which('node');assert node
        # The published negative proof requires its existing private paths. Forbid writes as well as the proof's socket/process guards.
        private=B/'private'; wsenv={k:v for k,v in env.items() if k in ('SYSTEMROOT','SYSTEMDRIVE','WINDIR')};wsenv.update(HOME=str(private/'home'),USERPROFILE=str(private/'home'),APPDATA=str(private/'home'),LOCALAPPDATA=str(private/'home'),TMP=str(private/'temp'),TEMP=str(private/'temp'),TMPDIR=str(private/'temp'));assert all(q.is_dir() for q in (private/'home',private/'temp',private/'cwd'))
        restrict="import sys,os,runpy\ndef deny(k,a):\n if (k=='open' and (a[2] & (os.O_WRONLY|os.O_RDWR|os.O_CREAT|os.O_TRUNC|os.O_APPEND))) or k in {'os.mkdir','os.remove','os.rmdir','os.rename','os.chmod','os.link','os.symlink','os.truncate','os.utime'}: raise PermissionError('worksheet replay is read-only')\nsys.addaudithook(deny);p=sys.argv[1];sys.argv=[p];runpy.run_path(p,run_name='__main__')"
        tasks={'reviewer':([node,str(t/'reach.cjs'),'r5'],t,env),'supplemental':([node,str(A/'regression.cjs')],t,env),'frozen':([node,str(t/'up.cjs')],t,env),'worksheet':([str(PY),'-I','-B','-c',restrict,str(B/'boundary_proof.py')],private/'cwd',wsenv)}
        def run(it):
            k,(argv,cwd,en)=it;z=subprocess.run(argv,cwd=cwd,env=en,timeout=90,capture_output=True);assert len(z.stdout)+len(z.stderr)<65536;return k,z
        with concurrent.futures.ThreadPoolExecutor(3) as pool:zs=dict(pool.map(run,tasks.items()))
        for k,z in zs.items():
            put(o/(k+'.stdout'),z.stdout);put(o/(k+'.stderr'),z.stderr);rep['runs'][k]={'exit':z.returncode,'stdoutBytes':len(z.stdout),'stderrBytes':len(z.stderr),'stdoutSha256':H(z.stdout),'stderrSha256':H(z.stderr)}
        assert all(z.returncode==0 and not z.stderr for z in zs.values()),rep['runs']
        for k,leaf in [('reviewer','reviewer'),('supplemental','regression'),('frozen','broad')]:assert zs[k].stdout==raw(A/'logs/green'/(leaf+'.stdout')),k
        lines=zs['reviewer'].stdout.splitlines();assert lines[-1]==b'Failed focus checkpoints: 0';rows=[json.loads(l) for l in lines[:-1]];assert len(rows)==6 and not any(x['bad'] for x in rows)
        quotes=[r for r in rows if r['mode']=='unfocused:quote'];assert [r['partial'] for r in quotes]==[True,False];link='/contact/?service=branding-design&offering=brand-strategy&package=Complete#project-brief';assert all(not r['compareFocusEvents'] and all(v[1]==link for v in r['phases']) for r in quotes)
        stay=next(r for r in rows if r['mode']=='stay');assert stay['compareFocusEvents']==[['Show the essentials','true','pricing-plan-panel','3/4/5']] and stay['phases'][-1]==['second Space on current focus','Compare','false','3/4/4']
        extra=[json.loads(l) for l in zs['supplemental'].stdout.splitlines()];assert len({r['name'] for r in extra})==len(extra)==21 and all(not r['bad'] and not r['quoteClicks'] for r in extra);fr=json.loads(zs['frozen'].stdout.splitlines()[0].split(b' ',1)[1]);assert fr==rgreen['frozen'] and fr['payloads']==84 and fr['bytes']==1740771
        rep['pricing']={'reviewSchedulesPassed':len(rows),'supplementalPassed':len(extra),'retainedQuote':link,'secondSpace':stay['phases'][-1],'frozen':fr,'nativeNavigationTested':False,'marketScope':'Supplemental partial-market fixtures trigger the supplied change helper; direct cold market entry under separate review.'}
        summary=json.loads(zs['worksheet'].stdout); data=raw(B/'observations.json');assert summary['proofSHA256']==H(data)==b['observations.json'] and summary['proofBytes']==len(data) and summary['afterCalibration']==[] and summary['collectorQualified'] is False
        x=json.loads(data); tapes=x['observableTranscripts'];assert not x['physicalAllowance'] and x['finding']==summary['finding']=='UNPROVABLE_THROUGH_CLOSE' and all(H(canonical(v))==k for k,v in tapes.items());cases={v['case']:v for v in x['schedules']};assert len(cases)==summary['schedules']==10
        normal=cases['ordinary'];late=cases['same-URL history change'];tab=cases['during tab detach'];early=cases['same-URL history change before last history read'];st=tapes[normal['transcript']];assert st==tapes[late['transcript']]==tapes[tab['transcript']] and st!=tapes[early['transcript']] and len(st)==63
        assert [r['externalScorer']['currentId'] for r in (normal,early,late,tab)]==[2,3,3,3] and normal['frozenR5RowSHA256']==late['frozenR5RowSHA256']==prior['worksheet']['wronglyAcceptedRow'] and normal['frozenR5Parent'] and late['frozenR5Parent'] and not early['frozenR5Parent']
        for r in cases.values():
            row=r['negativeRow'];assert row['state']=='UNVERIFIED' and row['sha256'] is row['diagnostic']['bodySha256'] is None and row['firstResponseVerified'] is r['negativeParent'] is False
        for r in (normal,late,tab):assert r['cut']['reason']=='history_interval_uncovered'
        assert early['cut']['reason']=='history_identity_conflict';assert not cases['source absent; note retained']['negativeRow']['sourceVerified'] and not cases['source verified; note absent']['negativeRow']['noteEditObserved']
        rep['worksheet']={'finding':x['finding'],'proofSHA256':H(data),'proofBytes':len(data),'freshByteComparison':True,'equalObservableRecords':len(st),'ordinaryEntry':2,'changedEntry':3,'ordinaryAndLateTranscript':normal['transcript'],'earlierTranscript':early['transcript'],'r5OldOracleMatched':sum(r['oldMatched'] for r in x['schedules'][:7]),'jointUnsupportedRowsWithheld':len(cases),'publishedAndDiagnosticDigests':None,'physicalFirstBytesProved':False}
        rep['gitAfter']=state();assert rep['gitBefore']==rep['gitAfter'];manifest(A,am,29);manifest(B,bm,3)
    assert not t.exists();rep['privateSourceWorkspaceRemoved']=True;rep['parentOfflineChecksPassed']=True
except Exception as exc:
    import traceback
    rep['error']=type(exc).__name__+': '+str(exc)[:1000];rep['lastFrame']=str(traceback.extract_tb(exc.__traceback__)[-1]);
finally:
    rep['endedUTC']=stamp();put(o/'receipt.json',(json.dumps(rep,indent=2)+'\n').encode('utf8'));print(str(o/'receipt.json'),json.dumps({k:rep.get(k) for k in ('parentOfflineChecksPassed','physicalAllowance','runs','error','lastFrame')}),sep='\n')
sys.exit(0 if rep['parentOfflineChecksPassed'] else 2)
