"""Locked, no-listener Chromium fixture. Every request is fulfilled in memory or denied."""
import argparse, asyncio, base64, json, os, subprocess, uuid
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright, expect
from html import escape
from review_browser_support import ROOT, CHROME_ARGS, browser_lock

BASE = 'http://127.0.0.1:59971'  # virtual origin only; never bind or forward to it
LAB = ROOT.parent / 'evidence/astra-r2/browser-lab.lock'
KEY = 'nasyrtech-optional-counts'
SCRATCH = Path(os.environ.get('LOCALAPPDATA', Path.home())) / 'hermes/cache/scratch'

def child_env():
    env = {key:os.environ[key] for key in ('PATH','SystemRoot','SYSTEMROOT','WINDIR','COMSPEC','LOCALAPPDATA','USERPROFILE','HOME','PLAYWRIGHT_BROWSERS_PATH') if key in os.environ}
    return {**env, 'TEMP':str(SCRATCH),'TMP':str(SCRATCH),'TMPDIR':str(SCRATCH),'ASTRO_TELEMETRY_DISABLED':'1','NO_COLOR':'1'}

def bundle(mode):
    args = ['node','tests/astro/motion_assistant_interop.mjs'] if mode=='split-esm' else ['node','tests/astro/motion_assistant_bundle.mjs',mode]
    completed = subprocess.run(args, cwd=ROOT, env=child_env(), capture_output=True, timeout=95)
    if completed.returncode:raise RuntimeError(completed.stderr.decode('utf8',errors='replace'))
    result = json.loads(completed.stdout)
    result['files']={url:base64.b64decode(b) for url,b in result['files'].items()}
    return result

@lru_cache(maxsize=1)
def original_fragments():
    # Only these three authored SSR fragments enter the owned fixture, never a full page.
    return json.loads((ROOT/'tests/astro/motion_assistant_fragments.json').read_bytes())

class API:
    def __init__(self,*flags):self.flags=flags;self.lock=asyncio.Lock()
    async def __aenter__(self):
        self.proc=await asyncio.create_subprocess_exec('node','--disable-warning=ExperimentalWarning','--experimental-transform-types','--import','./tests/assistant/register-types.mjs','tests/astro/motion_assistant_api.mjs',*self.flags,cwd=ROOT,env=child_env(),stdin=asyncio.subprocess.PIPE,stdout=asyncio.subprocess.PIPE)
        assert (await self.ask({'readback':True}))['leads']==[]
        return self
    async def ask(self,m):
        async with self.lock:
            assert self.proc.stdin is not None and self.proc.stdout is not None
            self.proc.stdin.write(json.dumps(m).encode()+b'\n');await self.proc.stdin.drain()
            data=json.loads(await asyncio.wait_for(self.proc.stdout.readline(),8));assert 'fixtureError' not in data,data;return data
    async def __aexit__(self,*_):
        assert self.proc.stdin is not None;self.proc.stdin.close();assert await asyncio.wait_for(self.proc.wait(),5)==0

class Fixture:
    def __init__(self,assets,server=None):
        self.assets=assets;self.server=server;self.loads=[];self.denied=[];self.errors=[];self.counts=[];self.api=[];self.panel_gate:asyncio.Event|None=None;self.fail_panel=False
        self.drop_once=set();self.chat_gate:asyncio.Event|None=None;self.chat_started=asyncio.Event()
    def html(self,path):
        kinds={'/':'home','/privacy-policy/':'privacy','/terms-and-conditions/':'terms','/contact/':'contact','/services/workflow-automation/':'specialty','/missing-fixture':'not-found'}
        # A static host may serve the same prerendered legal document by its file path.
        kind=kinds.get(path.removesuffix('index.html'),'resource-article')
        styles=''.join(f'<link rel="stylesheet" href="/{name}">' for name in self.assets['entryCSS'])
        fragments=original_fragments();footer=fragments['footer'];privacy=f'<section id="analytics">{fragments["privacy"]}</section>' if kind=='privacy' and self.assets['mode']!='original' else ''
        worksheet='<script type="module" src="/assets/worksheet.js"></script>' if path=='/services/workflow-automation/' and self.assets['hasInstaller'] else ''
        return f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="/fixture-launcher.css">{styles}</head><body data-page-kind="{kind}"><div id="root"><div data-motion="on"><main id="main">{privacy}<div id="worksheet-fixture" data-inner-contact="{escape(fragments['worksheetContact'])}"></div></main><footer id="footer">{footer}</footer><div id="fixture-root"></div><dialog id="site-menu"></dialog></div></div><script type="module" src="/assets/entry.js"></script>{worksheet}</body></html>'''
    async def route(self,route):
        req=route.request;u=urlsplit(req.url);path=u.path
        if u.scheme+'://'+u.netloc!=BASE:
            self.denied.append(('external',req.method,req.url));return await route.abort()
        self.loads.append(path)
        if path.startswith('/api/assistant/') and self.server:
            if path in self.drop_once:
                self.drop_once.remove(path);return await route.abort('connectionrefused')
            if path=='/api/assistant/chat' and self.chat_gate:
                self.chat_started.set();await self.chat_gate.wait()
            response=await self.server.ask({'method':req.method,'url':req.url,'headers':await req.all_headers(),'body':req.post_data})
            self.api.append((path,req.method,response['status'],req.post_data_json if req.post_data else None,json.loads(response['body'])))
            return await route.fulfill(**response)
        if path in ('/images/nasyrtech-logo-mask.webp','/images/services/first-workflow-poster.webp','/videos/first-workflow.vtt') and req.method=='GET':
            return await route.fulfill(body=(ROOT/'public'/path.lstrip('/')).read_bytes(),content_type='text/vtt' if path.endswith('.vtt') else 'image/webp')
        if path=='/api/site-count' and req.method=='POST':
            headers=await req.all_headers();assert not {'cookie','referer'}.intersection(headers),('Unexpected count headers',sorted(headers))
            self.counts.append(req.post_data_json);return await route.fulfill(status=204)  # capture, never invoke real counting
        if path in self.assets['files'] and req.method=='GET':
            if path in self.assets['panel'] and self.panel_gate:
                await self.panel_gate.wait()
                if self.fail_panel:return await route.fulfill(status=503,body='Fixture panel chunk failure')
            return await route.fulfill(body=self.assets['files'][path],content_type='text/css' if path.endswith('.css') else 'text/javascript')
        if path=='/fixture-launcher.css' and req.method=='GET':
            return await route.fulfill(body=(ROOT/'src/assistant-launcher.css').read_bytes(),content_type='text/css')
        if req.resource_type=='document' and req.method=='GET':return await route.fulfill(body=self.html(path),content_type='text/html;charset=utf-8')
        self.denied.append(('unhandled',req.method,path));return await route.abort()
    async def page(self,browser,init=None):
        ctx=await browser.new_context(service_workers='block',viewport={'width':900,'height':820},timezone_id='UTC')
        await ctx.route('**/*',self.route);await ctx.route_web_socket('**/*',lambda ws:ws.close())
        if init:await ctx.add_init_script(init)
        page=await ctx.new_page();page.on('pageerror',lambda e:self.errors.append(str(e)))
        page.set_default_timeout(4500)
        return ctx,page

async def smoke(browser,assets):
    f=Fixture(assets);ctx,p=await f.page(browser,f"sessionStorage.setItem('{KEY}','off')")
    try:
        await p.goto(BASE+'/resources/game-hud-handoff/');await p.wait_for_function('window.fixtureReady && typeof fixtureIntro==="function"');await expect(p.locator('.nt-launcher')).to_have_count(0)
        await p.evaluate('fixtureIntro(false)')
        try:await expect(p.get_by_role('button',name='Open NasyrTech assistant')).to_be_visible(timeout=3000)
        except AssertionError as ex:raise AssertionError('No interactive original launcher after intro on static article') from ex
        launcher=p.get_by_role('button',name='Open NasyrTech assistant');await launcher.hover();await launcher.focus()
        assert assets['panel'] and assets['panelCSS'], 'Expected an independently emitted panel and its authored CSS'
        cold=assets['panel']+assets['panelCSS']+assets['unrelated']
        assert not set(cold).intersection(f.loads) and not f.api and not f.denied and not f.errors and not await ctx.cookies(),(f.loads,f.denied,f.errors)
        print(f"PASS {assets['mode']}: first intro hides launcher; releasing it, hover and focus load no panel JS/CSS, unrelated catalog/scene chunks, API or cookie",flush=True)
    finally:await ctx.close()

async def draft(browser,assets):
    async with API() as api:
        f=Fixture(assets,api);ctx,p=await f.page(browser)
        try:
            await p.goto(BASE+'/');await p.wait_for_function('window.fixtureReady');await p.evaluate('fixtureIntro(false)')
            launcher=p.get_by_role('button',name='Open NasyrTech assistant');await launcher.focus();await p.keyboard.press('Enter');box=p.get_by_role('textbox',name='Message NasyrTech assistant')
            await expect(box).to_be_focused();await expect(p.locator('.nt-panel-header p')).to_have_text('Studio guide');await box.fill('Unsent synthetic project note');await p.evaluate('fixtureIntro(true)');await expect(box).to_be_hidden();await p.evaluate('fixtureIntro(false)');await expect(box).to_be_visible()
            await expect(box).to_have_value('Unsent synthetic project note',timeout=1200)
            await box.press('Escape');await expect(launcher).to_be_focused();await expect(box).to_be_hidden();await launcher.click();await expect(box).to_have_value('Unsent synthetic project note');await p.get_by_role('button',name='Minimize assistant',exact=True).click();await expect(launcher).to_be_focused()
            assert not f.errors and not f.denied,(f.errors,f.denied)
            print('PASS open by keyboard; original guide/config; unsent draft retained through intro, Escape, minimize, return focus',flush=True)
        finally:await ctx.close()

async def privacy(browser,assets):
    f=Fixture(assets);ctx,p=await f.page(browser)
    try:
        await p.goto(BASE+'/privacy-policy/');await p.wait_for_function('window.fixtureReady');await p.evaluate('fixtureIntro(false)');s=p.locator('.counts-settings [role=status]')
        await expect(s).to_have_text('Usage counts On for this browser.',timeout=1600)
        await p.get_by_role('button',name='Turn counts off').click();await expect(s).to_have_text('Usage counts Off for this browser.');assert await p.evaluate(f"localStorage.getItem('{KEY}')")== 'off';assert not f.counts and not f.denied and not f.errors
        print('PASS privacy widget shares the site count owner; real opt-out saved; zero legal-page counts',flush=True)
    finally:await ctx.close()

async def visit(p,path):
    await p.goto(BASE+path);await p.wait_for_function('window.fixtureReady');await p.evaluate('fixtureIntro(false)')

async def open_guide(p):
    await p.get_by_role('button',name='Open NasyrTech assistant',exact=True).click()
    await expect(p.locator('.nt-panel-header p')).to_have_text('Studio guide')

async def fill_intake(p):
    email=f'assistant-fixture-{uuid.uuid4()}@example.invalid'
    for name,value in {'firstName':'Synthetic','lastName':'Fixture','email':email,'phone':'+1 202 555 0100','brief':'Synthetic fixture: redesign the website and compare publishable tiers.'}.items():
        await p.locator(f'.nt-lead-form [name="{name}"]').fill(value)
    return email

async def guide_intake(browser,assets):
    async with API() as api:
        f=Fixture(assets,api);ctx,p=await f.page(browser)
        try:
            await visit(p,'/pricing/?service=website-design&private=not-a-chat-field');await open_guide(p)
            cookie,=await ctx.cookies();assert (cookie['name'],cookie['path'],cookie['httpOnly'],cookie['sameSite'])==('nt_assistant','/api/assistant',True,'Lax')
            config=f.api[-1][-1];assert config['leadCapture'] and not any(config[k] for k in ('aiAvailable','calendarConnected','emailConnected'))
            await p.get_by_role('button',name='I want to redesign my website').click();card=p.locator('.nt-package');await expect(card).to_be_visible()
            assert f.api[-1][3]['page']=='/pricing/?service=website-design' and f.api[-1][-1]['mode']=='guide'
            await expect(card.locator('.nt-price strong')).to_have_text('$1,499');await card.get_by_text('Compare all three packages',exact=True).click()
            await expect(card.locator('.nt-compare-list>li')).to_have_count(3);await card.get_by_role('button',name='View Complete package').click()
            await expect(card.get_by_role('button',name='Complete',exact=True)).to_be_focused();await expect(card.locator('.nt-price strong')).to_have_text('$2,499')
            await card.get_by_role('button',name='Discuss Complete').click();await expect(p.get_by_role('heading',name='Make the first connection.')).to_be_focused();await expect(p.locator('.nt-selected-package')).to_contain_text('Complete package selected')
            await p.get_by_role('button',name='Back to conversation').click();await expect(card).to_be_visible();await card.get_by_role('button',name='Discuss Complete').click()
            # The original deliberately focuses its entry heading after 80ms on every handoff.
            # Let that visible transition finish before testing native invalid-field focus.
            await expect(p.get_by_role('heading',name='Make the first connection.')).to_be_focused()
            email=await fill_intake(p);submit=p.get_by_role('button',name='Send project enquiry');await submit.click();await expect(p.locator('[name=consent]')).to_be_focused();assert not [r for r in f.api if r[0].endswith('/leads')]
            if assets['mode']=='candidate':
                await p.evaluate('fixtureIntro(true)');await p.evaluate('fixtureIntro(false)');await expect(p.locator('.nt-lead-form [name=email]')).to_have_value(email)
            await p.locator('[name=consent]').check();await submit.click();await expect(p.get_by_role('heading',name='A good start.')).to_be_focused();reference=await p.locator('.nt-receipt code').inner_text()
            snap=await api.ask({'readback':True});row,=snap['leads'];payload=next(r[3] for r in f.api if r[0].endswith('/leads'))
            assert ('NT-'+row['id'],row['idempotency_key'],row['email'],row['offering'],row['plan'],row['specialist'],row['status'])==(reference,payload['idempotencyKey'],email,'website-design','Complete','developer','received');assert row['calendar_consent']==row['email_consent']==snap['analytics']==snap['notifications']==snap['calls']['external']==0 and not snap['bookings']
            async with p.expect_download() as out:await p.get_by_role('button',name='Download your request').click()
            download=await out.value;data=json.loads(Path(await download.path()).read_bytes());assert data['receipt']['reference']==reference and data['request']['email']==email
            await p.get_by_role('button',name='Remove this request').click();await expect(p.locator('.nt-receipt')).to_contain_text('request was removed');assert not (await api.ask({'readback':True}))['leads']
            await p.get_by_role('button',name='Back to conversation').click();box=p.get_by_role('textbox',name='Message NasyrTech assistant')
            for prompt,expected,href in [('What does your design and development process look like?','Discover, Create, Build, and Evolve.','/contact/#faq'),('Do you work with clients in my market?','Prices are in USD.','/pricing/')]:
                await box.fill(prompt);await box.press('Enter');answer=p.locator('.nt-message-assistant').last;await expect(answer).to_contain_text(expected);await expect(answer.locator('.nt-sources a')).to_have_attribute('href',href)
            assert await p.evaluate("JSON.parse(sessionStorage.getItem('nt-assistant-conversation-v1')).messages.length")>=6
            await visit(p,'/resources/game-hud-handoff/');await open_guide(p);await expect(p.locator('.nt-message-assistant').last).to_contain_text('Prices are in USD.');await p.get_by_role('button',name='New conversation').click();await expect(p.locator('.nt-message')).to_have_count(0);assert await p.evaluate("sessionStorage.getItem('nt-assistant-conversation-v1')") is None
            assert not f.errors and not f.denied,(f.errors,f.denied)
            print('PASS actual guide service/price FAQ + $1,499/$2,499 package UI; tab history; consent-gated selected Complete/developer lead stored once, downloaded and deleted; 0 booking/mail/analytics rows',flush=True)
        finally:await ctx.close()

async def meeting(browser,assets):
    for flags in [(),('--no-leads',),('--calendar-double',)]:
        async with API(*flags) as api:
            f=Fixture(assets,api);ctx,p=await f.page(browser)
            try:
                await visit(p,'/');await open_guide(p);await p.get_by_role('button',name='Request a meeting',exact=True).click()
                if '--no-leads' in flags:
                    await expect(p.locator('.nt-lead-form')).to_have_count(0);await expect(p.locator('.nt-form-note')).to_contain_text('reach the studio directly');await expect(p.locator('.nt-direct-contact a').first).to_have_attribute('href','mailto:contact@nasyrtech.com')
                    print('PASS no lead binding: direct contact fallback, no intake form or claim of a booking',flush=True);continue
                await fill_intake(p);await expect(p.locator('[name=emailConsent]')).to_have_count(0);await p.locator('[name=consent]').check()
                if not flags:
                    await expect(p.get_by_role('button',name='Check availability')).to_have_count(0);await expect(p.locator('.nt-lead-form')).to_contain_text('not a reserved slot')
                    await p.locator('[name=preferredTime]').fill((datetime.now(timezone.utc)+timedelta(days=2)).strftime('%Y-%m-%dT12:30'));await p.get_by_role('button',name='Send meeting request').click();await expect(p.locator('.nt-receipt')).to_contain_text('not booked yet')
                    d=await api.ask({'readback':True});assert d['leads'][0]['status']=='meeting_requested' and not d['bookings'] and not d['notifications']
                    csrf=next(r[4]['csrf'] for r in f.api if r[0].endswith('/config'))
                    # Real disconnected API responses with the actual private session. These are not an availability mock.
                    res=await p.evaluate('''async csrf=>{const out=[];for(const ep of ['slots','book','booking-status']){const r=await fetch('/api/assistant/'+ep,{method:'POST',headers:{'Content-Type':'application/json','X-Assistant-CSRF':csrf},body:JSON.stringify({specialist:'consultant'})});out.push([r.status,(await r.json()).error])}return out}''',csrf)
                    assert res==[[503,'calendar_unavailable']]*3,res
                    print('PASS disconnected calendar: manual preference saved, no appointment; authenticated slots/book/booking-status all 503 calendar_unavailable',flush=True)
                else:
                    check=p.get_by_role('button',name='Check availability');await check.click();slots=p.get_by_role('combobox',name='Available times');await expect(slots).to_be_visible();opts=await slots.locator('option').count();assert opts>1
                    await slots.select_option(index=1);book=p.get_by_role('button',name='Book meeting',exact=True);await book.click();await expect(p.locator('[name=calendarConsent]')).to_be_focused();assert not [r for r in f.api if r[0].endswith('/leads')];await p.locator('[name=calendarConsent]').check();await book.click()
                    await expect(p.locator('.nt-receipt')).to_contain_text('link is being prepared');marker=await p.evaluate("JSON.parse(sessionStorage.getItem('nt-assistant-pending-booking-v1'))");assert set(marker)=={'reference','start','specialist','savedAt'}
                    before=len(f.api);await visit(p,'/resources/game-hud-handoff/');await expect(p.locator('button.nt-launcher')).to_have_attribute('aria-expanded','false');await expect(p.locator('.nt-unread')).to_have_text('1',timeout=10500)
                    after=[r[0].split('/')[-1] for r in f.api[before:]];assert 'config' in after and 'booking-status' in after and 'book' not in after,after
                    await p.get_by_role('button',name='Open NasyrTech assistant, new update').click();await expect(p.locator('.nt-receipt')).to_contain_text('restored a recent booking check');await expect(p.locator('.nt-receipt')).to_contain_text('not booked, or its calendar event was cancelled');await p.get_by_role('button',name='Choose another time').click();await expect(p.get_by_role('button',name='Back to saved request')).to_be_visible()
                    assert await p.evaluate("sessionStorage.getItem('nt-assistant-pending-booking-v1')") is None
                    d=await api.ask({'readback':True});assert len(d['leads'])==len(d['bookings'])==1 and d['leads'][0]['calendar_consent']==1 and d['leads'][0]['email_consent']==0 and d['bookings'][0]['state']=='cancelled';assert d['calls']['insert']==d['calls']['reconcile']==1 and d['calls']['external']==d['analytics']==d['notifications']==0
                    print(f'PASS in-memory calendar only: {opts-1} selectable slots; separate consent; one test reservation, recovery while closed, unread, cancelled/retry; 0 email, real analytics or external calls',flush=True)
                assert not f.errors and not f.denied,(f.errors,f.denied)
            finally:await ctx.close()

async def style(browser,assets):
    async with API() as api:
        f=Fixture(assets,api);f.panel_gate=asyncio.Event();ctx,p=await f.page(browser)
        try:
            await visit(p,'/about/');await p.get_by_role('button',name='Open NasyrTech assistant',exact=True).click()
            await expect(p.locator('.nt-panel-loading[role=status]')).to_have_text('Opening your studio assistant…');assert not f.api
            f.panel_gate.set();await expect(p.locator('.nt-panel-header p')).to_have_text('Studio guide');await p.mouse.move(0,0);header=p.locator('.nt-panel-header')
            await expect(header).to_have_css('background-color','rgb(12, 17, 40)',timeout=1300);await expect(header).to_have_css('display','flex');await expect(p.locator('.nt-launcher')).to_have_css('background-color','rgb(36, 71, 255)');await expect(p.locator('.nt-panel')).to_have_css('width','440px')
            for width,height,expected in [(1440,900,'440px'),(768,1024,'440px'),(390,844,'362px')]:
                await p.set_viewport_size({'width':width,'height':height});await expect(p.locator('.nt-panel')).to_have_css('width',expected)
            assert assets['panelCSS'] and set(assets['panelCSS']).issubset(f.loads) and not f.denied and not f.errors,(f.loads,f.denied,f.errors)
            print('PASS real lazy CSS: dark flex panel header rgb(12,17,40); 440/440/362px at 1440/768/390; delayed chunk shows original loading fallback',flush=True)
        finally:f.panel_gate.set();await ctx.close()

async def teaser(browser,assets):
    for guard in ['show','dialog','form']:
        f=Fixture(assets);ctx,p=await f.page(browser)
        try:
            await p.clock.install();await visit(p,'/contact/' if guard=='form' else '/');await expect(p.locator('.nt-launcher')).to_be_visible()
            await p.clock.fast_forward(16000);await expect(p.locator('.nt-greeting')).to_have_count(0)
            if guard=='dialog':await p.evaluate('document.querySelector("#site-menu").showModal()')
            if guard=='form':await p.evaluate('''()=>{const form=document.createElement('form');form.id='project-brief';form.append(document.createElement('input'));document.querySelector('main').prepend(form)}''')
            await p.clock.fast_forward(2400)
            if guard=='show':
                await expect(p.locator('.nt-greeting')).to_be_visible();await p.get_by_role('button',name='Dismiss assistant greeting').click();assert await p.evaluate("sessionStorage.getItem('nt-assistant-greeting')")== 'seen'
                await visit(p,'/resources/game-hud-handoff/');await expect(p.locator('.nt-launcher')).to_be_visible();await p.clock.fast_forward(19000)
            elif guard=='dialog':await p.evaluate('document.querySelector("#site-menu").close()')
            await expect(p.locator('.nt-greeting')).to_have_count(0);assert not set(assets['panel']).intersection(f.loads) and not f.api and not f.denied and not f.errors,(f.loads,f.denied,f.errors)
        finally:await ctx.close()
    print('PASS original 18s teaser clock, session dismissal, open dialog and visible project form gating; no panel/config on timer',flush=True)

async def failure(browser,assets):
    f=Fixture(assets);f.panel_gate=asyncio.Event();f.fail_panel=True;ctx,p=await f.page(browser)
    try:
        await visit(p,'/resources/game-hud-handoff/');await p.get_by_role('button',name='Open NasyrTech assistant').click();await expect(p.locator('.nt-panel-loading')).to_be_visible();f.panel_gate.set()
        await expect(p.get_by_role('alert')).to_contain_text('The assistant could not load.');await expect(p.get_by_role('alert').get_by_role('link')).to_have_attribute('href','mailto:contact@nasyrtech.com');await expect(p.get_by_role('button',name='Reload page')).to_be_visible()
        await p.get_by_role('button',name='Minimize NasyrTech assistant').click();await expect(p.get_by_role('button',name='Open NasyrTech assistant')).to_be_focused();assert not f.api and not f.denied
        print('PASS deliberately missing panel chunk: original load error, direct email, reload and launcher return focus; no API',flush=True)
    finally:f.panel_gate.set();await ctx.close()

async def signals(browser,assets):
    cases=[('DNT',"Object.defineProperty(navigator,'doNotTrack',{get:()=>'1'});",'Off because your browser sends a privacy signal.'),('GPC',"Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true});",'Off because your browser sends a privacy signal.'),('storage-denied',"Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')}});",'Off because your browser prevents us from saving an analytics preference.'),('legacy-optout',f"sessionStorage.setItem('{KEY}','off');",'Off for this browser.')]
    for label,init,status in cases:
        f=Fixture(assets);ctx,p=await f.page(browser,init)
        try:
            await visit(p,'/contact/?utm_source=arbitrary');await expect(p.locator('.nt-launcher')).to_be_visible();await p.locator('footer a[href="/privacy-policy/"]').click();await p.wait_for_function('window.fixtureReady');await p.evaluate('fixtureIntro(false)')
            await expect(p.locator('.counts-settings [role=status]')).to_have_text('Usage counts '+status)
            if label=='legacy-optout':assert await p.evaluate(f"localStorage.getItem('{KEY}')")== 'off'
            else:await expect(p.get_by_role('button',name='Turn counts on')).to_have_count(0)
            assert not f.counts and not f.denied and not f.errors,(f.counts,f.denied,f.errors)
        finally:await ctx.close()
    print('PASS genuine footer privacy link, DNT, GPC, storage denial and legacy per-tab opt-out migration; zero count attempts',flush=True)

async def recovery(browser,assets):
    async with API() as api:
        f=Fixture(assets,api);f.drop_once={'/api/assistant/config','/api/assistant/chat'};f.chat_gate=asyncio.Event()
        ctx,p=await f.page(browser,"Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true});")
        try:
            await visit(p,'/contact/');await p.get_by_role('button',name='Open NasyrTech assistant').click();alert=p.get_by_role('alert');await expect(alert.get_by_role('link',name='Open contact page')).to_have_attribute('href','/contact/')
            assert not await ctx.cookies();await alert.get_by_role('button',name='Reconnect').click();await expect(p.locator('.nt-panel-header p')).to_have_text('Studio guide')
            cookie,=await ctx.cookies();assert cookie['name']=='nt_assistant' and cookie['httpOnly'] and cookie['path']=='/api/assistant' and not await p.evaluate('document.cookie')
            box=p.get_by_role('textbox',name='Message NasyrTech assistant');await box.fill('What does your design and development process look like?');await box.press('Enter');await alert.get_by_role('button',name='Retry message').click();await asyncio.wait_for(f.chat_started.wait(),4)
            await expect(p.locator('.nt-thinking')).to_be_visible()
            if assets['mode']=='candidate':
                await p.evaluate('fixtureIntro(true)');await expect(p.locator('.nt-assistant')).to_be_hidden();await p.evaluate('fixtureIntro(false)');await expect(p.locator('.nt-thinking')).to_be_visible()
            await p.get_by_role('button',name='Minimize assistant',exact=True).click();f.chat_gate.set();updated=p.get_by_role('button',name='Open NasyrTech assistant, new update');await expect(updated).to_be_focused();await updated.click()
            await expect(p.locator('.nt-message-user')).to_have_count(1);await expect(p.locator('.nt-message-assistant')).to_have_count(1);await expect(p.locator('.nt-message-assistant')).to_contain_text('Discover, Create, Build, and Evolve.')
            assert len([r for r in f.api if r[0].endswith('/chat')])==1 and not f.drop_once and not f.counts and not f.denied and not f.errors,(f.counts,f.denied,f.errors)
            print('PASS GPC: essential assistant cookie only after reconnect; interrupted chat retries once and minimized reply shows unread; zero optional counts'+('; candidate also retained pending chat through intro replay' if assets['mode']=='candidate' else ''),flush=True)
        finally:f.chat_gate.set();await ctx.close()

async def counts(browser,assets):
    f=Fixture(assets);ctx,p=await f.page(browser)
    try:
        query='?utm_source=linkedin&utm_medium=organic_social&utm_campaign=first-workflow&private=fixture'
        await visit(p,'/contact/'+query);await expect(p.locator('.nt-launcher')).to_be_visible();await p.evaluate("document.dispatchEvent(new Event('visibilitychange'));fixtureInstall();fixtureInstall()")
        assert f.counts==[{'page':'/contact/','channel':'linkedin','event':'page_open'}],f.counts
        await p.locator('footer a[href="/privacy-policy/"]').click();await p.wait_for_function('window.fixtureReady');await p.evaluate('fixtureIntro(false)');await p.get_by_role('button',name='Turn counts off').click()
        q=await ctx.new_page();q.on('pageerror',lambda e:f.errors.append(str(e)));await visit(q,'/services/workflow-automation/'+query);download=q.get_by_role('button',name='Download worksheet');await expect(download).to_be_enabled()
        async with q.expect_download() as off_download:await download.click()
        assert (await off_download.value).suggested_filename=='nasyrtech-workflow-worksheet.txt' and len(f.counts)==1
        await p.get_by_role('button',name='Turn counts on').click();await q.bring_to_front();await download.scroll_into_view_if_needed();await q.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        for _ in range(2):
            async with q.expect_download():await download.click()
        link=q.get_by_role('link',name='Use in my project brief');href=await link.get_attribute('href');await link.click()
        try:await q.wait_for_url(lambda url:urlsplit(url).path=='/contact/',wait_until='domcontentloaded',timeout=5000)
        except Exception as e:raise AssertionError(('worksheet destination',href,q.url,f.counts,f.errors,f.denied,f.loads[-8:])) from e
        await q.wait_for_function('window.fixtureReady');await q.evaluate('fixtureIntro(false)');await expect(q.locator('.nt-launcher')).to_be_visible()
        sheets=[event for event in f.counts if event['page']=='/services/workflow-automation/'];assert sorted(event['event'] for event in sheets)==sorted(['page_open','worksheet_open','worksheet_download','worksheet_brief_start']),sheets
        assert all(set(i)=={'event','page','channel'} and i['channel']=='linkedin' for i in f.counts);assert len([i for i in f.counts if i['page']=='/contact/'])==2,f.counts
        base_count=len(f.counts)
        for path in ['/terms-and-conditions/','/missing-fixture','/terms-and-conditions/index.html','/privacy-policy/index.html']:
            await visit(q,path);await expect(q.locator('.nt-launcher')).to_be_visible();await q.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        assert len(f.counts)==base_count and not f.errors and not f.denied,(f.counts,f.errors,f.denied)
        print('PASS real worksheet separate root: download works opted out, other-tab opt-in updates in place, all four authorized events once; tagged contact page opens only, no form details or legal/404 counts (captured transport only)',flush=True)
    finally:await ctx.close()

async def interop(browser,assets):
    f=Fixture(assets);ctx,p=await f.page(browser)
    try:
        await visit(p,'/privacy-policy/');shape=await p.evaluate('fixtureReactShape()');print('Split React namespace:',shape,flush=True)
        assert shape['viaDefault']=='function',shape
        await expect(p.get_by_role('button',name='Open NasyrTech assistant')).to_be_visible(timeout=1600)
        await expect(p.locator('.counts-settings [role=status]')).to_have_text('Usage counts On for this browser.')
        await p.get_by_role('button',name='Turn counts off').click();await expect(p.locator('.counts-settings [role=status]')).to_have_text('Usage counts Off for this browser.');assert not f.counts and not f.denied and not f.errors,(f.counts,f.denied,f.errors)
        print('PASS actual split ESM: launcher and independent consent root render and opt out',flush=True)
    finally:await ctx.close()

CASES={'smoke':smoke,'draft':draft,'privacy':privacy,'guide-intake':guide_intake,'meeting':meeting,'style':style,'teaser':teaser,'failure':failure,'signals':signals,'counts':counts,'recovery':recovery,'interop':interop}
async def run(browser_assets,cases):
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(args=CHROME_ARGS,env=child_env())
        try:
            failed=[];completed=0
            for a in browser_assets:
                # Replay preservation extends the original; separate-root counting is Astro-specific.
                selected=cases or (['interop'] if a['mode']=='split-esm' else [n for n in CASES if n!='interop' and (a['mode']=='candidate' or n not in ('draft','counts'))])
                for name in selected:
                    try:await CASES[name](browser,a);completed+=1
                    except Exception as e:failed.append((a['mode'],name,repr(e)));print('FAIL',a['mode'],name,str(e),flush=True)
            assert not failed,failed
            print(f'{completed} browser cases passed; 0 failed',flush=True)
        finally:await browser.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--mode',action='append',choices=['original','candidate','split-esm']);parser.add_argument('--case',action='append',choices=CASES);args=parser.parse_args()
    assets=[bundle(mode) for mode in (args.mode or ['candidate'])]
    with browser_lock(LAB):asyncio.run(run(assets,args.case))
