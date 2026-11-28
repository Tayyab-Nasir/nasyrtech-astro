"""Offline R6 replay. Use python -I -B; never launch a command in the integration worktree."""
import concurrent.futures, datetime, hashlib, json, os, re, shutil, stat, subprocess, sys, tempfile, time
from pathlib import Path
assert __debug__ and sys.flags.isolated and sys.dont_write_bytecode and os.name=='nt'
O=Path(__file__).resolve().parent; D=O.parent; P=D.parents[2]; W=P/'motion-integration'; F=D/'r5-pricing'; M=F/'final/mini'; I=D/'r5-independent/pricing'; rev='048d12980ee8e27a6464d7ff27761f911294d46f'; source='src/astro/pricing-first.ts'; h=lambda b:hashlib.sha256(b).hexdigest()
assert len(sys.argv) in (2,3) and sys.argv[1] in ('red','green')
mode=sys.argv[1]; label=sys.argv[2] if len(sys.argv)==3 else mode; assert re.fullmatch('[a-z0-9-]{1,32}',label)
assert Path.cwd()==O and O.name=='r6-pricing'; logs=O/'logs'/label; logs.mkdir(parents=True,exist_ok=False)
def read(p):
    assert P in p.parents and not any(q.lstat().st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT for q in (p,*p.parents)),p
    return p.read_bytes()
def once(b,a,c): assert b.count(a)==1 and c not in b; return b.replace(a,c,1)
def put(p,b): p.parent.mkdir(parents=True,exist_ok=True); p.write_bytes(b)
def allocated():return sum((q.stat().st_size+4095)//4096*4096 for q in O.rglob('*') if q.is_file())
def room():
    n=allocated(); assert n<2*1024**2-65536 and shutil.disk_usage(O).free>1342177280+2*1024**2,(n,shutil.disk_usage(O).free);return n
receipt=D/'r5-parent/review-runs/03f5adf5-10c2-4e15-9151-1e21f23acdf1/receipt.json'; raw=read(receipt);assert h(raw)=='4a3259231575bf1ff08f371ab7ab733b9b21270784b06b9db6509e993a6474a5'; prior=json.loads(raw);assert prior['bothReproduced'] and prior['revision']==rev
pins=prior['pins']; checked=lambda p: verified(p,pins[p.relative_to(P).as_posix()]);
def verified(p,sha):
    b=read(p);assert h(b)==sha,p;return b
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat(); rep={'mode':mode,'startedUTC':now(),'revision':rev,'parentReceiptSha256':h(raw),'runs':{},'ok':False}; t0=time.monotonic();room()
try:
 with tempfile.TemporaryDirectory(prefix='private-',dir=O) as name:
    t=Path(name); mini=t/'mini';mini.mkdir();env={k.upper():v for k,v in os.environ.items() if k.upper() in ('PATH','SYSTEMROOT','WINDIR','SYSTEMDRIVE','COMSPEC','PATHEXT','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE','PROGRAMFILES','PROGRAMFILES(X86)','COMMONPROGRAMFILES','COMMONPROGRAMFILES(X86)')};assert Path(env['SYSTEMROOT']).is_absolute() and Path(env['WINDIR']).is_absolute() and env['SYSTEMDRIVE'].lower()==W.drive.lower()
    for n in ('home','tmp','appdata','localappdata'):(t/n).mkdir()
    env.update(HOME=str(t/'home'),USERPROFILE=str(t/'home'),TMP=str(t/'tmp'),TEMP=str(t/'tmp'),TMPDIR=str(t/'tmp'),APPDATA=str(t/'appdata'),LOCALAPPDATA=str(t/'localappdata'),XDG_CACHE_HOME=str(t/'home'),XDG_CONFIG_HOME=str(t/'home'),CI='true',ASTRO_TELEMETRY_DISABLED='1',NPM_CONFIG_OFFLINE='true',NODE_DISABLE_COMPILE_CACHE='1',NO_UPDATE_NOTIFIER='1',DO_NOT_TRACK='1',WRANGLER_SEND_METRICS='false',CLOUDFLARE_CF_FETCH_ENABLED='false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV='false',PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD='1',GIT_OPTIONAL_LOCKS='0',GIT_TERMINAL_PROMPT='0',GIT_CONFIG_NOSYSTEM='1',NODE_PATH=(W/'node_modules').as_posix(),R4_MODULES=(W/'node_modules').as_posix(),NT_R5_SOURCE=str(W),NT_R5_EVIDENCE=str(D),NT_R6_MINI=str(mini),NT_R6_UP=str(t/'up.cjs'))
    guards=[W/'scripts/astro/loopback-only.cjs',D/'r4-parent/no-sockets.cjs'];[checked(p) for p in guards]; req=lambda p:'--require="'+p.as_posix()+'"';env['NODE_OPTIONS']=' '.join(map(req,guards));node=shutil.which('node'); assert node
    def git(root,*args):return subprocess.run(['git','--no-optional-locks','-C',str(root),*args],cwd=t,env=env,capture_output=True,check=True,timeout=10).stdout
    def state():return [git(W,'rev-parse','HEAD').decode().strip(),git(W,'diff','--no-ext-diff','--name-only','HEAD','--').decode(),git(W,'diff','--cached','--no-ext-diff','--name-only','--').decode()]
    assert state()==[rev,'','']; assert h(checked(M/source))=='b567b2841f9601a3c38a01c4cbd0cad4dbed658c57faf68a2d3aeeaccdc5e723';checked(W/'dist/client/pricing/index.html');checked(D.parent/'publication/pricing-fixture.json')
    up=once(checked(F/'probe.cjs'),b'W=process.cwd(),',b'W=process.env.NT_R5_SOURCE,'); assert h(up)==prior['locatorOnlyAdaptations']['up']; reach=once(checked(I/'reach.cjs'),b"W=process.cwd(),D=p.resolve(__dirname,'../..'),up=p.join(D,baseline?'r4-independent/pricing/probe.cjs':'r5-pricing/probe.cjs')",b"W=process.env.NT_R5_SOURCE,D=process.env.NT_R5_EVIDENCE,up=p.join(__dirname,'up.cjs')"); original_up=h(checked(F/'probe.cjs')).encode(); red_reach=once(reach,original_up,h(up).encode());assert h(red_reach)==prior['locatorOnlyAdaptations']['reach']
    before={p.relative_to(M).as_posix():h(read(p)) for p in M.rglob('*') if p.is_file()}; paths=sorted(k for k in before if k.startswith(('src/','shared/')) or k in ('tests/astro/pricing_cold.test.mjs','tsconfig.json'));assert len(paths)==35
    if mode=='green':
        known=set(git(W,'ls-tree','-r','--name-only',rev,'--','src','shared','tsconfig.json','tests/astro/pricing_cold.test.mjs').decode().splitlines())
        for k in paths:
            if k in known:put(mini/k,git(W,'show',rev+':'+k))
        flags=('-c','core.autocrlf=false','apply','--no-index','--whitespace=error-all')
        for patch in (D/'r4-pricing/pricing.patch',F/'pricing.patch',O/'pricing.patch'):
            if patch.parent!=O:checked(patch)
            else:assert all(h(read(mini/k))==before[k] for k in paths);assert b'\r' not in read(patch)
            git(mini,*flags,'--check',str(patch));git(mini,*flags,str(patch))
        after={q.relative_to(mini).as_posix():h(read(q)) for q in mini.rglob('*') if q.is_file()};assert set(after)==set(paths) and [k for k in paths if before[k]!=after[k]]==[source];rep['source']={'files':len(paths),'changed':[source],'old':before[source],'new':after[source],'patch':h(read(O/'pricing.patch')),'strictThreePatchSequence':True}
        up=once(up,b"M=p.join(D,'r5-pricing/final/mini')",b'M=process.env.NT_R6_MINI');
    put(t/'up.cjs',up);reach=once(reach,original_up,h(up).encode());put(t/'reach.cjs',reach);rep['locatorOnly']={'up':h(up),'reach':h(reach)}
    def run(key,args,expected,cwd=t,bridge=False):
        ee=dict(env);ee['NODE_OPTIONS']+=(' '+req(t/'resolve.cjs') if bridge else '');assert cwd==t or t in cwd.parents
        z=subprocess.run([node,*map(str,args)],cwd=cwd,env=ee,capture_output=True,timeout=95);assert len(z.stdout)+len(z.stderr)<98304
        for ext,data in [('stdout',z.stdout),('stderr',z.stderr)]:put(logs/(key+'.'+ext),data)
        rep['runs'][key]={'rc':z.returncode,'stdoutBytes':len(z.stdout),'stdoutSha256':h(z.stdout),'stderrBytes':len(z.stderr),'stderrSha256':h(z.stderr)};print(key,z.returncode,len(z.stdout),len(z.stderr),flush=True); assert z.returncode==expected,(key,z.returncode,expected,z.stderr[-500:]);return z.stdout
    def schedules():
        b=run('reviewer',[t/'reach.cjs','r5'],int(mode=='red'));lines=b.splitlines();rows=[json.loads(x) for x in lines[:-1]];bad=[x for x in rows if x['bad']];assert len(rows)==6 and len(bad)==int(mode=='red') and not rep['runs']['reviewer']['stderrBytes'];assert lines[-1]==b'Failed focus checkpoints: '+(b'4' if mode=='red' else b'0');
        if mode=='red':assert b==checked(I/'reach.log') and h(b)==prior['runs']['pricing']['stdoutSha256']
        rep['reviewerMatched']=len(rows)-len(bad)
    def cases():
        b=run('regression',[O/'regression.cjs'],int(mode=='red')); rows=[json.loads(l) for l in b.splitlines()]; assert len(rows)==len({r['name'] for r in rows})==21 and not rep['runs']['regression']['stderrBytes'];assert sum(bool(r['bad']) for r in rows)==(10 if mode=='red' else 0);rep['supplemental']={'total':len(rows),'passed':sum(not r['bad'] for r in rows),'failed':[r['name'] for r in rows if r['bad']]}
    jobs=[schedules,cases]
    if mode=='green':
        put(t/'resolve.cjs',once(checked(F/'resolve.cjs'),b'/r5-pricing/',b'/r6-pricing/'));put(t/'bridge.mjs',checked(F/'bridge.mjs'));suite=verified(M/'tests/astro/independent.test.mjs',pins[(D/'r4-pricing/final/mini/tests/astro/independent.test.mjs').relative_to(P).as_posix()]);
        for folder,rel in [('visitor-qa','runs/first-native-quote-88abdf57/result.json'),('publication','pricing-fixture.json')]:
            suite=once(suite,('../../../../../../'+folder+'/'+rel).encode(),(D.parent/folder/rel).as_uri().encode())
        put(mini/'tests/astro/independent.test.mjs',suite);put(mini/'measure.mjs',verified(M/'measure.mjs',pins[(D/'r4-pricing/final/mini/measure.mjs').relative_to(P).as_posix()]));
        def broad():
            b=run('broad',[t/'up.cjs'],0);assert b==checked(F/'green.log');rep['frozen']=json.loads(b.splitlines()[0].split(b' ',1)[1]);
        def suitecheck():
            b=run('suite',['--test','--test-reporter=spec','tests/astro/independent.test.mjs'],0,mini,True);stats={k:int(n) for k,n in re.findall(r'\b(tests|pass|fail|cancelled|skipped|todo) (\d+)\s*$',b.decode(),re.M)};assert stats=={'tests':53,'pass':53,'fail':0,'cancelled':0,'skipped':0,'todo':0},stats;rep['suite']=stats
        def size():
            b=run('size',['measure.mjs'],0,mini,True);r=json.loads(next(l[6:] for l in b.splitlines() if l.startswith(b'after ')));base=json.loads(next(l[6:] for l in read(F/'size.log').splitlines() if l.startswith(b'after ')));rep['size']={'r5':base,'r6':r,'delta':{k:[v-y for v,y in zip(r[k],base[k])] for k in r}}
        def types():
            b=run('types',[O/'target-types.cjs'],0);assert b.strip()==b'Targeted pricing-first.ts diagnostics: 0'
        jobs.extend([broad,suitecheck,size,types]);
    rep['privateAllocatedBeforeRuns']=room()
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        tasks=[pool.submit(job) for job in jobs];[f.result() for f in tasks]
    assert state()==[rev,'',''];assert all(h(read(M/k))==v for k,v in before.items());rep['unchangedR5Mini']=True;rep['trackedIndexUnchanged']=True;rep['privateAllocatedAfterRuns']=room()
 rep['ok']=True
except Exception as e:rep['error']=repr(e)[:1500]
finally:
 rep['endedUTC']=now();rep['seconds']=round(time.monotonic()-t0,2);put(logs/'receipt.json',(json.dumps(rep,indent=2)+'\n').encode());print(json.dumps(rep),flush=True)
sys.exit(0 if rep['ok'] else 2)
