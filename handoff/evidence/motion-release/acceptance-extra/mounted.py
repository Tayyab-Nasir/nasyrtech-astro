"""Optional parent-operated mounted observations. Never builds, serves or accepts a release."""
import argparse, base64, json, sys, time, uuid
from pathlib import Path
from urllib.parse import urlsplit
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE.parent/'side-by-side'))
import replay as R
import repair_pin as pin
from bs4 import BeautifulSoup
G=R.G;need=G.need
AREAS='/service-areas/';DUBAI=AREAS+'dubai/';GUIDE='.market-atlas-intro .atlas-guide-link';DIR='#markets .directory-country li a';FLAT='.atlas-tools button:last-child'
LEAVES={'atlas':('inner-area-atlas.CA-CLTJ6.js','a209226d7bc2060a0bd8a09d2d0479486dca980629e575e14115a5edc69e645d'),'renderer':('surface-react.Da_s1ohS.js','a28d2ebf151de7eb65b1da803d8e69977188e5c5587ca9c56f58d9294f7668b3'),'gallery':('ServicesGallery.BUdrUbBh.js','5edc98f73865765f7de3f2d03ed2b3a38e99eb6eccc8943a4398d5ab85e4dd5e'),'assistant':('AssistantLauncher.CRfaZg-w.js','e5a9b3095da3a4615c6415bf7a19d83308f5a412f0e27b81261e52135f1689fa')}
STATE="s=>({slug:s.querySelector('select').value,href:s.querySelector('.atlas-guide-link').getAttribute('href'),name:s.querySelector('.atlas-guide-link').getAttribute('aria-label'),place:s.querySelector('[aria-live] span').textContent,focus:s.querySelector('[aria-live] strong').textContent})"
INIT="""(()=>{window.__qaTrusted=[];for(const typ of ['keydown','contextmenu','click'])window.addEventListener(typ,e=>{const target=e.target.closest?.('a,button,select');queueMicrotask(()=>window.__qaTrusted.push({typ,key:e.key,ctrl:e.ctrlKey,trusted:e.isTrusted,prevented:e.defaultPrevented,href:target?.getAttribute('href')}))},true);window.__qaFirst=[];let orig=Node.prototype.appendChild;Node.prototype.appendChild=function(n){let ret=orig.call(this,n),a=n.querySelector?.('.atlas-guide-link');if(a?.isConnected&&a.closest('[data-astro-surface]'))window.__qaFirst.push(a.getAttribute('href'));return ret}})()"""

def equal(a,b,label):need(a==b,f'{label}: {str(a)[:350]} != {str(b)[:350]}')
def native_target(frame,want):need(not frame.get('unreachableUrl') and frame.get('url')==want,'first native navigation did not commit the selected city')
ASSET_SETS={'repair-06adced':LEAVES,'integrated-be02494':{
    'atlas':('inner-area-atlas.C2WYLNVl.js','c18e2917f6cda51b6633b4b54120f1c703520d851d92ce2c9079c4015f471995'),
    'renderer':('surface-react.OWKVYGbA.js','cdb4a8adba4f98e27bcb11484b1bdfced4913e9492aae7bfcc4bf340f2838852'),
    'gallery':('ServicesGallery.D6AKwxXf.js','f1394f26a2b4f5dcd062b3f9427acc7c3a48e1dd145eb52937372d82e46fd161'),
    'assistant':('AssistantLauncher.CfVBozhp.js','102de45f69d725bbff6d698674a58e9e6555c91a8f0a6854d6cf78b63cd2fe43')}}

ASSET_SETS['repair-5aabe04']={'atlas': ('inner-area-atlas.CiWAuiIu.js', '7baa22d239ac214e9245e028fa673d8584988dbf11643f97949e5d85883da590'), 'renderer': ('surface-react.OWKVYGbA.js', 'cdb4a8adba4f98e27bcb11484b1bdfced4913e9492aae7bfcc4bf340f2838852'), 'gallery': ('ServicesGallery.D6AKwxXf.js', 'f1394f26a2b4f5dcd062b3f9427acc7c3a48e1dd145eb52937372d82e46fd161'), 'assistant': ('AssistantLauncher.C3xz1Rfh.js', '649b949aa4006f14020226ef20a4e8351cd3fdf3771e608897b0676f0e73ab1e')}

def assets(client,selection='repair-06adced'):
    need(selection in ASSET_SETS and client==pin.PROFILES[selection].pkg/'client','wrong production asset selection or package')
    leaves=ASSET_SETS[selection]
    for name,sha in leaves.values():need((client/'assets'/name).is_file() and G.dh(client/'assets'/name)==sha,'wrong production boundary: '+name)
    return {k:'/assets/'+v[0] for k,v in leaves.items()}

def first_tab(t,ctx,pg,path,responses):
    """Only the newly opened tab; never navigate, fetch, reload or recover invalid evidence."""
    want=t.base+path;need(path==DUBAI and path in t.routes and pg.url==want,'wrong popup destination')
    cd=ctx.new_cdp_session(pg)
    try:
        cd.send('Page.enable');frame=cd.send('Page.getFrameTree')['frameTree']['frame'];native_target(frame,want)
        hist=cd.send('Page.getNavigationHistory');urls=[e['url'] for e in hist['entries']]
        need(urls in ([want],['about:blank',want]) and hist['currentIndex']==len(urls)-1,'not the first tab navigation')
        nav=pg.evaluate("performance.getEntriesByType('navigation').map(n=>({url:n.name,type:n.type,status:n.responseStatus,redirects:n.redirectCount,worker:n.workerStart,size:n.decodedBodySize}))")
        need(len(nav)==1,'not one navigation entry');n=nav[0];need((n['url'],n['type'],n['status'],n['redirects'],n['worker'])==(want,'navigate',200,0,0),'wrong first navigation URL/type/status/redirects/worker')
        if responses:
            need(len(responses)==1,'multiple document responses during popup gesture');res=responses[0];q=res.request
            need(res.url==want and res.frame==pg.main_frame and res.status==200 and not res.from_service_worker and q.resource_type=='document' and q.is_navigation_request() and q.method=='GET' and q.redirected_from is None and q.redirected_to is None,'wrong actual popup response')
            data=res.body();method='Playwright response.body'
        else:
            result=cd.send('Page.getResourceContent',{'frameId':frame['id'],'url':frame['url']})
            data=base64.b64decode(result['content'],validate=True) if result['base64Encoded'] else result['content'].encode('utf8');method='CDP first navigation loaded resource'
        need(data==t.disk(path).read_bytes() and len(data)==n['size'],'popup bytes or decoded length differ from package')
        end=cd.send('Page.getFrameTree')['frameTree']['frame'];native_target(end,want);need(pg.url==want and end['id']==frame['id'] and end['loaderId']==frame['loaderId'],'popup document changed during observation')
        return {'path':path,'url':frame['url'],'status':n['status'],'navigation':n,'history':urls,'bytes':len(data),'sha256':G.sha(data),'witness':method}
    finally:cd.detach()
def original():
    ref=G.REF/'.sites-runtime/reference-qa/stash'/R.A.PKG/'dist/client'
    def dom(rel,digest):
        f=ref/rel;equal(G.dh(f),digest,'sealed original '+rel);return BeautifulSoup(f.read_bytes(),'lxml')
    area=dom('service-areas/index.html','a2f1672bcc981de317ddc4a6d9ee4e3117b13274088518f33d2e6dec6419f3a4'); links=[a['href'] for a in area.select(DIR)];need(len(links)==len(set(links))==41,'original directory changed'); d=area.select_one(f'{DIR}[href="{DUBAI}"]');city=d.strong.get_text(strip=True); country=d.find_parent(class_='directory-country').h3.get_text(strip=True);m={'slug':'dubai','href':DUBAI,'name':'Explore guide for '+city,'place':city+' / '+country,'focus':d.span.get_text(strip=True)}
    home=dom('index.html','e3c50da75bdacbeb201c356e61f8e1edd4b0fa26483e8dd299984f81459158aa');services=[[s['id'],[[' '.join(a.stripped_strings),a['href']] for a in s.select('a[href]')]] for s in home.select('#services .service-gallery-detail')];need(len(services)==7,'original services drift');return m,links,services

def scenario(b,t,rep,row,case,leaves,expected,selection):
    city,links,services=expected; atlas=case.startswith('atlas');js=case!='atlas-no-js'; home=case.startswith('gallery');start=AREAS if atlas else '/' if home else '/contact/'; paths={start,DUBAI} if atlas else {start};key=case.split('-')[-1] if not atlas else 'atlas';fault=t.base+leaves[key] if js else None
    c=b.new_context(viewport={'width':1440,'height':900},locale='en-US',timezone_id='UTC',reduced_motion='no-preference',java_script_enabled=js,service_workers='block',accept_downloads=False);c.set_default_timeout(4800);c.set_default_navigation_timeout(8500);G.context_guard(c,t,t.base,rep); held=[];requests=[];docs=[];denied=[];unexpected=[];responses=[]
    c.on('request',lambda req:(requests.append(req.url),docs.append(req.url) if req.resource_type=='document' else None));c.on('response',lambda res:responses.append(res) if res.request.resource_type=='document' else None)
    def guard(route):
        q=route.request
        if q.resource_type=='document' and q.url not in {t.base+x for x in paths}:denied.append(urlsplit(q.url).path);return route.abort('blockedbyclient')
        if q.url==fault and not row.get('faultReleased') and not row.get('faultRejected'):
            need(t.permit(t.base,q.url,q.method) and q.resource_type=='script','not a permitted script');held.append(route);return
        route.fallback()
    c.route('**/*',guard)
    if js:c.add_init_script(INIT)
    if home:c.add_init_script("sessionStorage.setItem('nasyrtech-intro-3d-seen','true')")
    p=c.new_page();p.on('pageerror',lambda e:unexpected.append(str(e)[:300]));
    def checked(res,path):row.setdefault('verifiedDocuments',[]).append(G.check_doc(t,res,path))
    def visit():checked(p.goto(t.base+start,wait_until='domcontentloaded'),start)
    def release(reject):
        equal(len(held),1,'exact held requests');row['faultRejected' if reject else 'faultReleased']=True;row['boundary']=leaves[key];r=held.pop();r.abort('failed') if reject else r.fallback()
    def directory(pg):equal(pg.locator(DIR).evaluate_all("els=>els.map(e=>e.getAttribute('href'))"),links,'all original directory destinations')
    def dubai(pg,res):
        native_target(c.new_cdp_session(pg).send('Page.getFrameTree')['frameTree']['frame'],t.base+DUBAI);checked(res,DUBAI);need('Dubai' in pg.locator('h1').inner_text(),'wrong destination heading')
    def scroll(tag):
        flat=p.locator(FLAT);flat.scroll_into_view_if_needed();flat.focus();y=p.evaluate('scrollY');flat.press('ArrowDown')
        p.wait_for_function('y=>scrollY>y',arg=y,timeout=2500);evt=p.evaluate("__qaTrusted.filter(e=>e.key==='ArrowDown').at(-1)");need(evt and evt['trusted'] and not evt['prevented'],'ordinary native ArrowDown canceled');row[tag]=[y,p.evaluate('scrollY')]
    def state():
        observed=p.locator('.market-atlas-intro').evaluate(STATE);row.setdefault('guideStates',[]).append(observed);equal(observed,city,'selected Dubai guide')
    try:
        if js and not home:
            with p.expect_request(fault):visit()
        else:visit()
        if atlas:
            directory(p);guide=p.locator(GUIDE)
            if not js:
                need(not p.locator('#atlas-city').is_visible() and guide.is_visible(),'no-JS atlas fallback');l=p.locator(f'{DIR}[href="{DUBAI}"]');need(l.is_visible(),'native directory link hidden');
                with p.expect_response(t.base+DUBAI) as dest:l.press('Enter')
                p.wait_for_url(t.base+DUBAI,wait_until='domcontentloaded');dubai(p,dest.value)
            else:
                need(len(held)==1 and not p.locator('[data-astro-surface] '+GUIDE).count(),'cold component not held');scroll('coldScrollY');sel=p.locator('#atlas-city');sel.focus();sel.press('Home');p.keyboard.type('Dubai',delay=35);state();guide.click(button='right');p.keyboard.press('Escape');ev=p.evaluate("__qaTrusted.filter(e=>e.typ==='contextmenu').at(-1)");need(ev and ev['trusted'] and not ev['prevented'] and ev['href']==DUBAI,'native context menu target');row['contextMenu']=ev
                equal(docs,[t.base+start],'documents before popup');equal(c.pages,[p],'fresh opener only');before=len(responses)
                with c.expect_page() as opened:guide.click(modifiers=['Control'])
                tab=opened.value;tab.wait_for_url(t.base+DUBAI,wait_until='load');equal(c.pages,[p,tab],'exactly one native popup');seen=responses[before:];proof=first_tab(t,c,tab,DUBAI,seen)
                # A response attached during the observation takes priority; never hide a bad one.
                if responses[before:]!=seen:proof=first_tab(t,c,tab,DUBAI,responses[before:])
                row.setdefault('verifiedDocuments',[]).append(proof)
                popup_events=docs[1:];need(popup_events==[t.base+DUBAI] or (not popup_events and proof['witness']=='CDP first navigation loaded resource'),'unexpected popup document request sequence');row['popupRequestEventObserved']=bool(popup_events);need('Dubai' in tab.locator('h1').inner_text(),'wrong destination heading');tab.close();p.bring_to_front();equal(p.url,t.base+AREAS,'opener changed');state();guide.focus()
                with p.expect_response(fault) as leaf:release(False)
                digest=ASSET_SETS[selection][key][1];equal(leaf.value.status,200,'released leaf HTTP status');equal(G.sha(leaf.value.body()),digest,'released production atlas bytes');row['releasedLeafSHA256']=digest;p.locator('[data-astro-surface="ready"] '+GUIDE).wait_for();state();first=p.evaluate('__qaFirst');need(first and set(first)=={DUBAI} and guide.evaluate('a=>a===document.activeElement'),'first live guide or focus disagrees');row['firstMounts']=first;directory(p);scroll('warmScrollY');
                with p.expect_response(t.base+DUBAI) as dest:guide.press('Enter')
                p.wait_for_url(t.base+DUBAI,wait_until='domcontentloaded');dubai(p,dest.value)
        elif home:
            p.wait_for_function("document.querySelector('#services .is-scroll-sequence') && document.querySelectorAll('#services .service-gallery-detail:not([hidden])').length===1");p.locator('#services').scroll_into_view_if_needed();p.locator('.service-rail').first.focus();
            # Both real split requests must have started before rejecting exactly one.
            for which in ('renderer','gallery'):
                u=t.base+leaves[which]
                if u not in requests:p.wait_for_event('request',predicate=lambda req:req.url==u)
            release(True);p.wait_for_function("!document.querySelector('#services .is-scroll-sequence') && document.querySelectorAll('#services .service-gallery-detail:not([hidden])').length===7");observed=p.locator('#services .service-gallery-detail').evaluate_all("ss=>ss.map(s=>[s.id,[...s.querySelectorAll('a[href]')].filter(a=>a.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&!a.closest('[hidden],[inert],[aria-hidden=true]')).map(a=>[a.textContent.trim(),a.getAttribute('href')])])");equal(observed,services,'all seven original sets of reachable links');row['nativeServiceLinks']=[len(x[1]) for x in observed]
        else:
            draft=p.locator('#project-brief textarea[name=message]');draft.scroll_into_view_if_needed();p.wait_for_function("document.querySelector('#project-brief')?.closest('astro-island')?.hasAttribute('ssr')===false");draft.fill('Unsent local QA draft; do not send');draft.focus();draft.evaluate('e=>window.__qaDraft=e');release(True);notice=p.locator('.preload-recovery[role=alert]');notice.wait_for();need('assistant' in notice.inner_text().lower() and notice.locator('a').get_attribute('href')=='mailto:contact@nasyrtech.com','missing assistant recovery');need(draft.evaluate('e=>e===window.__qaDraft && e===document.activeElement'),'draft node/focus lost');notice.get_by_role('button',name='Try again').press('Enter');p.locator('.nt-launcher').wait_for();notice.wait_for(state='detached');need(draft.evaluate('e=>e===window.__qaDraft') and draft.input_value()=='Unsent local QA draft; do not send','retry destroyed draft');row['retryMounted']=True
        expected_docs=[t.base+start]+([t.base+DUBAI]*(2 if js else 1) if atlas else []);equal([t.base+x['path'] for x in row['verifiedDocuments']],expected_docs,'verified document sequence');expected_events=expected_docs[:]
        if row.get('popupRequestEventObserved') is False:del expected_events[1]
        equal(docs,expected_events,'request event sequence including automatic reloads');equal(denied,[],'out-of-scope navigation');equal(unexpected,[],'uncaught page errors');row['observed']=True
    finally:
        row.update(documentPaths=[urlsplit(x).path for x in docs],blockedDocuments=denied,pageErrors=unexpected);c.close()

CASES={'atlas':['atlas-held','atlas-no-js'],'recovery':['gallery-renderer','gallery-gallery','contact-renderer','contact-assistant']}
def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--source',required=True,type=Path);ap.add_argument('--package',required=True,type=Path);ap.add_argument('--revision',required=True);ap.add_argument('--build-id',required=True);ap.add_argument('--port',required=True,type=int);ap.add_argument('--lock-wait',type=int,default=5);ap.add_argument('--budget-seconds',type=int,default=90);ap.add_argument('--suite',choices=CASES,required=True);ap.add_argument('--qualification',choices=tuple(ASSET_SETS),default='repair-06adced');a=ap.parse_args();need(10<=a.budget_seconds<=150,'budget 10..150 seconds');a.target='scratch';proof=R.qualification(a);t=G.Target(a);R.mounted(proof,t);G.tools();leaves=assets(t.client,a.qualification);expected=original();out=HERE/'runs'/str(uuid.uuid4());out.mkdir(parents=True,exist_ok=False);print('OUTPUT',out,flush=True);r={'purpose':'scoped observations only','uiApproval':None,'pin':proof,'start':t.check_start,'suite':a.suite,'cases':{},'guard':{}};deadline=time.monotonic()+a.budget_seconds
    try:
        with G.browser(t,t.base,r['guard'],out,a.lock_wait) as b:
            for name in CASES[a.suite]:
                if time.monotonic()>=deadline:break
                row=r['cases'][name]={};
                try:scenario(b,t,r['guard'],row,name,leaves,expected,a.qualification)
                except Exception as e:row['error']=str(e)[:1100]
                print(name,row.get('error','observed'),flush=True)
        end=G.Target(a);R.mounted(proof,end);equal(R.qualification(a),proof,'qualification drift');r['end']=end.check_start
        for key in ('identity','listener','matchedBytesSHA256'):equal(r['start'][key],r['end'][key],'mount drift: '+key)
        need(R.guard_complete(r['guard'],1),'incomplete guard/lock/socket audit');r['guardVerified']=True
    except Exception as e:r['fatal']=str(e)[:1000]
    (out/'observations.json').write_text(json.dumps(r,indent=2,allow_nan=False)+'\n',encoding='utf8');return 3 if not r.get('guardVerified') else 0 if list(r['cases'])==CASES[a.suite] and all(v.get('observed') for v in r['cases'].values()) else 2
if __name__=='__main__':
    try:raise SystemExit(main())
    except Exception as e:print('REFUSED:',e,file=sys.stderr);raise SystemExit(3)
