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
SCENARIOS = ('preboot-flat', 'leaf-flat', 'new-tab', 'ordinary', 'middle', 'no-js')
CITY_STATE = r'''s=>({slug:s.querySelector('select').value, href:s.querySelector('.atlas-guide-link').getAttribute('href'),
  name:s.querySelector('.atlas-guide-link').getAttribute('aria-label'), place:s.querySelector('[aria-live] span').textContent,
  focus:s.querySelector('[aria-live] strong').textContent, coordinates:s.querySelector('.atlas-point-source').textContent.replace(/\s+/g,' ').trim(),
  citation:s.querySelector('.atlas-point-source').getAttribute('href')})'''

async def run(chrome, fixture, scenarios):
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
                        html = '<!doctype html><head><style>'+fixture['css']+'</style></head><body data-page-kind="service-areas"><main id="main">'+fixture['pages'][u.path]+'</main>'
                        if u.path == AREAS:
                            html += '<script>'+fixture['prelude']+'</script><script type="module" src="/__atlas/entry.js"></script>'
                        return await route.fulfill(body=html+'</body>', content_type='text/html; charset=utf-8')
                    if u.path.startswith('/__atlas/'):
                        name = u.path.split('/')[-1]
                        if name == ('entry.js' if action == 'preboot-flat' else fixture['leaf']):
                            held.set(); await release.wait()
                        return await route.fulfill(body=fixture['assets'][name], content_type='text/javascript')
                    if u.path == '/images/locations/world-land.svg':
                        return await route.fulfill(path=ROOT/'public/images/locations/world-land.svg', content_type='image/svg+xml')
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
                    actual=await page.locator('.market-atlas-intro').evaluate(CITY_STATE)
                    assert actual==m, (action,actual,m)
                async def directory():
                    assert await page.locator(DIRECTORY).evaluate_all("els=>els.map(a=>a.getAttribute('href'))") == all_links
                try:
                    await page.goto(ORIGIN+AREAS,wait_until='commit' if action=='preboot-flat' else 'domcontentloaded')
                    if action=='preboot-flat': await page.wait_for_function("document.readyState !== 'loading'")
                    await directory()
                    if not js:
                        assert not await page.locator('#atlas-city').is_visible(); assert await link.is_visible()
                        await state('toronto')
                        await page.locator(DIRECTORY+'[href="'+expected['dubai']['href']+'"]').click()
                        assert page.url==ORIGIN+expected['dubai']['href']; return
                    await asyncio.wait_for(held.wait(),5)
                    assert not await page.locator('[data-astro-surface] .market-atlas-intro').count()
                    if action in ('preboot-flat','leaf-flat'):
                        flat=page.get_by_role('button',name='Flat map',exact=True)
                        assert await flat.is_enabled()
                        await flat.focus(); await page.evaluate("window.atlasScrollKeys=[];document.addEventListener('keydown',e=>atlasScrollKeys.push([e.key,e.defaultPrevented]))")
                        for key in ('ArrowDown','Home','End'): await page.keyboard.press(key)
                        assert await page.evaluate('atlasScrollKeys')==[[k,False] for k in ('ArrowDown','Home','End')]
                        if action=='preboot-flat': await flat.click()
                        else: await flat.press('Space')
                        viewport=page.locator('.market-atlas-intro .atlas-viewport')
                        assert await viewport.get_attribute('data-mode')=='map' and await flat.get_attribute('aria-pressed')=='true'
                        assert await viewport.get_attribute('data-ready')=='false' and await viewport.locator('.atlas-flat-land').count()==1
                        await page.select_option('#atlas-city','dubai');await state('dubai')
                        focused=page.locator('.atlas-point-source') if action=='preboot-flat' else flat
                        await focused.focus()  # deliberately never navigate the external citation
                        await page.evaluate('''() => {window.firstAtlas=[];const state='''+CITY_STATE+''';const append=Node.prototype.appendChild;
                          Node.prototype.appendChild=function(n){const r=append.call(this,n);if(n.matches?.('.market-atlas-intro')&&n.isConnected) firstAtlas.push([n.querySelector('.atlas-viewport').dataset.mode,state(n)]);return r;};}''')
                        release.set()
                        await page.locator('[data-astro-surface="ready"] .market-atlas-intro').wait_for()
                        assert await page.evaluate('firstAtlas')==[['map',expected['dubai']]]
                        assert await focused.evaluate('el=>el===document.activeElement');await state('dubai')
                        await viewport.scroll_into_view_if_needed();await page.wait_for_function('''()=>document.querySelector('.market-atlas-intro .atlas-viewport[data-mode="map"][data-ready="true"] canvas')!==null''')
                        assert await viewport.locator('canvas').evaluate('''c=>{const b=c.getContext('2d');return b&&c.width>1&&c.height>1&&b.getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)}'''), 'real Fabric canvas must draw'
                        return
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
            for action in scenarios:
                await scenario(action); print(action+': passed',flush=True)
        finally: await browser.close()

if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('--chrome',default='C:/Program Files/Google/Chrome/Application/chrome.exe')
    args.add_argument('--lock',type=Path,default=ROOT.parent/'evidence/astra-r2/browser-lab.lock')
    args.add_argument('--reviewed',action='store_true',help='negative control: use the 3c86c35 atlas and its missing prelude in memory')
    args.add_argument('--baseline-06adced',action='store_true',help='replay the independently reviewed atlas and parser in memory')
    args.add_argument('--scenario',choices=SCENARIOS,action='append',help='limit replay to named scenarios (repeatable)')
    a=args.parse_args()
    f=json.loads(subprocess.check_output(['node','tests/astro/atlas_first_fixture.mjs']+(['--reviewed'] if a.reviewed else [])+(['--baseline-06adced'] if a.baseline_06adced else []),cwd=ROOT))
    with browser_lock(a.lock,timeout=25): asyncio.run(run(a.chrome,f,a.scenario or SCENARIOS))
