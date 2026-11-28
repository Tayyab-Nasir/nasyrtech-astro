"""Parent-only physical quote evidence. No caller-supplied URL, package or port."""
import argparse, base64, hashlib, importlib.util, json, os, re, sys, time, uuid
from pathlib import Path
from types import SimpleNamespace as NS
from urllib.parse import urldefrag
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
SIDE=HERE.parents[1]/'side-by-side'; PINFILE=SIDE/'repair_pin.py'; ROOT=HERE.parents[3]
WS=HERE.parent/'fix-worksheet/worksheet_first_browser.py'; SUPPORT=ROOT/'motion-integration/tests/astro/review_browser_support.py'
WANT='/contact/?service=websites-ecommerce&offering=website-design&package=Complete#project-brief'
SELECTED='/pricing/?category=websites-ecommerce&service=website-design#packages'
MODES=('ctrl','middle','keyboard'); ANCHOR='.pricing-plan.is-featured a'; CAT='#pricing-category-1'
HASHES={HERE.parent/'first_quote.py':'67bf92282541d7b40b5c6fa1556378a1285d7564b1f71deb7f92b7a5a383ab96',SIDE/'replay.py':'9a3b0ddb5ad5a17f4f1408eb27b893ebf03b6ce0709e6879ef42a3c6ab5a396c',HERE.parents[1]/'visitor-qa/qa_guard.py':'d3d94727a64ab8c2adf38d65004504d15d23ea8c36ea1de7f53b436a429c0303',WS:'7c28ca5acc2fdd1e5b48b1d901bb174df01b0c086fdbe8ac96ecb3cf9eb052f0',SUPPORT:'d375151e88942f24eaec2d0d70c39ed22b6d87dc4e1c562d00820e3baa775755'}
def need(ok,msg):
    if not ok: raise ValueError(msg)
def inputs(pin_sha):
    need(__debug__ and re.fullmatch('[a-f0-9]{64}',pin_sha or ''),'need independently reviewed lowercase repair_pin.py SHA-256')
    for f,h in {**HASHES,PINFILE:pin_sha}.items():need(hashlib.sha256(f.read_bytes()).hexdigest()==h,'pre-import hash mismatch: '+str(f))
    sys.path[:0]=[str(HERE.parent),str(SUPPORT.parent)]
    import first_quote as q
    need(q.WANT==WANT and Path(q.pin.__file__).resolve()==PINFILE,'unexpected base harness/qualification module')
    spec=importlib.util.spec_from_file_location('_quote_shared_trace',WS); w=importlib.util.module_from_spec(spec);spec.loader.exec_module(w)
    return q,w

def initial(s,held):return s.get('path')=='/pricing/' and s.get('selected')=='false' and s.get('panel')=='pricing-service-brand-strategy' and (not held or s.get('islandSSR') is True)
def selected(s,held):return (s.get('path'),s.get('selected'),s.get('panel'),s.get('price'),s.get('href'))==(SELECTED,'true','pricing-service-website-design','$2,499',WANT) and s.get('inert') is False and s.get('shown') is True and (not held or s.get('islandSSR') is True)
def topology(mode,same,count,before,src,dest):
    issues=[]; popup=mode in ('ctrl','middle')
    if mode not in MODES or same==popup or count!=(2 if popup else 1):issues.append('wrong page identity/count')
    if dest.get('url')!=WANT or dest.get('openerNull') is not True:issues.append('wrong destination or JS opener')
    if before.get('url')!=SELECTED or (popup and (src.get('url'),src.get('history'))!=(SELECTED,before.get('history'))):issues.append('source URL/history changed')
    if popup and (src.get('focus'),src.get('visibility'),dest.get('focus'),dest.get('visibility'))!=(True,'visible',False,'hidden'):issues.append('foreground pricing/background popup not demonstrated')
    if not popup and (dest.get('focus'),dest.get('visibility'))!=(True,'visible'):issues.append('foreground same tab not demonstrated')
    return issues

def body_hash(cd,identity,expected):
    rid=identity.get('requestId');need(rid and identity.get('loaderId')==rid,'no attributed first request')
    # Never Response.body(): the pinned driver can internally issue loadNetworkResource.
    v=cd.send('Network.getResponseBody',{'requestId':rid});need(type(v.get('base64Encoded')) is bool,'ambiguous CDP body encoding')
    body=base64.b64decode(v['body'],validate=True) if v['base64Encoded'] else v['body'].encode('utf8');need(body and body==expected,'first response body does not match named package');return hashlib.sha256(body).hexdigest()

def complete(cases):return set(cases)=={'original','candidate'} and all(set(v)==set(MODES) and all(x.get('status')=='pass' for x in v.values()) for v in cases.values())

PAGE="""()=>({url:location.href,focus:document.hasFocus(),visibility:document.visibilityState,openerNull:window.opener===null,history:history.length,active:document.activeElement?.id||document.activeElement?.getAttribute('href')||document.activeElement?.tagName})"""
EXTRA="""a=>({resolved:a.href,plan:a.closest('article')?.querySelector('h4')?.textContent,service:document.querySelector('#pricing-service-website-design')?.getAttribute('aria-selected'),serviceText:document.querySelector('#pricing-service-website-design')?.textContent?.trim(),native:a instanceof HTMLAnchorElement,focus:document.activeElement===a})"""
OBS="""()=>{for(const type of ['click','auxclick','keydown'])document.addEventListener(type,e=>{const n=e.target.closest?.('#pricing-category-1,.pricing-plan.is-featured a');if(!n||type==='keydown'&&e.key!=='Enter')return;console.debug('__ntQuoteEvent:'+JSON.stringify({type,which:n.id?'category':'quote',button:e.button??null,ctrl:e.ctrlKey,trusted:e.isTrusted,detail:e.detail,href:n.getAttribute('href')}))},{capture:true,passive:true})}"""
def state(p,base):
    s=p.evaluate(PAGE);s['url']=s['url'].removeprefix(base);return s

def trace_start(w,b):
    # The synchronous guard owns this Playwright loop. Use its pinned async view
    # for the worksheet's trace recorder ONLY; do not install its body callbacks.
    from playwright.async_api import Browser
    mark=b._sync(w.NavigationBodies.popup_mark(NS(requests=[],responses=[]),Browser(b._impl_obj)))
    return mark[2]

def document(b,trace,cd,p,url,expected,new,receipt):
    f=cd.send('Page.getFrameTree')['frameTree']['frame']; ident=(f.get('id'),f.get('loaderId'))
    need(all(ident) and not f.get('unreachableUrl') and not f.get('parentId') and urldefrag(f['url']).url==urldefrag(url).url and f.get('mimeType')=='text/html' and p.url==url,'wrong/unavailable root frame or destination')
    need((ident[0] not in trace.existing)==new,'unexpected pre-gesture target identity')
    b._sync(trace.finish()); proof=trace.first_document(ident,urldefrag(url).url,len(expected));receipt.update(url=url,status=200,firstDocument=proof,bytes=len(expected),sha256=None)
    receipt['sha256']=body_hash(cd,proof,expected); after=cd.send('Page.getFrameTree')['frameTree']['frame'];need((after['id'],after['loaderId'])==ident and p.url==url,'frame/loader changed during body read');receipt['verified']=True

def events_ok(events,mode):
    cat=[e for e in events if e['which']=='category' and e['type']=='keydown']; q=[e for e in events if e['which']=='quote' and e['type'] in ('click','auxclick')];keys=[e for e in events if e['which']=='quote' and e['type']=='keydown']
    return len(cat)==1 and cat[0]['trusted'] is True and len(q)==1 and (q[0]['type'],q[0]['button'],q[0]['ctrl'],q[0]['trusted'],q[0]['href'])==('auxclick' if mode=='middle' else 'click',1 if mode=='middle' else 0,mode=='ctrl',True,WANT) and (len(keys)==1 and keys[0]['trusted'] and q[0]['detail']==0 if mode=='keyboard' else not keys)

def sample(q,w,b,t,mode,held,guard,row):
    G=q.G;ctx=b.new_context(viewport={'width':1440,'height':900},reduced_motion='no-preference',locale='en-US',timezone_id='UTC',service_workers='block');trace=None;pending=[];row.update(status='indeterminate',stage='guard',events=[],documents={});ctx.set_default_timeout(6000)
    try:
        G.context_guard(ctx,t,t.base,guard);p=ctx.new_page();cd=ctx.new_cdp_session(p);cd.send('Network.enable');errors=[];row['pageErrors']=errors
        p.on('pageerror',lambda e:errors.append(str(e)[:200])); p.on('console',lambda m:row['events'].append(json.loads(m.text.split(':',1)[1])) if m.text.startswith('__ntQuoteEvent:') else None)
        row['stage']='cold query-free pricing';src=t.disk('/pricing/').read_bytes()
        if held:
            nodes=q.BeautifulSoup(src,'html.parser').select('[data-pricing-entry] astro-island[component-url]');need(len(nodes)==1,'not exactly one pricing leaf');leaf=nodes[0]['component-url'];need(re.fullmatch(r'/assets/PricingIsland\.[\w-]+\.js',leaf) and t.permit(t.base,t.base+leaf,'GET'),'unqualified leaf');row['heldLeaf']=leaf
            def hold(route):
                if route.request.method=='GET' and route.request.url==t.base+leaf:pending.append(route)
                else:route.abort('blockedbyclient')
            ctx.route(t.base+leaf,hold)
        trace=trace_start(w,b)
        if held:
            with p.expect_request(lambda r:r.url==t.base+leaf):resp=p.goto(t.base+'/pricing/',wait_until='domcontentloaded')
        else:resp=p.goto(t.base+'/pricing/',wait_until='domcontentloaded')
        need(resp and resp.status==200 and resp.url==t.base+'/pricing/','wrong first pricing response');row['documents']['pricing']={'verified':False};document(b,trace,cd,p,t.base+'/pricing/',src,False,row['documents']['pricing']);trace=None
        tab=p.locator(CAT);tab.wait_for(state='visible')
        if not held:p.wait_for_function("Object.keys(document.querySelector('#pricing-category-1')||{}).some(k=>k.startsWith('__reactProps'))")

        row['before']=p.evaluate(q.SNAP);need(initial(row['before'],held) and (not held or len(pending)==1),'incorrect initial state or no held leaf')
        row['stage']='first Websites Enter';p.evaluate(OBS);tab.press('Enter');first=row['afterFirstEnter']=p.evaluate(q.SNAP)
        if not first['inert'] and first['shown'] and not selected(first,held):raise ValueError('stale actionable quote immediately after first Enter')
        if first['inert'] or not first['shown']:p.wait_for_function("w=>{let a=document.querySelector('.pricing-plan.is-featured a');return a?.getAttribute('href')===w&&!a.closest('[inert]')&&a.checkVisibility({checkVisibilityCSS:true})}",arg=WANT,timeout=5500)
        anchor=p.locator(ANCHOR); row['stage']='exposed native Complete quote'
        if mode=='keyboard':
            row['tabStops']=[]
            for _ in range(32):
                p.keyboard.press('Tab');row['tabStops'].append(state(p,t.base)['active'])
                if anchor.evaluate('a=>a===document.activeElement'):break
            need(anchor.evaluate('a=>a===document.activeElement'),'Tab did not reach Complete')
        row['beforeActivation']=s=p.evaluate(q.SNAP);row['link']=x=anchor.evaluate(EXTRA);need(selected(s,held) and x['resolved']==t.base+WANT and x['native'] and x['service']=='true' and x['serviceText']=='Custom website design & development' and x['plan']=='Complete' and (not held or len(pending)==1),'wrong exposed target/selected service/plan/price or lost hold')
        row['sourceBefore']=before=state(p,t.base);need(len(ctx.pages)==1,'unexpected preexisting page');trace=trace_start(w,b);row['stage']='native '+mode;row['documents']['contact']={'verified':False}
        if mode=='keyboard':p.keyboard.press('Enter');d=p
        else:
            with ctx.expect_page(timeout=7500) as new:
                if mode=='ctrl':anchor.click(modifiers=['Control'])
                else:anchor.click(button='middle')
            d=new.value;d.on('pageerror',lambda e:errors.append(str(e)[:200]));cd=ctx.new_cdp_session(d);cd.send('Network.enable')
        row['actualTarget']=d.url
        try:d.wait_for_url(lambda u:u.startswith(t.base+'/contact/'),wait_until='domcontentloaded',timeout=7500)
        finally:row['actualTarget']=d.url;row['sourceAfter']=source=state(p,t.base);row['destination']=dest=state(d,t.base);row['pages']=[pp.url for pp in ctx.pages];row['samePage']=d is p
        if d is not p:
            parent=d.opener();row['playwrightOpener']='source' if parent is p else ('null' if parent is None else 'other');row['sourceQuoteAfter']=p.evaluate(q.SNAP)
        issues=row['issues']=topology(mode,d is p,len(ctx.pages),before,source,dest)
        if not events_ok(row['events'],mode):issues.append('missing/extra/wrong trusted activation')
        if d is not p and (not selected(row['sourceQuoteAfter'],held) or row['playwrightOpener']=='other'):issues.append('source selection or popup ownership changed')
        row['stage']='actual first contact document';document(b,trace,cd,d,t.base+WANT,t.disk('/contact/').read_bytes(),d is not p,row['documents']['contact']);trace=None
        if errors:issues.append('page errors')
        if not issues:row.update(status='pass',stage='complete')
        else:row.update(stage='native topology/activation',status='indeterminate' if all('demonstrated' in i for i in issues) else 'fail')
    except Exception as ex:row['error']=repr(ex)[:700]
    finally:
        if trace is not None and trace.cd is not None:
            try:b._sync(trace.finish())
            except Exception as ex:row['traceCleanupError']=repr(ex)[:240];row['status']='indeterminate'
        row['heldRequests']=len(pending)
        for route in pending:
            try:route.abort('aborted')
            except Exception as ex:row['holdCleanup']=repr(ex)[:200]
        ctx.close()

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--qualification',required=True);ap.add_argument('--pin-sha256',required=True);a=ap.parse_args();q,w=inputs(a.pin_sha256);pin=q.pin;G=q.G;need(a.qualification in pin.PROFILES,'not a named repair qualification');s=pin.PROFILES[a.qualification]
    args=NS(target='scratch',qualification=s.name,source=pin.SOURCE,revision=s.rev,port=s.port,package=s.pkg,build_id=s.build,lock_wait=15);proof=pin.check(args);G.tools();out=HERE/('run-'+str(uuid.uuid4()));out.mkdir(exist_ok=False);report={'qualification':proof,'pinSha256':a.pin_sha256,'guards':{},'cases':{},'mounts':{},'allChecksPass':False,'uiApproval':None};print('OUTPUT:',out,flush=True)
    def save():
        raw=json.dumps(report,indent=1,ensure_ascii=True,allow_nan=False);need(len(raw)<1024*1024,'evidence limit');tmp=out/'result.writing';tmp.write_text(raw+'\n',encoding='utf8');os.replace(tmp,out/'result.json')
    try:
        targets={'original':G.Target(NS(target='reference',source=None,port=None,package=None,revision=None,build_id=None,lock_wait=15)),'candidate':G.Target(args)};pin.check_mount(proof,targets['candidate'].check_start);report['originalSeal']=q.replay.original_seal(targets['original']);deadline=time.monotonic()+300
        for role,t in targets.items():
            report['mounts'][role]={'start':t.check_start};guard=report['guards'][role]={};rows=report['cases'][role]={}
            with G.browser(t,t.base,guard,out,15) as b:
                for mode in MODES:
                    need(time.monotonic()<deadline,'budget reached');row=rows[mode]={};sample(q,w,b,t,mode,role=='candidate',guard,row);save();print(role,mode,row['status'],row['stage'],flush=True)
            need(q.replay.guard_complete(guard,1),'incomplete GET-only lock/socket audit');end=t.verify();report['mounts'][role]['end']=end;need(all(end[k]==t.check_start[k] for k in ('listener','matchedBytesSHA256','identity')),'mount drift');
            if role=='candidate':pin.check_mount(proof,end)
        report['allChecksPass']=complete(report['cases'])
    except Exception as ex:report['fatal']=repr(ex)[:700]
    finally:save()
    return 0 if report['allChecksPass'] else 2
if __name__=='__main__':raise SystemExit(main())
