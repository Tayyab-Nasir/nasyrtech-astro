"""Read-only home section geometry against identified packages. Uses existing guarded Chrome/lock.
Only normal-motion, actual intro exit and physical End/Home keys; no provider requests or app-state injection.
"""
from argparse import Namespace
from collections import Counter
import qa_guard as G

W=G.ROOT/'motion-integration'
PKG=W/'.astro-local/f48ee881-6cb1-4f43-affa-2f45883a6c74/package'
REV='5aabe04b8847ee32ad968f18c78eb1d0e5940217'
BUILD='d6e0cc299eb70cf7e0ff837c2388e09b3bed57aeeb50021d3af31267f09b7aa8'
READ="""()=>{const dims=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e),rnd=n=>Math.round(n*10)/10;return {tag:e.tagName,id:e.id,cls:typeof e.className==='string'?e.className:'',y:rnd(r.y+scrollY),h:rnd(r.height),w:rnd(r.width),margin:[c.marginTop,c.marginBottom],padding:[c.paddingTop,c.paddingBottom],display:c.display}}, top=[...document.querySelectorAll('main section,main>article,footer')].filter(e=>!e.parentElement.closest('section,footer')); const detail=e=>[...e.querySelectorAll('h1,h2,h3,form,fieldset,input,select,textarea,p,button,details,div[class*=grid]')].filter(n=>{let r=n.getBoundingClientRect();return r.height>0&&r.width>0}).slice(0,140).map(n=>({...dims(n),name:n.getAttribute('name')||n.getAttribute('aria-label')||'',label:n.matches('h1,h2,h3,p,button')?(n.getAttribute('aria-label')||n.innerText||'').trim().replace(/\\s+/g,' ').slice(0,90):''}));return {height:document.documentElement.scrollHeight,width:innerWidth,sections:top.map(n=>({...dims(n),anchor:n.id||n.querySelector('h2')?.getAttribute('aria-label')||n.querySelector('h2')?.textContent?.slice(0,50)||''})),endSections:top.slice(-4).map(n=>({id:n.id,cls:n.className,details:detail(n)}))}}"""
def main():
 output=G.run_folder('home-geometry');rep={'purpose':'diagnostic, not approval','cases':{},'start':{},'end':{},'guard':{}};print('OUTPUT:',output,flush=True)
 try:
  for name in ('reference','scratch'):
   a=Namespace(target=name,port=52985 if name=='scratch' else None,source=W if name=='scratch' else None,revision=REV if name=='scratch' else None,package=PKG if name=='scratch' else None,build_id=BUILD if name=='scratch' else None,lock_wait=45);t=G.Target(a);rep['start'][name]=t.check_start;r=rep['guard'][name]={}
   with G.browser(t,t.base,r,output,45) as b:
    for w,h,dpr in ((390,844,2),(1440,900,1)):
     ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=w==390,is_mobile=w==390,locale='en-US',timezone_id='UTC',reduced_motion='no-preference',service_workers='block');G.context_guard(ctx,t,t.base,r);p=ctx.new_page();p.set_default_timeout(6000);data=rep['cases'][f'{name}/{w}']={}
     try:
      data['document']=G.check_doc(t,p.goto(t.base+'/',wait_until='domcontentloaded'),'/');d=p.get_by_role('dialog',name='Welcome to NasyrTech');d.wait_for(state='visible');d.get_by_role('button',name='Enter the studio').press('Enter');d.wait_for(state='detached');p.evaluate('document.fonts.ready');p.wait_for_function("document.querySelector('.nt-launcher') && document.querySelector('[data-motion]')?.dataset.motion==='on'");data['first']=p.evaluate(READ);p.keyboard.press('End');p.wait_for_function('Math.abs(document.documentElement.scrollHeight-innerHeight-scrollY)<30',timeout=6000);p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');data['end']=p.evaluate(READ);print(name,w, [(s['id'] or s['cls'],s['h']) for s in data['first']['sections']],flush=True)
     finally:ctx.close()
   rep['end'][name]=t.verify();G.need(t.check_start['matchedBytesSHA256']==rep['end'][name]['matchedBytesSHA256'] and len(r['socketAudit'])==len(r['locks']) and set(r['allowedMethods'])=={'GET'} and not r.get('privateAPIRequests'),'identity or isolation failed')
  rep['ok']=True
 except Exception as e:rep['error']=str(e)[:700];rep['ok']=False
 G.save(output/'result.json',rep);print('RESULT:',output/'result.json',rep['ok'],flush=True);return 0 if rep['ok'] else 2
if __name__=='__main__':raise SystemExit(main())
