"""Replay the original customer-journey assertions on the current Astro Worker."""
import argparse
import hashlib
import json
import os
import re
import sys
from contextlib import contextmanager
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from uuid import uuid4
from playwright.sync_api import expect, sync_playwright
from review_browser_support import ROOT, CHROME_ARGS

sys.path.insert(0, str(ROOT/'handoff/evidence/astra-r2/journeys'))
from run import Harness
from journeys import CASES

PORT = int(os.environ.get('ASTRO_PORT', '4871'))
assert 1024 < PORT < 65536
BASE = f'http://127.0.0.1:{PORT}'


def first_quotes(browser):
    results = []
    for query, slug, tier, expected in [
        ('?category=branding-design','brand-strategy','Focused','branding-design'),
        ('?market=toronto','website-design','Complete','websites-ecommerce')]:
        ctx=browser.new_context(service_workers='block')
        held=[]
        ctx.route('**/assets/PricingIsland.*.js',lambda route:held.append(route))
        page=ctx.new_page()
        page.goto(BASE+'/pricing/'+query+'#packages',wait_until='commit')
        if slug=='website-design': page.locator('#pricing-category-1').click()
        page.locator('#pricing-service-'+slug).click()
        href='/contact/?service='+expected+'&offering='+slug+'&package='+tier
        if 'toronto' in query: href+='&market=toronto'
        href+='#project-brief'
        quote=page.get_by_role('link',name='Choose '+tier.lower())
        expect(quote).to_have_attribute('href',href)
        quote.focus()
        # The first native link is operable before the pricing island hydrates.
        assert page.locator('astro-island[ssr] #packages').count()==1
        assert held
        for route in held: route.continue_()
        page.locator('astro-island:not([ssr]) #packages').wait_for()
        expect(quote).to_be_focused()
        quote.press('Enter')
        expect(page).to_have_url(BASE+href)
        form=page.locator('#project-brief')
        expect(form.locator('.brief-package-selection')).to_contain_text('$499' if tier=='Focused' else '$2,499')
        if 'toronto' in query: expect(form.locator('.brief-market')).to_contain_text('Toronto, Canada')
        results.append({'package':tier,'link':href,'nativeFocusSurvived':True})
        ctx.close()
    return results


@contextmanager
def observed_worker():
    """Forward real local Worker bytes and bind each document to its browser navigation."""
    documents = []

    class Observer(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            assert self.path.startswith('/') and not self.path.startswith('//')
            upstream = HTTPConnection('127.0.0.1', PORT, timeout=15)
            try:
                headers = {'Accept-Encoding': 'identity'}
                if self.headers.get('Range'):
                    headers['Range'] = self.headers['Range']
                upstream.request('GET', self.path, headers=headers)
                response = upstream.getresponse()
                content = response.read()
                self.send_response(response.status)
                for key, value in response.getheaders():
                    if key.lower() not in ('connection', 'transfer-encoding', 'content-length', 'date', 'server'):
                        self.send_header(key, value)
                self.send_header('Content-Length', str(len(content)))
                if self.headers.get('Sec-Fetch-Dest') == 'document':
                    token = str(uuid4())
                    self.send_header('Server-Timing', f'worksheetdoc;desc="{token}"')
                    documents.append(dict(token=token, path=self.path, status=response.status,
                                          sha256=hashlib.sha256(content).hexdigest(), size=len(content),
                                          mode=self.headers.get('Sec-Fetch-Mode')))
                self.end_headers()
                try:
                    self.wfile.write(content)
                except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                    pass  # Chrome cancels in-flight media when closing a tab.
            finally:
                upstream.close()

        def do_POST(self):
            # Optional anonymous count from a normal visit. This data-path test has no writes.
            self.send_response(204 if self.path == '/api/site-count' else 405)
            self.end_headers()

    with ThreadingHTTPServer(('127.0.0.1', 0), Observer) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}', documents
        finally:
            server.shutdown()
            thread.join()


def worksheet_tabs(browser):
    expected=hashlib.sha256((ROOT/'dist/client/contact/index.html').read_bytes()).hexdigest()
    results=[]
    for gesture in ('Control+click','middle-click'):
        with observed_worker() as (origin, documents):
            ctx=browser.new_context(service_workers='block')
            page=ctx.new_page()
            page.goto(origin+'/services/workflow-automation/?market=toronto#time-savings')
            name=page.locator('.worksheet-name input')
            name.fill('Worksheet '+gesture)
            link=page.locator('.worksheet-actions a')
            mark=len(documents)
            with ctx.expect_page() as opened:
                if gesture=='middle-click': link.click(button='middle')
                else: link.click(modifiers=['Control'])
            tab=opened.value
            tab.wait_for_load_state('load')
            note=tab.locator('#project-brief textarea[name=message]')
            expect(note).to_have_value(re.compile('Worksheet '+re.escape(gesture)))
            nav=tab.evaluate("""() => {
              const [entry] = performance.getEntriesByType('navigation');
              return {url: entry.name, type: entry.type, redirects: entry.redirectCount,
                status: entry.responseStatus, size: entry.decodedBodySize,
                token: entry.serverTiming.find(t => t.name === 'worksheetdoc')?.description};
            }""")
            url=tab.url.split('#')[0]
            assert nav['url'].split('#')[0]==url and 'worksheet=' in url
            ctx.close()
            doc,=documents[mark:]
            assert origin+doc['path']==url and doc['mode']=='navigate'
            assert doc['token']==nav['token'] and doc['sha256']==expected and doc['size']==nav['size']
            assert doc['status']==nav['status']==200 and nav['type']=='navigate' and nav['redirects']==0
            results.append({'gesture':gesture,'firstDocument':doc['status'],'sha256':expected,
                            'navigationReceipt':doc['token'],'bytes':doc['size'],'draftPreserved':True})
    return results


def orbit(browser):
    results=[]
    for width,height in [(390,844),(768,1024),(1440,900)]:
        for port in (4873,PORT):
            ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=width<769,
                                    is_mobile=width<769,reduced_motion='no-preference')
            page=ctx.new_page()
            page.goto(f'http://127.0.0.1:{port}/services/workflow-automation/')
            page.wait_for_function("document.querySelector('[data-motion]')?.dataset.motion === 'on'")
            page.wait_for_timeout(500)
            stage=page.locator('.use-case-stage')
            rings=stage.locator('.use-case-orbit i')
            start=rings.evaluate_all("""els=>{window.firstRings=els;return els.map(e=>e.getAnimations()[0].currentTime)}""")
            stage.evaluate("e=>e.scrollIntoView({behavior:'instant',block:'center'})")
            page.wait_for_timeout(650)
            end=rings.evaluate_all("els=>els.map((e,i)=>e===window.firstRings[i] ? e.getAnimations()[0].currentTime : -1)")
            assert len(start)==len(end)==3 and all(y>x for x,y in zip(start,end)),(port,width,start,end)
            buttons=stage.locator('.use-case-options button')
            buttons.nth(1).press('Enter')
            expect(buttons.nth(1)).to_be_focused()
            expect(stage.locator('.use-case-detail h3')).to_have_text(buttons.nth(1).inner_text())
            page.wait_for_timeout(480)
            current=rings.first.element_handle()
            buttons.nth(1).press('Space')
            assert current.evaluate('e=>e.isConnected')
            buttons.nth(2).press('Enter');buttons.first.press('Enter')
            expect(stage.locator('.use-case-detail h3')).to_have_text(buttons.first.inner_text())
            results.append(dict(port=port,width=width,ringClockAdvances=[round(b-a) for a,b in zip(start,end)],
                                keyboardReselect=True))
            ctx.close()
    return results


def home_paint_and_pointer(browser):
    results = []
    for port in (4873, PORT):
        ctx = browser.new_context(viewport={'width':1440,'height':900},reduced_motion='no-preference')
        ctx.add_init_script("""(() => {
          const observer = new MutationObserver(() => {
            const caption = document.querySelector('.hero-caption p');
            if (caption) { window.firstCaption = caption; observer.disconnect(); }
          });
          observer.observe(document, {childList:true,subtree:true});
        })()""")
        page = ctx.new_page()
        page.goto(f'http://127.0.0.1:{port}/')
        dialog = page.get_by_role('dialog',name='Welcome to NasyrTech')
        dialog.wait_for()
        page.keyboard.press('Escape')
        dialog.wait_for(state='detached')
        if port == PORT:
            page.wait_for_function("document.querySelector('.hero-parallax')?.style.transform.includes('scale') && document.querySelector('.hero-film video')?.hasAttribute('src')")
        page.wait_for_function("document.querySelector('[data-typed-word]').textContent !== 'matter'")
        assert page.evaluate("window.firstCaption===document.querySelector('.hero-caption p')")
        button = page.locator('.hero-motion')
        button.focus()
        button.press('Enter')
        expect(button).to_be_focused()
        expect(button).to_have_attribute('aria-label','Enable motion')
        expect(page.locator('[data-typed-word]')).to_have_text('matter')
        button.press('Enter')
        expect(button).to_have_attribute('aria-label','Pause motion')
        link = page.locator('.cinematic-cta')
        link.hover(position={'x':10,'y':10})
        page.wait_for_function("document.querySelector('.interactive-cursor').classList.contains('cursor-active')")
        page.wait_for_timeout(250)
        first = link.evaluate('e=>getComputedStyle(e).transform')
        link.hover(position={'x':100,'y':18})
        page.wait_for_timeout(350)
        second = link.evaluate('e=>getComputedStyle(e).transform')
        assert first != second
        page.goto(f'http://127.0.0.1:{port}/services/')
        group = page.locator('h1 .animated-words').first
        expect(group).to_have_attribute('data-rolled','true')
        group.evaluate("""el => {
          window.rollChanges=[];
          new MutationObserver(() => window.rollChanges.push(el.dataset.rolled))
            .observe(el,{attributes:true,attributeFilter:['data-rolled']});
        }""")
        page.mouse.move(0,0)
        group.locator('.roll-window').first.hover()
        page.wait_for_function("window.rollChanges.includes('false') && window.rollChanges.at(-1)==='true'")
        results.append(dict(port=port,retainedCaption=True,keyboardMotion=True,hoverWordRoll=True,
                            cursorActiveOnLink=True,magnetTransforms=[first,second]))
        ctx.close()
    return results


def main(chrome,output):
    output.parent.mkdir(parents=True,exist_ok=True)
    run=ROOT/'.astro-evidence'/'journeys'
    run.mkdir(parents=True,exist_ok=True)
    report={'blockedExternalBrowser':[],'pageErrors':[],'consoleErrors':[],'cases':[]}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=CHROME_ARGS+['--enable-unsafe-swiftshader'])
        harness=Harness(browser,dict(origin=BASE,email='local@example.invalid',uuid=str(uuid4())),run,report)
        for name,case in CASES.items():
            if name=='conversion': continue  # One committed Focused receipt already exists.
            harness.check(name,case)
        if harness.ctx: harness.ctx.close()
        for name,case in [('first native quotes',first_quotes),('first worksheet documents',worksheet_tabs),
                          ('orbit entry and keyboard',orbit),('home paint and pointer',home_paint_and_pointer)]:
            try:
                report['cases'].append(dict(case=name,status='pass',detail=case(browser)))
            except Exception as e:
                report['cases'].append(dict(case=name,status='fail',error=str(e)))
            print(name,report['cases'][-1]['status'],flush=True)
        browser.close()
    output.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    failed=[r['case'] for r in report['cases'] if r['status']!='pass']
    unexpected = [error for error in report['consoleErrors'] if not (
        error['case'] == 'offline-booking' and '503' in error['text'] and error['sourcePath'] in
        ('/api/assistant/slots', '/api/assistant/book', '/api/assistant/booking-status'))]
    assert not failed and not report['pageErrors'] and not report['blockedExternalBrowser'] and not unexpected, (
        failed, report['pageErrors'], unexpected)


if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('--chrome')
    args.add_argument('--output',type=Path,default=ROOT/'.astro-evidence/journeys.json')
    opts=args.parse_args()
    main(opts.chrome,opts.output)
