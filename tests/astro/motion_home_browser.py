"""Read-only home interaction probes. Use the existing one-byte lab lock, never a public URL.

python -B tests/astro/motion_home_browser.py --port 4873 --out ../evidence/motion-release/home/original
A selected --fixture module is intercepted in memory; it starts no server and changes no mount.
"""
import argparse, hashlib, json, os, re, subprocess, time
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
from review_browser_support import ROOT, CHROME_ARGS, browser_lock

CATS = ['branding-design','websites-ecommerce','apps-products','marketing-growth','animation-video','games-experiences','ai-automation']
LOCK = ROOT.parent / 'evidence/astra-r2/browser-lab.lock'
# Lookup and measurement must be a single browser task: an ElementHandle may be detached between locator resolution and evaluation.
SCROLL = "fractionalIndex => {const el=document.querySelector('.service-scroll-sequence'),top=el.getBoundingClientRect().top+scrollY,height=el.offsetHeight,y=top+(height-innerHeight)*fractionalIndex/7;window.__homeScrollMeasure={connected:el.isConnected,absoluteTop:top,height,from:scrollY,mode:el.className};scrollTo({top:y,behavior:'instant'});return y}"
CENTER = "e=>e.scrollIntoView({block:'center',behavior:'instant'})"
SNAP = """el=>{const sticky=el.querySelector('.service-scroll-sticky'), copy=[...el.querySelectorAll('.service-gallery-detail:not([hidden])')], actions=[...copy[0].querySelectorAll('.service-page-actions a')];return {y:scrollY,top:sticky.getBoundingClientRect().top,position:getComputedStyle(sticky).position,slug:el.dataset.activeService,live:el.querySelector('.service-sequence-status [aria-live]').textContent,copy:copy.map(x=>x.id),body:[...el.querySelectorAll('.service-panel-body:not([inert])')].map(x=>x.id),rails:[...el.querySelectorAll('.service-rail')].map(x=>x.getAttribute('aria-expanded')),buttons:[...el.querySelectorAll('.service-sequence-mobile-controls button')].map(x=>x.getAttribute('aria-pressed')),actions:actions.map(a=>{const r=a.getBoundingClientRect();return {href:a.getAttribute('href'),centerHit:a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),inFrame:r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1}})}}"""


def run(args):
    out=args.out.resolve(); out.mkdir(parents=True,exist_ok=True)
    base=f'http://127.0.0.1:{args.port}'
    assert args.port in (4871,4873) or 49152<=args.port<=65535
    if args.fixture and args.port==4873:raise ValueError('The original is a reference, never a candidate fixture.')
    if (args.standin or args.shell) and not args.fixture:raise ValueError('--standin/--shell require --fixture.')
    rep={'base':base,'fixture':bool(args.fixture),'standinCommonHost':bool(args.standin),'withShell':bool(args.shell),'time':datetime.now(timezone.utc).isoformat(),'checks':{},'requestBlocks':[], 'pageErrors':[], 'screenshots':[]}
    scratch=Path.home()/'AppData/Local/hermes/cache/scratch';scratch.mkdir(parents=True,exist_ok=True)
    for key in ('TMP','TEMP','TMPDIR'):os.environ[key]=str(scratch)
    modules={}; held_hero=[]; started={}; hold_hero=bool(args.fixture and args.case and 'first-hero-control-during-load' in args.case)
    if args.fixture:
        proc=subprocess.run(['node','tests/astro/motion_home_fixture.mjs']+(['--shell'] if args.shell else [])+(['--standin'] if args.standin else []),cwd=ROOT,capture_output=True,text=True,encoding='utf8',timeout=120)
        if proc.returncode:raise RuntimeError(proc.stderr[-3000:])
        modules=json.loads(proc.stdout)
    def check(name,fn):
        if args.case and name not in args.case:return
        try: rep['checks'][name]={'ok':True,'observed':fn()}
        except Exception as err: rep['checks'][name]={'ok':False,'error':str(err)[:1400] or type(err).__name__}
        print(name, 'PASS' if rep['checks'][name]['ok'] else 'FAIL '+rep['checks'][name]['error'][:240],flush=True)
    def picture(p,name):
        b=p.screenshot(type='jpeg',quality=62,timeout=6500);(out/(name+'.jpg')).write_bytes(b);rep['screenshots'].append({'name':name+'.jpg','bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()})
    with browser_lock(LOCK,timeout=args.lock_wait), sync_playwright() as pw:
        rep['lock']={'path':str(LOCK),'offset':0,'length':1}
        b=pw.chromium.launch(channel='chrome',headless=True,args=CHROME_ARGS+['--enable-unsafe-swiftshader'])
        rep['engine']=b.version
        def page(size=(1280,800),preference: Literal['reduce','no-preference']='no-preference'):
            ctx=b.new_context(viewport={'width':size[0],'height':size[1]},reduced_motion=preference,service_workers='block')
            # Shell/intro is tested separately. Use the original already-entered visitor state; no override of motion.
            ctx.add_init_script("sessionStorage.setItem('nasyrtech-intro-3d-seen','true');localStorage.setItem('nasyrtech-optional-counts','off');")
            def route(rt):
                req=rt.request;url=urlsplit(req.url)
                if url.scheme+'://'+url.netloc!=base or req.method not in ('GET','HEAD') or url.path.startswith('/api/'):
                    rep['requestBlocks'].append([req.method,url.hostname,url.path]);return rt.abort()
                if args.fixture and url.path in modules:
                    if hold_hero and re.search(r'/home-hero-[^/]+\.js$',url.path):
                        held_hero.append((rt,url.path));return
                    return rt.fulfill(status=200,content_type='text/javascript',body=modules[url.path])
                if args.fixture and req.is_navigation_request() and url.path=='/':
                    original=rt.fetch();html=original.text();assert html.count('</body>')==1
                    return rt.fulfill(response=original,body=html.replace('</body>','<script type="module" src="/__home_fixture/entry.js"></script></body>'))
                rt.continue_()
            ctx.route('**/*',route);ctx.route_web_socket('**/*',lambda ws:ws.close());p=ctx.new_page();p.set_default_timeout(3600)
            started[p]=[];p.on('request',lambda req:started[p].append(urlsplit(req.url).path))
            p.on('pageerror',lambda e:rep['pageErrors'].append(str(e)))
            response=p.goto(base+'/',wait_until='domcontentloaded');assert response and response.status==200
            p.evaluate('document.fonts.ready.then(()=>true)');p.evaluate("window.__homeForm=document.querySelector('#contact #project-brief');window.__homeIsland=window.__homeForm.closest('astro-island');true")
            return ctx,p
        ctx,p=page()
        def first_hero_control():
            nonlocal hold_hero
            btn=p.locator('.hero-motion');expect(p.locator('[data-motion]').first).to_have_attribute('data-motion','on')
            if hold_hero:
                deadline=time.monotonic()+3
                while not held_hero and time.monotonic()<deadline:p.wait_for_timeout(25)
                assert held_hero,'Fixture did not hold the real hero import'
            else:expect(btn).to_have_attribute('aria-label','Pause motion')
            before=btn.get_attribute('aria-label');btn.press('Enter');hold_hero=False
            for route,part in held_hero:route.fulfill(status=200,content_type='text/javascript',body=modules[part])
            if args.fixture:expect(p.locator('[data-astro-surface="ready"] > .hero-backdrop-anchor')).to_have_count(1)
            assert before=='Pause motion',before
            expect(p.locator('[data-motion]').first).to_have_attribute('data-motion','off');expect(btn).to_have_attribute('aria-label','Enable motion');expect(btn).to_be_focused();assert p.evaluate("localStorage.getItem('nasyrtech-motion')")=='off';return {'before':before,'heldModules':len(held_hero),'oneActivationAfterMount':'off','focusRetained':True}
        if args.case and 'first-hero-control-during-load' in args.case:check('first-hero-control-during-load',first_hero_control)
        def initial_gallery():
            # Before *any* scroll: the hero and same-document deep links require the correct page height.
            gallery=p.locator('.service-scroll-sequence');picture(p,'cold-top')
            expect(gallery).to_have_class(re.compile('is-scroll-sequence'),timeout=3500)
            expect(gallery.locator('.service-gallery-detail:not([hidden])')).to_have_count(1)
            state=gallery.evaluate("e=>({y:scrollY,top:e.getBoundingClientRect().top,height:e.offsetHeight,sticky:getComputedStyle(e.firstElementChild).position})")
            assert state['y']==0 and state['top']>800 and state['height']>2500 and state['sticky']=='sticky',state
            # Count requests as soon as the browser initiates them, not only downloads that have completed.
            chunks=[path for path in started[p] if path.startswith('/__home_fixture/')]
            if args.fixture:assert not any(re.search(r'/(?:ServicesGallery|AboutSection|ScrollSignature|BrandDepthScene|ProcessSection|FAQSection|CaseStudies)-',c) for c in chunks),chunks
            assets=[path for path in started[p] if path.startswith(('/images/services/','/videos/ambient/footer-'))]
            assert not assets,assets
            return {**state,'fixtureModules':chunks,'unvisitedServicePhotosOrFooterFilms':assets}
        check('initial-gallery-geometry-without-belowfold-chunks',initial_gallery)
        def hero():
            word=p.locator('[data-typed-word]'); start=word.inner_text();p.wait_for_function("() => ['inspire','connect','perform'].some(w=>w===document.querySelector('[data-typed-word]').textContent)",timeout=5400)
            observed=word.inner_text();video=p.locator('.hero-film video');p.wait_for_function("() => {const v=document.querySelector('.hero-film video');return !v.paused&&v.currentTime>0}",timeout=5000)
            t=video.evaluate('v=>v.currentTime');p.wait_for_timeout(230);u=video.evaluate('v=>v.currentTime');assert u>t,(t,u)
            before=p.locator('.hero-parallax').evaluate('e=>getComputedStyle(e).transform');p.evaluate("scrollTo({top:190,behavior:'instant'})");p.wait_for_timeout(250);after=p.locator('.hero-parallax').evaluate('e=>getComputedStyle(e).transform');assert before!=after,(before,after)
            p.evaluate("scrollTo({top:0,behavior:'instant'})");picture(p,'hero');return {'words':[start,observed],'time':[t,u],'movie':video.get_attribute('src'),'parallax':[before,after]}
        check('hero-word-decoded-film-parallax',hero)
        def preference():
            btn=p.locator('.hero-motion');p.evaluate("scrollTo({top:0,behavior:'instant'})");btn.press('Enter');expect(btn).to_have_attribute('aria-label','Enable motion',timeout=2800);expect(p.locator('[data-motion]').first).to_have_attribute('data-motion','off');expect(p.locator('[data-typed-word]')).to_have_text('matter');assert p.locator('.hero-film video').evaluate('v=>v.paused');assert p.evaluate("localStorage.getItem('nasyrtech-motion')")== 'off'
            btn.press('Enter');expect(btn).to_have_attribute('aria-label','Pause motion');p.wait_for_function("!document.querySelector('.hero-film video').paused");assert p.evaluate("localStorage.getItem('nasyrtech-motion')")== 'on';return {'persisted':'on','pauseReset':'matter','resumePlaying':True}
        check('pause-and-resume',preference)
        def ticker():
            el=p.locator('.creative-ticker');el.evaluate(CENTER);p.mouse.move(1,1);expect(el).to_have_attribute('data-active','true');track=el.locator('.ticker-track').first;a=track.evaluate('e=>getComputedStyle(e).transform');p.wait_for_timeout(230);z=track.evaluate('e=>getComputedStyle(e).transform');assert a!=z,(a,z);return [a,z]
        check('visible-ticker-advances',ticker)
        def studies():
            grid=p.locator('#work');card=grid.locator('.study-card').first;card.evaluate(CENTER);expect(grid).to_have_attribute('data-visible','true');assert grid.locator('.study-card').evaluate_all("xs=>xs.map(x=>x.getAttribute('href'))")==['/case-studies/cdrc/','/case-studies/zoox/','/case-studies/boddle/','/case-studies/animation-philips/'];card.focus();expect(card).to_have_class(re.compile('is-active'));pixels=card.locator('.pixel-reveal i');assert pixels.count()==96;p.wait_for_function("getComputedStyle(document.querySelector('.study-card .pixel-reveal i')).opacity==='1'");card.blur();p.mouse.move(0,0);expect(card).not_to_have_class(re.compile('is-active'));card.hover(position={'x':30,'y':35});expect(card).to_have_class(re.compile('is-active'));magnet=card.locator('.case-magnet').first;p.wait_for_timeout(250);m1=magnet.evaluate('e=>getComputedStyle(e).transform');card.hover(position={'x':210,'y':110});p.wait_for_timeout(250);m2=magnet.evaluate('e=>getComputedStyle(e).transform');assert m1!=m2,(m1,m2);picture(p,'case');return {'cards':4,'pixels':96,'magnet':[m1,m2]}
        check('case-keyboard-pointer-pixels-and-magnets',studies)
        def cold_jump():
            # One physical jump from the hero straight into the sixth service; don't warm the gallery.
            p.evaluate("scrollTo({top:0,behavior:'instant'})");el=p.locator('.service-scroll-sequence');expect(el).to_have_class(re.compile('is-scroll-sequence'))
            measure=p.evaluate("""()=>{const el=document.querySelector('.service-scroll-sequence'),top=el.getBoundingClientRect().top+scrollY,height=el.offsetHeight,y=top+(height-innerHeight)*5.42/7;scrollTo({top:y,behavior:'instant'});return {top,height,target:y,connected:el.isConnected}}""")
            p.wait_for_timeout(750);s=el.evaluate(SNAP);assert abs(s['y']-measure['target'])<3 and abs(s['top']-16)<1.6 and s['slug']==CATS[5],(measure,s)
            assert all(a['centerHit'] for a in s['actions']),s;return {'beforeJump':measure,'landed':s}
        # This probe is normally invoked on a fresh page with --case, not after a warmed gallery.
        if args.case and 'cold-sixth-panel-direct-jump' in args.case:check('cold-sixth-panel-direct-jump',cold_jump)
        def wheel_gallery(view, indices=(0,1,0)):
            el=view.locator('.service-scroll-sequence');expect(el).to_have_class(re.compile('is-scroll-sequence'));view.evaluate(SCROLL,.5)
            line=el.locator('.service-sequence-status');expect(line).to_be_in_viewport();line.hover();view.wait_for_timeout(400)
            gallery=el.locator('.service-gallery')
            start=el.evaluate(SNAP);step=el.evaluate('e=>(e.offsetHeight-innerHeight)/7');rows=[start]
            heights=[round(gallery.bounding_box()['height'],1)]
            assert start['slug']==CATS[0] and abs(start['top']-16)<1.6,start
            for previous,index in zip(indices,indices[1:]):
                direction=index-previous
                before=view.evaluate('scrollY');view.mouse.wheel(0,round(step)*direction)
                expect(el).to_have_attribute('data-active-service',CATS[index],timeout=3800)
                view.wait_for_timeout(550);snap=el.evaluate(SNAP);rows.append(snap)
                heights.append(round(gallery.bounding_box()['height'],1))
                assert (snap['y']-before)*direction>step*.6 and abs(snap['top']-16)<1.6 and all(a['centerHit'] for a in snap['actions']),snap
            return [{'y':s['y'],'slug':s['slug'],'stickyTop':s['top'],'galleryHeight':height} for s,height in zip(rows,heights)]
        if args.case and 'real-wheel-forward-and-back' in args.case:check('real-wheel-forward-and-back',lambda:wheel_gallery(p))
        def compact_desktop_gallery():
            context,view=page((1536,639))
            try:
                indices=tuple(range(len(CATS)))+tuple(reversed(range(len(CATS)-1)))
                samples=wheel_gallery(view,indices)
                assert len({sample['galleryHeight'] for sample in samples})==1,samples
                picture(view,'compact-desktop-gallery')
                return samples
            finally:context.close()
        if args.case and 'compact-desktop-wheel-gallery' in args.case:check('compact-desktop-wheel-gallery',compact_desktop_gallery)
        def services():
            el=p.locator('.service-scroll-sequence');el.locator('.service-rail').first.evaluate(CENTER);expect(el).to_have_class(re.compile('is-scroll-sequence'));rows=[]
            for i,id_ in enumerate(CATS):
                for t in (.28,.63):
                    y=p.evaluate(SCROLL,i+t);expect(el).to_have_attribute('data-active-service',id_);p.wait_for_timeout(470 if t==.28 else 110);s=el.evaluate(SNAP);rows.append(s)
                    assert abs(s['y']-y)<3 and s['position']=='sticky' and abs(s['top']-16)<1.6,(i,p.evaluate('window.__homeScrollMeasure'),y,s)
                    assert s['live'].startswith(f'{i+1:02} / 07') and s['copy']==['service-copy-'+id_] and s['body']==[f'service-detail-{i}'],s
                    assert s['rails']==s['buttons']==[str(j==i).lower() for j in range(7)],s
                    assert [a['href'] for a in s['actions']]==[f'/services/{id_}/',f'/pricing/?category={id_}#packages',f'/contact/?service={id_}#project-brief'],s
                    assert all(a['centerHit'] and a['inFrame'] for a in s['actions']),s
            rail=el.locator('.service-rail').nth(2);rail.evaluate('e=>e.focus({preventScroll:true})');p.keyboard.press('Enter');expect(el).to_have_attribute('data-active-service',CATS[2]);p.wait_for_timeout(1000);target=el.evaluate('e=>e.getBoundingClientRect().top+scrollY+(e.offsetHeight-innerHeight)*2.15/7');assert abs(p.evaluate('scrollY')-target)<5 and rail.evaluate('e=>e===document.activeElement');picture(p,'gallery');link=el.locator('#service-detail-2 .service-media-clip');link.focus();expect(link.locator('.pixel-effect')).to_have_class(re.compile('is-armed'));assert link.locator('.pixel-reveal i').count()==96
            return {'samples':rows,'keyboardRail':CATS[2],'servicePixels':96}
        check('seven-sticky-services-real-scroll-hit-tests-keyboard',services)
        def about():
            el=p.locator('.manifesto .animated-words').first;el.evaluate(CENTER);expect(el).to_have_attribute('data-rolled','true');return {'words':p.locator('.manifesto-word').count(),'text':el.locator('.sr-only').inner_text()}
        check('about-source-letters',about)
        def manifesto_scrub():
            words=p.locator('.manifesto-word');expected=['We','make','brands','impossible','to','scroll','past.','And','experiences','worth','staying','for.']
            assert words.locator('.sr-only').all_text_contents()==expected
            # The source GSAP timeline is shell-owned; verify it remains bound to the final home nodes.
            y=p.locator('.manifesto').evaluate('e=>e.getBoundingClientRect().top+scrollY');ph=p.evaluate('innerHeight')
            p.evaluate("y=>scrollTo({top:y,behavior:'instant'})",y-ph*.94);p.wait_for_timeout(850)
            first=words.evaluate_all('xs=>xs.map(x=>getComputedStyle(x).color)')
            p.evaluate("y=>scrollTo({top:y,behavior:'instant'})",y+p.locator('.manifesto').evaluate('e=>e.offsetHeight')-ph*.30);p.wait_for_timeout(850)
            last=words.evaluate_all('xs=>xs.map(x=>getComputedStyle(x).color)');assert all(a!=b for a,b in zip(first,last)) and len(last)==12,(first,last)
            return {'words':len(last),'firstWordColors':[first[0],last[0]],'lastWordColors':[first[-1],last[-1]]}
        if args.case and 'shell-scrub-on-adopted-manifesto' in args.case:check('shell-scrub-on-adopted-manifesto',manifesto_scrub)
        def signature():
            ctrl=p.locator('.signature-section .brand-object-control');ctrl.evaluate(CENTER);p.wait_for_timeout(450);expect(ctrl).to_be_enabled();expect(ctrl).to_have_attribute('data-ready','true',timeout=9000);canvas=ctrl.locator('canvas');expect(canvas).to_be_visible();p.wait_for_timeout(1250);p.mouse.move(0,0);ctrl.focus();a=canvas.screenshot();p.keyboard.press('ArrowRight');p.keyboard.press('ArrowRight');p.wait_for_timeout(700);z=canvas.screenshot();assert a!=z,'3D canvas did not change after keyboard input';p.keyboard.press('Home');p.keyboard.press('Enter');p.wait_for_timeout(400);spin=canvas.screenshot();assert spin!=z,'3D canvas did not change on spin';picture(p,'signature');path=p.locator('.signature-art path').last;first=path.get_attribute('stroke-dasharray');p.evaluate("scrollBy({top:340,behavior:'instant'})");p.wait_for_timeout(550);second=path.get_attribute('stroke-dasharray');assert first!=second,(first,second);return {'canvasSize':canvas.evaluate('e=>[e.width,e.height]'),'keyboardRasterHashes':[hashlib.sha256(x).hexdigest() for x in (a,z,spin)],'pathDash':[first,second]}
        check('signature-webgl-keyboard-spin-scroll-path',signature)
        def disclosures():
            q=p.locator('#process .process-card-toggle').first;q.evaluate(CENTER);q.press('Enter');expect(q).to_have_attribute('aria-expanded','true');expect(p.locator('#stage-detail-0')).to_have_attribute('aria-hidden','false');q.press('Space');expect(q).to_have_attribute('aria-expanded','false');q=p.locator('#faq-question-1');q.evaluate(CENTER);q.press('Enter');expect(q).to_have_attribute('aria-expanded','true');expect(p.locator('#faq-answer-0')).to_have_attribute('aria-hidden','true');q.press('Space');expect(q).to_have_attribute('aria-expanded','false');return 'First Enter opens; Space closes. Previous FAQ closes.'
        check('process-faq-native-keyboard',disclosures)
        def contact():
            el=p.locator('#contact-heading .animated-words').first;el.evaluate(CENTER);expect(el).to_have_attribute('data-rolled','true');assert p.evaluate("window.__homeForm===document.querySelector('#project-brief') && window.__homeIsland===document.querySelector('#project-brief').closest('astro-island')");return {'formSameNode':True,'hasAstroIsland':p.evaluate('!!window.__homeIsland')}
        check('contact-heading-and-original-form-ownership',contact)
        ctx.close();ctx,p=page((390,844),'reduce')
        def mobile():
            btn=p.locator('.hero-motion');expect(btn).to_have_attribute('aria-label','Enable motion');assert p.locator('.hero-film video').get_attribute('src') is None
            assert p.locator('[data-typed-word]').inner_text()=='matter';el=p.locator('.service-scroll-sequence');controls=el.locator('.service-sequence-mobile-controls button');controls.first.evaluate(CENTER);expect(el).not_to_have_class(re.compile('is-scroll-sequence'));seen=[]
            for i,c in enumerate(CATS):
                control=controls.nth(i);control.press('Enter');expect(control).to_have_attribute('aria-pressed','true');expect(el).to_have_attribute('data-active-service',c);s=el.evaluate(SNAP);assert s['body']==[f'service-detail-{i}'] and s['copy']==['service-copy-'+c],s; seen.append(c)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1');p.locator('.signature-section .brand-object-control').evaluate(CENTER);expect(p.locator('.signature-section .brand-object-control')).to_be_disabled();assert p.locator('.signature-section canvas').count()==0;expect(p.locator('.signature-section .brand-object-fallback')).to_be_visible();picture(p,'reduced-signature');return {'services':seen,'noMovie':True,'noCanvas':True,'fallback':True}
        check('mobile-system-reduced-gallery-and-artwork',mobile)
        def os_change():
            p.evaluate("scrollTo({top:0,behavior:'instant'})");assert p.evaluate("localStorage.getItem('nasyrtech-motion')") is None;p.emulate_media(reduced_motion='no-preference');expect(p.locator('.hero-motion')).to_have_attribute('aria-label','Pause motion');p.wait_for_function("!document.querySelector('.hero-film video').paused",timeout=5000);source=p.locator('.hero-film video').get_attribute('src');assert source and source.endswith('hero-mobile.mp4'),source;p.emulate_media(reduced_motion='reduce');expect(p.locator('.hero-motion')).to_have_attribute('aria-label','Enable motion');assert p.locator('.hero-film video').evaluate('v=>v.paused');return {'mobileMovie':source,'reducedAfterOSChange':True}
        check('live-system-motion-preference',os_change)
        ctx.close()
        def responsive_home(size,action):
            w,h=size;context,view=page(size)
            try:
                view.wait_for_function("document.querySelector('.hero-film video')?.currentTime>0",timeout=5500)
                source=view.locator('.hero-film video').get_attribute('src');assert source==('/videos/ambient/hero-mobile.mp4' if w<=800 else '/videos/ambient/hero-desktop.mp4'),source
                geometry=view.evaluate("""()=>Object.fromEntries(['.cinematic-hero','#hero-title','#work','#services'].map(k=>{const r=document.querySelector(k).getBoundingClientRect();return [k,[r.x,r.y+scrollY,r.width,r.height].map(n=>Math.round(n*10)/10)]}))""")
                assert view.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                # Align a real completed word, not navigation clock time; never disable effects for a screenshot.
                view.wait_for_function("document.querySelector('[data-typed-word]').textContent==='inspire'",timeout=6500);picture(view,f'hero-{w}')
                el=view.locator('.service-scroll-sequence');panel=CATS[2]
                if w>=1000:
                    expect(el).to_have_class(re.compile('is-scroll-sequence'));view.evaluate(SCROLL,2.45)
                else:
                    expect(el).not_to_have_class(re.compile('is-scroll-sequence'));select=el.locator('.service-sequence-mobile-controls button').nth(2);select.click();expect(select).to_have_attribute('aria-pressed','true')
                expect(el).to_have_attribute('data-active-service',panel);links=el.locator('#service-copy-apps-products .service-page-actions a');expect(links).to_have_count(3)
                if w<1000:el.locator('.service-gallery').evaluate(CENTER)
                view.mouse.move(2,2);view.wait_for_timeout(650);picture(view,f'services-{w}');link=links.nth(action);href=link.get_attribute('href');link.scroll_into_view_if_needed()
                assert href and href.startswith('/') and link.evaluate('e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}'),href
                with view.expect_navigation(wait_until='domcontentloaded',timeout=7000) as nav:link.click()
                assert nav.value and nav.value.status==200 and view.url==base+href,(href,view.url)
                return {'viewport':size,'heroMovie':source,'heroCaptureTrigger':'inspire','geometryAtTop':geometry,'serviceMode':'sticky' if w>=1000 else 'buttons','selected':panel,'nativeNavigation':href,'status':nav.value.status}
            finally:context.close()
        for size,index in [((390,844),0),((768,1024),1),((1440,900),2)]:
            name=f'responsive-home-{size[0]}'
            if args.case and name in args.case:check(name,lambda s=size,i=index:responsive_home(s,i))
        b.close()
    rep['lock']['released']=True;rep['unrunCases']=sorted(set(args.case or ())-set(rep['checks']));rep['pass']=bool(rep['checks']) and not rep['unrunCases'] and all(x['ok'] for x in rep['checks'].values()) and not rep['pageErrors'];(out/'result.json').write_text(json.dumps(rep,indent=2,ensure_ascii=False),encoding='utf8');print(f"{sum(x['ok'] for x in rep['checks'].values())}/{len(rep['checks'])}; errors={rep['pageErrors']}; unrun={rep['unrunCases']}; {out/'result.json'}",flush=True);return 0 if rep['pass'] else 1


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,required=True);parser.add_argument('--out',type=Path,required=True);parser.add_argument('--lock-wait',type=int,default=150);parser.add_argument('--fixture',action='store_true');parser.add_argument('--standin',action='store_true',help='Use an explicit test-only section host, not shared-runtime proof');parser.add_argument('--shell',action='store_true',help='With --fixture, also exercise the actual shell module');parser.add_argument('--case',action='append');raise SystemExit(run(parser.parse_args()))
