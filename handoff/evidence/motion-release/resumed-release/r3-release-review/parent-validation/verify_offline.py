"""Parent replay of two unapplied R3 patches. No application writes, installs or browser."""
from __future__ import annotations
import concurrent.futures as futures, hashlib, json, os, re, shutil, stat, subprocess, sys, uuid
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
D = HERE.parents[1]; R = D/'integration-r2'; E = D.parent; P = E.parents[1]; W = P/'motion-integration'
REV = '048d12980ee8e27a6464d7ff27761f911294d46f'
BUILD = '459d6acdbbcbbe07970eb115c1d200e87c613a09a615148f56784586a3faf3b3'
RP = R/'r3-pricing-work'; RW = R/'r3-witness-work'; MINI = RP/'mini'; WT = RW/'apply-check'; BASE = R/'parent-review/runs/232500db-0179-4814-bd52-62b9850324ea/result.json'
PRICING = {'src/astro/pricing-first.ts','src/astro/pricing-native.ts','src/astro/pricing-views.server.ts','src/pages/[...path].astro','tests/astro/pricing_cold.test.mjs'}
WORKSHEET = {'tests/astro/worksheet_first_browser.py','tests/astro/native_popup_witness_test.py','tests/astro/native_popup_channel.py'}
PATCHES = [(RP/'pricing.patch','88d2403997f696721183baed3f36420be5d58304df813591185584aeb2812b8b',PRICING),(RW/'request-bound-witness.patch','278b6708fd445534b1c1cffae60032b3d2dc7a41e8cf8ae5f5fc05fc87c54b23',WORKSHEET)]
H = lambda b:hashlib.sha256(b).hexdigest(); norm=lambda s:s.replace(b'\r\n',b'\n'); utc=lambda:datetime.now(timezone.utc).isoformat()
env={**os.environ,'GIT_OPTIONAL_LOCKS':'0','CI':'true','ASTRO_TELEMETRY_DISABLED':'1','NPM_CONFIG_OFFLINE':'true','NO_UPDATE_NOTIFIER':'1','WRANGLER_SEND_METRICS':'false','CLOUDFLARE_CF_FETCH_ENABLED':'false','CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV':'false','PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD':'1','PYTHONDONTWRITEBYTECODE':'1','NODE_OPTIONS':'--require='+str(W/'scripts/astro/loopback-only.cjs').replace('\\','/')};env.pop('GIT_LITERAL_PATHSPECS',None)

def cmd(xs,wd,timeout=35):
    return subprocess.run(xs,cwd=wd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,env=env,timeout=timeout)
def git(wd,*xs):
    z=cmd(['git','--no-optional-locks',*xs],wd); assert z.returncode==0, (xs,z.stdout.decode(errors='replace')[:500]); return z.stdout
def ordinary(root,path):
    rel=path.relative_to(root); curr=root
    for n in [None,*rel.parts]:
        if n:curr/=n
        assert not (getattr(curr.lstat(),'st_file_attributes',0)&stat.FILE_ATTRIBUTE_REPARSE_POINT), str(curr)
    return path.read_bytes()
def bounded_run(x,out):
    name,wd,xs=x; z=cmd(xs,wd,110); assert len(z.stdout)<225000, 'oversized log';(out/(name+'.log')).write_bytes(z.stdout);return z.returncode,z.stdout.decode('utf8',errors='replace'),H(z.stdout)

def main():
    assert __debug__ and os.name=='nt' and W.is_dir(); assert shutil.disk_usage(P).free > 1342177280+32*1024**2
    assert git(W,'rev-parse','HEAD').decode().strip()==REV and not git(W,'status','--porcelain').strip() and not git(W,'remote').strip()
    assert json.loads((R/'scratch-mount.json').read_bytes())['buildId']==BUILD
    assert H(BASE.read_bytes())=='9ec07851249c2276f821e6779ce52eee6cde47003d34af68cfb38c758e94fe37'; base=json.loads(BASE.read_bytes())
    assert base['pricingTests']=={'tests':49,'pass':44,'fail':5} and all(base['worksheet'][k]['acceptedByVerifier'] and not base['worksheet'][k]['actualFirstBytesMatchedExpected'] for k in ('driver_fallback/with-response','unbound_pair/with-response'))
    out=HERE/'runs'/str(uuid.uuid4());out.mkdir(parents=True,exist_ok=False); replica=out/'applied';replica.mkdir()
    info={'scope':'Offline patch validation only, not physical navigation, independent install, final package, speed or release.','utc':utc(),'baseRevision':REV,'mountedBuildUnchanged':BUILD,'oldProof':H(BASE.read_bytes()),'patches':{},'results':{}}
    print('PARENT_RUN',out,flush=True)
    try:
        tracked=set(git(W,'ls-tree','-r','--name-only',REV).decode().splitlines()); validated={};
        for patch,sh,files in PATCHES:
            assert re.fullmatch('[a-f0-9]{64}',sh) and H(patch.read_bytes())==sh; statlines=git(W,'apply','--numstat',str(patch)).decode().splitlines();assert {s.split('\t')[-1] for s in statlines}==files
            git(W,'apply','--check',str(patch))
            for f in sorted(files & tracked):
                q=replica/f;q.parent.mkdir(parents=True,exist_ok=True);q.write_bytes(git(W,'show',REV+':'+f))
            git(replica,'apply','--no-index','--whitespace=error-all',str(patch));info['patches'][patch.name]=sh
            for f in files:validated[f]=norm((replica/f).read_bytes())
        def compare(path,root):
            f=path.relative_to(root).as_posix();expected=validated.get(f);expected=expected if expected is not None else norm(git(W,'show',REV+':'+f));assert norm(ordinary(root,path))==expected,f;return f
        assert (MINI/'node_modules').resolve(strict=True)==(W/'node_modules').resolve(strict=True)
        pts=[f for d in ('src','shared') for f in (MINI/d).rglob('*') if f.is_file()]+[MINI/'tsconfig.json',MINI/'tests/astro/pricing_cold.test.mjs'];pfs={compare(f,MINI) for f in pts};assert PRICING<=pfs
        wfs=set(); subset=WORKSHEET|{'tests/astro/review_browser_support.py','tests/astro/worksheet_witness_test.py'}
        for root in (WT,RW):
            for f in subset:wfs.add(compare(root/f,root))
        inc=(D/'review-b2/pricing/independent.inc').read_bytes();assert H(inc)=='63e498be424f90a581e3deb493a2c38e11deaaba22b3cf9787f3c950b8e6d72e';test=ordinary(MINI,MINI/'tests/astro/independent.test.mjs');assert norm(test)==norm((MINI/'tests/astro/pricing_cold.test.mjs').read_bytes()+b'\n'+inc)
        info.update(pricingCheckedSourceCount=len(pfs),worksheetCheckedSourceCount=len(wfs),unchangedIndependentPricingAssertionHash=H(inc),normalizedPatchedFiles={k:H(v) for k,v in sorted(validated.items())});specs=[('pricing',MINI,['node','--test','--test-reporter=spec','tests/astro/independent.test.mjs']),('worksheet-unit',WT/'tests/astro',[sys.executable,'-B','-m','unittest','-v','worksheet_witness_test','native_popup_witness_test']),('worksheet-adverse',RW,[sys.executable,'-B','independent_replay.py'])]
        with futures.ThreadPoolExecutor(max_workers=3) as pool: results=list(pool.map(lambda x:bounded_run(x,out),specs))
        for (name,_,_), (code,stdout,sha) in zip(specs,results):
            assert code==0,(name,code,stdout[-950:]); row={'exit':code,'logSha256':sha}
            if name=='pricing':
                for k in ('tests','pass','fail','skipped'):row[k]=int(re.search(r'\b'+k+r' (\d+)\s*$',stdout,re.M).group(1))
                assert row['tests']==row['pass'] and row['tests']>=49 and row['fail']==row['skipped']==0
                fx=json.loads(next(i[len('FIXTURE '):] for i in stdout.splitlines() if i.startswith('FIXTURE ')));assert fx['names']==fx['sri']==fx['matched']==84;row['frozenViews']=fx
            elif name=='worksheet-unit':
                row['tests']=int(re.search(r'Ran (\d+) tests',stdout).group(1));assert row['tests']>=25 and '\nOK' in stdout
            else:
                cases={k:json.loads(line.split(' ',1)[1]) for k in ('driver_fallback','unbound_pair','stop_pair','valid') for line in stdout.splitlines() if line.startswith(k+' ')};assert len(cases)==4 and {k:v['accepted'] for k,v in cases.items()}=={'driver_fallback':False,'unbound_pair':False,'stop_pair':False,'valid':True};assert not any(v['bodyReadFromRequest'] for v in cases.values());row['accepted']={k:v['accepted'] for k,v in cases.items()}
            info['results'][name]=row;print(name,row,flush=True)
        assert not git(W,'status','--porcelain').strip() and git(W,'rev-parse','HEAD').decode().strip()==REV
        info['pass']=True
    except Exception as e:info['pass']=False;info['error']=repr(e)[:1200]; print('STOP',info['error'])
    (out/'receipt.json').write_text(json.dumps(info,indent=2)+'\n',encoding='utf8');print('RESULT',out/'receipt.json',flush=True);return 0 if info['pass'] else 2
if __name__=='__main__':raise SystemExit(main())
