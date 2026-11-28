"""Read-only short Chrome trace of the identity check, never a timing sample. No TBT is computed."""
import gzip,json,os,sys,threading,time
sys.dont_write_bytecode=True
import capture as C
from probe_original import inspect

def main():
    out=C.H/'identity/browser-rejection';out.mkdir(parents=True,exist_ok=False);C.check_pins();p=inspect(cpu=False);C.lab.save(out/'preflight.json',p);assert p['localWrangler'] and p['listenerImage'].lower()=='workerd.exe' and not p['approvedFrozenOriginal'];t=C.H/'.runtime/identity';t.mkdir(parents=True,exist_ok=True);os.environ.update({k:str(t) for k in ('TMP','TEMP','TMPDIR')});os.environ['PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD']='1';os.environ['LAB_LOCK_WAIT_S']='20';url=p['origin']+'/'
    with C.sync_playwright() as pw:
        for gate in range(1,5):
            with C.isolation.browser_slot(out/'admission',gate):
                a=C.isolation.cpu_snapshot();time.sleep(3);cpu=C.enriched_delta(a,C.isolation.cpu_snapshot());C.lab.save(out/f'admission/probe-{gate}.json',cpu)
                if not cpu['contentionFlag']:
                    with C.lab.device(pw,p['origin'],390,True) as (page,cd,blocked,errors,version):
                        log=[]
                        for k in C.lab.EVENTS:cd.on(k,lambda v,k=k:log.append({'method':k,'params':v}))
                        browser=page.context.browser;browser.start_tracing(categories=C.lab.CATS.split(','),screenshots=False);start=C.lab.utc();a=C.isolation.cpu_snapshot();res=page.goto(url,wait_until='commit',timeout=20000);assert res and res.status==200 and page.url==url;body=res.body();sha=C.digest(body);captured=list(log);end=C.lab.utc();cp=C.enriched_delta(a,C.isolation.cpu_snapshot());trace=browser.stop_tracing();
                        with gzip.open(out/'trace.json.gz','wb',compresslevel=2) as f:f.write(trace)
                        with gzip.open(out/'devtoolslog.json.gz','wt',encoding='utf8',compresslevel=2) as f:json.dump(captured,f,separators=(',',':'))
                        methods={};replies=[];cache_hits=[]
                        for e in captured:
                            m=e['method'];v=e['params'];rid=v.get('requestId')
                            if m=='Network.requestWillBeSent':methods[rid]=v['request']['method'];assert not v.get('redirectResponse')
                            if m=='Network.requestServedFromCache':cache_hits.append(rid)
                            if m=='Network.responseReceived':
                                r=v['response'];u=r['url'];replies.append({'url':u,'status':r['status'],'remoteIP':r.get('remoteIPAddress'),'method':methods.get(rid)});assert C.lab.allowed(p['origin'],u,methods.get(rid)) and (not r.get('remoteIPAddress') or r.get('remoteIPAddress') in ('127.0.0.1','::1','[::1]')) and not any(r.get(k) for k in ('fromDiskCache','fromServiceWorker','fromPrefetchCache'))
                        assert version==C.CHROME and not cache_hits and any(r['url']==url and r['status']==200 for r in replies);C.lab.save(out/'receipt.json',{'mode':'document identity verification only; stopped at document digest, not at 45 s','studySample':False,'startedUTC':start,'capturedUTC':end,'url':url,'chrome':version,'httpStatus':res.status,'actualDecodedBytes':len(body),'expectedSHA256':p['expectedHomeSha256'],'browserDocumentSHA256':sha,'frozenDigestMatched':sha==p['expectedHomeSha256'],'observedSourceHEAD':p['observedHEAD'],'hostCPU':cp,'allowedReplies':replies,'denied':list(blocked),'pageErrors':list(errors),'cacheHits':len(cache_hits),'traceEvents':len(json.loads(trace)['traceEvents']),'devtoolsEvents':len(captured),'tbtMs':None,'ttiMs':None,'reason':'identity only; no TTI/TBT or numbered visit'});print('IDENTITY ONLY',res.status,sha,'frozen:',sha==p['expectedHomeSha256'],flush=True);return 0
            if gate<4:time.sleep(10)
    print('No Chrome admission after four high-CPU probes');return 3
if __name__=='__main__':
    timer=threading.Timer(120,C.hard_end);timer.daemon=True;timer.start();sys.exit(main())
