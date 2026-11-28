"""Parent-only: seven real first-choice quotes, fresh contexts; no POST or alternate endpoint."""
import argparse, json, sys, time, uuid
from pathlib import Path
from urllib.parse import parse_qsl, urlsplit
from bs4 import BeautifulSoup
from qualify import qualify, P, G, HERE

FAMILIES=(('branding-design','brand-strategy'),('websites-ecommerce','website-design'),('apps-products','product-discovery'),('marketing-growth','seo'),('animation-video','2d-animation'),('games-experiences','game-concepts'),('ai-automation','custom-ai-solutions'))
SNAP="""i=>{const b=document.querySelector('#pricing-category-'+i),a=document.querySelector('.pricing-plan.is-featured a'),s=document.querySelector('[data-pricing-entry] astro-island');return {selected:b?.getAttribute('aria-selected'),href:a?.getAttribute('href'),price:document.querySelector('.pricing-plan.is-featured .pricing-quote strong')?.textContent.trim(),inert:!!a?.closest('[inert]'),visible:!!a?.checkVisibility({checkVisibilityCSS:true}),held:s?.hasAttribute('ssr')??null}}"""
READY="""([i,f,o])=>{const b=document.querySelector('#pricing-category-'+i),a=document.querySelector('.pricing-plan.is-featured a');if(!a||b?.getAttribute('aria-selected')!=='true'||a.closest('[inert]')||!a.checkVisibility({checkVisibilityCSS:true}))return false;const u=new URL(a.href);return u.pathname==='/contact/'&&u.searchParams.get('service')===f&&u.searchParams.get('offering')===o&&u.hash==='#project-brief'}"""

def fields(fam,off,row):
    u=urlsplit(row.get('href') or ''); q=parse_qsl(u.query,keep_blank_values=True)
    if u.scheme or u.netloc or u.path!='/contact/' or u.fragment!='project-brief' or len(q)!=3: return False
    d=dict(q);return set(d)=={'service','offering','package'} and d['service']==fam and d['offering']==off and bool(d['package']) and bool(row.get('price','').strip()) and row.get('selected')=='true'

def controls():
    v=HERE.parents[1]/'visitor-qa/runs'; load=lambda n:json.loads((v/n/'result.json').read_bytes())
    old=load('first-native-quote-88abdf57')['cases']['candidate']['beforeNativeClick'];new=load('first-native-quote-76484ae3')['cases']['candidate']['beforeNativeClick'];f,o=FAMILIES[1]
    assert not fields(f,o,old) and fields(f,o,new) and not fields(f,o,new|{'href':new['href'].replace('Complete','Complete&service=websites-ecommerce')})
    assert len(FAMILIES)==len(set(FAMILIES))==7

def visit(browser,t,hold,i,guard,leaf):
    f,o=FAMILIES[i];r={'index':i,'family':f,'offering':o,'documents':[]};held=[];ctx=browser.new_context(viewport={'width':1440,'height':900},locale='en-US',timezone_id='UTC',reduced_motion='no-preference',service_workers='block');G.context_guard(ctx,t,t.base,guard);p=ctx.new_page();p.set_default_timeout(6000);p.on('pageerror',lambda ex:r.setdefault('pageErrors',[]).append(str(ex)[:220]));
    try:
        if hold:
            def pause(route):
                G.need(route.request.url==t.base+leaf and route.request.method=='GET','unexpected held request');held.append(route)
            ctx.route(t.base+leaf,pause)
            with p.expect_request(lambda req:req.url==t.base+leaf): doc=p.goto(t.base+'/pricing/',wait_until='domcontentloaded')
        else:doc=p.goto(t.base+'/pricing/',wait_until='domcontentloaded')
        r['documents'].append(G.check_doc(t,doc,'/pricing/'));tab=p.locator('#pricing-category-'+str(i));tab.wait_for(state='visible');
        if hold:G.need(len(held)==1 and p.evaluate(SNAP,i)['held'] is True,'candidate not held before first action')
        else:p.wait_for_function('i=>Object.keys(document.querySelector("#pricing-category-"+i)||{}).some(k=>k.startsWith("__reactProps"))',arg=i)
        tab.press('Enter');r['immediately']=p.evaluate(SNAP,i);soon=r['immediately']
        if hold:G.need(soon['inert'] or not soon['visible'] or fields(f,o,soon),'incorrect previous quote was still actionable')
        p.wait_for_function(READY,arg=[i,f,o],timeout=6500);r['beforeClick']=p.evaluate(SNAP,i);s=r['beforeClick'];G.need(fields(f,o,s) and not s['inert'] and s['visible'],'wrong featured quote selection');
        if hold:G.need(len(held)==1 and s['held'] is True,'selection did not work before hydration')
        with p.expect_response(lambda x:x.request.is_navigation_request() and x.request.frame==p.main_frame and urlsplit(x.url).path=='/contact/',timeout=9500) as dest:p.locator('.pricing-plan.is-featured a').click()
        p.wait_for_url(lambda u:urlsplit(u).path=='/contact/',wait_until='domcontentloaded');r['documents'].append(G.check_doc(t,dest.value,'/contact/'));r['target']=p.url.removeprefix(t.base);r['pass']=r['target']==s['href'] and not r.get('pageErrors');
    except Exception as ex:r.update({'pass':False,'error':str(ex)[:500]})
    finally:
        for route in held:
            try:route.abort('aborted')
            except Exception as ex:r['heldRouteTeardown']=str(ex)[:180]
        if r.get('target'):
            try:p.wait_for_load_state('load',timeout=7500)
            except Exception as ex:r.update({'pass':False,'loadError':str(ex)[:240]})
        ctx.close()
    return r

def main():
    ap=argparse.ArgumentParser();m=ap.add_mutually_exclusive_group(required=True);m.add_argument('--controls',action='store_true');m.add_argument('--collect',action='store_true');a=ap.parse_args();controls();print('Controls: real wrong-family receipt rejected, corrected receipt accepted, duplicate field rejected.',flush=True)
    if a.controls:return 0
    pin=qualify();s=P.CORRECTED;G.tools();ns=argparse.Namespace(target='scratch',source=P.SOURCE,port=s.port,revision=s.rev,package=s.pkg,build_id=s.build,lock_wait=75); ts=G.Target(ns);P.check_mount(s.proof(),ts.check_start);to=G.Target(argparse.Namespace(target='reference',source=None,port=None,revision=None,package=None,build_id=None,lock_wait=75));out=HERE/'cold-family-runs'/str(uuid.uuid4());out.mkdir(parents=True,exist_ok=False);print('OUTPUT:',out,flush=True);rep={'qualification':s.proof(),'rows':{},'guards':{},'scope':'Native first featured links; same tab; no form submitted. No performance or consent test.'};deadline=time.monotonic()+210
    dom=BeautifulSoup(ts.disk('/pricing/').read_bytes(),'html.parser');nodes=dom.select('[data-pricing-entry] astro-island[component-url]');G.need(len(nodes)==1,'expected a single pricing island');leaf=nodes[0]['component-url'];G.need(leaf.startswith('/assets/PricingIsland.') and leaf.endswith('.js') and ts.permit(ts.base,ts.base+leaf,'GET'),'unrecognized pricing attachment');
    try:
        for role,t in [('reference',to),('scratch',ts)]:
            rep['rows'][role]=[];guard=rep['guards'][role]={};folder=out/role;folder.mkdir();
            with G.browser(t,t.base,guard,folder,75) as b:
                for i in range(len(FAMILIES)):
                    G.need(time.monotonic()<deadline,'matrix time allowance');row=visit(b,t,role=='scratch',i,guard,leaf);rep['rows'][role].append(row);print(role,row['family'],row['pass'],row.get('target',row.get('error','')),flush=True)
            check=t.verify();G.need(t.check_start['listener']==check['listener'] and t.check_start['matchedBytesSHA256']==check['matchedBytesSHA256'],'mount changed');G.need(set(guard.get('allowedMethods',{}))=={'GET'} and not guard.get('privateAPIRequests') and len(guard.get('socketAudit',[]))==len(guard.get('locks',[]))==1 and all(q['browserLock']['acquired'] and q['browserLock']['released'] for q in guard['locks']),'incomplete isolation')
        P.check_mount(s.proof(),check);rep['comparisons']=[{'family':u['family'],'pass':bool(u['pass'] and v['pass'] and u['family']==v['family'] and u['target']==v['target'] and u['beforeClick']['price']==v['beforeClick']['price'])} for u,v in zip(rep['rows']['reference'],rep['rows']['scratch'],strict=True)];rep['pass']=len(rep['comparisons'])==7 and all(c['pass'] for c in rep['comparisons']);
    except Exception as ex:rep.update({'pass':False,'fatal':str(ex)[:500]})
    with (out/'result.json').open('x',encoding='utf8') as fp:json.dump(rep,fp,indent=2);fp.write('\n')
    print('Result',rep['pass'],out/'result.json',flush=True);return 0 if rep['pass'] else 2
if __name__=='__main__':raise SystemExit(main())
