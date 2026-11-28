"""Read-only shell behavior checks. Use the original one-byte lab lock; never start a listener."""
import argparse
import json
import os
import re
import hashlib
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from review_browser_support import CHROME_ARGS, browser_lock

ROOT = Path(__file__).resolve().parents[2]

def intro(page, base):
    page.goto(base + '/', wait_until='domcontentloaded')
    dialog = page.get_by_role('dialog', name='Welcome to NasyrTech')
    skip = dialog.get_by_role('button', name='Enter the studio')
    expect(skip).to_be_focused(timeout=8000)
    expect(page.locator('[data-motion][inert][aria-hidden="true"]')).to_have_count(1)
    assert page.evaluate("getComputedStyle(document.body).overflowY") == 'hidden'
    skip.press('Tab')
    turn = dialog.get_by_role('button', name='Rotate the NasyrTech logo')
    expect(turn).to_be_focused()
    turn.press('ArrowRight')
    turn.press('Home')
    turn.press('Shift+Tab')
    expect(skip).to_be_focused()
    skip.press('Escape')
    expect(dialog).to_have_count(0)
    expect(page.locator('[data-motion][inert]')).to_have_count(0)
    expect(page.locator('header .wordmark')).to_be_focused()
    assert page.evaluate("sessionStorage.getItem('nasyrtech-intro-3d-seen')") == 'true'
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('[data-motion]')).to_have_attribute('data-motion', 'on')
    expect(dialog).to_have_count(0)
    replay = page.get_by_role('button', name='Replay intro')
    replay.focus()
    replay.press('Enter')
    expect(skip).to_be_focused()
    skip.press('Enter')
    expect(dialog).to_have_count(0)
    expect(replay).to_be_focused()
    pause = page.locator('footer').get_by_role('button', name='Pause motion')
    pause.press('Enter')
    expect(page.locator('[data-motion]')).to_have_attribute('data-motion', 'off')
    assert page.evaluate("localStorage.getItem('nasyrtech-motion')") == 'off'
    # Observe the actual overlay lifespan, including exit. Do not race a 150 ms scene with Playwright polling.
    page.evaluate("""() => { window.__introFrames=[]; const ob = new MutationObserver(() => {
      const current = document.querySelector('.brand-intro'); const prev = window.__introFrames.at(-1)?.[0];
      if ((!!current) !== (!!prev)) window.__introFrames.push([!!current, performance.now(), current?.dataset.introMotion]);
    }); ob.observe(document.body,{childList:true,subtree:true}); }""")
    replay.press('Enter')
    page.wait_for_function('window.__introFrames.length >= 2', timeout=3000)
    frames = page.evaluate('window.__introFrames')
    assert frames[0][2] == 'false' and 120 <= frames[1][1]-frames[0][1] < 2200, frames
    expect(replay).to_be_focused()
    assert page.evaluate("getComputedStyle(document.body).overflowY") != 'hidden'
    return {'fresh': 'keyboard skip; tab loop; focus; inert', 'replay': 'restores invoker', 'pausedAutoExitMs': round(frames[1][1]-frames[0][1])}

def menu(page, base):
    page.goto(base + '/about/', wait_until='domcontentloaded')
    # Close focus and trap are native dialog behavior, not just an [open] attribute.
    trigger = page.get_by_role('button', name='Open navigation')
    dialog = page.get_by_role('dialog', name='Navigation')
    trigger.press('Enter')
    expect(dialog).to_be_visible()
    assert dialog.evaluate("e=>e.matches(':modal')")
    expect(dialog.get_by_role('button', name='Close navigation')).to_be_focused()
    page.keyboard.press('Escape')
    expect(dialog).to_be_hidden()
    expect(trigger).to_be_focused()
    trigger.press('Enter')
    dialog.get_by_role('link', name='Locations', exact=True).click()
    expect(page).to_have_url(re.compile('/locations/$'))
    return {'nativeModal': True, 'escapeRestoresFocus': True, 'nativeNavigation': '/locations/'}

def motion(page, base):
    page.add_init_script("""sessionStorage.setItem('nasyrtech-intro-3d-seen','true');
      window.__hero=[];window.__reveal=[];const watch=new MutationObserver(records=>{
        for(const r of records){const n=r.target;if(n.matches?.('.hero-line') && n.style.transform && window.__hero.length<300)window.__hero.push(n.style.transform);
          if(n.matches?.('.about-bottom p') && n.style.transform && window.__reveal.length<300)window.__reveal.push(n.style.transform);}
      });watch.observe(document,{subtree:true,attributes:true,attributeFilter:['style']});""")
    page.goto(base + '/', wait_until='domcontentloaded')
    expect(page.locator('[data-motion]')).to_have_attribute('data-motion', 'on')
    page.wait_for_function('new Set(window.__hero).size > 3')
    page.wait_for_function("document.documentElement.classList.contains('lenis')")
    anchor = page.locator('.site-header .nav-cta')
    anchor.hover(position={'x': 6, 'y': 6})
    page.wait_for_function("getComputedStyle(document.querySelector('.interactive-cursor')).opacity > .8 && document.querySelector('.interactive-cursor.cursor-active svg')")
    page.wait_for_function("!['','none'].includes(document.querySelector('.nav-cta').style.transform)")
    heading = page.locator('.manifesto').first
    heading.evaluate("el=>window.scrollTo({top:el.getBoundingClientRect().top+scrollY-innerHeight*.98,behavior:'instant'})")
    page.wait_for_timeout(600)
    before=heading.locator('.manifesto-word').evaluate_all('els=>els.map(el=>getComputedStyle(el).color)')
    heading.evaluate("el=>window.scrollTo({top:el.getBoundingClientRect().bottom+scrollY-innerHeight*.20,behavior:'instant'})")
    page.wait_for_function("before=>[...document.querySelectorAll('.manifesto-word')].some((e,i)=>getComputedStyle(e).color!==before[i])", arg=before)
    page.locator('.about-bottom p').first.evaluate("el=>el.scrollIntoView({behavior:'instant',block:'center'})")
    page.wait_for_function('new Set(window.__reveal).size > 3')
    page.wait_for_function("new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.reading-progress')).transform).a > 0.02")
    footer=page.locator('footer'); film=footer.locator('.ambient-film video')
    film.evaluate("v=>v.scrollIntoView({behavior:'instant',block:'center'})")
    expect(film).to_have_attribute('src', re.compile('/videos/ambient/footer-desktop.mp4'))
    page.wait_for_function("document.querySelector('.footer-film-card .ambient-film').dataset.playing==='true'")
    word=footer.locator('.animated-words').first
    expect(word).to_have_attribute('data-rolled','true')
    assert word.locator('.roll-glyph').first.evaluate('el=>parseFloat(el.style.transitionDelay)')>0
    footer.get_by_role('button',name='Pause motion').press('Enter')
    page.wait_for_function("!document.documentElement.classList.contains('lenis') && document.querySelector('.footer-film-card video').paused")
    expect(word).to_have_attribute('data-rolled','false')
    assert page.locator('footer a[href^="mailto:"]').count()==1 and page.locator('footer a[href^="tel:"]').count()==1
    return {'heroDistinctTransforms':page.evaluate('new Set(__hero).size'), 'revealDistinctTransforms':page.evaluate('new Set(__reveal).size'),
            'manifesto':'changed on scroll', 'cursor':'spring + link icon', 'progress':'positive', 'footerFilm':'played then paused'}


def deadline(page, base):
    page.add_init_script("""window.__span=[];window.__scene={ready:false,fallback:false,draws:0};
      for(const proto of [window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype].filter(Boolean))for(const key of ['drawArrays','drawElements']){
        const draw=proto[key];proto[key]=function(...args){const result=draw.apply(this,args);if(this.canvas?.closest?.('.brand-intro') && !this.getParameter(this.FRAMEBUFFER_BINDING))window.__scene.draws++;return result;};
      }
      new MutationObserver(()=>{const el=document.querySelector('.brand-intro');const live=!!el;if(live!==!!window.__span.at(-1)?.[0])window.__span.push([live,performance.now()]);
      if(el){const fallback=el.querySelector('.brand-object-fallback');if(fallback&&getComputedStyle(fallback).opacity!=='0')window.__scene.fallback=true;
      if(el.dataset.sceneReady==='true'&&el.querySelector('canvas')?.width>1)window.__scene.ready=true;}}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-ready','data-scene-ready']});""")
    page.goto(base + '/#about',wait_until='domcontentloaded')
    page.wait_for_function('window.__span.length>=2',timeout=13000)
    frames=page.evaluate('window.__span'); elapsed=frames[1][1]-frames[0][1]
    assert 4850<=elapsed<7800,frames
    expect(page.locator('[data-motion][inert]')).to_have_count(0)
    page.wait_for_function("Math.abs(document.getElementById('about').getBoundingClientRect().top)<90")
    scene=page.evaluate('window.__scene'); assert (scene['draws']>1 if scene['ready'] else scene['fallback']),scene
    return {'motionAutoExitMs':round(elapsed),'hash':urlsplit(page.url).fragment,'viewportTop':round(page.locator('#about').bounding_box()['y']), 'scene':scene}


def reduced(page, base):
    page.add_init_script("""window.__quiet=[];new MutationObserver(()=>{const el=document.querySelector('.brand-intro'),active=!!el;
      if(active!==!!window.__quiet.at(-1)?.[0])window.__quiet.push([active,performance.now(),el?.dataset.introMotion,el?.querySelector('.brand-object-control')?.disabled,el?.innerText]);
    }).observe(document,{subtree:true,childList:true});""")
    page.goto(base+'/#about',wait_until='domcontentloaded')
    page.wait_for_function('window.__quiet.length >= 2',timeout=7000)
    frames=page.evaluate('__quiet'); elapsed=frames[1][1]-frames[0][1]
    assert frames[0][2:4]==['false',True] and 'Enter the studio' in frames[0][4] and 120<=elapsed<2200,frames
    expect(page.locator('[data-motion]')).to_have_attribute('data-motion','off')
    expect(page.locator('header .wordmark')).to_be_focused()
    assert page.evaluate("sessionStorage.getItem('nasyrtech-intro-3d-seen')")=='true'
    assert not page.evaluate("document.documentElement.classList.contains('lenis')")
    # Only the isolated shell's JS is measured, not the already-independent form.
    fetched=page.evaluate("performance.getEntriesByType('resource').map(r=>r.name).filter(n=>n.includes('/__shell__/')).map(n=>new URL(n).pathname.split('/').pop())")
    unexpected=[n for n in fetched if re.match(r'(?:BrandDepthScene|shell-intro-|shell-engine-|shell-timeline-|shell-pointer-|fixture_renderer-)',n)]
    assert not unexpected,('A 150 ms reduced-motion still loaded effect code',unexpected)
    return {'os':'reduce','autoExitMs':round(elapsed),'shellAssets':fetched}


def blocked_intro(page, base):
    pending=[]; held=False
    # A real pending module fetch, not a mocked successful mount. Escape must
    # still release the page and restore its pre-existing overflow declaration.
    def intercept(route):
        nonlocal held
        if held: return route.abort()
        held=True; pending.append(route)
    page.route('**/__shell__/shell-intro-*.js',intercept)
    page.goto(base+'/about/',wait_until='domcontentloaded')
    page.evaluate("document.body.style.overflow='clip'")
    replay=page.get_by_role('button',name='Replay intro');replay.press('Enter')
    try:
        expect(page.locator('[data-motion][inert]')).to_have_count(1)
        assert page.evaluate('getComputedStyle(document.body).overflowY')=='hidden','loading overlay does not own its scroll lock'
        page.keyboard.press('Escape')
        expect(page.locator('[data-motion][inert]')).to_have_count(0,timeout=1000)
        expect(replay).to_be_focused();assert page.evaluate('document.body.style.overflow')=='clip'
        assert pending,'Expected the original intro chunk to be requested'
    finally:
        while pending: pending.pop().abort()
    page.evaluate("window.__enters=0;new MutationObserver(rs=>{for(const r of rs)if(r.oldValue===null)window.__enters++}).observe(document.querySelector('[data-motion]'),{attributes:true,attributeOldValue:true,attributeFilter:['inert']})")
    replay.press('Enter')
    page.wait_for_function('window.__enters>0')
    expect(page.locator('[data-motion][inert]')).to_have_count(0,timeout=6500)
    expect(replay).to_be_focused()
    return {'earlyEscape':True,'deniedChunk':'page released','originalOverflow':'clip'}


def blocked_renderer(page, base):
    page.route('**/__shell__/surface-react-*.js',lambda r:r.abort())
    page.goto(base+'/about/',wait_until='domcontentloaded')
    page.evaluate("window.__entered=false;new MutationObserver(rs=>{if(rs.some(r=>r.oldValue===null))__entered=true}).observe(document.querySelector('[data-motion]'),{attributes:true,attributeOldValue:true,attributeFilter:['inert']})")
    replay=page.get_by_role('button',name='Replay intro');replay.press('Enter')
    page.wait_for_function('__entered')
    expect(page.locator('[data-motion][inert]')).to_have_count(0,timeout=1500)
    expect(replay).to_be_focused()
    return {'sharedRendererFailure':'immediate release and focus without waiting for watchdog'}


def blocked_stalled(page, base):
    held=[];page.route('**/__shell__/shell-intro-*.js',lambda r:held.append(r))
    page.goto(base+'/about/',wait_until='domcontentloaded')
    replay=page.get_by_role('button',name='Replay intro');replay.press('Enter')
    try:
        expect(page.locator('[data-motion][inert]')).to_have_count(1)
        begin=page.evaluate('performance.now()')
        expect(page.locator('[data-motion][inert]')).to_have_count(0,timeout=6900)
        elapsed=round(page.evaluate('performance.now()')-begin)
        expect(replay).to_be_focused();assert held and 4000<=elapsed<6900,elapsed
        return {'stalledWithoutInputMs':elapsed,'restored':'page, invoker, no invisible trap'}
    finally:
        while held: held.pop().abort()


def preference_change(page, base):
    page.goto(base+'/#about',wait_until='domcontentloaded')
    expect(page.get_by_role('button',name='Enter the studio')).to_be_focused(timeout=8000)
    expect(page.locator('[data-motion]')).to_have_attribute('data-motion','on')
    page.emulate_media(reduced_motion='reduce')
    expect(page.locator('[data-motion]')).to_have_attribute('data-motion','off')
    expect(page.locator('.brand-intro')).to_have_count(0,timeout=2200)
    expect(page.locator('[data-motion][inert]')).to_have_count(0)
    expect(page.locator('header .wordmark')).to_be_focused()
    page.wait_for_function("!document.documentElement.classList.contains('lenis') && Math.abs(document.getElementById('about').getBoundingClientRect().top)<90")
    return {'osChangedDuringOpening':'intro ended, motion off, focus and deep link restored'}


def legal(page, base):
    page.goto(base+'/terms-and-conditions/',wait_until='domcontentloaded')
    expect(page.locator('[data-motion]')).to_have_attribute('data-motion','on')
    expect(page.locator('.legal-hero .animated-words').first).to_have_attribute('data-rolled','true')
    page.wait_for_function("document.documentElement.classList.contains('lenis')")
    assert page.locator('.brand-intro').count()==0 and page.locator('.interactive-cursor').count()==1
    fetched=page.evaluate("performance.getEntriesByType('resource').map(r=>r.name).filter(n=>n.includes('/__shell__/')).map(n=>new URL(n).pathname.split('/').pop())")
    assert not any(re.match(r'(?:shell-intro-|BrandDepthScene|shell-timeline-|shell-pointer-)',n) for n in fetched), fetched
    return {'untouchedLegalHeading':'rolled','scroller':'active','shellAssets':fetched}


def links(page, base):
    page.goto(base+'/contact/?market=toronto',wait_until='domcontentloaded')
    for selector in ['.nav-cta','.footer-project-link','.lucky-brand','.footer-brief-pill']:
        expect(page.locator(selector)).to_have_attribute('href','/contact/?market=toronto')
    footer=page.locator('footer'); nav=footer.locator('[aria-label="Studio actions"]')
    expect(footer.get_by_role('link',name='FAQs',exact=True)).to_have_attribute('href','#faq')
    expect(nav.get_by_role('link',name='Back to top')).to_have_attribute('href','#top')
    expect(nav.locator('a[href^="mailto:"]')).to_have_attribute('href','mailto:contact@nasyrtech.com')
    phone=nav.locator('a[href^="tel:"]'); assert phone.get_attribute('href')=='tel:'+re.sub(r'[^0-9+]','',phone.inner_text())
    addresses=footer.locator('.footer-locations a').evaluate_all("ns=>ns.map(n=>n.getAttribute('href'))")
    assert addresses==['/locations/#toronto','/locations/#sheridan','/locations/#brooklyn','/locations/#dubai'],addresses
    social=footer.locator('.social-icon').evaluate_all("ns=>ns.map(n=>[n.href,n.target,n.rel])")
    assert len(social)==5 and all(target=='_blank' and {'noopener','noreferrer'}<=set(rel.split()) for _,target,rel in social)
    all_links=lambda:page.locator('header a, footer a, #site-menu a').evaluate_all("ns=>ns.map(n=>[n.getAttribute('href'),n.getAttribute('target'),n.getAttribute('rel'),n.getAttribute('aria-label')])")
    before=all_links();nav.get_by_role('button',name='Enable motion').press('Enter')
    expect(nav.get_by_role('button',name='Pause motion')).to_be_visible();assert before==all_links()
    return {'anchors':len(before),'urlAndSemanticsSha256':hashlib.sha256(json.dumps(before).encode()).hexdigest(),'market':'toronto','addresses':len(addresses),'social':len(social)}


def scroll_driver(page, base):
    page.goto(base+'/terms-and-conditions/',wait_until='domcontentloaded')
    page.wait_for_function("document.documentElement.classList.contains('lenis')")
    trigger=page.get_by_role('button',name='Open navigation');trigger.press('Enter')
    page.wait_for_function("document.documentElement.classList.contains('lenis-stopped')")
    start=page.evaluate('scrollY');page.mouse.wheel(0,550);page.wait_for_timeout(160)
    assert page.evaluate('scrollY')==start
    page.keyboard.press('Escape');expect(trigger).to_be_focused()
    page.wait_for_function("!document.documentElement.classList.contains('lenis-stopped')")
    page.evaluate("window.__scrolls=[];window.addEventListener('scroll',()=>__scrolls.push(scrollY),{passive:true});")
    page.mouse.move(15,300);page.mouse.wheel(0,550)
    page.wait_for_function('new Set(__scrolls).size>4 && scrollY>250')
    positions=page.evaluate('new Set(__scrolls).size');out={'menu':'Lenis stopped, wheel held, Escape resumed','wheelPositions':positions}
    if page.evaluate("!!document.querySelector('script[src=\"/__shell__/entry.js\"]')"):
        page.evaluate("async()=>{const {scrollToY}=await import('/__shell__/entry.js');__scrolls.length=0; scrollToY(1050);}")
        page.wait_for_function('new Set(__scrolls).size>4 && Math.abs(scrollY-1050)<3')
        out['sharedScrollToY']='animated to 1050';out['driverPositions']=page.evaluate('new Set(__scrolls).size')
        page.locator('footer').get_by_role('button',name='Pause motion').press('Enter')
        assert page.evaluate("async()=>{const {scrollToY}=await import('/__shell__/entry.js');scrollToY(400);return scrollY}")==400
        out['pausedScrollToY']='synchronous native 400'
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('target', choices=['reference', 'interim', 'fixture'])
    ap.add_argument('--fixture-dir', type=Path, help='Isolated esbuild shell module directory for fixture mode')
    cases = {'intro':intro, 'menu':menu, 'motion':motion, 'deadline':deadline, 'reduced':reduced, 'links':links, 'legal':legal, 'scroll-driver':scroll_driver, 'preference-change':preference_change, 'blocked-intro':blocked_intro,'blocked-renderer':blocked_renderer,'blocked-stalled':blocked_stalled}
    ap.add_argument('--case', choices=cases, action='append')
    ap.add_argument('--lock', type=Path, default=ROOT.parent/'evidence/astra-r2/browser-lab.lock')
    ap.add_argument('--lock-wait',type=int,default=90,help='Maximum time to acquire the original shared one-byte lock')
    ap.add_argument('--chrome', default='C:/Program Files/Google/Chrome/Application/chrome.exe')
    ap.add_argument('--receipt',action='store_true',help='Save a compact result in evidence/motion-release/shell/')
    args = ap.parse_args()
    if args.target == 'fixture' and (not args.fixture_dir or not (args.fixture_dir/'entry.js').is_file()):
        ap.error('--fixture-dir containing entry.js is required for fixture mode')
    base = 'http://127.0.0.1:4873' if args.target == 'reference' else 'http://127.0.0.1:4871'
    if not args.lock.is_file(): raise FileNotFoundError('Original browser lock missing')
    scratch = Path.home()/'AppData/Local/hermes/cache/scratch'
    scratch.mkdir(parents=True, exist_ok=True)
    for key in ('TMP', 'TEMP', 'TMPDIR'): os.environ[key] = str(scratch)
    results = []
    with browser_lock(args.lock, timeout=args.lock_wait), sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chrome, headless=True,
            args=[*CHROME_ARGS, '--disable-component-update', '--disable-domain-reliability'])
        for name in args.case or [n for n in cases if not n.startswith('blocked-') or args.target=='fixture']:
            if name.startswith('blocked-') and args.target!='fixture': raise ValueError('Blocked chunks can only be simulated in the isolated fixture')
            ctx = browser.new_context(viewport={'width': 390 if name in ('menu','scroll-driver') else 1100, 'height': 800},
                reduced_motion='reduce' if name in ('menu','reduced','links') else 'no-preference', service_workers='block')
            errors, denied = [], []
            def gate(route):
                req=route.request; u=urlsplit(req.url)
                if u.scheme+'://'+u.netloc != base or req.method not in ('GET', 'HEAD') or u.path.startswith('/api/'):
                    denied.append([req.method,u.hostname,u.path]);
                    return route.abort()
                if args.target == 'fixture':
                    if u.path.startswith('/__shell__/'):
                        file=(args.fixture_dir/u.path.removeprefix('/__shell__/')).resolve()
                        if not file.is_relative_to(args.fixture_dir.resolve()) or not file.is_file(): return route.abort()
                        return route.fulfill(path=file, content_type='application/javascript' if file.suffix=='.js' else 'text/css')
                    if req.resource_type == 'document':
                        response=route.fetch(max_redirects=0)
                        html=response.text().replace('</body>', '<script type="module" src="/__shell__/entry.js"></script></body>')
                        return route.fulfill(response=response, body=html)
                route.continue_()
            ctx.route('**/*', gate)
            ctx.route_web_socket('**/*', lambda ws: ws.close())
            ctx.add_init_script("Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true});")
            page = ctx.new_page(); page.on('pageerror', lambda err: errors.append(str(err)))
            page.set_default_timeout(4000)
            try:
                detail=cases[name](page,base)
                assert not errors, errors
                if args.target=='fixture' and name in ('reduced','legal'):
                    meta=json.loads((args.fixture_dir/'chunks.json').read_text())['chunks']
                    libs={lib for c in meta if c['name'] in detail['shellAssets'] for lib in c['libraries']}
                    assert libs==({'lenis'} if name=='legal' else set()),('Irrelevant heavy shell dependency',libs)
                    detail['shellLibraries']=sorted(libs)
                result={'case':name, 'status':'PASS', 'detail':detail}
            except Exception as exc:
                result={'case':name, 'status':'FAIL', 'error':str(exc)[:1100], 'pageErrors':errors}
            finally: ctx.close()
            result['guardDenied']=denied
            results.append(result); print(json.dumps(result), flush=True)
        browser.close()
    summary={'target':args.target,'cases':len(results),'passed':sum(r['status']=='PASS' for r in results)}
    print(json.dumps(summary))
    if args.receipt:
        out=ROOT.parent/'evidence/motion-release/shell';out.mkdir(parents=True,exist_ok=True)
        (out/(args.target+'-focused.json')).write_text(json.dumps({**summary,'results':results},indent=2)+'\n',encoding='utf8')
    return int(any(r['status']!='PASS' for r in results))

if __name__ == '__main__': raise SystemExit(main())
