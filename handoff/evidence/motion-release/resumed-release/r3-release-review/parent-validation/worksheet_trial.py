"""One bounded Ctrl-click and one middle-click. R3 QA overlay; R2 application, unchanged. No reload or retry."""
from __future__ import annotations
import argparse, asyncio, collections, contextlib, hashlib, json, os, re, shutil, sys, time, uuid
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from urllib.parse import urlsplit
from playwright.async_api import async_playwright, BrowserContext
from verify_offline import HERE, R, W, REV, BUILD, RW, WT, H, norm, git
sys.path.insert(0,str(R)); from qualify import qualify,G,P as Registry
# Core safety, environment, NetLog, blocking socket, Windows lock and audit are unchanged.
# Only the Playwright API surface changes: the worksheet is async, unlike other QA cases.
@contextlib.contextmanager
def async_driver_for_guard():
    with asyncio.Runner() as runner:
        pw=runner.run(async_playwright().start())
        class AsyncChromium:
            def launch(self,**options):
                actual=runner.run(pw.chromium.launch(**options))
                return SimpleNamespace(version=actual.version,actual=actual,run=runner.run,close=lambda:runner.run(actual.close()))
        try:yield SimpleNamespace(chromium=AsyncChromium())
        finally:runner.run(pw.stop())

BASE_RECEIPT=HERE/'runs/8cd7b069-c78d-4e51-86de-b9ac80087804/receipt.json'; REGISTRY=R.parents[1]/'side-by-side/repair_pin.py'
RESERVE=1342177280; EXTRA_START=145*1024**2; BUFFER=38*1024**2; CASES=('new-tab','middle');
async def limited(f,out):
    deadline=time.monotonic()+48;task=asyncio.create_task(f)
    try:
        while True:
            if shutil.disk_usage(out).free<=RESERVE+BUFFER:raise RuntimeError('disk reserve approached; stop without retry')
            if time.monotonic()>=deadline:raise TimeoutError('case time budget reached; stop without retry')
            done,_=await asyncio.wait((task,),timeout=.6)
            if done:return task.result()
    finally:
        if not task.done():task.cancel();await asyncio.gather(task,return_exceptions=True)

def main():
    assert __debug__ and os.name=='nt' and os.environ.get('NPM_CONFIG_OFFLINE')=='true' and os.environ.get('ASTRO_TELEMETRY_DISABLED')=='1';assert shutil.disk_usage(HERE).free>RESERVE+EXTRA_START
    package_proof=json.loads(BASE_RECEIPT.read_bytes());assert package_proof['pass'] and package_proof['baseRevision']==REV and package_proof['mountedBuildUnchanged']==BUILD and package_proof['results']['worksheet-adverse']['accepted']=={'driver_fallback':False,'unbound_pair':False,'stop_pair':False,'valid':True};assert H((RW/'request-bound-witness.patch').read_bytes())==package_proof['patches']['request-bound-witness.patch']; assert H(REGISTRY.read_bytes())=='574e8324f102c56ee751b98465740e9a41286f47dbd7af9a4dc2fecb01d0097a'; assert git(W,'rev-parse','HEAD').decode().strip()==REV and not git(W,'status','--porcelain').strip()
    for f in ('worksheet_first_browser.py','native_popup_channel.py','native_popup_witness_test.py','review_browser_support.py'):
        n='tests/astro/'+f; a=WT/n; assert not a.is_symlink(); v=norm(a.read_bytes()); expected=package_proof['normalizedPatchedFiles'].get(n) or H(norm(git(W,'show',REV+':'+n)));assert H(v)==expected
    sys.path.insert(0,str(WT/'tests/astro'));import worksheet_first_browser as ws
    assert Path(ws.__file__).resolve()==(WT/'tests/astro/worksheet_first_browser.py').resolve(); pin=qualify();s=Registry.CORRECTED;G.need(pin['revision']==REV and pin['buildId']==BUILD,'wrong qualification'); a=argparse.Namespace(target='scratch',source=W,revision=REV,port=s.port,package=s.pkg,build_id=BUILD,lock_wait=20); t=G.Target(a);Registry.check_mount(s.proof(),t.check_start);G.tools();G.need(t.check_start['listener']['pid']==pin['workerdPid'],'unexpected listener')
    reader=next(t.client.glob('assets/analytics-choice.*.js')); denied=collections.Counter(); allowed=collections.Counter(); rr=BrowserContext.route
    for url,method in [(t.base+'/'+reader.relative_to(t.client).as_posix(),'GET'),(t.base+'/api/site-count','GET'),(t.base+'/api/site-count','POST'),(t.base+'/api/assistant/leads','POST'),('https://example.invalid/contact/','GET'),('http://127.0.0.1:4871/contact/','GET')]:assert not t.permit(t.base,url,method)
    assert t.permit(t.base,t.base+ws.PATH+ws.Q,'GET') and t.permit(t.base,t.base+'/contact/','GET')
    async def restricted(ctx,pattern,handler,**kw):
        G.need(pattern=='**/*','unexpected worksheet route')
        async def inspect(route):
            r=route.request;u=urlsplit(r.url); own=u.scheme+'://'+u.netloc==t.base
            if not t.permit(t.base,r.url,r.method):
                denied[(r.method,u.path if own else '<foreign>')]+=1;return await route.abort('blockedbyclient')
            allowed[r.method]+=1;return await handler(route)
        return await rr(ctx,pattern,inspect,**kw)
    out=HERE/'native-runs'/str(uuid.uuid4());out.mkdir(parents=True,exist_ok=False);docs={};rep={'scope':'One attempt for each physical modified click, on unchanged R2 application; only the test code is R3.','revision':REV,'buildId':BUILD,'qaPatchSha256':package_proof['patches']['request-bound-witness.patch'],'frozenContactSha256':G.dh(t.disk('/contact/')),'cases':[],'guard':{},'qualifierPid':pin['workerdPid']};print('NATIVE_RUN',out,flush=True)
    try:
        with patch.object(G,'sync_playwright',async_driver_for_guard),patch.object(BrowserContext,'route',restricted):
            with G.browser(t,t.base,rep['guard'],out,wait=20) as b:
                for mode in CASES:
                    assert shutil.disk_usage(out).free>RESERVE+BUFFER
                    try:result=b.run(limited(ws.run(b.actual,t.base,t.client,mode),out))
                    except Exception as exc:result={'case':mode,'ok':False,'error':str(exc)[:450]}
                    assert result['case']==mode; d=result.get('documents',{}).get('contact',{}); first=d.get('firstDocument') or {}; evidence=bool(result.get('ok') and d.get('verified') and d.get('status')==200 and d.get('sha256')==rep['frozenContactSha256'] and first.get('frameId') and first.get('targetId')==first['frameId'] and first.get('loaderId') and first.get('bodyRequestId')==first.get('requestId')==first.get('loaderId') and first.get('bodySessionId') and first.get('wireStatus')==200 and result.get('handoff',{}).get('editedNoteRetained'))
                    row={'case':mode,'gestureRunnerOK':bool(result.get('ok')),'noteEditObserved':bool(result.get('handoff',{}).get('editedNoteRetained')),'firstResponseVerified':evidence,'sourceVerified':bool(result.get('documents',{}).get('source',{}).get('verified')),'firstDocument':first,'sha256':d.get('sha256'),'error':str(result.get('error',''))[:450]}; rep['cases'].append(row);print('NATIVE_CASE',json.dumps(row),flush=True)
            audit=rep['guard'].get('socketAudit',[]);assert len(audit)==1 and audit[0]['expectedVisitorPort']==s.port and audit[0]['ipSocketAttemptEndpoints']; assert len(rep['guard']['locks'])==1
        end=t.verify();Registry.check_mount(s.proof(),end);assert end['listener']==t.check_start['listener'] and end['matchedBytesSHA256']==t.check_start['matchedBytesSHA256'] and not git(W,'status','--porcelain').strip()
        G.need(set(allowed)=={'GET'},'non-GET or no permitted static requests');rep['mountAndNetworkChecked']=True;rows=rep['cases']; rep['pass']=[v['case'] for v in rows]==list(CASES) and all(v['firstResponseVerified'] for v in rows) and len({v['firstDocument'].get('targetId') for v in rows})==2
    except Exception as exc:rep.update({'pass':False,'operatorError':repr(exc)[:500]})
    rep['allowedMethods']=dict(allowed);rep['deniedBeforeNetwork']=[{'method':m,'path':p,'count':n} for (m,p),n in denied.items()];(out/'receipt.json').write_text(json.dumps(rep,indent=2)+'\n',encoding='utf8');print('NATIVE_RESULT',out/'receipt.json','verified',rep['pass'],rep.get('operatorError',''),flush=True);return 0 if rep['pass'] else 2
if __name__=='__main__':raise SystemExit(main())
