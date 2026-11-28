"""Parent only. Observe the existing guarded photo run, do not retry or force UI."""
import sys
from contextlib import contextmanager
from pathlib import Path
from unittest.mock import patch
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'photo'))
import photo_operator as P
from playwright.sync_api import Locator,Page

# Exact-match only; the function invoked is the expression supplied by the real action.
WORK="e=>scrollTo({top:Math.max(0,scrollY+e.getBoundingClientRect().top-72),behavior:'instant'})"
SELECT="e=>scrollTo({top:scrollY+e.getBoundingClientRect().top+(e.offsetHeight-innerHeight)*1.38/7,behavior:'instant'})"
COND=P.R.predicate(P.R.STEPS['home'][-1][3]); original=P.capture
READ="""const q=s=>document.querySelector(s),box=n=>{if(!n)return null;const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]},seq=q('.service-scroll-sequence'),shell=q('[data-motion]'),work=q('#work.case-studies'),rail=q('.service-rail[aria-expanded=true]'),copy=q('#service-copy-websites-ecommerce'),host=n=>n?.closest('[data-astro-surface]')?.dataset.astroSurface??null;
const view=()=>({at:performance.now(),scrollY,viewport:[innerWidth,innerHeight,devicePixelRatio],pageHeight:document.scrollingElement?.scrollHeight,hash:location.hash,intro:!!q('.brand-intro'),introMount:window.__pairedQA?.mount,introExit:window.__pairedQA?.exit,inert:shell?.inert,motion:shell?.dataset.motion,bodyOverflowY:getComputedStyle(document.body).overflowY,rootOverflowY:getComputedStyle(document.documentElement).overflowY,focus:document.activeElement?.localName+':'+(document.activeElement?.id||document.activeElement?.className||''),openDialog:!!q('dialog[open]'),fonts:document.fonts.status,work:box(work),workHost:host(work),sequence:box(seq),sequenceHeight:seq?.offsetHeight,sequenceClass:seq?.className,sequenceHost:host(seq),recovery:!!q('.preload-recovery'),sticky:box(q('.service-scroll-sticky')),active:seq?.dataset.activeService,visibleCopy:q('.service-gallery-detail:not([hidden])')?.id,requestedHidden:copy?.hidden??null,firstExpandedControls:rail?.getAttribute('aria-controls')??null,rail:box(rail),copy:box(copy)});"""
# Two reads in the existing evaluate call; actual scroll stays inside that task exactly once.
def bracket(expr):
    return 'e=>{'+READ+'const before=view(),argument={connected:e.isConnected,rect:box(e),offsetHeight:e.offsetHeight,sameCurrent:e===work||e===seq};('+expr+')(e);return {before,argument,after:view()};}'
FAIL_JS='()=>{'+READ+'return {entry:view(),photo:('+P.JS+')()};}'

@contextmanager
def record_failure(item,phase,observe):
    try:yield
    except (P.RTimeout,P.Cue):
        item['failurePhase']=phase()
        try:item['failureObservation']=observe()
        except Exception as ex:item['observationError']=type(ex).__name__
        raise

def capture(v,folder,item):
    phase='navigation-or-intro-visible'; action=P.R.action; evaluate=Locator.evaluate; wait=Page.wait_for_function
    def marked_action(page,name,w):
        nonlocal phase
        phase={'settled-hero':'intro-dismissal','service-selected':'sequence-scroll-into-view'}[name]
        result=action(page,name,w); phase='work-entry' if name=='settled-hero' else 'selection-predicate'; return result
    def measured(loc,expr,*args,**kwargs):
        nonlocal phase
        if expr not in (WORK,SELECT):return evaluate(loc,expr,*args,**kwargs)
        phase='work-scroll' if expr==WORK else 'service-scroll'
        item.setdefault('entryGestures',{})[phase]=evaluate(loc,bracket(expr),*args,**kwargs)
        return None  # registered native scrollTo returns undefined
    def waited(page,expr,*args,**kwargs):
        nonlocal phase
        if expr!=COND:return wait(page,expr,*args,**kwargs)
        phase='selection-predicate'; result=wait(page,expr,*args,**kwargs); phase='settle-or-paint'; return result
    with record_failure(item,lambda:phase,lambda:v.page.evaluate(FAIL_JS)),patch.object(P.R,'action',marked_action),patch.object(Locator,'evaluate',measured),patch.object(Page,'wait_for_function',waited):
        return original(v,folder,item)

def main():
    # P.JS is already loaded from photo; redirect only its guarded per-run output root.
    with patch.object(P,'capture',capture),patch.object(P,'HERE',HERE):return P.main()
if __name__=='__main__':
    try:raise SystemExit(main())
    except Exception as ex:print('REFUSED:',ex,file=sys.stderr);raise SystemExit(3)
