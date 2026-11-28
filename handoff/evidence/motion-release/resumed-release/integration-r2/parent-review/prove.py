"""Confirm the two independent review findings on the actual committed files; never launch a browser or server."""
import asyncio,hashlib,importlib.util,json,os,re,shutil,subprocess,sys,uuid
from pathlib import Path
from importlib.metadata import version
HERE=Path(__file__).resolve().parent;R=HERE.parent;D=R.parent;E=D.parent;W=E.parents[1]/'motion-integration';REV='048d12980ee8e27a6464d7ff27761f911294d46f';BASE='6725852be1d5f5a761d16ecd5f57b5129a60dfad'
sha=lambda b:hashlib.sha256(b).hexdigest();rd=lambda p:json.loads(p.read_bytes());lf=lambda b:b.replace(b'\r\n',b'\n');git=lambda *a:subprocess.check_output(['git','--no-optional-locks','-C',str(W),*a]);bound=lambda p,h: sha(p.read_bytes())==h

def main():
    assert __debug__ and git('rev-parse','HEAD').decode().strip()==REV and git('rev-parse','HEAD^').decode().strip()==BASE and not git('status','--porcelain').strip();assert not git('remote').strip();names=git('diff','--name-only',BASE,REV).decode().splitlines();assert len(names)==6;matches={}
    for n in names:
        prior=D/'fix-worksheet'/Path(n).name if n.endswith('.py') else D/'review-b2/pricing/mini'/n
        b=lf(git('show',REV+':'+n));assert b==lf(prior.read_bytes())==lf((W/n).read_bytes());matches[n]=sha(b)
    inp=D/'review-b2/worksheet';p=D/'review-b2/pricing';assert bound(inp/'independent.py','44941b1b1b12ca56b5077e6736cc0dc5abe8aeffd12f6518e5800b26d2f2c8ea') and bound(inp/'driver-body.cjs','b075a67621ec0feb56d671d733d819d94c6360509e6495e405f2f50f3667a302')
    assert shutil.disk_usage(HERE).free>1342177280;out=HERE/'runs'/str(uuid.uuid4());out.mkdir(parents=True,exist_ok=False);env={**os.environ,'NO_COLOR':'1','NODE_DISABLE_COLORS':'1','CI':'true','NPM_CONFIG_OFFLINE':'true','ASTRO_TELEMETRY_DISABLED':'1','NODE_OPTIONS':'--require='+str(W/'scripts/astro/loopback-only.cjs')};env.pop('FORCE_COLOR',None)
    v=subprocess.run(['node','--no-warnings','--import',(HERE/'load-reviewed-controls.mjs').as_uri(),'--test','--test-reporter=spec','tests/astro/pricing_cold.test.mjs'],cwd=W,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=90);(out/'pricing.log').write_bytes(v.stdout);txt=v.stdout.decode('utf8','replace'); counts={k:int(re.search(r'(?m)^ℹ '+k+r' ([0-9]+)[ \t\r]*$',txt)[1]) for k in ('tests','pass','fail')};assert v.returncode==1 and counts=={'tests':49,'pass':44,'fail':5},(v.returncode,counts)
    failed=['independent a later deliberate retry can recover after a transient rejected view','independent second Website service is reachable before first asset resolves','independent immediate parser Enter delayed','independent immediate held pointer delayed','independent immediate held Enter rejected'];assert all(re.search('(?m)^.*?'+re.escape(s)+r'\s+\(',txt) for s in failed)
    import playwright
    assert version('playwright')=='1.62.0';sys.path.insert(0,str(W/'tests/astro'));loader=importlib.util.spec_from_file_location('independent_offline_checks',inp/'independent.py');q=importlib.util.module_from_spec(loader);loader.loader.exec_module(q);mod=q.load('actual_committed_worksheet',W/'tests/astro/worksheet_first_browser.py');q.TEMPLATE=q.sample()[0]
    bundle=Path(playwright.__file__).resolve().parent/'driver/package/lib/coreBundle.js';q.DRIVER=json.loads(subprocess.check_output(['node',str(inp/'driver-body.cjs'),str(bundle)],cwd=inp,env=env,timeout=12));driver_ops=[x['name'] for x in q.DRIVER['results']['empty-unfulfilled']['calls']]; assert driver_ops==['Network.getResponseBody','Network.loadNetworkResource','IO.read','IO.close']
    ws={}
    for case,paired in [('valid',True),('valid',False),('replace',True),('replace',False),('unbound_pair',True),('driver_fallback',True)]:
        x=asyncio.run(q.check(mod,case,paired));assert x['accepted']==(case!='replace');ws[case+('/with-response' if paired else '/no-response')]={'acceptedByVerifier':x['accepted'],'identifiesFirst':x.get('receipt',{}).get('firstDocument',{}).get('requestId'),'bodyObservedFrom':x['bodyReadFromRequest'],'actualFirstBytesMatchedExpected':x['pageContentSHA256']==sha(q.BODY)}
        if case in ('unbound_pair','driver_fallback'):assert x['receipt']['sha256']==sha(q.BODY) and x['pageContentSHA256']==sha(q.BAD)
    cold=rd(R/'cold-family-runs/5e2616e0-db9c-4e13-adf6-b9518b7d3e56/result.json');earliest={}
    for role,rows in cold['rows'].items():
        earliest[role]={}
        for row in rows:
            s=row['immediately'];end=row['beforeClick'];earliest[role][row['family']]=bool(s['selected']=='true' and s['href']==end['href'] and s['price']==end['price'] and s['visible'] and not s['inert']);assert row['pass']
    assert [sum(earliest[k].values()) for k in ('reference','scratch')]==[7,3];assert not git('status','--porcelain').strip()
    result={'revision':REV,'parent':BASE,'scope':'Offline independent checks; confirms defects on the actual committed files; no release decision.','reviewFilesMatchCommittedLfSha256':matches,'pricingExit':v.returncode,'pricingTests':counts,'pricingFailures':failed,'pricingLogSha256':sha(v.stdout),'earliestCapturedActionableOffers':earliest,'allSevenEventuallyMatchedOnEachSite':True,'worksheet':ws,'driverEmptyBodyPath':driver_ops,'physicalReportUnchanged':True,'externalCalls':False};dest=out/'result.json';dest.write_text(json.dumps(result,indent=2)+'\n',encoding='utf8');print('CONFIRMED REQUEST CHANGES. Pricing actual exit',v.returncode,counts,'; two worksheet attribution controls falsely accepted, genuine positive and two-commit negative controls also checked. Candidate vs original earliest actionable: 3/7 vs 7/7. Receipt:',dest)
if __name__=='__main__':main()
