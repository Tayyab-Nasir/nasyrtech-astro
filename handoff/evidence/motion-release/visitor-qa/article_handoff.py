"""Use real local article links without a form submission, API call or external provider."""
import argparse, base64, json, re
from urllib.parse import parse_qsl, urlencode, urlsplit
from playwright.sync_api import expect
import qa_guard as G

CASES = [('regional-launch-checklist', 'Discuss your project', 'product_launch_checklist', 'go-to-market', 'marketing-growth', 'keyboard'),
         ('website-redesign-handover', 'start a website redesign enquiry', 'website_redesign_brief', 'website-design', 'websites-ecommerce', 'new-tab')]

def witness(target, browser, report, row, case):
    slug, label, campaign, offer, family, gesture = case
    source = f'/resources/{slug}/'
    tags = {'utm_source': 'linkedin', 'utm_medium': 'organic_social', 'utm_campaign': campaign}
    expected = {'service':family,'offering':offer,**tags}
    ctx = browser.new_context(viewport={'width':1280,'height':800}, locale='en-US', timezone_id='UTC', reduced_motion='no-preference', service_workers='block')
    try:
        G.context_guard(ctx,target,target.base,report)
        ctx.add_init_script("if(location.origin==="+json.dumps(target.base)+")localStorage.setItem('nasyrtech-optional-counts','off')")
        documents=[]; errors=[]
        ctx.on('response',lambda r:documents.append(r) if r.request.resource_type=='document' else None)
        ctx.on('page',lambda pg:pg.on('pageerror',lambda e:errors.append(str(e)[:180])))
        p=ctx.new_page(); p.set_default_timeout(5000)
        response=p.goto(target.base+source+'?'+urlencode({**tags,'market':'toronto'}),wait_until='domcontentloaded'); row['article']=G.check_doc(target,response,source)
        cta=p.locator('article').get_by_role('link', name=label, exact=True);cta.focus()
        # Wait for the original React source to publish its real href. Cold parser state is independently exercised in the package-level test.
        expect(cta).to_have_attribute('href', re.compile('utm_campaign='+campaign));raw=cta.get_attribute('href'); row['nativeHref']=raw
        assert urlsplit(raw).path=='/contact/' and urlsplit(raw).fragment=='project-brief' and sorted(parse_qsl(urlsplit(raw).query))==sorted(expected.items()),raw
        contact=target.base+raw; response_url=contact.split('#')[0]; pg=p
        if gesture=='new-tab':
            assert cta.evaluate('a=>a.href')==contact
            with ctx.expect_page(timeout=8000) as popup: cta.click(modifiers=['Control'])
            pg=popup.value
        else: cta.press('Enter')
        pg.wait_for_url(contact,wait_until='domcontentloaded'); served=[x for x in documents if x.url==response_url]
        if served:
            assert len(served)==1; r=served[0]
            assert r.frame==pg.main_frame and r.request.method=='GET' and r.request.redirected_from is None and not r.from_service_worker
            row['destination']=dict(G.check_doc(target,r,'/contact/'),witness='Playwright response.body')
            assert [x.url for x in documents]==[response.url,response_url]
        else:
            assert gesture=='new-tab' and [x.url for x in documents]==[response.url]
            # Chromium may attach to a native Ctrl-click tab after the initial response.
            # Never reload or issue a substitute GET: inspect its first navigation entry and loaded resource.
            nav=pg.evaluate("performance.getEntriesByType('navigation').map(n=>[n.name,n.type,n.redirectCount,n.responseStatus,n.workerStart,n.decodedBodySize])")
            assert len(nav)==1 and nav[0][0].split('#')[0]==response_url and nav[0][1:5]==['navigate',0,200,0],nav
            cdp=ctx.new_cdp_session(pg); cdp.send('Page.enable'); frame=cdp.send('Page.getFrameTree')['frameTree']['frame']; assert not frame.get('unreachableUrl') and frame['url'].split('#')[0]==response_url
            res=cdp.send('Page.getResourceContent',{'frameId':frame['id'],'url':response_url}); content=base64.b64decode(res['content'],validate=True) if res['base64Encoded'] else res['content'].encode('utf8'); original=target.disk('/contact/').read_bytes();assert content==original and len(content)==nav[0][-1]
            row['destination']={'path':'/contact/','status':200,'sha256':G.sha(content),'bytes':len(content),'witness':'Chrome first navigation + loaded resource'}
        source_choice=pg.get_by_role('checkbox',name=re.compile('Include the .*link from linkedin as the source'))
        expect(source_choice).to_be_checked(); required=pg.locator('#project-brief input[name=consent]'); expect(required).not_to_be_checked(); assert required.evaluate('e=>e.required')
        source_choice.uncheck();expect(source_choice).not_to_be_checked();expect(required).not_to_be_checked()
        if gesture=='new-tab': assert p.url==response.url
        assert not errors,errors
        row.update(gesture=gesture,optionalAttributionEditable=True,requiredConsentInitiallyUnchecked=True,pageErrors=errors,ok=True)
    finally:ctx.close()

def main():
    ap=argparse.ArgumentParser(description=__doc__);G.base_args(ap);a=ap.parse_args(); G.tools(); t=G.Target(a);o=G.run_folder(t.role+'-campaign');r={'start':t.check_start,'cases':[],'scope':'Native handoff only; static GET, no submission'}
    try:
        with G.browser(t,t.base,r,o,a.lock_wait) as b:
            for case in CASES:
                row={'slug':case[0],'ok':False};r['cases'].append(row)
                try:witness(t,b,r,row,case)
                except Exception as ex:row['error']=repr(ex)[:800]
        r['end']=t.verify();r['guardPassed']=r['start']['listener']==r['end']['listener'] and r['start']['matchedBytesSHA256']==r['end']['matchedBytesSHA256'] and set(r.get('allowedMethods',{}))=={'GET'} and not r.get('privateAPIRequests') and len(r.get('socketAudit',[]))==len(r.get('locks',[]))==1 and r['locks'][0]['browserLock'].get('released') is not None
    except Exception as ex:r['fatal']=repr(ex)[:800]
    finally:G.save(o/'result.json',r)
    print(o/'result.json', [(c['slug'],c['ok'],c.get('error','')[:260]) for c in r['cases']],r.get('guardPassed'),r.get('fatal',''),flush=True)
    return 0 if len(r['cases'])==len(CASES) and all(x['ok'] for x in r['cases']) and r.get('guardPassed') else 2
if __name__=='__main__':raise SystemExit(main())
