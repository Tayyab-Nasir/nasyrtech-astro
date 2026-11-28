"""Read-only home section geometry against identified packages. Uses existing guarded Chrome/lock.
Only normal-motion, actual intro exit and physical End/Home keys; no provider requests or app-state injection.
"""
from argparse import Namespace
from collections import Counter
import sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'visitor-qa'))
import qa_guard as G
PROBE=(HERE.parent/'repairs-after-visual/home/parent-probe.js').read_text(encoding='utf-8')

W=G.ROOT/'motion-integration'
PKG=W/'.astro-local/799f330c-8764-44cc-bcf3-32e3fe89ae25/package'
REV='6725852be1d5f5a761d16ecd5f57b5129a60dfad'
BUILD='9db46498b1cf20c1b8fb6ff7db4ccc45c1f44a932dd0aa8eb61f39f6781c7b5f'
READ="""()=>{const dims=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e),rnd=n=>Math.round(n*10)/10;return {tag:e.tagName,id:e.id,cls:typeof e.className==='string'?e.className:'',y:rnd(r.y+scrollY),h:rnd(r.height),w:rnd(r.width),margin:[c.marginTop,c.marginBottom],padding:[c.paddingTop,c.paddingBottom],display:c.display}}, top=[...document.querySelectorAll('main section,main>article,footer')].filter(e=>!e.parentElement.closest('section,footer')); const detail=e=>[...e.querySelectorAll('h1,h2,h3,form,fieldset,input,select,textarea,p,button,details,div[class*=grid]')].filter(n=>{let r=n.getBoundingClientRect();return r.height>0&&r.width>0}).slice(0,140).map(n=>({...dims(n),name:n.getAttribute('name')||n.getAttribute('aria-label')||'',label:n.matches('h1,h2,h3,p,button')?(n.getAttribute('aria-label')||n.innerText||'').trim().replace(/\\s+/g,' ').slice(0,90):''}));return {height:document.documentElement.scrollHeight,width:innerWidth,sections:top.map(n=>({...dims(n),anchor:n.id||n.querySelector('h2')?.getAttribute('aria-label')||n.querySelector('h2')?.textContent?.slice(0,50)||''})),endSections:top.slice(-4).map(n=>({id:n.id,cls:n.className,details:detail(n)}))}}"""
def main():
 output=G.run_folder('home-geometry');rep={'purpose':'diagnostic, not approval','cases':{},'start':{},'end':{},'guard':{}};print('OUTPUT:',output,flush=True)
 try:
  for name in ('reference','scratch'):
   a=Namespace(target=name,port=52986 if name=='scratch' else None,source=W if name=='scratch' else None,revision=REV if name=='scratch' else None,package=PKG if name=='scratch' else None,build_id=BUILD if name=='scratch' else None,lock_wait=45);t=G.Target(a);rep['start'][name]=t.check_start;r=rep['guard'][name]={}
   with G.browser(t,t.base,r,output,45) as b:
    for w,h,dpr in ((390,844,2),(768,1024,2),(1440,900,1)):
     ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=w!=1440,is_mobile=w!=1440,locale='en-US',timezone_id='UTC',reduced_motion='no-preference',service_workers='block');G.context_guard(ctx,t,t.base,r);p=ctx.new_page();p.set_default_timeout(6000);data=rep['cases'][f'{name}/{w}']={}
     try:
      data['document']=G.check_doc(t,p.goto(t.base+'/',wait_until='domcontentloaded'),'/');d=p.get_by_role('dialog',name='Welcome to NasyrTech');d.wait_for(state='visible');d.get_by_role('button',name='Enter the studio').press('Enter');d.wait_for(state='detached');p.evaluate('document.fonts.ready');p.wait_for_function("document.querySelector('.nt-launcher') && document.querySelector('[data-motion]')?.dataset.motion==='on'");data['firstProbe']=p.evaluate(PROBE);data['first']=p.evaluate(READ);p.keyboard.press('End');p.wait_for_function('Math.abs(document.documentElement.scrollHeight-innerHeight-scrollY)<30',timeout=6000);p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');data['endProbe']=p.evaluate(PROBE);data['end']=p.evaluate(READ);print(name,w, [(s['id'] or s['cls'],s['h']) for s in data['first']['sections']],flush=True)
     finally:ctx.close()
   rep['end'][name]=t.verify();G.need(t.check_start['matchedBytesSHA256']==rep['end'][name]['matchedBytesSHA256'] and len(r['socketAudit'])==len(r['locks']) and set(r['allowedMethods'])=={'GET'} and not r.get('privateAPIRequests'),'identity or isolation failed')
  rep['ok']=True
 except Exception as e:rep['error']=str(e)[:700];rep['ok']=False
 G.save(output/'result.json',rep);print('RESULT:',output/'result.json',rep['ok'],flush=True);return 0 if rep['ok'] else 2
if __name__=='__main__':raise SystemExit(main())