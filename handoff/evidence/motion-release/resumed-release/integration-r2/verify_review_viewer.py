"""Test the founder file offline. A distinct context calibrates NetLog on one static loopback GET."""
import argparse,json,sys,uuid
from pathlib import Path
from qualify import G,P,HERE
from make_founder_review import OUTPUT,MAN

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--reviewed',action='store_true');option=parser.parse_args();artifact,manifest=OUTPUT,MAN;title='NasyrTech · Astro QA · 048d129'
    if option.reviewed:
        from make_reviewed_checkpoint import DEST,META,TITLE
        artifact,manifest,title=DEST,META,TITLE
    meta=json.loads(manifest.read_bytes());G.need(G.dh(artifact)==meta['htmlSha256'],'report fingerprint changed');s=P.CORRECTED;spec=argparse.Namespace(target='scratch',source=P.SOURCE,port=s.port,revision=s.rev,package=s.pkg,build_id=s.build,lock_wait=45);t=G.Target(spec);P.check_mount(s.proof(),t.check_start);out=HERE/'viewer-runs'/str(uuid.uuid4());out.mkdir(parents=True,exist_ok=False);report={'artifact':artifact.name,'documentSha256':meta['htmlSha256'],'browserRequests':[],'errors':[]};uri=artifact.as_uri()
    with G.browser(t,t.base,report,out,45) as browser:
        ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block');ctx.set_offline(True)
        def request(route):
            u=route.request.url
            if u==uri and route.request.is_navigation_request() and route.request.method=='GET':return route.continue_()
            if u.startswith('data:image/') and route.request.resource_type=='image':return route.continue_()
            report['browserRequests'].append({'type':route.request.resource_type,'scheme':u.split(':',1)[0]});route.abort('blockedbyclient')
        ctx.route('**/*',request);ctx.route_web_socket('**/*',lambda ws:(report['errors'].append('unexpected websocket'),ws.close()));p=ctx.new_page();p.on('pageerror',lambda ex:report['errors'].append(str(ex)[:160]));p.on('console',lambda m:report['errors'].append(m.text[:160]) if m.type=='error' else None);p.goto(uri,wait_until='load',timeout=12000);assert p.title()==title;p.locator('a[href="#sheets"]').click();assert p.url.endswith('#sheets');first=p.locator('#sheets details').first;first.locator('summary').press('Enter');assert first.evaluate('e=>e.open');
        report['allImages']=p.evaluate("async()=>{document.querySelectorAll('details').forEach(e=>e.open=true);let a=[...document.images];a.forEach(x=>x.loading='eager');await Promise.all(a.map(i=>i.decode()));return a.map(i=>[i.naturalWidth,i.naturalHeight])}");assert len(report['allImages'])==26 and all(w>0 and h>0 for w,h in report['allImages']);report['viewports']=[]
        for w,h in [(390,844),(768,1024),(1440,900)]:
            p.set_viewport_size({'width':w,'height':h});data=p.evaluate('()=>[innerWidth,document.documentElement.scrollWidth,document.querySelectorAll("#sheets details").length]');assert data==[w,w,18],data;report['viewports'].append(data)
        ctx.close()
        # The HTTP harness rightfully rejects a NetLog with no observed target socket.
        # After closing the entirely offline report context, independently validate the
        # recorder against real pinned package bytes. This is not traffic from the file.
        url=t.base+'/robots.txt';expected=G.dh(t.client/'robots.txt')
        control=browser.new_context(service_workers='block',java_script_enabled=False)
        admitted=[];refused=[]
        def admit_static(route):
            req=route.request
            if not admitted and req.method=='GET' and req.url==url and req.resource_type=='document' and req.is_navigation_request() and not any(k in req.headers for k in ('cookie','authorization','proxy-authorization')):
                admitted.append('GET /robots.txt');return route.continue_()
            refused.append(req.resource_type);route.abort('blockedbyclient')
        control.route('**/*',admit_static);control.route_web_socket('**/*',lambda ws:(refused.append('websocket'),ws.close()))
        try:
            cp=control.new_page();response=cp.goto(url,wait_until='load',timeout=9000)
            assert response is not None and response.url==url and response.status==200 and not response.from_service_worker and response.request.redirected_from is None
            assert G.sha(response.body())==expected and admitted==['GET /robots.txt'] and not refused
            report['recorderCalibration']={'context':'separate, after closing offline file','allowed':admitted,'refused':refused,'status':response.status,'bodySha256':expected}
        finally:control.close()
    G.need(not report['errors'] and not report['browserRequests'] and len(report['socketAudit'])==len(report['locks'])==1 and report['locks'][0]['browserLock']['released'],'offline or browser tests failed');report['pass']=True;dest=out/'result.json';dest.write_text(json.dumps(report,indent=2)+'\n',encoding='utf8');print('PASS: actual local file, keyboard navigation, 26 decoded embedded images, 18 sheets, three viewport widths, no external page requests.',dest)
if __name__=='__main__':main()
