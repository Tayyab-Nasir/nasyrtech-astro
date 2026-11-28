"""Lightweight, path-bound, visitor interactions. Optional all-URL sweep; no production URL ever visited."""
import re
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import expect
from qa_guard import check_doc,need,MISSING
from probes_motion import center, matrix, shell_status, hero, brand, map_probe
from probes_families import about,services,pricing,portfolio,cases,contact,legal,resources,download,native_nav

def section_scroll(p,el):
 for f in (.91,.22,-.18):
  el.evaluate("(e,f)=>scrollTo({top:scrollY+e.getBoundingClientRect().top-innerHeight*f,behavior:'instant'})",f);p.wait_for_timeout(260);yield p.evaluate('scrollY')

def art(v):
 for path,preserve in [('/case-studies/pulse/',False),('/case-studies/boddle/',True)]:
  p=v.go(path);el=p.locator('.case-cover .inner-image-stage');im=el.locator('img');rows=[]
  for y in section_scroll(p,el):rows.append({'scroll':y,'matrix':matrix(im),'localDelta':im.evaluate('e=>e.getBoundingClientRect().top-e.parentElement.getBoundingClientRect().top')})
  diff=max(x['localDelta'] for x in rows)-min(x['localDelta'] for x in rows);v.check(path+'-source-preserved-or-parallax',len(set(x['scroll'] for x in rows))==3 and ((diff<1 and rows[-1]['matrix'][0]==1) if preserve else diff>3),{'preserveFrameExpected':preserve,'localImageOffsetRange':diff,'rows':rows});
  if preserve:
   gallery=p.locator('.completed-project-gallery');cta=gallery.locator('a[href*="game-ui-ux"]');d=native_nav(v,cta,'/services/game-ui-ux/');v.check('completed-gallery-native-game-brief-link',p.evaluate('location.hash')=='#game-interface-brief',d)
  else:
   link=p.locator('a.next-case');center(link);link.focus();expect(link.locator('.pixel-effect.is-armed i')).to_have_count(96,timeout=2600);v.check('narrative-next-case-key-focus',link.evaluate('e=>e===document.activeElement') and bool(link.get_attribute('href')),{'href':link.get_attribute('href'),'focus':link.evaluate('e=>e===document.activeElement'),'armedCells':link.locator('.pixel-effect.is-armed i').count()});href=link.get_attribute('href');native_nav(v,link,href)

def cover_film(v):
 for path in ('/services/motion-graphics/','/services/3d-product-animation/'):
  p=v.go(path);box=p.locator('.specialty-cover .motion-film');center(box);p.wait_for_function('document.querySelector(".specialty-cover video")?.currentTime>.1',timeout=7500);vid=box.locator('video');a=vid.evaluate('e=>({src:e.getAttribute("src"),time:e.currentTime})');box.get_by_role('button',name='Pause film').press('Enter');expect(box.get_by_role('button',name='Play film')).to_be_visible();quality=box.get_by_role('button',name='4K video quality');quality.click();expect(quality).to_have_attribute('aria-pressed','true');p.wait_for_function('document.querySelector(".specialty-cover video")?.paused');v.check(path+'-compact-ambient-films-respond',vid.get_attribute('src').endswith('-4k.mp4') and a['src'].endswith('-hd.mp4'),{'hd':a,'selected':vid.get_attribute('src')});collection=p.locator('.animation-collection .portfolio-piece');item=collection.first;center(item);item.focus();expect(item.locator('.pixel-effect')).to_have_class(re.compile('is-armed'));v.check(path+'-motion-collection-key-focus',collection.count()>1 and item.locator('.pixel-reveal i').count()==96,{'count':collection.count(),'first':item.get_attribute('href')})

def attributed(v):
 p=v.go('/service-areas/toronto/',motion='reduce');link=p.locator('a.market-offering-link[href="/services/website-design/?market=toronto"]');native_nav(v,link,'/services/website-design/');p.wait_for_selector('.offering-hero-bottom a');x=p.locator('.offering-hero-bottom').get_by_role('link',name='Explore packages');timeline=[]
 for ms in (0,80,300,500):
  p.wait_for_timeout(ms);timeline.append(x.get_attribute('href'))
 expected=all(parse_qs(urlsplit(s).query).get('market')==['toronto'] for s in timeline[-2:]);v.check('actual-offering-link-carries-inbound-market-after-settle',expected,{'incoming':p.url.split(v.t.base)[-1],'hrefSamples':timeline});native_nav(v,x,'/pricing/');v.check('actual-settled-pricing-destination-market',parse_qs(urlsplit(p.url).query).get('market')==['toronto'],{'path':urlsplit(p.url).path,'query':parse_qs(urlsplit(p.url).query)})

def document_story(v,path):
 # Use real reading progress, a local download if present, and real native breadcrumb; articles have no article-specific JS widgets.
 p=v.go(path);bar=p.locator('.reading-progress');p.wait_for_timeout(200);a=matrix(bar)[0];end=p.locator('.resource-reading').last;end.evaluate("e=>window.scrollTo({top:scrollY+e.getBoundingClientRect().bottom-innerHeight*.8,behavior:'instant'})");p.wait_for_timeout(360);b=matrix(bar)[0];dls=[download(v,x) for x in p.locator('main a[download]').all()];v.check('article-reading-progress-and-published-downloads',b>a+.03 and all(x['matchesSealedFile'] and x['size']>0 for x in dls),{'before':a,'after':b,'assets':dls});d=native_nav(v,p.locator('.breadcrumbs a[href="/resources/"]'),'/resources/');v.check('article-native-breadcrumb',True,d)

def light(v,path):
 kind=v.t.routes[path]
 top={'home':hero,'about':about,'services':services,'pricing':pricing,'portfolio':portfolio,'cases':cases,'contact':contact,'privacy':legal,'terms':legal,'resources':resources,'locations':map_probe,'service-areas':lambda v:map_probe(v,world=True)}
 if kind in top:top[kind](v);return
 if kind=='resource-article':document_story(v,path);return
 p=v.go(path);v.item['primaryPath']=path
 if kind in ('service','specialty','offering'):
  steps=p.locator('.method-steps button');q=steps.nth(1);q.press('Enter');expect(q).to_have_attribute('aria-pressed','true');v.check('method-selects-one-real-description',steps.first.get_attribute('aria-pressed')=='false' and bool(q.locator('.method-copy').inner_text()),{'method':q.locator('.method-copy').inner_text()});
  if kind=='offering':
   inp=p.locator('.offering-directory input[type=search]');n=p.locator('.offering-directory-link').count();inp.fill('zzz-no-visitor-match');expect(p.locator('.catalog-empty')).to_be_visible();inp.fill('');v.check('directory-restores-offerings',n>0 and p.locator('.offering-directory-link').count()==n,n)
  else:
   btn=p.locator('.use-case-options button').nth(1);btn.press('Enter');expect(btn).to_have_attribute('aria-pressed','true');title=btn.locator('span').inner_text();expect(p.locator('.use-case-detail h3')).to_have_text(title);v.check('use-case-content-follows-key',True,title)
 elif kind=='market':
  tile=p.locator('.market-work .pixel-target');center(tile);tile.focus();expect(tile.locator('.pixel-effect')).to_have_class(re.compile('is-armed'));slug=path.strip('/').split('/')[-1];ln=p.locator('.market-offering-link').first;d=p.locator('.market-package').first;d.locator('summary').press('Enter');v.check('city-focus-disclosure-and-attributed-link',tile.locator('.pixel-reveal i').count()==96 and d.evaluate('e=>e.open') and parse_qs(urlsplit(ln.get_attribute('href')).query).get('market')==[slug],{'city':slug,'target':ln.get_attribute('href')})
 elif kind=='case':
  e=p.locator('a.next-case');center(e);e.focus();expect(e.locator('.pixel-effect')).to_have_class(re.compile('is-armed'));href=e.get_attribute('href');v.check('case-focused-preview-and-live-link',e.locator('.pixel-reveal i').count()==96 and href in v.t.routes,{'to':href});native_nav(v,e,href)
 else:raise ValueError('no visitor behavior contract for '+kind)

def visual(v,w):
 from time import monotonic
 h={390:844,768:1024,1440:900}[w];dpr=2 if w!=1440 else 1;prefix=f'cue-{w}-';p=v.go('/',w=w,h=h,dpr=dpr,mobile=w!=1440);dlg=p.get_by_role('dialog',name='Welcome to NasyrTech');
 try:dlg.wait_for(state='visible',timeout=950)
 except Exception:pass
 p.evaluate('document.fonts.ready.then(()=>true)');first=shell_status(p);v.shot(prefix+'first');
 if dlg.is_visible():dlg.get_by_role('button',name='Enter the studio').press('Enter');dlg.wait_for(state='hidden')
 p.wait_for_timeout(1800);settle=shell_status(p);v.shot(prefix+'settled');state=p.locator('h1').evaluate("e=>({box:[e.getBoundingClientRect().x,e.getBoundingClientRect().y,e.getBoundingClientRect().width,e.getBoundingClientRect().height],font:getComputedStyle(e).fontFamily,size:getComputedStyle(e).fontSize,weight:getComputedStyle(e).fontWeight,word:document.querySelector('[data-typed-word]')?.textContent,videoTime:document.querySelector('.hero-film video')?.currentTime,fonts:document.fonts.status,width:innerWidth,logicalHeight:innerHeight,dpr:devicePixelRatio})");v.item['cues']={'firstVisit':first,'afterEnterOrNoDialog':settle,'settledHero':state,'touch':w!=1440,'filmNotFrozen':True};p=v.navigate('/about/');p.evaluate('document.fonts.ready.then(()=>true)');op=p.locator('.nt-launcher');
 try:op.wait_for(state='visible',timeout=1700)
 except Exception:pass
 if op.is_visible():op.press('Enter');p.get_by_role('dialog',name='NasyrTech studio assistant').wait_for(state='visible');p.wait_for_timeout(320)
 opened=p.get_by_role('dialog',name='NasyrTech studio assistant').is_visible();v.item['cues']['innerAssistant']={'launcher':op.count(),'opened':opened,'apiBlocked':True};v.shot(prefix+'assistant');v.check('diagnostic-images-captured-not-visual-parity',state['width']==w and state['dpr']==dpr,{'viewport':[w,h],'dpr':dpr,'actualStates':v.item['cues']})

CASES={'case-cover-gallery':art,'specialty-cover-films':cover_film,'market-offering-first-link':attributed}
VISUAL={f'visual-{w}':(lambda v,w=w:visual(v,w)) for w in (390,768,1440)}
