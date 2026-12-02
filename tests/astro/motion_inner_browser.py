"""Read-only, motion-on interaction probes. No server, provider, submission or remote traffic."""
import argparse, gzip, json, re
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
from review_browser_support import ROOT, CHROME_ARGS, browser_lock

PATHS = {
    'studio': '/locations/', 'fallback': '/locations/', 'areas': '/service-areas/',
    'portfolio': '/portfolio/', 'gallery': '/services/', 'offering': '/services/game-ui-ux/',
    'worksheet': '/services/workflow-automation/', 'service': '/services/ai-automation/',
    'motion-film': '/services/3d-product-animation/', 'media': '/case-studies/tesla-cybertruck/',
    'workflow': '/case-studies/email-outreach/', 'toronto': '/service-areas/toronto/',
    'case-pixels': '/case-studies/', 'art': '/service-areas/austin/', 'about': '/about/',
    'contact-faq': '/contact/', 'article': '/resources/sports-club-website-redesign/',
    'region': '/resources/regional-launch-checklist/', 'market-order': '/services/ai-automation/?market=vancouver',
    'reduced-art': '/service-areas/austin/', 'reduced-film': '/services/3d-product-animation/',
    'nojs-studio': '/locations/', 'nojs-areas': '/service-areas/',
}

def check(case, p, r):
    def wait(expr, arg=None): p.wait_for_function(expr, arg=arg, timeout=5500)
    def click(sel, n=0): p.locator(sel).nth(n).click(timeout=5000)
    def visible(sel): expect(p.locator(sel).first).to_be_visible(timeout=5000)
    def key(sel, key='Enter'): p.locator(sel).first.focus(); p.keyboard.press(key)
    def playing(sel):
        wait('(s)=>{const v=document.querySelector(s);return v && !v.paused && v.currentTime > .06 && v.readyState>=2}',sel)
        return p.locator(sel).evaluate('v=>({src:new URL(v.currentSrc).pathname,time:v.currentTime,ready:v.readyState,controls:v.controls,width:v.videoWidth})')
    if case in ('studio','fallback','areas'):
        globe='.atlas-viewport[data-ready=true][data-mode=globe]'; flat='.atlas-viewport[data-ready=true][data-mode=map]'
        if case!='fallback':
            visible(globe); wait('window.__innerGL > 0');r['glDrawCalls']=p.evaluate('window.__innerGL')
            # Let the original entrance flight finish so an unrelated animation cannot satisfy the input assertion.
            p.wait_for_timeout(1370)
            pin='.atlas-leaders g[data-current=true] circle'; before=p.locator(pin).get_attribute('cx')
            key(globe,'ArrowRight'); wait('([s,x])=>document.querySelector(s).getAttribute("cx")!==x',[pin,before]);r['keyboardCx']=[before,p.locator(pin).get_attribute('cx')]
            box=p.locator(globe).bounding_box();x=box['x']+box['width']*.15;y=box['y']+box['height']*.83
            p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+42,y+7,steps=5);expect(p.locator(globe)).to_have_attribute('data-dragging','true');r['dragCx']=[r['keyboardCx'][1],p.locator(pin).get_attribute('cx')];assert r['dragCx'][0]!=r['dragCx'][1];p.mouse.up()
            click('.atlas-tools button',1)
        else: expect(p.locator('.atlas-tools button').first).to_be_disabled(timeout=5500)
        visible(flat);canvas=p.locator(flat+' canvas[data-fabric]');expect(canvas).to_have_count(1)
        snap=lambda:canvas.evaluate('c=>{const a=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let s=0,paint=0;for(let i=0;i<a.length;i+=64){s=((s<<5)-s+a[i]+a[i+3])|0;if(a[i+3])paint++}return [s,paint]}');before=snap();assert before[1]>100
        if case=='areas':
            p.select_option('#atlas-city','dubai');expect(p.locator('.atlas-guide-link')).to_have_attribute('href','/service-areas/dubai/');expect(p.locator('.atlas-guide-preview [aria-live]')).to_contain_text('Dubai')
            p.fill('#market-search','GTA');expect(p.locator('.directory-count')).to_have_text('1 matching city');p.fill('#market-search','xyz_not_a_city');p.get_by_role('button',name='Show all cities').click();expect(p.locator('#market-search')).to_be_focused()
        else:
            key('.atlas-selector a[href="#dubai"]');expect(p.locator('.atlas-address-cta')).to_have_attribute('href','#dubai');expect(p.locator('.atlas-chart-caption')).to_contain_text('Select a city');expect(p.locator('.atlas-pin[aria-pressed=true]')).to_contain_text('Dubai');assert p.locator('#addresses address').count()==4
        after=snap();r['fabricSample']=[before,after];assert before[0]!=after[0]
    elif case=='nojs-studio':
        links=p.locator('.atlas-selector a');assert links.count()==4;visible('#addresses address');assert p.locator('#addresses address').count()==4
        expect(p.locator('.atlas-selector a[href="#dubai"]')).to_be_visible();click('.atlas-selector a[href="#dubai"]');assert urlsplit(p.url).fragment=='dubai';r['addresses']=p.locator('#addresses address').count()
    elif case=='nojs-areas':
        links=p.locator('#markets .directory-country li a');assert links.count()==41;visible('#markets .directory-country li a');expect(p.locator('#market-search')).not_to_be_visible();country=p.locator('.directory-country-nav a').nth(1);href=country.get_attribute('href');country.click();assert p.url.endswith(href);r['nativeCityLinks']=links.count()
    elif case=='reduced-art':
        state=p.locator('#root > [data-motion]');expect(state).to_have_attribute('data-motion','off');sel='.market-work .project-parallax img';el=p.locator(sel);el.scroll_into_view_if_needed();before=el.evaluate('e=>getComputedStyle(e).transform');p.evaluate('scrollBy(0,140)');p.wait_for_timeout(220);off=el.evaluate('e=>getComputedStyle(e).transform');assert off==before;r['off']=[before,off]
        p.emulate_media(reduced_motion='no-preference');expect(state).to_have_attribute('data-motion','on');wait('([s,a])=>getComputedStyle(document.querySelector(s)).transform!==a',[sel,off]);r['on']=el.evaluate('e=>getComputedStyle(e).transform');p.emulate_media(reduced_motion='reduce');expect(state).to_have_attribute('data-motion','off');wait('([s,a])=>getComputedStyle(document.querySelector(s)).transform===a',[sel,off])
    elif case=='reduced-film':
        expect(p.locator('#root > [data-motion]')).to_have_attribute('data-motion','off');sel='.motion-film video';p.locator('.specialty-cover').scroll_into_view_if_needed();wait('(s)=>!!document.querySelector(s)?.getAttribute("src")',sel);p.wait_for_timeout(220);assert p.locator(sel).evaluate('v=>v.paused&&v.currentTime===0');p.get_by_role('button',name='Play film',exact=True).first.click();r['manual']=playing(sel);p.get_by_role('button',name='Pause film',exact=True).first.click();wait('(s)=>document.querySelector(s).paused',sel)
    elif case=='market-order':
        ls=p.locator('.service-market-examples > ul li a');expect(ls.first).to_have_attribute('href',re.compile(r'^/service-areas/vancouver/#'));expected=ls.all_text_contents();p.locator('.service-market-more summary').click();visible('.service-market-more[open] li a');r['featuredCities']=ls.locator('span').all_text_contents();assert len(set(expected))==3
    elif case=='portfolio':
        cards=p.locator('.portfolio-piece');n=cards.count();b=p.get_by_role('button',name='Games',exact=True);b.focus();p.keyboard.press('Enter');expect(b).to_have_attribute('aria-pressed','true');assert 0<cards.count()<n;r['selection']=[n,cards.count(),p.locator('.portfolio-filter-bar [role=status]').inner_text()];expect(p.locator('.portfolio-filter-bar [role=status]')).to_have_text(f'{cards.count()} projects');card=cards.first;card.focus();expect(card.locator('.pixel-reveal i')).to_have_count(96);card.hover(position={'x':15,'y':15});wait('()=>getComputedStyle(document.querySelector(".portfolio-media")).transform!=="none"');p.get_by_role('button',name='All work',exact=True).click();expect(cards).to_have_count(n)
    elif case=='gallery':
        expect(p.locator('.service-scroll-sequence')).to_have_count(0)
        directory=p.locator('#service-directory')
        expect(directory.locator('[data-service-family]')).to_have_count(7)
        websites=directory.get_by_role('button',name='Websites & e-commerce',exact=True)
        websites.press('Enter')
        expect(websites).to_have_attribute('aria-pressed','true')
        expect(directory.locator('[data-service-family]')).to_have_count(1)
        search=directory.get_by_role('searchbox',name='Find a service')
        search.fill('shopify')
        matches=directory.locator('.service-bento-link')
        expect(directory.get_by_role('status')).to_have_text(re.compile(r'^[1-9] services?$'))
        expect(matches.filter(has_text=re.compile('shopify',re.I)).first).to_be_visible()
        r['matchedServices']=matches.all_text_contents()
        search.fill('')
        directory.get_by_role('button',name='All services',exact=True).click()
        expect(directory.locator('[data-service-family]')).to_have_count(7)
    elif case=='service':
        opts=p.locator('.use-case-options button');title=opts.nth(1).inner_text();opts.nth(1).click();expect(p.locator('.use-case-detail h3')).to_have_text(title.strip());btn=p.locator('.method-steps button').nth(2);btn.focus();p.keyboard.press('Enter');expect(btn).to_have_attribute('aria-pressed','true');f=p.locator('.specific-faq button').nth(1);f.click();expect(f).to_have_attribute('aria-expanded','true');visible('#specific-answer-1');r['use']=title
    elif case=='offering':
        click('.game-brief-watch summary');visible('.game-brief-watch video[controls]');p.locator('.game-brief-watch video').evaluate('v=>v.play()');r['video']=playing('.game-brief-watch video');click('.game-brief-watch summary');expect(p.locator('.game-brief-watch video')).to_have_count(0)
        b=p.locator('.method-steps button').nth(1);b.click();expect(b).to_have_attribute('aria-pressed','true');p.fill('.catalog-search input','impossible-name-x');visible('.catalog-empty');p.fill('.catalog-search input','');assert p.locator('.offering-directory-link').count()>2
    elif case=='worksheet':
        p.locator('button[aria-label="Add a workflow"]').click();expect(p.locator('.worksheet-picker button[aria-pressed=true]')).to_have_text('Workflow 3');p.fill('.worksheet-name input','Local demo');p.locator('.worksheet-fields input').nth(0).fill('25');expect(p.locator('.worksheet-result-name').last).to_contain_text('Local demo');p.locator('.worksheet-remove').click();p.locator('.worksheet-fields input').first.fill('50');r['estimate']=p.locator('.worksheet-figure').first.inner_text();assert '3 h 30 min' in r['estimate'];p.locator('.worksheet-film summary').click();p.locator('.worksheet-film video').evaluate('v=>v.play()');r['video']=playing('.worksheet-film video');assert 'worksheet=' in p.locator('.worksheet-actions a').get_attribute('href')
    elif case=='motion-film':
        sel='.motion-film video';p.locator('.specialty-cover').scroll_into_view_if_needed();r['initial']=playing(sel);b=p.get_by_role('button',name='Pause film',exact=True).first;b.click();wait('document.querySelector(".motion-film video").paused');p.get_by_role('button',name='4K video quality').first.click();expect(p.get_by_role('button',name='4K video quality').first).to_have_attribute('aria-pressed','true');p.get_by_role('button',name='Play film',exact=True).first.click();r['quality']=playing(sel);assert '-4k.' in r['quality']['src']
    elif case=='media':
        p.get_by_role('button',name='Full homepage').click();visible('.full-homepage-view img');p.get_by_role('button',name='Watch the walkthrough').click();click('.media-launch');r['video']=playing('.project-player video[controls]');p.get_by_role('button',name='Close active media').click();expect(p.locator('.project-player video')).to_have_count(0);p.get_by_role('button',name='Live website').click();visible('.embed-notice');assert not p.locator('.project-player iframe').count()
    elif case=='workflow':
        p.locator('.workflow-stage button').click();expect(p.locator('.workflow-stage h3')).to_have_text('Prepare a draft');b=p.locator('.workflow-steps button').last;b.focus();p.keyboard.press('Enter');expect(p.locator('.workflow-stage')).to_contain_text('Replay the example');click('.workflow-stage button');expect(p.locator('.workflow-stage')).to_contain_text('STAGE 1')
    elif case=='toronto':
        p.locator('.market-film-play').scroll_into_view_if_needed();p.locator('.market-film-play').focus();p.keyboard.press('Enter');r['video']=playing('.market-film video[controls]');expect(p.locator('.market-film video')).to_be_focused()
    elif case=='case-pixels':
        p.locator('.case-index-row').first.focus();expect(p.locator('.case-index-row .pixel-reveal').first.locator('i')).to_have_count(96);visible('.case-index-row .pixel-effect.is-armed')
    elif case=='art':
        loc=p.locator('.market-work .project-parallax img');loc.scroll_into_view_if_needed();p.wait_for_timeout(150);a=loc.evaluate('e=>getComputedStyle(e).transform');p.evaluate('window.scrollBy(0,180)');wait('([s,a])=>getComputedStyle(document.querySelector(s)).transform!==a',['.market-work .project-parallax img',a]);r['transform']=[a,loc.evaluate('e=>getComputedStyle(e).transform')]
    elif case=='about':
        b=p.locator('.process-card-toggle').nth(1);b.focus();p.keyboard.press('Enter');expect(b).to_have_attribute('aria-expanded','true');visible('#stage-detail-1 p')
    elif case=='contact-faq':
        b=p.locator('#faq-question-1');b.click();expect(b).to_have_attribute('aria-expanded','true');expect(p.locator('#faq-answer-1')).to_have_attribute('aria-hidden','false');assert p.locator('#project-brief').count()==1
    else:
        assert p.locator('main h1').count()==1 and p.locator('main a[href]').count()>2

if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__);args.add_argument('--port',type=int,required=True);args.add_argument('--cases',nargs='+',choices=PATHS,default=list(PATHS));args.add_argument('--fixture',type=Path);args.add_argument('--evidence',type=Path,required=True);args.add_argument('--lock',type=Path,required=True);args.add_argument('--chrome',default='C:/Program Files/Google/Chrome/Application/chrome.exe');a=args.parse_args()
    assert a.port in (4871,4873) or 49152<=a.port<=65535; base=f'http://127.0.0.1:{a.port}'
    report={'base':base,'fixture':bool(a.fixture),'lock':{'path':str(a.lock.resolve()),'offset':0,'length':1},'cases':[]};bad=0
    with browser_lock(a.lock,timeout=240),sync_playwright() as pw:
        br=pw.chromium.launch(executable_path=a.chrome,args=[*CHROME_ARGS,'--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
        try:
            for case in a.cases:
                r={'case':case,'path':PATHS[case],'passed':False,'blocked':[],'errors':[]};report['cases'].append(r);local=[]
                reduced=case.startswith('reduced-');js_enabled=not case.startswith('nojs-');r['jsEnabled']=js_enabled;r['initialReducedMotion']=reduced
                ctx=br.new_context(viewport={'width':1280,'height':900},reduced_motion='reduce' if reduced else 'no-preference',java_script_enabled=js_enabled,service_workers='block');ctx.set_default_timeout(5000)
                ctx.add_init_script('localStorage.setItem("nasyrtech-optional-counts","off"); '+('' if reduced else 'localStorage.setItem("nasyrtech-motion","on");')+'window.__innerGL=0; for(const k of ["drawArrays","drawElements"]){const f=WebGL2RenderingContext.prototype[k];WebGL2RenderingContext.prototype[k]=function(...a){window.__innerGL++;return f.apply(this,a)}}')
                if case=='fallback':ctx.add_init_script('const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith("webgl")?null:get.call(this,t,...a)};')
                def guard(route):
                    req=route.request;u=urlsplit(req.url)
                    if u.scheme+'://'+u.netloc!=base or req.method not in ['GET','HEAD'] or u.path.startswith('/api/'):
                        if u.scheme+'://'+u.netloc==base and req.method=='GET' and u.path=='/api/assistant/config': r.setdefault('deniedConfigReads',[]).append(u.path)
                        else: r['blocked'].append([req.method,u.hostname,u.path])
                        return route.abort()
                    if a.fixture and u.path.startswith('/__inner_fixture__/'):
                        name=u.path.split('/')[-1];f=a.fixture/'assets'/(name+'.gz')
                        if not f.is_file(): return route.fulfill(status=404,body='Missing fixture file')
                        local.append(name);return route.fulfill(body=gzip.decompress(f.read_bytes()),content_type='text/javascript' if name.endswith('.js') else 'text/css')
                    if a.fixture and req.resource_type=='document' and u.path==urlsplit(r['path']).path:
                        src=route.fetch(max_redirects=0);s=src.text();s=re.sub(r'<script\b(?![^>]*type="application/ld\+json")[^>]*>.*?</script>','',s,flags=re.S|re.I);s=re.sub(r'<link\b[^>]*rel="modulepreload"[^>]*>','',s,flags=re.I)
                        data=json.loads(gzip.decompress((a.fixture/'pages.json.gz').read_bytes()))[u.path];s=re.sub(r'<main\b[^>]*>.*?</main>',lambda _: '<main id="main">'+data['markup']+'</main>',s,count=1,flags=re.S)
                        s=s.replace('<body',f'<body data-page-kind="{data["kind"]}" data-page-index="{data.get("index", "")}"',1).replace('</body>','<script type="module" src="/__inner_fixture__/entry.js"></script></body>');return route.fulfill(status=src.status,body=s,content_type='text/html;charset=utf-8')
                    return route.continue_()
                ctx.route('**/*',guard);ctx.route_web_socket('**/*',lambda ws:ws.close());p=ctx.new_page();p.on('pageerror',lambda e:r['errors'].append(str(e)))
                try:
                    p.goto(base+PATHS[case],wait_until='domcontentloaded');check(case,p,r)
                    if a.fixture and case in ('article','region','art','toronto','reduced-art'):
                        p.wait_for_load_state('networkidle',timeout=5500);meta=json.loads(gzip.decompress((a.fixture/'chunks.json.gz').read_bytes()));assert 'entry.js' in local
                        r['forbiddenFeatureInputs']=sorted({i for n in local for i in meta[n]['inputs'] if re.search(r'node_modules/(react(?:-dom)?|three|fabric|gsap|framer-motion)/',i)});assert not r['forbiddenFeatureInputs'],r['forbiddenFeatureInputs']
                    assert not r['errors'] and not r['blocked'],r;r['passed']=True
                except Exception as e:bad+=1;r['failure']=str(e)[:1400]
                finally:
                    r['fixtureJS']=local;ctx.close();print(case, 'PASS' if r['passed'] else 'FAIL: '+r['failure'][:250],flush=True)
        finally:br.close()
    a.evidence.parent.mkdir(parents=True,exist_ok=True);a.evidence.write_text(json.dumps(report,indent=2),encoding='utf8');raise SystemExit(bool(bad))
