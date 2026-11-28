"""Reproduce the two R5 adverse reviews. Offline diagnostics, never a packaging gate."""
import concurrent.futures, datetime, hashlib, json, os, shutil, stat, subprocess, sys, tempfile, uuid
from pathlib import Path

assert __debug__ and sys.flags.isolated and sys.dont_write_bytecode and len(sys.argv)==1
O=Path(__file__).resolve().parent; D=O.parent; P=D.parents[2]; W=P/'motion-integration'; I=D/'r5-independent'; M=D/'r5-pricing/final/mini'; stem=O/'runs/86dd4a52-6d54-4b52-a4aa-7fdbc085024f/receipt.json'; scratch=Path('C:/Users/Asus/AppData/Local/hermes/cache/scratch')
H=lambda b: hashlib.sha256(b).hexdigest(); now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat(); rev='048d12980ee8e27a6464d7ff27761f911294d46f'
assert os.name=='nt' and shutil.disk_usage(scratch).free>1342177280+(8<<20)
pins={stem:'1cdcd564dcc837ada7ccea45e5b0bb29e3546fa5e8839fc29053042dd01696b7'}
pins.update({O/'WORKTREE-HOLD-20261128T155746Z.json':'957b9baf099ba37d630e8f472cac76c3e7d95b22986a86783808d39077bae887', I/'pricing/REVIEW.md':'ed1f535d95e605fb00665cba821488a478c2d121de4758dd2d8f44e830560008',I/'pricing/run.py':'dffb91969934af927879b0425ff6a1394b52b0a1e74e226d25b44ebc406a8662',I/'pricing/reach.cjs':'fc65ec4523931aaa02abf40fad71988f5f90a562ade203b8332023b8b2272d5d',I/'pricing/reach.log':'fef0a88f0ed61dfd5dd4491c63fe44cf676b8b0edf670796575a7e7d4f79b37c',I/'pricing/r4-check.log':'766c37d75f3a7ba20a29a5a0185671775b3456427ec86187d50ac5a0ae67bcb1',I/'worksheet/REVIEW.md':'9b7721a6ea7cc472c25c78aaff0cd057354946be29d02f387a679fe9b573ad1c',I/'worksheet/probe.py':'2c1bfa3218deeb507790a13cda9ad141c77a542963923e233ff52c5338dfe48d',I/'worksheet/observed.json':'b60fda7236aedf7706b14c26e82da6dd01ff049d5338780e64c0ea8ed277423f',M/'src/astro/pricing-first.ts':'b567b2841f9601a3c38a01c4cbd0cad4dbed658c57faf68a2d3aeeaccdc5e723',W/'dist/client/pricing/index.html':'b7ded2e8c1dfbd4b0279f59cceafdc30ae046f1210ab7aaad1fb8820760729c6'})

def checked(p):
    assert P in p.parents and not any(q.lstat().st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT for q in (p,*p.parents)),p
    return p.read_bytes()
def verify():
    for path,digest in pins.items():assert len(digest)==64 and H(checked(path))==digest,path.name
def once(b,old,new): assert b.count(old)==1,old;return b.replace(old,new,1)

o=O/'review-runs'/str(uuid.uuid4());o.mkdir(parents=True,exist_ok=False); rep={'startedUTC':now(),'revision':rev,'scope':'Two in-process independent failure probes; no browser gesture, build, install, package or publish. No clean-worktree claim.','bothReproduced':False,'physicalAllowance':False,'runs':{}};print('RUN',o,flush=True)
try:
    verify();prior=json.loads(checked(stem));assert prior['revision']==rev and prior['qualifiedOfflineOnly']
    for k,v in prior['pins'].items():
        q=P/k;assert q not in pins or pins[q]==v;pins[q]=v
    verify();rep['pins']={k.relative_to(P).as_posix():v for k,v in pins.items()}; hold=json.loads(checked(O/'WORKTREE-HOLD-20261128T155746Z.json'));upper={'PATH','SYSTEMROOT','WINDIR','SYSTEMDRIVE','COMSPEC','PATHEXT','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE','PROGRAMFILES','PROGRAMFILES(X86)','COMMONPROGRAMFILES','COMMONPROGRAMFILES(X86)'}
    with tempfile.TemporaryDirectory(dir=scratch,prefix='nt-r5-review-') as tt:
        temp=Path(tt);env={k.upper():v for k,v in os.environ.items() if k.upper() in upper};assert Path(env['SYSTEMROOT']).is_absolute() and env['SYSTEMDRIVE'].lower()==W.drive.lower()
        for sub in ('home','tmp','appdata','localappdata'): (temp/sub).mkdir()
        env.update(HOME=str(temp/'home'),USERPROFILE=str(temp/'home'),TMP=str(temp/'tmp'),TEMP=str(temp/'tmp'),TMPDIR=str(temp/'tmp'),APPDATA=str(temp/'appdata'),LOCALAPPDATA=str(temp/'localappdata'),XDG_CACHE_HOME=str(temp/'home'),XDG_CONFIG_HOME=str(temp/'home'),CI='true',ASTRO_TELEMETRY_DISABLED='1',NPM_CONFIG_OFFLINE='true',NODE_DISABLE_COMPILE_CACHE='1',NO_UPDATE_NOTIFIER='1',DO_NOT_TRACK='1',WRANGLER_SEND_METRICS='false',CLOUDFLARE_CF_FETCH_ENABLED='false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV='false',PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD='1',GIT_OPTIONAL_LOCKS='0',GIT_TERMINAL_PROMPT='0',NODE_PATH=(W/'node_modules').as_posix(),NT_R5_SOURCE=str(W),NT_R5_EVIDENCE=str(D))
        env['NODE_OPTIONS']=' '.join('--require="'+v.as_posix()+'"' for v in (W/'scripts/astro/loopback-only.cjs',D/'r4-parent/no-sockets.cjs'))
        def git(cwd,*args):return subprocess.run(['git','--no-optional-locks','-C',str(cwd),*args],cwd=temp,env=env,capture_output=True,check=True,timeout=12).stdout
        def state():
            assert git(W,'rev-parse','HEAD').decode().strip()==rev and not git(W,'remote').strip() and not git(W,'diff','--no-ext-diff','--name-only','HEAD','--').strip()
            x=git(W,'status','--porcelain=v1','--branch').decode().splitlines();assert x in ([hold['git']['status'][0]],hold['git']['status']);return x
        rep['gitBefore']=state(); mini=temp/'from-git';mini.mkdir();
        paths=sorted(q.relative_to(M).as_posix() for q in M.rglob('*') if q.is_file() and (q.relative_to(M).parts[0] in ('src','shared') or q.relative_to(M).as_posix() in ('tsconfig.json','tests/astro/pricing_cold.test.mjs')));assert len(paths)==35
        tracked=set(git(W,'ls-tree','-r','--name-only',rev,'--','src','shared','tests/astro/pricing_cold.test.mjs','tsconfig.json').decode().splitlines());
        for f in paths:
            if f in tracked:
                dest=mini/f;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(git(W,'show',rev+':'+f))
        for f in (D/'r4-pricing/pricing.patch',D/'r5-pricing/pricing.patch'):
            flags=('-c','core.autocrlf=false','apply','--no-index','--whitespace=error-all');git(mini,*flags,'--check',str(f));git(mini,*flags,str(f))
        assert {q.relative_to(mini).as_posix():H(q.read_bytes()) for q in mini.rglob('*') if q.is_file()}=={n:H(checked(M/n)) for n in paths};rep['verifiedR5SourceFiles']=len(paths)
        # Relocate path bindings, not the oracle. The published wrapper uses the application as process cwd and omits SystemDrive. Do neither.
        up=once(checked(D/'r5-pricing/probe.cjs'),b'W=process.cwd(),',b'W=process.env.NT_R5_SOURCE,');(temp/'up.cjs').write_bytes(up)
        reach=once(checked(I/'pricing/reach.cjs'),b"W=process.cwd(),D=p.resolve(__dirname,'../..'),up=p.join(D,baseline?'r4-independent/pricing/probe.cjs':'r5-pricing/probe.cjs')",b"W=process.env.NT_R5_SOURCE,D=process.env.NT_R5_EVIDENCE,up=p.join(__dirname,'up.cjs')")
        reach=once(reach,pins[D/'r5-pricing/probe.cjs'].encode(),H(up).encode());(temp/'reach.cjs').write_bytes(reach);rep['locatorOnlyAdaptations']={'up':H(up),'reach':H(reach),'cwdAndHomePrivate':True,'systemDriveRetained':True}
        def capture(label,cmd):
            z=subprocess.run(cmd,cwd=temp,env=env,capture_output=True,timeout=50);assert len(z.stdout)+len(z.stderr)<32768
            (o/(label+'.stdout')).write_bytes(z.stdout);(o/(label+'.stderr')).write_bytes(z.stderr);return z
        with concurrent.futures.ThreadPoolExecutor(2) as pool:
            fs=[pool.submit(capture,'pricing',[shutil.which('node'),str(temp/'reach.cjs'),'r5']),pool.submit(capture,'worksheet',[sys.executable,'-I','-B',str(I/'worksheet/probe.py')])];price,worksheet=[x.result() for x in fs]
        for label,z,path in [('pricing',price,I/'pricing/reach.log'),('worksheet',worksheet,I/'worksheet/observed.json')]:
            rep['runs'][label]={'exit':z.returncode,'bytes':len(z.stdout),'stdoutSha256':H(z.stdout),'stderrBytes':len(z.stderr),'archivedBytesEqual':z.stdout==checked(path)}
        rep['gitAfter']=state(); assert rep['gitBefore']==rep['gitAfter']; verify(); assert all(z.returncode==1 and not z.stderr for z in (price,worksheet)),rep['runs'];assert all(r['archivedBytesEqual'] for r in rep['runs'].values()),rep['runs']
        lines=price.stdout.splitlines();assert lines[-1]==b'Failed focus checkpoints: 4'; prices=[json.loads(l) for l in lines[:-1]];bad=[a for a in prices if a['bad']];assert len(prices)==6 and len(bad)==1 and bad[0]['mode']=='unfocused:quote' and bad[0]['partial'] and len(bad[0]['bad'])==4
        href='/contact/?service=branding-design&offering=brand-strategy&package=Complete#project-brief'; early=bad[0];full=next(a for a in prices if a['mode']=='unfocused:quote' and not a['partial']);assert [v[1] for v in early['phases']]==[href,'BODY','BODY','BODY','BODY'] and all(v[1]==href for v in full['phases']);assert not early['compareFocusEvents'] and not full['compareFocusEvents']; rep['pricing']={'matchedSchedules':5,'totalSchedules':6,'failingMode':'unfocused:quote at parser cut','link':href,'partialFocus':[v[1] for v in early['phases']],'fullyParsedFocus':[v[1] for v in full['phases']],'failureCheckpointsInSameSchedule':4}
        y=json.loads(worksheet.stdout);assert y['passed']==6 and y['total']==7 and not y['auditDeniedAttempts'];errors=[r for r in y['rows'] if not r['match']];assert len(errors)==1;late=errors[0];bar=next(v for v in y['rows'] if v['case']=='same-URL history change before last history read');assert late['case']=='same-URL history change' and not late['sameEntry'] and late['unchangedURL'] and late['historyEntries']==2
        assert late['observed']['accepted'] and late['observed']['state']=='VERIFIED' and late['observed']['rowSha']==late['observed']['diagnosticSha'] and late['serializedRowSHA256']=='a74c28240488c02c25926e96d3aebb496adfefe7bc747893d4dcadf1e9463385';assert bar['observed']['state']=='UNVERIFIED' and bar['observed']['rowSha'] is bar['observed']['diagnosticSha'] is None and not bar['observed']['accepted']; rep['worksheet']={'matchedSchedules':6,'totalSchedules':7,'sameURL':True,'currentEntryChanged':True,'beforeLastRead':bar['observed'],'duringDetach':late['observed'],'wronglyAcceptedRow':late['serializedRowSHA256'],'realPopup':False}
    assert not temp.exists();rep['privateWorkspaceRemoved']=True;rep['bothReproduced']=True
except Exception as e:rep['error']=repr(e)[:500]
finally:
    rep['endedUTC']=now();(o/'receipt.json').write_text(json.dumps(rep,indent=2)+'\n',encoding='utf8');print(json.dumps({k:v for k,v in rep.items() if k not in ('pins','pricing','worksheet')}),flush=True)
sys.exit(0 if rep['bothReproduced'] else 2)
