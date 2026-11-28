import hashlib, io, re
from PIL import Image,ImageStat
from playwright.sync_api import expect
from qa_guard import check_doc,need
from r2_cases import SNAP,SCROLL,CATS

def point(e):return e.evaluate('e=>({x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})')
def center(e):e.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
def matrix(e):return e.evaluate("e=>{let v=getComputedStyle(e).transform,m=new DOMMatrix(v==='none'?undefined:v);return [m.a,m.b,m.c,m.d,m.e,m.f].map(x=>+x.toFixed(3))}")
def unique(a):return list(dict.fromkeys(a))
def shell_status(p):return p.evaluate("()=>({motion:document.querySelector('[data-motion]')?.dataset.motion,inert:!!document.querySelector('[data-motion][inert]'),focus:document.activeElement?.className,dialog:!!document.querySelector('.brand-intro'),launcher:!!document.querySelector('.nt-launcher')})")
HERO="""(()=>{let start=performance.now();window.__qaHero=[];let last=-100;function frame(t){if(t-last>=40){let m=s=>{let el=document.querySelector(s);let v=el?getComputedStyle(el).transform:'none';return new DOMMatrix(v==='none'?undefined:v)},q=s=>document.querySelector(s);let l=m('.hero-line'),c=m('.hero-caption p'),u=m('.hero-underline'),g=m('.hero-line .roll-glyph'),v=q('.hero-film video');window.__qaHero.push({ms:Math.round(t-start),inert:!!q('[data-motion][inert]'),lineY:+l.f.toFixed(2),rot:+l.b.toFixed(4),captionY:+c.f.toFixed(2),underline:+u.a.toFixed(4),glyphY:+g.f.toFixed(2),text:q('[data-typed-word]')?.textContent,video:+(v?.currentTime||0).toFixed(2),gsapLine:window.gsap?.getTweensOf?.(q('.hero-line'),true)?.length||0});last=t}if(t-start<5800)requestAnimationFrame(frame)}requestAnimationFrame(frame)})()"""
def hero(v):
 p=v.go('/');d=p.get_by_role('dialog',name='Welcome to NasyrTech');
 try:d.wait_for(state='visible',timeout=1500)
 except Exception:pass
 before=shell_status(p);v.check('first-visit-dialog-inert-focused',before['dialog'] and before['inert'] and 'intro-skip' in (before['focus'] or ''),before);v.shot('home-entry');p.evaluate(HERO)
 if d.count():d.get_by_role('button',name='Enter the studio').press('Enter');d.wait_for(state='detached',timeout=2600)
 p.wait_for_timeout(4000);after=shell_status(p);v.check('entry-releases-page',before['inert'] and not after['inert'] and after['motion']=='on',after);rows=p.evaluate('window.__qaHero');v.item['frames']=rows;live=[x for x in rows if not x['inert']];
 for k,delta in [('lineY',4),('rot',.003),('captionY',3),('underline',.4)]:
  vals=[x[k] for x in live];v.check('hero-'+k,len(vals)>2 and max(vals)-min(vals)>delta,{'min':min(vals,default=None),'max':max(vals,default=None),'end':vals[-1] if vals else None})
 words=unique(x['text'] for x in live);v.check('typewriter-new-complete-word',len(words)>4 and 'matter' in words and any(x in words for x in ('inspire','connect','perform')),words);v.check('ambient-video-clock-advances',max([x['video'] for x in live] or [0])>.15,{'src':p.locator('.hero-film video').get_attribute('src'),'last':live[-1]['video'] if live else None});v.shot('home-settled')

def hover(v):
 p=v.go('/');v.entry(p);p.evaluate('document.fonts.ready.then(()=>true)');p.mouse.move(3,3);cta=p.locator('.cinematic-cta');a=matrix(cta);r=point(cta);p.mouse.move(r['x']+.83*r['w'],r['y']+.35*r['h']);p.wait_for_timeout(400);b=matrix(cta);v.check('physics-cta-pointer-position',abs(b[4]-a[4])>2,[a,b]);nav=p.locator('.site-header nav .roll-link').first;glyph=nav.locator('.roll-glyph').first;before=matrix(glyph);nav.hover();p.wait_for_timeout(600);after=matrix(glyph);v.check('rolling-nav-glyph-translates',abs(before[5]-after[5])>3,[before,after]);card=p.locator('.study-card').first;center(card);p.mouse.move(5,5);p.wait_for_timeout(400);r=point(card);m=card.locator('.case-magnet').first;before=matrix(m);p.mouse.move(r['x']+.82*r['w'],r['y']+.31*r['h']);p.wait_for_timeout(450);after=matrix(m);pix=card.locator('.pixel-reveal i').first;v.check('study-hover-magnetic-pixels',card.evaluate("e=>e.classList.contains('is-active')") and abs(after[4]-before[4])>2 and card.locator('.pixel-reveal i').count()==96,{'magnet':[before,after],'pixel':matrix(pix),'cursor':p.locator('.interactive-cursor').inner_text(),'href':card.get_attribute('href')});v.shot('home-hover');p.mouse.move(1,1);card.focus();v.check('card-keyboard-focus-reveals',card.evaluate("e=>e===document.activeElement&&e.classList.contains('is-active')"),card.get_attribute('class'))

def triggers(v):
 p=v.go('/about/');p.wait_for_timeout(450);p.evaluate('document.fonts.ready.then(()=>true)');word=p.locator('.manifesto');trace=[]
 for vp in (1.15,.62,.12,1.15):
  word.evaluate("(e,f)=>window.scrollTo({top:scrollY+e.getBoundingClientRect().top-innerHeight*f,behavior:'instant'})",vp);p.wait_for_timeout(750);trace.append(p.evaluate("""()=>({y:scrollY,top:document.querySelector('.manifesto').getBoundingClientRect().top,colors:[...document.querySelectorAll('.manifesto-word')].map(e=>getComputedStyle(e).color),progress:getComputedStyle(document.querySelector('.reading-progress')).transform,triggerCount:window.ScrollTrigger?.getAll?.().length??null})"""))
 v.check('manifesto-scroll-scrub-and-reverse',trace[0]['colors']!=trace[2]['colors'] and trace[0]['colors']==trace[3]['colors'] and trace[2]['y']>trace[0]['y']+300,trace);v.check('reading-progress-tracks-scroll',trace[0]['progress']!=trace[2]['progress'],[x['progress'] for x in trace]);p=v.go('/about/');p.wait_for_timeout(450);p.evaluate("""()=>{let p=document.querySelector('.about-bottom p'),start=performance.now();window.__qaReveal=[];function read(t){let z=getComputedStyle(p).transform;window.__qaReveal.push(+new DOMMatrix(z==='none'?undefined:z).f.toFixed(2));if(t-start<1450)requestAnimationFrame(read)}requestAnimationFrame(read);p.scrollIntoView({block:'center',behavior:'instant'})}""");p.wait_for_timeout(1480);seq=p.evaluate('window.__qaReveal');v.check('intersection-reveal-translates-and-settles',max(seq,default=0)>2 and abs(seq[-1])<1,{'range':[min(seq),max(seq)],'last':seq[-1]})

def letters(v):
 p=v.go('/about/');p.wait_for_timeout(450);e=p.locator('.process-heading .animated-words').first;g=e.locator('.roll-glyph').first;off=matrix(g);v.item['wasOffscreen']=e.evaluate('e=>e.getBoundingClientRect().top>innerHeight');center(e);p.wait_for_timeout(1000);on=matrix(g);v.check('scroll-activates-letter-roll',v.item['wasOffscreen'] and e.get_attribute('data-rolled')=='true' and abs(on[5]-off[5])>4,{'before':off,'after':on,'rolled':e.get_attribute('data-rolled')})

def sticky(v):
 p=v.go('/');v.entry(p);p.evaluate('document.fonts.ready.then(()=>true)');s=p.locator('.service-scroll-sequence');rows=[];v.item['panels']=rows;v.check('sticky-enabled',s.evaluate("e=>e.classList.contains('is-scroll-sequence')"),{'class':s.get_attribute('class'),'motion':shell_status(p)['motion']});
 for i,cat in enumerate(CATS):
  samples=[]
  for k,f in enumerate((.28,.63)):
   y=s.evaluate(SCROLL,[i,f]);p.wait_for_timeout(520 if k==0 else 140);z=s.evaluate(SNAP);z['targetY']=round(y,2);z['widths']=s.locator('.service-panel').evaluate_all('a=>a.map(e=>Math.round(e.getBoundingClientRect().width))');a=z['actions'];ok=(abs(z['y']-y)<3 and z['position']=='sticky' and abs(z['stickyTop']-16)<1.5 and z['active']==cat and z['oneCopy']==z['oneBody']==1 and z['expanded']==['true' if j==i else 'false' for j in range(7)] and z['live'].startswith(f'{i+1:02} / 07') and len(a)==3 and a[0]['href']=='/services/'+cat+'/' and 'category='+cat in a[1]['href'] and 'service='+cat in a[2]['href'] and all(q['hit'] and q['h']>0 and q['w']>0 and q['x']>=-1 and q['right']<=1281 and q['y']>=-1 and q['bottom']<=801 for q in a) and z['widths'][i]>max(w for j,w in enumerate(z['widths']) if j!=i)+20);z['allAssertions']=ok;samples.append(z)
  rows.append({'category':cat,'samples':samples});v.check('sticky-'+cat,all(z['allAssertions'] for z in samples) and samples[1]['y']>samples[0]['y']+30,{'physicalY':[z['y'] for z in samples],'selected':[z['active'] for z in samples],'widths':samples[-1]['widths'],'hits':[q['hit'] for q in samples[-1]['actions']]});
  if i in (0,6):v.shot('home-sticky-'+str(i+1))
 rail=s.locator('.service-rail').nth(2);rail.evaluate('e=>e.focus({preventScroll:true})');p.keyboard.press('Enter');p.wait_for_timeout(1050);z=s.evaluate(SNAP);y=s.evaluate('(e)=>e.getBoundingClientRect().top+scrollY+(e.offsetHeight-innerHeight)*(2+.15)/7');v.check('rail-keyboard-jump',z['active']==CATS[2] and abs(y-z['y'])<5 and rail.evaluate('e=>e===document.activeElement'),{'y':z['y'],'target':y,'active':z['active']});link=s.locator('#service-copy-'+CATS[2]+' .service-page-actions a').first
 if z['active']==CATS[2] and all(a['hit'] for a in z['actions']):
  with p.expect_navigation(wait_until='domcontentloaded') as e:link.click()
  d=check_doc(v.t,e.value,'/services/'+CATS[2]+'/');v.item['documents'].append(d);v.check('physical-cta-click-opens-correct-service',True,d)
 else:v.check('physical-cta-click-opens-correct-service',False,'Not clicked: wrong active panel or obscured target')

def gfx_pixels(c):
 im=Image.open(io.BytesIO(c.screenshot(type='png',timeout=6500))).convert('RGB');sm=im.resize((110,70));return {'hash':hashlib.sha256(sm.tobytes()).hexdigest(),'colorRange':max(ImageStat.Stat(sm).stddev),'size':list(im.size)}
def gl_support(p):return p.evaluate("()=>{let c=document.createElement('canvas'),gl=c.getContext('webgl2');let s=gl?window.__qaCanvas(c):null;gl?.getExtension('WEBGL_lose_context')?.loseContext();return s}")
def brand(v):
 p=v.go('/about/');ctl=p.locator('.brand-signature .brand-object-control');center(ctl);p.wait_for_timeout(200);cap=gl_support(p);v.item['webgl2Capability']=cap
 if cap:
  expect(ctl).to_have_attribute('data-ready','true',timeout=11000);c=ctl.locator('canvas');p.wait_for_timeout(1600);a=gfx_pixels(c);state1=c.evaluate('c=>window.__qaCanvas(c)');ctl.focus();ctl.press('ArrowRight');ctl.press('ArrowRight');p.wait_for_timeout(650);b=gfx_pixels(c);ctl.press('Home');p.wait_for_timeout(600);cstate=c.evaluate('c=>window.__qaCanvas(c)');v.check('three-logo-render-and-control',a['hash']!=b['hash'] and a['colorRange']>3 and cstate['draws']>state1['draws'] and cstate['kind']=='webgl2',{'pixels':[a,b],'contexts':[state1,cstate]});v.shot('about-brand')
 else:
  p.wait_for_timeout(1300);fallback=ctl.locator('.brand-object-fallback');z=fallback.evaluate("e=>({opacity:+getComputedStyle(e).opacity,visible:e.checkVisibility({checkOpacity:true}),svg:!!e.querySelector('svg,img')})");v.special('three-logo-render-and-control','unavailable',{'reason':'No WebGL2 context on this actual browser/device. A fallback is not a rendered Three scene.'});v.check('brand-fallback-visible',ctl.get_attribute('data-ready')!='true' and z['visible'] and z['opacity']>.5 and z['svg'],z);v.shot('about-brand-fallback')

def map_probe(v,forced=False,world=False):
 p=v.go('/service-areas/' if world else '/locations/',nogl=forced);vp=p.locator('.atlas-viewport');center(vp);cap=gl_support(p);v.item['webgl2Capability']=cap;ready=False
 try:vp.locator('css=canvas').first.wait_for(timeout=5500,state='attached');expect(vp).to_have_attribute('data-ready','true',timeout=7500);ready=True
 except Exception:pass
 mode=vp.get_attribute('data-mode');globe=p.get_by_role('button',name='Globe',exact=True);v.check('viewport-engine-ready',ready,{'mode':mode,'canvasCount':vp.locator('canvas').count(),'ready':vp.get_attribute('data-ready')})
 if not ready:
  v.check('canvas-render-and-pin-controls',False,'No initialized canvas. Poster/SVG labels are not an engine.');v.shot(('world-' if world else 'studio-')+'atlas-uninitialized');return
 if mode=='globe' and not forced:
  c=vp.locator('canvas').first;vp.focus();p.wait_for_timeout(1650);geo=lambda:vp.locator('.atlas-leaders circle').evaluate_all('xs=>xs.map(e=>[+e.getAttribute("cx"),+e.getAttribute("cy")])');ga=geo();a=gfx_pixels(c);g1=c.evaluate('c=>window.__qaCanvas(c)');vp.press('ArrowRight');p.wait_for_timeout(140);gb=geo();b=gfx_pixels(c);rect=point(vp);x=rect['x']+.48*rect['w'];y=rect['y']+.72*rect['h'];p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+70,y-18,steps=8);p.mouse.up();p.wait_for_timeout(620);gc=geo();pix3=gfx_pixels(c);g2=c.evaluate('c=>window.__qaCanvas(c)');v.check('three-globe-draw-keyboard-and-drag',g1 and g2 and g2['draws']>g1['draws'] and g2['kind']=='webgl2' and ga!=gb!=gc and a['hash']!=b['hash']!=pix3['hash'] and a['colorRange']>3,{'contexts':[g1,g2],'pixels':[a,b,pix3],'firstPin':[ga[0],gb[0],gc[0]]});v.shot(('world-' if world else 'studio-')+'globe')
 else:
  if not forced:
   if not cap:v.special('three-globe-draw-keyboard-and-drag','unavailable','No WebGL2 on this browser; no globe credit.')
   else:v.check('three-globe-draw-keyboard-and-drag',False,'WebGL2 available but application selected map.')
  v.check('explicit-globe-fallback',mode=='map' and globe.is_disabled(),{'mode':mode,'globeDisabled':globe.is_disabled(),'forcedUnavailable':forced})
 p.get_by_role('button',name='Flat map').click();expect(vp).to_have_attribute('data-mode','map');expect(vp).to_have_attribute('data-ready','true',timeout=5500);can=vp.locator('canvas').first
 def bitmap():return can.evaluate("""e=>{let g=e.getContext('2d'),a=g.getImageData(0,0,e.width,e.height).data,h=2166136261,n=0,colors=new Set;for(let i=0;i<a.length;i+=16){if(a[i+3])n++;let rgb=(a[i]<<16)|(a[i+1]<<8)|a[i+2];colors.add(rgb);h=Math.imul(h^(rgb^a[i+3]),16777619)}return {kind:window.__qaCanvas(e)?.kind,rgbaDigest:h>>>0,nonTransparent:n,colors:colors.size,w:e.width,h:e.height,fabric:e.getAttribute('data-fabric')}}""")
 a=bitmap();
 if world:
  p.locator('#atlas-city').select_option('dubai');expect(p.locator('.atlas-guide-link')).to_have_attribute('href','/service-areas/dubai/');sel=p.locator('.atlas-guide-preview [aria-live]').inner_text();search=p.locator('#market-search');search.fill('toronto');expect(p.locator('.directory-country')).to_have_count(1);search.fill('visitor-nomatches');p.get_by_role('button',name='Show all cities').click();v.check('city-directory-reset-restores-focus',search.evaluate("e=>document.activeElement===e&&!e.value"),{'selected':sel})
 else:
  btn=p.get_by_role('button',name='Focus Dubai on the map');btn.click();expect(btn).to_have_attribute('aria-pressed','true');expect(p.locator('.atlas-address-cta')).to_have_attribute('href','#dubai');sel=p.locator('.atlas-selector a[aria-current=location]').get_attribute('href');
 b=bitmap();v.check('fabric-painted-pixels-change-with-city',a['kind']==b['kind']=='2d' and a['nonTransparent']>150 and a['colors']>12 and a['rgbaDigest']!=b['rgbaDigest'],{'before':a,'after':b,'selection':sel});v.shot(('world-' if world else 'studio-')+('forced-fallback' if forced else 'flat-map'))
 if not world:
  p.locator('.atlas-address-cta').click();v.check('map-physical-address-link',p.url.endswith('#dubai'),{'hash':p.evaluate('location.hash')})

def reduced(v):
 p=v.go('/',motion='reduce',w=390,h=844);p.wait_for_timeout(650);before=shell_status(p);btn=p.locator('.hero-motion');v.check('reduced-motion-no-intro-no-sticky',before['motion']=='off' and not before['dialog'] and p.locator('.is-scroll-sequence').count()==0,before);w=p.locator('.service-sequence-mobile-controls button');seen=[]
 for i,k in enumerate(CATS):
  w.nth(i).press('Enter');p.wait_for_timeout(40);seen.append({'active':p.locator('.service-scroll-sequence').get_attribute('data-active-service'),'pressed':w.nth(i).get_attribute('aria-pressed'),'visibleCopies':p.locator('.service-gallery-detail:visible').count()})
 v.check('seven-mobile-key-choices',all(x['active']==k and x['pressed']=='true' and x['visibleCopies']==1 for x,k in zip(seen,CATS)),seen);v.shot('mobile-panels');btn.press('Enter');p.wait_for_timeout(180);on=shell_status(p);f=p.locator('.studio-footer').get_by_role('button',name='Pause motion');v.check('user-enables-motion-under-os-reduce',on['motion']=='on' and f.count()==1,on)
 if f.count():f.press('Enter');p.reload(wait_until='domcontentloaded');p.wait_for_timeout(350);v.check('footer-toggle-persists-and-syncs',p.evaluate("localStorage.getItem('nasyrtech-motion')")=='off' and btn.get_attribute('aria-label')=='Enable motion',shell_status(p))

def assistant_direct(v):
 for path in ['/','/about/']:
  p=v.go(path,motion='reduce');op=p.locator('.nt-launcher');name='home' if path=='/' else 'inner';
  try:op.wait_for(state='visible',timeout=2100)
  except Exception:v.check(name+'-launcher-first-action',False,{'buttons':op.count(),'message':'No operable assistant launcher'});v.shot(name+'-assistant-absent');continue
  op.focus();p.keyboard.press('Enter');panel=p.get_by_role('dialog',name='NasyrTech studio assistant');expect(panel).to_be_visible();v.check(name+'-launcher-first-action',op.get_attribute('aria-expanded')=='true',{'visible':True,'presses':1});v.shot(name+'-assistant-static-only');panel.get_by_role('button',name='Minimize assistant',exact=True).press('Enter');expect(op).to_be_focused();op.press('Enter');expect(panel).to_be_visible();panel.get_by_role('button',name='Minimize assistant',exact=True).focus();p.keyboard.press('Escape');expect(panel).to_be_hidden();v.check(name+'-minimize-escape-return-focus',op.evaluate('e=>document.activeElement===e'),{'expanded':op.get_attribute('aria-expanded'),'focus':p.evaluate('document.activeElement.className')})

def denied_brand(v):
 p=v.go('/about/',nogl=True);ctl=p.locator('.brand-signature .brand-object-control');center(ctl);p.wait_for_timeout(1100);z=ctl.locator('.brand-object-fallback').evaluate("e=>({visible:e.checkVisibility({checkOpacity:true}),opacity:+getComputedStyle(e).opacity,logo:!!e.querySelector('svg,img')})");engines=ctl.locator('canvas').evaluate_all('xs=>xs.map(c=>window.__qaCanvas(c))');v.check('three-scene-unavailable-visible-logo-fallback-only',ctl.get_attribute('data-ready')!='true' and gl_support(p) is None and z['visible'] and z['logo'] and z['opacity']>.5 and not any(e and e.get('draws') for e in engines),{'webgl':'unavailable by deliberate control','threeSceneRendered':False,'fallback':z,'appCanvases':engines});v.shot('about-3d-unavailable-visible-fallback')

CASES={'no-webgl-brand':denied_brand,'hero':hero,'hover':hover,'triggers':triggers,'letters':letters,'sticky':sticky,'brand':brand,'studio-atlas':map_probe,'world-atlas':lambda v:map_probe(v,world=True),'no-webgl-atlas':lambda v:map_probe(v,forced=True),'reduced-mobile':reduced,'launcher':assistant_direct}
