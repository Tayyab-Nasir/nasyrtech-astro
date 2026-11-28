"""Offline source regression: actual Chromium navigation while the atlas leaf is held. No listener or dist."""
import argparse, asyncio, json, subprocess
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from review_browser_support import ROOT, CHROME_ARGS, browser_lock

# Only Playwright fulfillment exists; Chrome's resolver maps every host to NOTFOUND.
ORIGIN = 'http://atlas.invalid'
AREAS = '/service-areas/'
LINK = '.market-atlas-intro .atlas-guide-link'
DIRECTORY = '#markets .directory-country li a'

async def run(chrome, fixture):
    expected = {m['slug']: m for m in fixture['expected']}
    all_links = [m['href'] for m in expected.values()]
    assert len(set(all_links)) == len(all_links) == 41
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=chrome, args=[*CHROME_ARGS,'--disable-gpu-shader-disk-cache','--disk-cache-size=1'])
        try:
            async def scenario(action):
                js = action != 'no-js'
                ctx = await browser.new_context(java_script_enabled=js, service_workers='block', reduced_motion='reduce')
                ctx.set_default_timeout(5000)
                held, release = asyncio.Event(), asyncio.Event()
                denied, errors, documents = [], [], []
                ctx.on('request', lambda req: documents.append(req.url) if req.is_navigation_request() else None)
                async def serve(route):
                    req = route.request; u = urlsplit(req.url)
                    if (u.scheme+'://'+u.netloc != ORIGIN or req.method != 'GET'):
                        denied.append(req.url); return await route.abort()
                    if req.resource_type == 'document' and u.path in fixture['pages']:
                        html = '<!doctype html><body data-page-kind="service-areas"><main id="main">'+fixture['pages'][u.path]+'</main>'
                        if u.path == AREAS:
                            html += '<script>'+fixture['prelude']+'</script><script type="module" src="/__atlas/entry.js"></script>'
                        return await route.fulfill(body=html+'</body>', content_type='text/html; charset=utf-8')
                    if u.path.startswith('/__atlas/'):
                        name = u.path.split('/')[-1]
                        if name == fixture['leaf']:
                            held.set(); await release.wait()
                        return await route.fulfill(body=fixture['assets'][name], content_type='text/javascript')
                    if req.resource_type in ('image','font','media'):
                        return await route.fulfill(status=204)
                    denied.append(u.path); await route.abort()
                await ctx.route('**/*', serve)
                await ctx.route_web_socket('**/*',lambda ws: ws.close())
                page = await ctx.new_page()
                page.on('pageerror',lambda e: errors.append(str(e)))
                link = page.locator(LINK)
                async def state(slug):
                    m=expected[slug]
                    actual=await page.locator('.market-atlas-intro').evaluate('''s=>({
                      slug:s.querySelector('select').value, href:s.querySelector('.atlas-guide-link').getAttribute('href'),
                      name:s.querySelector('.atlas-guide-link').getAttribute('aria-label'),
                      place:s.querySelector('[aria-live] span').textContent,focus:s.querySelector('[aria-live] strong').textContent})''')
                    assert actual==m, (action,actual,m)
                async def directory():
                    assert await page.locator(DIRECTORY).evaluate_all("els=>els.map(a=>a.getAttribute('href'))") == all_links
                try:
                    await page.goto(ORIGIN+AREAS,wait_until='domcontentloaded'); await directory()
                    if not js:
                        assert not await page.locator('#atlas-city').is_visible(); assert await link.is_visible()
                        await state('toronto')
                        await page.locator(DIRECTORY+'[href="'+expected['dubai']['href']+'"]').click()
                        assert page.url==ORIGIN+expected['dubai']['href']; return
                    await asyncio.wait_for(held.wait(),5)
                    assert not await page.locator('[data-astro-surface] .market-atlas-intro').count()
                    await page.select_option('#atlas-city','dubai')
                    if action=='ordinary':
                        await link.click(); assert page.url==ORIGIN+expected['dubai']['href']
                        assert 'Dubai' in await page.locator('h1').inner_text(); return
                    async with ctx.expect_page() as opened:
                        if action=='middle': await link.click(button='middle')
                        else: await link.click(modifiers=['ControlOrMeta'])
                    tab=await opened.value; await tab.wait_for_load_state('domcontentloaded')
                    cdp=await ctx.new_cdp_session(tab)
                    frame=(await cdp.send('Page.getFrameTree'))['frameTree']['frame']
                    target=frame.get('unreachableUrl') or frame['url']
                    assert target==ORIGIN+expected['dubai']['href'], (action,'first native tab',target,documents)
                    # Browser-initiated background tabs can issue their first request before
                    # Playwright attaches. Check Chrome's actual target above (never substitute
                    # the href); reload that history entry through the in-memory route if needed.
                    if frame.get('unreachableUrl'): await tab.reload(wait_until='domcontentloaded')
                    assert tab.url==target and 'Dubai' in await tab.locator('h1').inner_text()
                    await tab.close()
                    assert page.url==ORIGIN+AREAS; await state('dubai'); await directory()
                    if action=='middle': return
                    # All 41 option destinations, accessible names and both live-preview fields
                    # must use the reference values, not a Dubai special case.
                    for slug in expected:
                        await page.select_option('#atlas-city',slug); await state(slug)
                    await page.select_option('#atlas-city','dubai')
                    # Observe the actual first connected React tree synchronously. A later draft-replay fix is too late.
                    await page.evaluate('''() => {window.firstGuideMounts=[]; const append=Node.prototype.appendChild;
                      Node.prototype.appendChild=function(child){const result=append.call(this,child);
                        const a=child.querySelector?.('.atlas-guide-link');if(a?.isConnected)firstGuideMounts.push(a.getAttribute('href'));return result;};}''')
                    await link.focus(); release.set()
                    await page.locator('[data-astro-surface="ready"] .market-atlas-intro').wait_for(); await state('dubai')
                    history=await page.evaluate('firstGuideMounts'); assert history and set(history)=={expected['dubai']['href']},history
                    assert await link.evaluate('a=>document.activeElement===a')
                    await page.select_option('#atlas-city','sydney'); await state('sydney'); await directory()
                finally:
                    release.set(); await ctx.close()
                    assert not denied and not errors,(action,denied,errors)
            for action in ('new-tab','ordinary','middle','no-js'):
                await scenario(action); print(action+': passed',flush=True)
        finally: await browser.close()

if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('--chrome',default='C:/Program Files/Google/Chrome/Application/chrome.exe')
    args.add_argument('--lock',type=Path,default=ROOT.parent/'evidence/astra-r2/browser-lab.lock')
    args.add_argument('--reviewed',action='store_true',help='negative control: use the 3c86c35 atlas and its missing prelude in memory')
    a=args.parse_args()
    f=json.loads(subprocess.check_output(['node','tests/astro/atlas_first_fixture.mjs']+(['--reviewed'] if a.reviewed else []),cwd=ROOT))
    with browser_lock(a.lock,timeout=25): asyncio.run(run(a.chrome,f))
