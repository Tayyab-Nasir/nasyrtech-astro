"""Compare the visible, CSS-rendered editorial reading surface; no JS, interaction or public requests."""
import datetime, http.server, json, os, re, tempfile
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from prove_editorial import BASE,SITE,REFERENCE,ORIGINAL,ORIGINAL_PACKAGE,COMMIT,HOST,PORT,HUB,GUIDE,BOOK,COVER,load,sha,reference_server,astro_worker,listener

base=f'http://{HOST}:{PORT}'
headline='Sports club website redesign checklist'
allowed=lambda p:p in (HUB,GUIDE) or bool(re.fullmatch(r'/(?:assets|fonts|images)/[\w./-]+\.(?:css|woff2?|png|webp|svg|ico|jpg)',p))

class ReadOnly(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        if not allowed(self.path): return self.send_error(404)
        return super().do_GET()


def capture(browser):
    result={}; ctx=browser.new_context(java_script_enabled=False,service_workers='block',locale='en-US',device_scale_factor=1)
    try:
        def guard(route):
            q=route.request; u=urlsplit(q.url)
            if q.method=='GET' and u.scheme=='http' and u.netloc==f'{HOST}:{PORT}' and allowed(u.path) and not u.query:
                route.continue_()
            else: route.abort()
        ctx.route('**/*',guard)
        for width,height in [(390,844),(1440,900)]:
            page=ctx.new_page(); page.set_viewport_size({'width':width,'height':height})
            try:
                assert page.goto(base+HUB,wait_until='load').status==200
                a=page.get_by_role('link',name=headline,exact=True); assert a.count()==1 and a.is_visible() and a.get_attribute('href')==GUIDE
                directory=page.locator('section.resources-tools').inner_text()
                assert page.goto(base+GUIDE,wait_until='load').status==200
                page.evaluate('document.fonts.ready.then(() => true)')
                article=page.locator('main article.resource-article'); h=article.get_by_role('heading',level=1); assert h.count()==1 and h.is_visible() and h.inner_text()==headline
                dl=article.get_by_role('link',name='Download the editable one-program test worksheet (Excel)',exact=True); assert dl.count()==1 and dl.is_visible() and dl.get_attribute('href')==BOOK and dl.get_attribute('download')==''
                tt=article.locator('time'); assert tt.get_attribute('datetime')=='2026-11-28' and tt.inner_text()=='November 28, 2026'
                im=article.locator('img'); assert im.get_attribute('src')==COVER and im.evaluate('e=>e.naturalWidth')>0
                text=article.inner_text(); assert len(text)>3000
                result[str(width)]={'articleInnerText':text,'directoryInnerText':directory,'h1':h.inner_text(),'h1Font':h.evaluate('e=>[getComputedStyle(e).fontFamily,getComputedStyle(e).fontSize,getComputedStyle(e).fontWeight]'),'date':tt.inner_text(),'downloadLabel':dl.inner_text(),'coverAlt':im.get_attribute('alt'),'coverIntrinsicSize':im.evaluate('e=>[e.naturalWidth,e.naturalHeight]')}
            finally: page.close()
    finally: ctx.close()
    return result


def main():
    rec=load(BASE/'evidence/current-reference/package.json'); assert (rec['source_commit'],rec['package_sha256'])==(ORIGINAL,ORIGINAL_PACKAGE)
    ref=Path(rec['visitor_assets']); assert ref==REFERENCE/'.sites-runtime/reference-qa/stash'/ORIGINAL_PACKAGE/'dist/client'
    client=SITE/'dist/client'; receipt=load(SITE/'dist/server/local-preview.json'); assert receipt['sourceRevision']==COMMIT and receipt['sourceDirtyAtBuild'] is False
    scratch=Path.home()/'AppData/Local/hermes/cache/scratch'; exe=Path(os.environ['ProgramFiles'])/'Google/Chrome/Application/chrome.exe'
    with tempfile.TemporaryDirectory(prefix='nt-editorial-browser-',dir=scratch) as temp:
        # Playwright and Chromium get only a temporary profile and no external DNS or page network.
        for k in ('TMP','TEMP','TMPDIR'): os.environ[k]=temp
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=str(exe),headless=True,args=['--disable-background-networking','--disable-component-update','--disable-sync','--disable-crash-reporter','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
            try:
                version=browser.version
                with reference_server(ref,ReadOnly): original=capture(browser)
                with astro_worker(client,receipt): candidate=capture(browser)
            finally: browser.close()
    assert original==candidate,[(view,k) for view in original for k in original[view] if original[view][k]!=candidate[view][k]]
    for row in candidate.values():
        for k in ('articleInnerText','directoryInnerText'):
            value=row.pop(k); row[k+'Bytes']=len(value.encode()); row[k+'SHA256']=sha(value.encode())
    print(json.dumps({'ok':True,'commit':COMMIT,'sourceCommit':ORIGINAL,'referencePackage':ORIGINAL_PACKAGE,'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'browser':'Chrome '+version,'javascriptEnabled':False,'requests':'Only same-loopback GET of the two pages and local CSS/font/image files; no form, external request or third-party script.','exactRenderedComparison':True,'sameAcrossReferenceAndCandidateByViewport':candidate,'closed':not listener()},indent=2,ensure_ascii=True))
if __name__=='__main__':main()
