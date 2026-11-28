"""Run against the parent's immutable loopback mount. No server, submissions, or remote requests."""
import argparse, asyncio, hashlib, json, re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qsl, urlsplit
from uuid import UUID
from playwright.async_api import async_playwright, expect
from review_browser_support import browser_lock, CHROME_ARGS, origin

PATH = '/services/workflow-automation/'
Q = '?utm_source=linkedin&utm_medium=organic_social&utm_campaign=first-workflow&market=toronto#time-savings'
KEY = 'nasyrtech-workflow-worksheet'
class Islands(HTMLParser):
    def __init__(self): super().__init__(); self.modules=[]
    def handle_starttag(self,tag,attrs):
        if tag=='astro-island': self.modules.append(dict(attrs).get('component-url',''))

def asset(client,path,name):
    data=(client/path.strip('/')/'index.html').read_bytes(); parser=Islands(); parser.feed(data.decode()); found=[u for u in parser.modules if name in u]; assert len(found)==1,(name,parser.modules); return data,urlsplit(found[0]).path

async def run(browser,base,client,mode):
    source,src=asset(client,PATH,'WorksheetIsland'); dest,dst=asset(client,'/contact/','ContactIsland'); source_gate=asyncio.Event(); contact_gate=asyncio.Event(); seen=set(); held=[]; errors=[]; blocked=[]
    if mode=='warm':source_gate.set();contact_gate.set()
    ctx=await browser.new_context(service_workers='block',reduced_motion='reduce');ctx.set_default_timeout(7500)
    async def guard(r):
        u=urlsplit(r.request.url)
        if u.scheme+'://'+u.netloc!=base or r.request.method!='GET' or u.path.startswith(('/api/','/cdn-cgi/')):
            blocked.append([r.request.method,u.path]);return await r.abort()
        if u.path in (src,dst):
            gate=source_gate if u.path==src else contact_gate
            if not gate.is_set():held.append(u.path);await gate.wait()
        try:
            # Never forward redirects uninspected. Only exact-origin GET goes to the listener.
            resp=await r.fetch(max_redirects=0,timeout=10000)
            if 300<=resp.status<400: return await r.abort()
            if u.path in (PATH,'/contact/'):
                body=await resp.body();assert body==(source if u.path==PATH else dest),'document differs from named package';seen.add(u.path)
            await r.fulfill(response=resp)
        except Exception as e:
            if not ctx.browser or 'closed' in str(e).lower():return
            errors.append(str(e));await r.abort()
    await ctx.route('**/*',guard);await ctx.route_web_socket('**/*',lambda ws:ws.close());await ctx.add_init_script("localStorage.setItem('nasyrtech-optional-counts','off')")
    p=await ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));row={'case':mode}
    try:
        await p.goto(base+PATH+Q,wait_until='commit');sec=p.locator('#time-savings');await sec.wait_for()
        if mode=='warm':await expect(p.locator('astro-island:not([ssr]) #time-savings')).to_be_visible()
        else:
            for _ in range(100):
                if src in held:break
                await asyncio.sleep(.025)
            assert src in held and await sec.evaluate("s=>s.closest('astro-island').hasAttribute('ssr')"),'worksheet hold did not attach'
        if mode=='video':
            await sec.locator('.worksheet-film summary').press('Enter');v=sec.locator('video');await v.evaluate("v=>{window.beforeFilm=v;v.textTracks[0].mode='showing'}");await v.press('Space');await p.wait_for_function('!beforeFilm.paused && beforeFilm.currentTime>1.5 && beforeFilm.textTracks[0].cues?.length>0');row['timeBefore']=await v.evaluate('v=>v.currentTime');source_gate.set();await expect(p.locator('astro-island:not([ssr]) #time-savings')).to_be_visible();await p.wait_for_function("t=>beforeFilm===document.querySelector('.worksheet-film video') && !beforeFilm.paused && beforeFilm.currentTime>t+.4 && beforeFilm.textTracks[0].mode==='showing'",arg=row['timeBefore']);row['timeAfter']=await v.evaluate('v=>v.currentTime');assert seen=={PATH}
        else:
            runs=sec.get_by_role('spinbutton',name='Cases per week');await runs.focus();await runs.press('Control+a');await runs.press('5');await runs.press('0');await expect(runs).to_have_value('50');link=sec.get_by_role('link',name='Use in my project brief');await link.focus()
            if mode=='new-tab':
                async with ctx.expect_page() as opened:await link.click(modifiers=['Control'])
                d=await opened.value;assert await d.evaluate('window.opener === null'),'expected an openerless new tab'
            else:await link.press('Enter');d=p
            await d.wait_for_url('**/contact/**',wait_until='commit');q=dict(parse_qsl(urlsplit(d.url).query));wid=q.pop('worksheet');assert UUID(wid).version==4 and q==dict(service='ai-automation',offering='workflow-automation',market='toronto',utm_source='linkedin',utm_medium='organic_social',utm_campaign='first-workflow') and urlsplit(d.url).fragment=='project-brief',q
            form=d.locator('#project-brief');note=form.locator('textarea[name=message]');await expect(note).to_have_value(re.compile(r'Route an enquiry\nCases per week = 50,[\s\S]*3 h 30 min released[\s\S]*Prepare a weekly report'))
            actual=await d.evaluate('(k)=>JSON.parse(sessionStorage.getItem(k))',KEY);assert actual['id']==wid and actual['note']==await note.input_value();row.update(worksheet=wid,noteSha256=hashlib.sha256(actual['note'].encode()).hexdigest());await note.fill('My editable enquiry')
            if mode!='warm':
                for _ in range(120):
                    if dst in held:break
                    await asyncio.sleep(.025)
                assert dst in held and await form.evaluate("s=>s.closest('astro-island').hasAttribute('ssr')")
            source_gate.set();contact_gate.set();await expect(form.locator('.brief-package-selection')).to_contain_text(re.compile('workflow automation',re.I));await expect(form.locator('.brief-market')).to_contain_text('Toronto, Canada');await expect(form.locator('[name=services]:checked')).to_have_count(1);await expect(form).to_contain_text('linkedin');await expect(note).to_have_value('My editable enquiry');assert seen=={PATH,'/contact/'}
        assert not errors,errors;assert not any(m=='POST' and path=='/api/assistant/leads' for m,path in blocked);row['ok']=True
    except Exception as ex:row.update(ok=False,error=str(ex)[:900])
    finally:source_gate.set();contact_gate.set();row.update(held=held,errors=errors,blockedBeforeNetwork=blocked);await ctx.close()
    return row

async def main(a):
    base=origin(a.port);pkg=a.package.resolve(strict=True);review=json.loads((pkg.parent/'review.json').read_bytes());receipt=json.loads((pkg/'server/local-preview.json').read_bytes());assert review['url']==base and review['buildId']==receipt['buildId'];lock=(Path(__file__).resolve().parents[3]/'evidence/astra-r2/browser-lab.lock').resolve(strict=True)
    with browser_lock(lock):
        async with async_playwright() as pw:
            b=await pw.chromium.launch(args=CHROME_ARGS,executable_path=a.chrome);rows=[]
            try:
                for case in a.cases:rows.append(await run(b,base,pkg/'client',case))
            finally:await b.close()
    report={'buildId':receipt['buildId'],'revision':receipt['sourceRevision'],'rows':rows,'ok':all(r['ok'] for r in rows)};print(json.dumps(report,indent=2));return 0 if report['ok'] else 1
if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--package',type=Path,required=True);ap.add_argument('--port',type=int,required=True);ap.add_argument('--chrome',default='C:/Program Files/Google/Chrome/Application/chrome.exe');ap.add_argument('--cases',nargs='+',choices=['cold','warm','new-tab','video'],default=['cold','warm','new-tab','video']);raise SystemExit(asyncio.run(main(ap.parse_args())))
