"""One real first category selection, then follow the visible quote. No form submission."""
import argparse, json, sys
from pathlib import Path
from urllib.parse import urlsplit
from bs4 import BeautifulSoup
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'side-by-side'))
import replay, repair_pin as pin
G=replay.G
WANT='/contact/?service=websites-ecommerce&offering=website-design&package=Complete#project-brief'
SNAP="""() => {let e=document.querySelector('[data-pricing-entry]'),b=document.querySelector('#pricing-category-1'),a=document.querySelector('.pricing-plan.is-featured a');return {path:location.pathname+location.search+location.hash,selected:b.getAttribute('aria-selected'),panel:document.querySelector('#pricing-plan-panel').getAttribute('aria-labelledby'),price:document.querySelector('.pricing-plan.is-featured .pricing-quote strong').textContent,href:a.getAttribute('href'),inert:!!a.closest('[inert]'),shown:a.checkVisibility({checkVisibilityCSS:true}),islandSSR:e?.querySelector('astro-island')?.hasAttribute('ssr')??null}}"""

def sample(t,out,hold):
    row={'guard':{},'documents':[],'holdPricingIsland':hold}; held=[]; report=row['guard']
    with G.browser(t,t.base,report,out,45) as b:
        ctx=b.new_context(viewport={'width':1440,'height':900},reduced_motion='no-preference',locale='en-US',timezone_id='UTC',service_workers='block');G.context_guard(ctx,t,t.base,report);p=ctx.new_page();p.set_default_timeout(6000);p.on('pageerror',lambda e:row.setdefault('pageErrors',[]).append(str(e)[:350]))
        try:
            if hold:
                dom=BeautifulSoup(t.disk('/pricing/').read_bytes(),'html.parser');nodes=dom.select('[data-pricing-entry] astro-island[component-url]');G.need(len(nodes)==1,'expected one pricing island');leaf=nodes[0]['component-url'];G.need(leaf.startswith('/assets/PricingIsland.') and leaf.endswith('.js') and t.permit(t.base,t.base+leaf,'GET'),'unexpected pricing module');row['leaf']=leaf
                def delay(r):
                    G.need(r.request.method=='GET' and r.request.url==t.base+leaf,'incorrect held resource');held.append(r)
                ctx.route(t.base+leaf,delay)
                with p.expect_request(lambda r:r.url==t.base+leaf): response=p.goto(t.base+'/pricing/',wait_until='domcontentloaded')
            else: response=p.goto(t.base+'/pricing/',wait_until='domcontentloaded')
            row['documents'].append(G.check_doc(t,response,'/pricing/'));tab=p.locator('#pricing-category-1');tab.wait_for(state='visible');
            if not hold:p.wait_for_function("Object.keys(document.querySelector('#pricing-category-1')||{}).some(k=>k.startsWith('__reactProps'))")
            row['before']=p.evaluate(SNAP)
            if hold:G.need(len(held)==1 and row['before']['islandSSR'] is True,'pricing component not demonstrably held')
            tab.press('Enter');row['afterFirstEnter']=p.evaluate(SNAP)
            if row['afterFirstEnter']['inert'] or not row['afterFirstEnter']['shown']:
                p.wait_for_function("w=>{let a=document.querySelector('.pricing-plan.is-featured a');return a?.getAttribute('href')===w&&!a.closest('[inert]')&&a.checkVisibility({checkVisibilityCSS:true})}",arg=WANT,timeout=5500)
            row['beforeNativeClick']=p.evaluate(SNAP)
            anchor=p.locator('.pricing-plan.is-featured a');
            with p.expect_response(lambda r:r.request.is_navigation_request() and urlsplit(r.url).path=='/contact/',timeout=9500) as dest:anchor.click()
            p.wait_for_url(lambda u:urlsplit(u).path=='/contact/',wait_until='domcontentloaded');row['documents'].append(G.check_doc(t,dest.value,'/contact/'));row['actualTarget']=p.url.removeprefix(t.base)
            row['ok']=row['actualTarget']==WANT and row['beforeNativeClick']['selected']=='true' and row['beforeNativeClick']['href']==WANT and row['beforeNativeClick']['price']=='$2,499'
        except Exception as ex:row['error']=str(ex)[:600];row['ok']=False
        finally:
            # The action and its destination are already recorded. Settle only our held
            # module; never remove the GET-only guard or interrupt the gesture itself.
            for route in held:
                try: route.abort('aborted')
                except Exception as ex: row['heldRouteTeardown']=str(ex)[:180]
            if row.get('actualTarget'): p.wait_for_load_state('load',timeout=7500)
            ctx.close()
    G.need(set(report.get('allowedMethods',{}))=={'GET'} and not report.get('privateAPIRequests') and len(report.get('socketAudit',[]))==len(report.get('locks',[]))==1,'isolation incomplete')
    return row

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--qualification',choices=tuple(pin.PROFILES),required=True);a=ap.parse_args();s=pin.PROFILES[a.qualification];args=argparse.Namespace(target='scratch',qualification=s.name,source=pin.SOURCE,revision=s.rev,port=s.port,package=s.pkg,build_id=s.build,lock_wait=45);proof=pin.check(args);t=G.Target(args);pin.check_mount(proof,t.check_start);o=G.Target(argparse.Namespace(target='reference',source=None,port=None,package=None,revision=None,build_id=None,lock_wait=45));out=G.run_folder('first-native-quote');rows={};print('OUTPUT:',out,flush=True)
    for key,target,held in [('original',o,False),('candidate',t,True)]:
        rows[key]=sample(target,out,held);end=target.verify();G.need(end['listener']==target.check_start['listener'] and end['matchedBytesSHA256']==target.check_start['matchedBytesSHA256'],'changed visitor mount');print(key,rows[key].get('actualTarget'),rows[key].get('ok'),rows[key].get('error',''),flush=True)
    pin.check_mount(proof,end);G.save(out/'result.json',{'qualification':proof,'test':'First Websites Enter, native Complete click; candidate pricing module held; no POST','cases':rows});return 0 if all(v['ok'] for v in rows.values()) else 2
if __name__=='__main__':raise SystemExit(main())
