"""One read-only R6 trial-fitness witness. Launch here with python -I -B run.py."""
from pathlib import Path
import datetime, hashlib, json, os, re, shutil, stat, subprocess, sys, tempfile, time
assert __debug__ and sys.flags.isolated and sys.dont_write_bytecode and os.name == 'nt'
O=Path(__file__).resolve().parent; D=O.parents[1]; P=D.parents[2]; W=P/'motion-integration'; M=D/'r5-pricing/final/mini'
assert Path.cwd()==O and O==D/'r6-parent/decision-bfd42c6c-5155-4003-b95c-873c17ee057c'
rev='048d12980ee8e27a6464d7ff27761f911294d46f'; src='src/astro/pricing-first.ts'
h=lambda b:hashlib.sha256(b).hexdigest()
def safe(p):
    assert P in p.parents and not any(x.lstat().st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT for x in (p,*p.parents)),p
    return p.read_bytes()
def pin(p,d):
    b=safe(p); assert h(b)==d,p; return b
def put(p,b):
    assert O in p.parents; p.parent.mkdir(parents=True,exist_ok=True); p.write_bytes(b)
def size():return sum((f.stat().st_size+4095)//4096*4096 for f in O.rglob('*') if f.is_file())
assert size()<2*1024**2-600000 and shutil.disk_usage(O).free>1342177280+2*1024**2
r6=D/'r6-pricing'; old=D/'r5-independent/pricing'; parent=D/'r5-parent/review-runs/03f5adf5-10c2-4e15-9151-1e21f23acdf1/receipt.json'
parent_data=json.loads(pin(parent,'4a3259231575bf1ff08f371ab7ab733b9b21270784b06b9db6509e993a6474a5')); assert parent_data['revision']==rev and parent_data['runs']['pricing']['exit']==1
for name in ('REVIEW.md','reach.cjs','reach.log'):
    f=old/name;pin(f,parent_data['pins'][f.relative_to(P).as_posix()])
manifest=pin(r6/'SHA256SUMS.txt','8d54b6ba8e6d23ce0438846897e76df37d614f45986c3dba5a53ad816cc3fde9').decode().splitlines()
for row in manifest:
    sha,rel=row.split('  '); assert all(s not in ('.','..') for s in Path(rel).parts) and not Path(rel).is_absolute(); pin(r6/rel,sha)
receipt=json.loads(safe(r6/'logs/green/receipt.json')); assert receipt['ok'] and receipt['revision']==rev
pin(W/'dist/client/pricing/index.html',receipt['frozen']['page']); pin(D/'r5-pricing/probe.cjs','88aea03ab614b89d4a6207ebe116b530a5a28e84c46d316bdd957b2e04fc8f65')
patches=[D/'r4-pricing/pricing.patch',D/'r5-pricing/pricing.patch',r6/'pricing.patch']; sha=['27b8151e63a4dd46035d98a4b2e58ad36534da96c80e955c49bbabe2a4ba08f1','19b1c0b76bd070ed666a41e3262c7bbd505825f3b409b22b7ca006292c5a7944','237c7d54d0a6d390bf9203504c8b0f02c45136d85f9018a5ed3f96370071d25c']; [pin(f,s) for f,s in zip(patches,sha)]
label=sys.argv[1] if len(sys.argv)==2 else 'independent'; assert len(sys.argv)<=2 and re.fullmatch('[a-z][a-z0-9-]{0,30}',label); output=O/'runs'/label;output.mkdir(parents=True,exist_ok=False)
started=time.monotonic(); now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat(); print('start',now(),flush=True)
with tempfile.TemporaryDirectory(prefix='private-',dir=O) as tmp:
    T=Path(tmp); mini=T/'mini'; mini.mkdir(); env={k.upper():v for k,v in os.environ.items() if k.upper() in ('PATH','SYSTEMROOT','WINDIR','SYSTEMDRIVE','COMSPEC','PATHEXT','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE','PROGRAMFILES','PROGRAMFILES(X86)','COMMONPROGRAMFILES','COMMONPROGRAMFILES(X86)')}
    assert Path(env['SYSTEMROOT']).is_absolute() and Path(env['SYSTEMROOT']).drive.lower()==env['SYSTEMDRIVE'].lower()==W.drive.lower()
    for n in ('home','temp','appdata','localappdata'):(T/n).mkdir()
    env.update(HOME=str(T/'home'),USERPROFILE=str(T/'home'),APPDATA=str(T/'appdata'),LOCALAPPDATA=str(T/'localappdata'),TMP=str(T/'temp'),TEMP=str(T/'temp'),TMPDIR=str(T/'temp'),XDG_CACHE_HOME=str(T/'home'),XDG_CONFIG_HOME=str(T/'home'),CI='true',ASTRO_TELEMETRY_DISABLED='1',NPM_CONFIG_OFFLINE='true',NODE_DISABLE_COMPILE_CACHE='1',NO_UPDATE_NOTIFIER='1',DO_NOT_TRACK='1',WRANGLER_SEND_METRICS='false',CLOUDFLARE_CF_FETCH_ENABLED='false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV='false',PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD='1',GIT_OPTIONAL_LOCKS='0',GIT_TERMINAL_PROMPT='0',GIT_CONFIG_NOSYSTEM='1',NODE_PATH=str(W/'node_modules'),NT_W=str(W),NT_D=str(D),NT_M=str(mini),NT_GUARD=str(T/'loopback-only.cjs'))
    def git(root,*args):
        return subprocess.run(['git','--no-optional-locks','-C',str(root),*args],cwd=T,env=env,capture_output=True,check=True,timeout=12).stdout
    def state():
        paths=['.',':(exclude,glob)**/.env*',':(exclude,glob)**/.wrangler/**',':(exclude,glob)**/%SystemDrive%/**']; assert git(W,'rev-parse','HEAD').decode().strip()==rev
        for extra in ([],['--cached']): assert not git(W,'diff',*extra,'--no-ext-diff','--name-only','HEAD','--',*paths)
    state(); guards=[T/'loopback-only.cjs',D/'r4-parent/no-sockets.cjs']; g=git(W,'show',rev+':scripts/astro/loopback-only.cjs'); assert h(g)=='a59ab97881623f825864cb1716884b37393f23b21d4d6cd8b1922e887b9bd5fb'; put(guards[0],g);pin(guards[1],'2cb8a5bbb7cd2ea2aba298d87c20f9e56eb5be35d71cf77cbd314badc81b57f0')
    env['NODE_OPTIONS']=' '.join('--require="'+p.as_posix()+'"' for p in guards)
    paths=sorted([p.relative_to(M).as_posix() for sub in ('src','shared') for p in (M/sub).rglob('*') if p.is_file()]+['tsconfig.json','tests/astro/pricing_cold.test.mjs']); assert len(paths)==35
    basefiles=set(git(W,'ls-tree','-r','--name-only',rev,'--','src','shared','tsconfig.json','tests/astro/pricing_cold.test.mjs').decode().splitlines())
    for f in paths:
        if f in basefiles: put(mini/f,git(W,'show',rev+':'+f))
    flags=['-c','core.autocrlf=false','apply','--no-index','--whitespace=error-all']
    for i,f in enumerate(patches):
        if i==2: assert all(safe(mini/k)==safe(M/k) for k in paths)
        git(mini,*flags,'--check',str(f));git(mini,*flags,str(f))
    actual={p.relative_to(mini).as_posix() for p in mini.rglob('*') if p.is_file()};assert set(paths)==actual and [k for k in paths if safe(mini/k)!=safe(M/k)]==[src];pin(mini/src,'afe04d6ee180f09a52b218fadb5afa1aef95d4f2c606b2f91352ecf81f93d756')
    before=size(); assert before<2*1024**2-131072
    node=shutil.which('node'); assert node; z=subprocess.run([node,str(O/'landing.cjs')],cwd=T,env=env,capture_output=True,timeout=45)
    assert len(z.stdout)+len(z.stderr)<65536
    put(output/'observed.ndjson',z.stdout); put(output/'node.stderr',z.stderr); after=size(); assert after<2*1024**2; state()
    facts={'label':label,'revision':rev,'manifestEntries':len(manifest),'sourceFiles':len(paths),'nodeExit':z.returncode,'stdoutBytes':len(z.stdout),'stdoutSha256':h(z.stdout),'stderrBytes':len(z.stderr),'stderrSha256':h(z.stderr),'allocatedBefore':before,'allocatedAfter':after,'preloads':[h(g),h(safe(guards[1]))],'elapsedSecondsBeforeCleanup':round(time.monotonic()-started,3)}; put(output/'receipt.json',(json.dumps(facts,indent=2)+'\n').encode());print(json.dumps(facts),flush=True)
    if z.stderr:print(z.stderr.decode(errors='replace')[:1500],flush=True)
assert not T.exists(); print('end',now(),'elapsed',round(time.monotonic()-started,3),'private tree removed',flush=True); sys.exit(z.returncode)
