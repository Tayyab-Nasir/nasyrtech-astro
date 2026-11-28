"""Keep the original DOM and a visitor's first input while optional Astro modules arrive.
Supply an immutable local review from scripts/astro/preview.mjs. All business endpoints are denied.
"""
import argparse, asyncio, hashlib, json, re
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright, expect
from review_browser_support import browser_lock, CHROME_ARGS, origin

CASES = {'cold':('/case-studies/whatsapp-workflow/',r'/inner\.[^/]+\.js$'),
         'case-media-preboot':('/case-studies/cdrc/',r'/Site\.astro_astro_type_script_index_\d+_lang\.[^/]+\.js$'),
         'case-media-leaf':('/case-studies/cdrc/',r'/inner-project-media(?:-client)?\.[^/]+\.js$'),
         'case-media-space':('/case-studies/cdrc/',r'/inner-project-media(?:-client)?\.[^/]+\.js$'),
         'contact':('/contact/#faq',r'/inner\.[^/]+\.js$'),
         'home':('/#process',r'/home\.[^/]+\.js$'),
         'worksheet':('/services/workflow-automation/#time-savings',r'/(?:WorkflowWorksheet|WorksheetIsland)\.[^/]+\.js$'),
         'privacy':('/privacy-policy/#analytics',r'/AssistantLauncher\.[^/]+\.js$')}

async def case(browser,base,client,kind):
    url,pattern=CASES[kind]; delay=asyncio.Event(); holding=asyncio.Event(); held=[]; errors=[]; blocked=[]
    ctx=await browser.new_context(reduced_motion='reduce',service_workers='block',viewport={'width':1280,'height':800})
    async def guard(route):
        req=route.request; u=urlsplit(req.url)
        if u.scheme+'://'+u.netloc!=base or req.method!='GET' or u.path.startswith(('/api/','/cdn-cgi/')):
            blocked.append([req.method,u.path]);return await route.abort()
        if re.search(pattern,u.path):held.append(u.path);holding.set();await delay.wait()
        await route.continue_()
    await ctx.route('**/*',guard);await ctx.route_web_socket('**/*',lambda w:w.close())
    await ctx.add_init_script("localStorage.setItem('nasyrtech-optional-counts','off');sessionStorage.setItem('nasyrtech-intro-3d-seen','true');")
    p=await ctx.new_page();p.set_default_timeout(5500);p.on('pageerror',lambda e:errors.append(str(e)))
    result={'case':kind,'path':url}
    try:
        response=await p.goto(base+url,wait_until='commit');assert response and response.status==200
        original=(client/urlsplit(url).path.strip('/')/'index.html').read_bytes();assert await response.body()==original
        result['documentSha256']=hashlib.sha256(original).hexdigest()
        if kind.startswith('case-media-'):
            media=p.locator('[data-inner-media]');full=media.get_by_role('button',name='Full homepage');link=media.locator('.full-homepage-view a');await full.focus();await full.scroll_into_view_if_needed()
            await asyncio.wait_for(holding.wait(),5);assert not await media.locator('video,iframe').count()
            await full.evaluate('b=>{window.firstCaseButton=b;}')
            if kind=='case-media-space':
                await p.keyboard.down('Space');delay.set();await expect(media).to_have_attribute('data-astro-surface','ready')
                assert await full.evaluate('b=>b===window.firstCaseButton && document.activeElement===b');await p.keyboard.up('Space')
            else:
                await full.click();delay.set()
            await expect(link).to_be_visible();await expect(link).to_have_attribute('href','/images/projects/cdrc-full-homepage.webp');await expect(link).to_have_attribute('target','_blank');await expect(full).to_be_focused()
            await media.get_by_role('button',name='Live website').press('Enter');await expect(media.get_by_role('button',name='Load the live website')).to_be_visible();await expect(media.locator('iframe')).to_have_count(0)
            await media.get_by_role('button',name='Watch the walkthrough').click();await media.locator('.media-launch').click();await expect(media.locator('video[controls]')).to_have_attribute('src','/videos/cdrc-homepage-walkthrough.mp4')
            await media.get_by_role('button',name='Close active media').click();await expect(media.locator('video,iframe')).to_have_count(0)
        elif kind=='cold':
            last=p.locator('.workflow-steps button').last;await last.wait_for();await last.press('Enter');delay.set()
            await expect(last).to_have_attribute('aria-pressed','true');await expect(p.locator('.workflow-stage-number')).to_contain_text('5 / 5')
        elif kind=='contact':
            first=p.locator('#faq-question-0');second=p.locator('#faq-question-1');await second.wait_for();await second.press('Enter');delay.set()
            await expect(second).to_have_attribute('aria-expanded','true');await expect(first).to_have_attribute('aria-expanded','false');await expect(second).to_be_focused()
        elif kind=='home':
            button=p.locator('.process-card-toggle').nth(1);await button.wait_for();await button.press('Enter');delay.set()
            await expect(button).to_have_attribute('aria-expanded','true');await expect(button).to_be_focused()
        elif kind=='worksheet':
            section=p.locator('#time-savings');await section.wait_for();await section.evaluate("e=>{window.originalWorksheet=e;window.originalName=e.querySelector('.worksheet-name input');}");delay.set()
            await p.wait_for_function("document.querySelector('.worksheet-actions a')?.href.includes('worksheet=')")
            result['stableAnchor'],result['stableInput']=await p.evaluate("[window.originalWorksheet===document.getElementById('time-savings'),window.originalName===document.querySelector('.worksheet-name input')]")
            await p.get_by_role('spinbutton',name='Cases per week').fill('50');await expect(p.locator('.worksheet-result').first).to_contain_text('3 h 30 min')
            assert result['stableAnchor'] and result['stableInput'],'hydration detached a visitor’s worksheet anchor or input'
        else:
            # The saved choice must be effective before the unrelated chat code is available.
            off=p.get_by_role('button',name='Turn counts off');await off.wait_for(state='attached');await expect(off).to_have_attribute('aria-pressed','true',timeout=2000)
            on=p.get_by_role('button',name='Turn counts on');await on.click();assert await p.evaluate("localStorage.getItem('nasyrtech-optional-counts')")== 'on';delay.set()
            await expect(p.locator('.nt-launcher')).to_be_visible();await expect(on).to_have_attribute('aria-pressed','true');await off.click();await expect(off).to_have_attribute('aria-pressed','true')
        assert held,'test did not exercise the named optional module hold'
        result['ok']=not errors
    except Exception as ex:result.update(ok=False,error=str(ex)[:650])
    finally:delay.set();result.update(held=held,pageErrors=errors,blockedBeforeNetwork=blocked);await ctx.close()
    return result

async def main(a):
    base=origin(a.port);pkg=a.package.resolve();review=json.loads((pkg.parent/'review.json').read_bytes());br=json.loads((pkg/'server/local-preview.json').read_bytes());assert review['url']==base and review['buildId']==br['buildId']
    with browser_lock(a.lock):
        async with async_playwright() as pw:
            b=await pw.chromium.launch(headless=True,args=CHROME_ARGS,executable_path=a.chrome);rows=[]
            try:
                for k in a.cases:rows.append(await case(b,base,pkg/'client',k))
            finally:await b.close()
    report={'build':br['buildId'],'revision':br['sourceRevision'],'review':pkg.parent.name,'rows':rows,'ok':all(r['ok'] for r in rows)}
    a.output.write_text(json.dumps(report,indent=2)+'\n',encoding='utf8');print(json.dumps(report));return 0 if report['ok'] else 1
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--package',required=True,type=Path);ap.add_argument('--port',type=int,required=True);ap.add_argument('--lock',type=Path,required=True);ap.add_argument('--output',type=Path,required=True);ap.add_argument('--chrome',default='C:/Program Files/Google/Chrome/Application/chrome.exe');ap.add_argument('--cases',nargs='+',choices=list(CASES),default=list(CASES));raise SystemExit(asyncio.run(main(ap.parse_args())))
