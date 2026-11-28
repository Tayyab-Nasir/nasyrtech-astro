"""Eight tracked worksheet gestures; use original witness and an additional static-only allowlist."""
import argparse,asyncio,collections,contextlib,json,sys,uuid
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit
from qualify import qualify,G,P,HERE
from playwright.async_api import BrowserContext
sys.path.insert(0,str(P.SOURCE/'tests/astro'))
import worksheet_first_browser as ws

def main():
    pin=qualify();s=P.CORRECTED;a=argparse.Namespace(target='scratch',source=P.SOURCE,revision=s.rev,port=s.port,package=s.pkg,build_id=s.build,lock_wait=75)
    t=G.Target(a);P.check_mount(pin if pin==s.proof() else s.proof(),t.check_start);G.tools()
    out=HERE/'worksheet-runs'/str(uuid.uuid4());out.mkdir(parents=True);print('OUTPUT:',out,flush=True)
    denied=collections.Counter();original_route=BrowserContext.route
    async def restricted(context,pattern,handler,**kwargs):
        G.need(pattern=='**/*','unexpected worksheet route')
        async def inspect(route):
            req=route.request
            if not t.permit(t.base,req.url,req.method):
                u=urlsplit(req.url);denied[(req.method,u.path if u.scheme+'://'+u.netloc==t.base else '<foreign origin>')]+=1
                return await route.abort('blockedbyclient')
            return await handler(route)
        return await original_route(context,pattern,inspect,**kwargs)
    reader=next(t.client.glob('assets/analytics-choice.*.js'));readpath='/'+reader.relative_to(t.client).as_posix()
    for path,method in [(readpath,'GET'),('/api/site-count','POST'),('/api/site-count','GET')]:G.need(not t.permit(t.base,t.base+path,method),'old admission unexpectedly granted target')
    G.need(t.permit(t.base,t.base+ws.PATH+ws.Q,'GET'),'source was refused')
    args=argparse.Namespace(package=s.pkg,port=s.port,chrome=str(G.CHROME),cases=ws.CASES)
    with (out/'stdout.txt').open('x',encoding='utf8') as text, contextlib.redirect_stdout(text), patch.object(BrowserContext,'route',restricted):
        code=asyncio.run(ws.main(args))
    raw=(out/'stdout.txt').read_text(encoding='utf8');banner,sep,body=raw.partition('\n');G.need(bool(sep) and banner=='Exclusive browser lab lock acquired','not the bounded lock+JSON report');r=json.loads(body)
    G.need(r['revision']==s.rev and r['buildId']==s.build and [row['case'] for row in r['rows']]==list(ws.CASES),'wrong mounted artifact or case membership')
    check=t.verify();P.check_mount(s.proof(),check);G.need(check['listener']==t.check_start['listener'] and check['matchedBytesSHA256']==t.check_start['matchedBytesSHA256'],'mount drift')
    popup=[row for row in r['rows'] if row['case'] in ('middle','new-tab')];ds=G.dh(t.disk('/contact/'))
    proven=all((q:=row.get('documents',{}).get('contact',{})).get('verified') and q.get('sha256')==ds and q.get('status')==200 and (e:=q.get('firstDocument',{})).get('anchor')=='pre-gesture Chrome navigationStart + CommitLoad' and e.get('frameId')==e.get('targetId') and e.get('loaderId') and e.get('loaderId')==e.get('requestId') for row in popup)
    good=code==0 and r['ok'] and all(row['ok'] for row in r['rows']) and proven
    report={'qualification':s.proof(),'runnerExit':code,'staticAdmissionDenials':[{'method':m,'path':p,'count':n} for (m,p),n in denied.items()],'sourceOnlyNotConsentTest':True,'actual':r,'bothFirstDocumentsProven':bool(proven),'pass':bool(good)}
    with (out/'result.json').open('x',encoding='utf8') as f:json.dump(report,f,indent=2);f.write('\n')
    print([(row['case'],row['ok'],row.get('error','')) for row in r['rows']], 'both first documents verified:',proven, 'package checked:',s.rev,flush=True)
    return 0 if good else 2
if __name__=='__main__':raise SystemExit(main())
