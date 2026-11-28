"""Exercise the real published panel chunks at first intent. Never forward a shared API request."""
import argparse, hashlib, json, re
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
from review_browser_support import CHROME_ARGS, browser_lock


def run(a):
    client=a.package.resolve()/'client'; assert client.is_dir()
    assert a.port in (4873,4871) or 49152<=a.port<=65535
    base='http://127.0.0.1:'+str(a.port)
    sheets={f'/assets/{p.name}':hashlib.sha256(p.read_bytes()).hexdigest() for p in (client/'assets').glob('*.css') if b'.nt-panel-header{' in p.read_bytes()}
    assert sheets,'no compiled panel artwork in package'
    rows=[]
    with browser_lock(a.lock), sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,args=CHROME_ARGS,**({'executable_path':a.chrome} if a.chrome else {}))
        try:
            for width,path in [(390,'/'),(768,'/resources/sports-club-website-redesign/'),(1440,'/about/')]:
                ctx=browser.new_context(viewport={'width':width,'height':844 if width==390 else 900},device_scale_factor=1,reduced_motion='no-preference',service_workers='block');page=ctx.new_page();page.set_default_timeout(8500)
                loads=[];styles=[];denied=[];errors=[]
                def guard(route):
                    r=route.request;u=urlsplit(r.url)
                    if u.scheme+'://'+u.netloc!=base or r.method not in ('GET','HEAD') or u.path.startswith(('/api/','/cdn-cgi/')):
                        denied.append([r.method,u.path]);route.abort();return
                    loads.append(u.path);route.continue_()
                ctx.route('**/*',guard);ctx.route_web_socket('**/*',lambda ws:ws.close());page.on('pageerror',lambda x:errors.append(str(x)));page.on('response',lambda r:styles.append(r) if urlsplit(r.url).path in sheets else None)
                row={'width':width,'path':path};rows.append(row)
                try:
                    nav=page.goto(base+path,wait_until='domcontentloaded');assert nav and nav.status==200
                    h=hashlib.sha256(nav.body()).hexdigest();assert h==hashlib.sha256((client/path.strip('/')/'index.html').read_bytes()).hexdigest();row['documentSHA256']=h
                    if path=='/':
                        enter=page.get_by_role('button',name=re.compile('enter',re.I)).first
                        enter.wait_for(timeout=5000);enter.press('Enter')
                    launcher=page.locator('.nt-launcher');expect(launcher).to_be_visible();launcher.focus();expect(launcher).to_be_focused();row['earlyPanelAssets']=[x for x in loads if x in sheets or re.search(r'/AssistantPanel[.-].*\.js$',x)];row['earlyAssistantAPI']=[x for x in denied if x[1].startswith('/api/assistant/')];launcher.press('Enter');header=page.locator('.nt-panel-header');expect(header).to_be_visible();page.wait_for_function("getComputedStyle(document.querySelector('.nt-panel-header')).backgroundColor==='rgb(12, 17, 40)'")
                    # The opening transform scales the border box. Wait for the authored animation, not a time guess.
                    header.evaluate("async e=>{const p=e.closest('.nt-panel');await new Promise(requestAnimationFrame);await Promise.allSettled(p.getAnimations().map(a=>a.finished))}")
                    row['panel']=header.evaluate("e=>({color:getComputedStyle(e).backgroundColor,display:getComputedStyle(e).display,width:Math.round(e.closest('.nt-panel').getBoundingClientRect().width)})")
                    row['panelCSS']=[{'path':urlsplit(r.url).path,'status':r.status,'matchesPackage':hashlib.sha256(r.body()).hexdigest()==sheets[urlsplit(r.url).path]} for r in styles];dlg=page.get_by_role('dialog',name='NasyrTech studio assistant');dlg.get_by_role('button',name='Minimize assistant',exact=True).click();expect(launcher).to_be_focused();expect(dlg).to_be_hidden();row['focusReturned']=True
                    # Home also contains the separate project enquiry form, which may fetch config.
                    onlyPanelAPI=not row['earlyAssistantAPI'] or (path=='/' and all(r==['GET','/api/assistant/config'] for r in row['earlyAssistantAPI']))
                    row['ok']=not row['earlyPanelAssets'] and onlyPanelAPI and row['panel']=={'color':'rgb(12, 17, 40)','display':'flex','width':min(440,width-28)} and len(row['panelCSS'])==1 and all(x['status']==200 and x['matchesPackage'] for x in row['panelCSS']) and not errors
                except Exception as e:row.update(ok=False,error=str(e)[:1100])
                finally:row.update(deniedBeforeNetwork=denied,pageErrors=errors);ctx.close()
        finally:browser.close()
    data={'origin':base,'mount':str(client),'rows':rows,'ok':all(x['ok'] for x in rows)}
    if a.output:
        with a.output.open('x',encoding='utf8') as f:json.dump(data,f,indent=2)
    print(json.dumps(data));return int(not data['ok'])

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--package',type=Path,required=True);p.add_argument('--port',type=int,required=True);p.add_argument('--lock',type=Path,required=True);p.add_argument('--output',type=Path);p.add_argument('--chrome');raise SystemExit(run(p.parse_args()))
