"""Listener-free component checks. No working-tree mutation, npm, app build, or browser."""
import hashlib, json, os, shutil, subprocess, sys
from pathlib import Path
O = Path(__file__).resolve().parent
D = O.parent
W = D.parents[2] / 'motion-integration'
R = D / 'r4-pricing'
M = O / 'final/mini'  # same depth: unmodified historical suite reads its published fixtures relatively
A = R / 'final/mini'
P = D / 'r4-independent/pricing/probe.cjs'
BASE = '048d12980ee8e27a6464d7ff27761f911294d46f'
PATCH4 = '27b8151e63a4dd46035d98a4b2e58ad36534da96c80e955c49bbabe2a4ba08f1'
PROBE = 'd6d460e6319c21c726ea207e73a7c75776ccfbf50861e203221ce77defd3e00f'
sha = lambda b: hashlib.sha256(b).hexdigest()
receipt = json.loads((D/'r4-parent/review-runs/dfc76dd3-0c20-47cc-a237-1788966a17be/receipt.json').read_bytes())
assert receipt['revision'] == BASE and receipt['runs']['pricing']['exit'] == 1
assert sha(P.read_bytes()) == PROBE and sha((R/'pricing.patch').read_bytes()) == PATCH4
assert sha((O/'pricing.patch').read_bytes()) == '19b1c0b76bd070ed666a41e3262c7bbd505825f3b409b22b7ca006292c5a7944'
for f in [P,R/'pricing.patch',D/'r4-independent/pricing/REVIEW.md',D/'r4-parent/no-sockets.cjs',W/'scripts/astro/loopback-only.cjs',W/'dist/client/pricing/index.html',D.parent/'publication/pricing-fixture.json']:
    key = str(f.relative_to(W.parent)).replace('/','\\'); assert sha(f.read_bytes()) == receipt['inputsSha256'][key], f
for folder in ['home','tmp']:
    (O/folder).mkdir(exist_ok=True)
env = dict(os.environ, HOME=str(O/'home'), USERPROFILE=str(O/'home'), TEMP=str(O/'tmp'), TMP=str(O/'tmp'), TMPDIR=str(O/'tmp'), XDG_CACHE_HOME=str(O/'home'), XDG_CONFIG_HOME=str(O/'home'), CI='true', ASTRO_TELEMETRY_DISABLED='1', DO_NOT_TRACK='1', NPM_CONFIG_OFFLINE='true', NODE_DISABLE_COMPILE_CACHE='1', GIT_OPTIONAL_LOCKS='0', NODE_PATH=(W/'node_modules').as_posix(), R4_MODULES=(W/'node_modules').as_posix())
guards = ' '.join('--require='+x.as_posix() for x in [W/'scripts/astro/loopback-only.cjs',D/'r4-parent/no-sockets.cjs'])
env['NODE_OPTIONS'] = guards

def reserve():
    available = shutil.disk_usage(O).free
    allocated = sum(((p.stat().st_size+4095)//4096)*4096 for p in O.rglob('*') if p.is_file())
    assert allocated < 2*1024**2 and available >= 1280*1024**2, (allocated,available)
    return allocated, available

def cmd(args,cwd):
    return subprocess.run(args,cwd=cwd,env=env,check=True,stdout=subprocess.PIPE).stdout

def run(name,args,cwd,expected=0,bridge=False):
    reserve(); e=dict(env); e['NODE_OPTIONS']=guards+(' --require='+(O/'resolve.cjs').as_posix() if bridge else '')
    with (O/(name+'.log')).open('wb') as out:
        rc=subprocess.run(args,cwd=cwd,env=e,stdout=out,stderr=subprocess.STDOUT,timeout=100).returncode
    print(name,'exit',rc,'expected',expected,flush=True); assert rc==expected,(name,rc); reserve()

def prepare():
    reserve(); assert cmd(['git','rev-parse','HEAD'],W).decode().strip()==BASE
    known=set(cmd(['git','ls-tree','-r','--name-only',BASE,'--','src','shared','tests/astro/pricing_cold.test.mjs','tsconfig.json'],W).decode().splitlines())
    paths=[p.relative_to(A).as_posix() for k in ('src','shared') for p in (A/k).rglob('*') if p.is_file()]+['tsconfig.json','tests/astro/pricing_cold.test.mjs']
    assert len(paths)==receipt['pricing']['sourceFilesFromGitOrPatch']==35
    M.mkdir(parents=True,exist_ok=True)
    for f in paths:
        assert not (M/f).is_symlink(); (M/f).parent.mkdir(parents=True,exist_ok=True)
        if f in known: (M/f).write_bytes(cmd(['git','show',BASE+':'+f],W))
        else: (M/f).unlink(missing_ok=True)
    apply=['git','-c','core.autocrlf=false','--no-optional-locks','apply','--no-index','--whitespace=error-all']
    for patch in [R/'pricing.patch',O/'pricing.patch']:
        cmd(apply+['--check',str(patch)],M); cmd(apply+[str(patch)],M)
        if patch.parent==R: assert all((M/f).read_bytes()==(A/f).read_bytes() for f in paths)
        print(patch.parent.name,sha(patch.read_bytes()),'strict check/apply exit 0',flush=True)
    changed=[f for f in paths if (M/f).read_bytes()!=(A/f).read_bytes()]; assert changed==['src/astro/pricing-first.ts'],changed
    for f in ['tests/astro/independent.test.mjs','measure.mjs']:
        (M/f).write_bytes((A/f).read_bytes()); assert (M/f).read_bytes()==(A/f).read_bytes()
    source=P.read_bytes(); old=b"M=p.join(D,'r4-pricing/final/mini')"; new=b"M=p.join(D,'r5-pricing/final/mini')"
    assert source.count(old)==1 and source.count(new)==0
    redirected=source.replace(old,new,1); assert redirected.replace(new,old,1)==source
    (O/'probe.cjs').write_bytes(redirected)
    hook=(R/'resolve.cjs').read_bytes(); assert hook.count(b'/r4-pricing/')==1
    (O/'resolve.cjs').write_bytes(hook.replace(b'/r4-pricing/',b'/r5-pricing/',1)); (O/'bridge.mjs').write_bytes((R/'bridge.mjs').read_bytes())
    print('35 R4 files matched; R5 changed only',changed,'redirected probe SHA-256',sha(redirected),'allocated/free',reserve(),flush=True)

def evidence(name,red):
    rows=[(s.split(' ',1)[0],json.loads(s.split(' ',1)[1])) for s in (O/(name+'.log')).read_text().splitlines()]
    pack=[v for k,v in rows if k=='PACKAGE']; assert len(pack)==1 and (pack[0]['payloads'],pack[0]['bytes'])==(84,1740771)
    comps=[v for k,v in rows if k=='COMPARE']; assert [v['partial'] for v in comps]==[True,False]
    for v in comps:
        lost=red and v['partial']; assert v['oldDetached']==v['partial'] and v['semantic']
        for phase in ['first','postTail','ready']:
            s=v[phase]; assert (s['focus'],s['expanded'],s['label'],s['rows'])==('BODY' if lost else 'Compare','true','Show the essentials',[3,4,5])
        assert v['nextFocusedActivation']==(not lost) and v['second']['expanded']==('true' if lost else 'false')
        if not lost: assert (v['second']['focus'],v['second']['label'],v['second']['rows'])==('Compare','Compare all inclusions',[3,4,4])
    assert [k for k,v in rows]==['PACKAGE','CATEGORY','COMPARE','COMPARE','MARKET'];print(name,'all phase and second-activation assertions matched')

if __name__=='__main__':
    phases=sys.argv[1:] or ['prepare','red','probe','elsewhere','suite','types','size']
    for phase in phases:
        if phase=='prepare': prepare()
        elif phase=='red': run('red',['node',str(P)],W,1); evidence('red',True)
        elif phase=='probe': run('green',['node',str(O/'probe.cjs')],W); evidence('green',False)
        elif phase=='elsewhere': run('elsewhere',['node',str(O/'elsewhere.cjs')],W)
        elif phase=='suite': run('suite',['node','--test','--test-reporter=spec','tests/astro/independent.test.mjs'],M,bridge=True)
        elif phase=='types': run('types',['node',str(R/'typecheck.cjs'),str(M)],W)
        elif phase=='size': run('size',['node','measure.mjs'],M,bridge=True)
        else: raise ValueError(phase)
