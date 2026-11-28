"""Hold the real pricing module. Verify first native links without waiting for hydration."""
import argparse, asyncio, json, re, threading
from contextlib import contextmanager
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from playwright.async_api import async_playwright, expect
from review_browser_support import ROOT, CHROME_ARGS, origin, browser_lock, guard

class Static(SimpleHTTPRequestHandler):
    def log_message(self,format,*args):pass

@contextmanager
def target(port):
    if port:yield origin(port);return
    # Red reproducer from this worktree's own already-built public assets.
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Static,directory=str(ROOT/'dist/client'))) as http:
        assert http.server_port not in (4870,4871,4872)
        thread=threading.Thread(target=http.serve_forever,daemon=True);thread.start()
        try:yield f'http://127.0.0.1:{http.server_port}'
        finally:http.shutdown();thread.join()

async def run(base,report):
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(args=CHROME_ARGS)
        for mode,offering,city in [('mouse','website-design','toronto'),('keyboard','website-design','toronto'),('new-tab','brand-strategy','toronto'),('release','website-design','toronto'),('asset-failure','website-design','toronto'),('no-js','brand-strategy',None)]:
            ctx=await browser.new_context(java_script_enabled=mode!='no-js',service_workers='block',reduced_motion='reduce')
            parked,release=asyncio.Event(),asyncio.Event();view_held,allow_view=asyncio.Event(),asyncio.Event(); blocked=[];errors=[]
            async def hold(route):
                if urlsplit(route.request.url).path.endswith('/pricing-views/website-design.json') and mode in ('mouse','asset-failure'):
                    view_held.set();await allow_view.wait()
                    if mode=='asset-failure':await route.fulfill(status=503,body='Unavailable optional native view')
                    else:await route.continue_()
                    return True
                if re.search(r'/PricingIsland\.[^/]+\.js$',urlsplit(route.request.url).path):
                    parked.set();await release.wait()
                    try:await route.continue_()
                    except Exception:pass # the native navigation may already have unloaded it
                    return True
                return False
            await guard(ctx,base,blocked,hold)
            p=await ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
            family='websites-ecommerce' if offering=='website-design' else 'branding-design'
            # A JavaScript-disabled visit keeps the original static brand choice even on the requested website URL.
            requested='websites-ecommerce&service=website-design' if mode=='no-js' else family+'&service='+offering
            url=base+'/pricing/?category='+requested+'&market=toronto#packages'
            result={'mode':mode,'requested':urlsplit(url).query};report['cases'].append(result)
            try:
                await p.goto(url,wait_until='domcontentloaded');
                if mode!='no-js':await asyncio.wait_for(parked.wait(),10)
                if mode in ('mouse','asset-failure'):
                    await asyncio.wait_for(view_held.wait(),7)
                    fallback=p.locator('#packages a[href*="package=Complete"]')
                    result['wrongFallbackGated']=await fallback.evaluate('a=>{a.focus();return !!a.closest("[inert]") && document.activeElement!==a && getComputedStyle(a).visibility==="hidden"}')
                    assert result['wrongFallbackGated'];allow_view.set()
                    if mode=='asset-failure':release.set()
                link=p.locator('#packages .pricing-plan').filter(has=p.get_by_role('heading',name='Complete',exact=True)).get_by_role('link',name='Choose complete')
                await expect(link).to_be_visible(timeout=7000)
                target_href='/contact/?service='+family+'&offering='+offering+'&package=Complete'+('&market='+city if city else '')+'#project-brief'
                # Read the unmodified DOM href BEFORE any pointer, focus or click handler can repair it.
                result.update(rawHref=await link.get_attribute('href'),title=await p.locator('#pricing-plan-panel .pricing-selected-service h3 .sr-only').inner_text(),selectedTab=await p.locator('.pricing-service-tabs [aria-selected=true]').get_attribute('id'),price=await p.locator('.pricing-plan.is-featured .pricing-quote strong').inner_text(),held=parked.is_set(),ssr=await p.locator('astro-island[ssr]').count())
                assert result['rawHref']==target_href, f"first native href: {result['rawHref']} != {target_href}"
                assert result['selectedTab']=='pricing-service-'+offering
                if offering=='website-design':
                    assert result['title']=='Custom website design & development' and result['price']=='$2,499'
                    await expect(p.locator('.pricing-plan.is-featured .pricing-fit')).to_have_text('Up to 10 pages with CMS or blog')
                assert result['ssr']==(0 if mode=='asset-failure' else 1)
                if mode=='no-js':continue
                if mode!='asset-failure':await expect(p.locator('.pricing-compare-toggle')).to_be_disabled()
                if mode=='release':
                    release.set();await expect(p.locator('astro-island[ssr]')).to_have_count(0);await p.locator('.pricing-compare-toggle').click();await expect(p.locator('.pricing-compare-toggle')).to_have_attribute('aria-expanded','true');await expect(link).to_have_attribute('href',target_href);continue
                if mode=='keyboard':
                    await p.locator('.pricing-plan').first.get_by_role('link').focus();await p.keyboard.press('Tab');await expect(link).to_be_focused();await p.keyboard.press('Enter')
                elif mode=='new-tab':
                    # Modifier-created background tabs need not expose an opener;
                    # observe the actual newly created browser-context page.
                    async with ctx.expect_page(timeout=8000) as page_info:await link.click(modifiers=['Control'])
                    extra=await page_info.value;await extra.wait_for_url(base+target_href);result['nativeNewTab']=extra.url;assert p.url==url;continue
                else:await link.click()
                await p.wait_for_url(base+target_href);result['destination']=p.url
            finally:
                allow_view.set();release.set();await ctx.close();result.update(blocked=blocked,pageErrors=errors)
            assert not blocked and not errors,result
        await browser.close()
    assert all(not r['blocked'] and not r['pageErrors'] for r in report['cases']);report['ok']=True

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--lock',required=True);ap.add_argument('--port',type=int);a=ap.parse_args();report={'ok':False,'cases':[],'buildId':json.loads((ROOT/'dist/server/local-preview.json').read_bytes())['buildId']}
    evidence=ROOT/'.astro-evidence'/('first-action-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')+'.json')
    try:
        with target(a.port) as base,browser_lock(a.lock):report['origin']=base;asyncio.run(run(base,report))
    finally:evidence.parent.mkdir(exist_ok=True);evidence.write_text(json.dumps(report,indent=2),encoding='utf8');print(evidence);print(json.dumps(report,indent=2))
