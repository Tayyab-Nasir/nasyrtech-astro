"""Parent replay of two returned R6 reviews, not a build or a worksheet collector.
Windows: from this directory, installed Python -I -B adjudicate_reviews.py.
Historical files are inputs only. Every run gets a fresh parent-owned directory.
"""
from pathlib import Path
import datetime as dt
import hashlib, json, os, re, shutil, stat, subprocess, sys, tempfile, uuid

assert __debug__ and os.name == 'nt' and sys.flags.isolated and sys.dont_write_bytecode
U=Path(__file__).resolve().parent; D=U.parent; P=D.parents[2]; W=P/'motion-integration'
assert Path.cwd()==U and U==P/'evidence/motion-release/resumed-release/r6-parent'
base='048d12980ee8e27a6464d7ff27761f911294d46f'
pins={
 'r6-independent/pricing/run.py':'068a0ba08d22ade3b20d491e12aaa719b8da4f0d30f4054bb5f9e2924e8873ca',
 'r6-independent/pricing/landing.cjs':'f50ea9ebacb6adaec0b62c301e51b0cb88cae3d7995cd3e5a4c05914b9a33c8c',
 'r6-independent/pricing/REVIEW.md':'14f3ac6eeb4ef58c446f95035bef5271051665998d04076c6206389a04a0881e',
 'r6-independent/pricing/runs/landing/receipt.json':'c1980ba2ec6f43d81a06070be617ee03ff4bc9b3e2f3397bf8f4ca13bb1bc8a0',
 'r6-independent/pricing/runs/confirmation/receipt.json':'ab53d41f71c03d0a7f6deac92249710cea9a53f6241fed399032ad9dce7afd21',
 'r6-independent/pricing/runs/landing/observed.ndjson':'73122d36376f31b1941fd79321e386acf62096f5f27ea38e66c4298000386dfd',
 'r6-independent/pricing/runs/confirmation/observed.ndjson':'73122d36376f31b1941fd79321e386acf62096f5f27ea38e66c4298000386dfd',
 'r6-independent/worksheet/score.cjs':'d2ee2e20e8b24354914c767c912998e4f9ff1d454a965cff340343553656bfa4',
 'r6-independent/worksheet/receipt.json':'014d386674f2748324ce46efafaacdff2998d914d910a93c9b2be9e164a8a392',
 'r6-independent/worksheet/REVIEW.md':'51d82add6ab5d27fa6ebfc764a997f009580770b81d4240a11b920b00497ca61',
 'r4-parent/no-sockets.cjs':'2cb8a5bbb7cd2ea2aba298d87c20f9e56eb5be35d71cf77cbd314badc81b57f0',
 'r6-parent/runs/3dbeb407-3e36-4434-baf1-31a36a708b90/receipt.json':'f0ad4371af770a2a22bc872c867fce591030357c7b625301f3960504395eba12'}
assert all(re.fullmatch(r'[0-9a-f]{64}',v) for v in pins.values())
sha=lambda b:hashlib.sha256(b).hexdigest()
def now(): return dt.datetime.now(dt.timezone.utc).isoformat()
def plain(p):
    for x in (p,*p.parents): assert not (x.lstat().st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT),x
    return p
def readpin(k):
    b=plain(D/k).read_bytes();assert sha(b)==pins[k],k;return b
for k in pins: readpin(k)
X='r6-independent/pricing/';Y='r6-independent/worksheet/'
old=json.loads(readpin('r6-parent/runs/3dbeb407-3e36-4434-baf1-31a36a708b90/receipt.json'))
assert old['parentOfflineChecksPassed'] is True and old['physicalAllowance'] is False
assert shutil.disk_usage(U).free>1342177280+2*1024**2
O=U/('decision-'+str(uuid.uuid4())); O.mkdir(exist_ok=False);plain(O)
def new(p,b):
    assert O in p.parents and not p.exists();plain(p.parent)
    with p.open('xb') as f: f.write(b)
def jbytes(d):return (json.dumps(d,indent=2,ensure_ascii=True)+'\n').encode()
rep={'job':'NT-ASTRO-1128','batch':'deleg_17769550','startedUTC':now(),'sourceRevision':base,'pins':pins,'reproduced':False,'runs':{},'packageTrialAuthorized':False,'physicalAllowance':False,'externalServiceSpendUSD':0}
allow={'PATH','SYSTEMROOT','WINDIR','SYSTEMDRIVE','COMSPEC','PATHEXT','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE','PROGRAMFILES','PROGRAMFILES(X86)','COMMONPROGRAMFILES','COMMONPROGRAMFILES(X86)'}
try:
 with tempfile.TemporaryDirectory(prefix='sandbox-',dir=O) as tmp:
    tmp=Path(tmp); h=tmp/'home';t=tmp/'temp';h.mkdir();t.mkdir()
    env={k.upper():v for k,v in os.environ.items() if k.upper() in allow}; assert Path(env['SYSTEMROOT']).drive.lower()==env['SYSTEMDRIVE'].lower()==W.drive.lower()
    for k in ('HOME','USERPROFILE','APPDATA','LOCALAPPDATA','XDG_CACHE_HOME','XDG_CONFIG_HOME'):env[k]=str(h)
    for k in ('TMP','TEMP','TMPDIR'):env[k]=str(t)
    env.update(GIT_OPTIONAL_LOCKS='0',GIT_TERMINAL_PROMPT='0',CI='true',ASTRO_TELEMETRY_DISABLED='1',NODE_DISABLE_COMPILE_CACHE='1',NPM_CONFIG_OFFLINE='true',DO_NOT_TRACK='1')
    def cmd(args,cwd,stdin=None,timeout=60):return subprocess.run(args,env=env,cwd=cwd,input=stdin,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=timeout)
    def state():
        d={}
        for label,args in [('head',['rev-parse','HEAD']),('status',['status','--porcelain=v1','--branch','--untracked-files=normal']),('remotes',['remote'])]:
            s=cmd(['git','--no-optional-locks','-C',str(W),*args],tmp,timeout=12); assert s.returncode==0 and not s.stderr;d[label]=s.stdout.decode().splitlines()
        assert d=={'head':[base],'status':['## build/motion-parity','?? %SystemDrive%/'],'remotes':[]},d;return d
    rep['integrationBefore']=state()
    # The single custody-directory assertion is relocated; neither the landing probe nor its assertions change.
    raw=readpin(X+'run.py'); pat=b"O==D/'r6-independent/pricing'";assert raw.count(pat)==1
    relocated=raw.replace(pat,b"O==D/'r6-parent/"+O.name.encode()+b"'");new(O/'run.py',relocated);new(O/'landing.cjs',readpin(X+'landing.cjs'))
    rep['onlyWrapperChange']={'archivedLocator':pat.decode(),'parentLocator':O.name,'relocatedSha256':sha(relocated)}
    res=cmd([sys.executable,'-I','-B',str(O/'run.py'),'parent'],O,timeout=105)
    new(O/'pricing-run.stdout',res.stdout);new(O/'pricing-run.stderr',res.stderr);rep['runs']['pricingWrapperExit']=res.returncode
    assert res.returncode==1 and not res.stderr,(res.returncode,res.stderr[-1200:])
    first=O/'runs/parent'; obs=plain(first/'observed.ndjson').read_bytes();assert not plain(first/'node.stderr').read_bytes()
    assert obs==readpin(X+'runs/landing/observed.ndjson')==readpin(X+'runs/confirmation/observed.ndjson')
    for r in [json.loads(plain(first/'receipt.json').read_bytes())]+[json.loads(readpin(X+'runs/'+a+'/receipt.json')) for a in ('landing','confirmation')]:
        assert (r['nodeExit'],r['stdoutBytes'],r['stdoutSha256'],r['stderrBytes'],r['sourceFiles'],r['manifestEntries'],r['revision'])==(1,len(obs),sha(obs),0,35,29,base)
    rows=[json.loads(x) for x in obs.splitlines()]; labels=['Toronto: respect gate, first Compare after tail','Toronto: scripted Compare at cut, no later choice','Toronto: scripted Compare at cut, later Connected','ordinary: cut','ordinary: full'];assert [r['name'] for r in rows]==labels
    url='/contact/?service=branding-design&offering=brand-strategy&package=Complete'; a=url+'#project-brief'; b=url+'&market=toronto#project-brief'; connected=b.replace('package=Complete','package=Connected')
    cases=[]
    for i,row in enumerate(rows):
        assert (row['ready'],row['compareFocusEvents'],row['quoteClicks'])==(1,0,0)
        assert row['failures']==(['scripted cut: unique context-equivalent Complete lost focus'] if i in (1,2) else [])
        ss={v['phase']:v for v in row['samples']}; pre=ss['after requested focus / before first Compare'];after=ss['immediate']; target=ss['compare targets']; adopted=ss['after React adoption']; ready=ss['inside pricing:ready']; assert len(ss)==len(row['samples']);assert target['actualOwnerWasComplete'] and target['uniqueLiveProjectedTarget']==1 and target['sameContextProjectedTarget']; assert (pre['rows'],after['rows'],pre['expanded'],after['expanded'])==('3/4/4','3/4/5','false','true')
        assert pre['focusHref']==pre['completeHref']==(b if i==0 else a); assert after['completeHref']==pre['projectedComplete']==(b if i<3 else a)
        scripted=i in (1,2); assert pre['entryInert']==scripted and (pre['entryVisibility']=='hidden')==scripted
        assert target['ownerIsBody']==scripted and target['ownerIsNewComplete']==(not scripted);assert (after['focus']=='BODY')==scripted and after['focusHref']==(None if scripted else after['completeHref'])
        assert ready['focusHref']==adopted['focusHref']==(connected if i in (0,2) else None if i==1 else a)
        if scripted:assert ss['parser tail complete']['focus']=='BODY' and not target['sameLiteralNativeTarget']
        if i in (0,2): assert ready['sameLater'] and adopted['sameLater']
        if i==0:assert ss['parser cut, no input yet']['entryInert'] and ss['parser cut, no input yet']['entryVisibility']=='hidden' and 'marker-free post-tail island matches uninstrumented same-query control' in ss
        cases.append({'case':row['name'],'matched':not row['failures'],'gateAtActivation':'inert and hidden' if scripted else 'exposed','ownedHrefBefore':pre['focusHref'],'literalHrefAfter':after['completeHref'],'ownerImmediatelyAfter':after['focus'],'ownerAtReady':ready['focus'],'ownerAfterAdoption':adopted['focus'],'projectedEquivalent':target['sameContextProjectedTarget']})
    rep['pricing']={'archivedBytesEqual':True,'stdoutSha256':sha(obs),'schedulesMatched':sum(q['matched'] for q in cases),'totalSchedules':len(cases),'uniqueFailureModes':len({e for row in rows for e in row['failures']}),'cases':cases,'nativeInputOrATTested':False,'quoteNavigationTested':False}
    # Rescore only retained worksheet JSON. No observer, driver or producer is started.
    paths=['r6-worksheet/observations.json','r5-independent/worksheet/observed.json','r5-parent/review-runs/03f5adf5-10c2-4e15-9151-1e21f23acdf1/receipt.json','r4-parent/no-sockets.cjs']; node=shutil.which('node',path=env['PATH']); assert node
    opts=['--permission','--no-addons',*['--allow-fs-read='+str(plain(D/k)) for k in paths],'--require',str(D/paths[-1]),'--input-type=commonjs','-'];z=cmd([node,*opts],tmp,readpin(Y+'score.cjs'),15)
    new(O/'worksheet-score.stdout',z.stdout);new(O/'worksheet-score.stderr',z.stderr);rep['runs']['retainedWorksheetScorerExit']=z.returncode
    assert z.returncode==0 and not z.stderr and z.stdout==readpin(Y+'receipt.json'),(z.returncode,z.stderr[-1000:])
    v=json.loads(z.stdout); refused=v['representativeRefusal'];assert (v['records'],v['originalTotal'],v['frozenR5OriginalMatches'],v['R6OriginalMatches'],v['serializedRefusals'],v['reviewerMutationChecks'])==([63,57,63,63],7,6,5,10,5)
    assert refused=={'state':'UNVERIFIED','rowSha':None,'diagnosticSha':None,'firstResponseVerified':False,'accepted':False,'sourceVerified':True,'noteEditObserved':True}
    rep['worksheet']={'retainedScorerBytesEqual':True,'stdoutSha256':sha(z.stdout),'inputs':'retained observations only; no new observation','result':v['result'],'serializedRefusals':10,'responseDigests':None,'parentAcceptances':0,'historicalOracleMatches':{'frozenR5':6,'conservativeR6':5,'denominator':7},'actualFirstDeliveryEstablished':False}
    rep['integrationAfter']=state();assert rep['integrationAfter']==rep['integrationBefore']
 assert not tmp.exists() and not list(O.glob('private-*'));rep['privateDirsRemoved']=True;rep['reproduced']=True
except Exception as e:
 rep['error']=repr(e)[:1500]
finally:
 rep['endedUTC']=now();new(O/'receipt.json',jbytes(rep));print(str(O/'receipt.json')); print(json.dumps({k:rep[k] for k in ('reproduced','runs','packageTrialAuthorized','physicalAllowance')},sort_keys=True));
 if not rep['reproduced']: print(rep.get('error','unknown error'))
sys.exit(0 if rep['reproduced'] else 2)
