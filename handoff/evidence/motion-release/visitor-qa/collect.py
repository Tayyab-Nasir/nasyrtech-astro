"""Offline report indexes: canonical→behavior/receipts and paired contact sheets. Does not start a server or browser."""
from collections import Counter,defaultdict
from pathlib import Path
from urllib.parse import urlsplit
from lxml import html,etree
from PIL import Image,ImageDraw,ImageFont,ImageOps
from qa_guard import HERE,E,ROOT,MISSING,load,save,need,dh

FAMILIES={
 'home':('hero,hover,sticky,ticker-signature-replay,reduced-mobile,launcher','First visit/replay and inert shell; hero line/caption/underline, typed words and ambient film; opposed tickers, art and card hover, seven pinned services, section reveals/signature, process/FAQ, enquiry.'),
 'about':('triggers,letters,brand,about-menu-process','Manifesto scrub and reverse, paragraph reveal, letter roll, dimensional brand controls or fallback, mobile menu, expandable process.'),
 'services':('services-index','Manual service gallery, scoped family/search results, empty/reset, bento cards.'),
 'pricing':('pricing','Category/offering tabs, keyboard selection, comparison expands features, tier→contact link and prefill.'),
 'portfolio':('portfolio','Category counts, keyboard filter, pointer 3-D card tilt and lazy pixel effect.'),
 'cases':('case-index','Focusable project list; pixel preview and native case navigation.'),
 'contact':('contact','Context-sensitive service/tier/city and disclosure; privacy checkbox. Actual submit, field validation and receipt only in private D1.'),
 'privacy':('legal','Usage-count switch/storage, GPC/DNT suppress controls and dispatch; anchor reading.'),
 'terms':('legal','Table-of-contents native hash jump, headings and reading progress. No usage toggle on terms.'),
 'locations':('studio-atlas,no-webgl-atlas,location-ticker','Studio globe drag/keys; genuine 2D flat map/pins; disabled globe fallback, physical address jump, scroll-driven marquee.'),
 'service-areas':('world-atlas','World atlas projection/drag, flat map, selected city→guide; directory filter, empty state and reset focus.'),
 'resources':('resources-article','Animated resource-directory heading; native links into the articles.'),
 'service':('service-family','Category: application selection, active method and one answer at a time; hoverable feature/project cards and scope links.'),
 'specialty':('specialty-worksheet','Specialist: use-case/method/FAQ panels shared with categories; explicit per-path worksheet/cover-film exceptions below.'),
 'offering':('offering-family','Scoped card hover, method buttons, family-only directory search/empty/reset, native FAQ and deep links to pricing/contact. Brief downloads only on designated offerings.'),
 'market':('markets','Market example card parallax/focus and native scope disclosures; links carry the selected city. Toronto alone has an opt-in reconciliation clip.'),
 'case':('case-cover-gallery','Case narrative/rolling text, focusable links to related disciplines and next case. Inspect variant below before expecting a gallery, media, identity, or simulator.'),
 'resource-article':('resources-article','Editorial reading, global progress and assistant; native breadcrumb and real local handoff/downloads where present. Not an interactive article-specific calculator.')}
SHARED={'all canonical documents':['Native header/footer links; mobile navigation dialog/first action, Escape and focus recovery','Motion preference, optional first-visit home intro and sitewide footer replay (not an intro on every first inner page)','Viewport reading bar; motion-enabled letter-roll, pointer/magnetic or pixel effects only on eligible elements','Footer ambient film, motion switch, keyboard/focus, assistant launcher/conversation; optional counts only on eligible pages subject to preference/GPC/DNT'], 'not universal':['Sticky gallery only on motion-eligible desktop home; mobile/paused uses manual controls','Real 3D when context exists; explicit unavailable/fallback classification otherwise. No poster counts as a canvas','No request to Maps, Vimeo, live site, AI, calendar or email provider is needed to prove these UI controls']}

def results():
 good=defaultdict(list);others=[]
 for path in sorted((HERE/'runs').glob('*/result.json')):
  data=load(path);id=path.parent.name;role=id.split('-visitor-')[0]
  if role in ('reference','interim','scratch') and data.get('completed') and data.get('guardPassed') and all(k.get('browserLock',{}).get('released') for k in data['locks']):
   if role=='scratch':role+=':'+data['start']['identity']['sourceRevision']+':'+data['start']['identity']['buildId']
   good[role].append((path,data))
  else:others.append({'path':str(path.relative_to(HERE)).replace('\\','/'),'reason':data.get('fatal','not a complete/audited result')})
 for role in good:good[role].sort(key=lambda x:x[1]['start']['at'])
 return good,others

def index():
 identity=load(HERE/'initial-identity.json')['packages'];srcs={k:ROOT/v['listener']['mountedRoot']/'client' for k,v in identity.items()};orig=srcs['original'];man=load(orig/'route-manifest.json');paths=[r['path'] for r in man];candidate=load(srcs['candidate']/'route-manifest.json');need(all(len(z)==len(set(i['path'] for i in z))==178 for z in (man,candidate)) and {r['path']:r['kind'] for r in man}=={r['path']:r['kind'] for r in candidate},'reference/interim inventory differs');sm=etree.fromstring((orig/'sitemap.xml').read_bytes());sites=[urlsplit(s).path for s in sm.xpath('//*[local-name()="loc"]/text()')];need(len(sites)==178 and set(sites)==set(paths),'canonical sitemap difference');good,quarantined=results();latest=defaultdict(dict);docs=defaultdict(lambda:defaultdict(list));receipts=[]
 for role,parts in good.items():
  for file,r in parts:
   loc=file.relative_to(HERE).as_posix();receipts.append({'role':role,'file':loc,'start':r['start']['at'],'cases':len(r['cases']),'statusCounts':dict(Counter(c['status'] for c in r['cases'])),'GETs':r['allowedMethods']['GET'],'apiForwarded':len(r.get('privateAPIRequests',[])),'blockedBeforeNetwork':r.get('blocked',{}),'auditedBatches':len(r['socketAudit']),'browserVersion':r['browserExecutable']['requiredVersion']});
   for c in r['cases']:
    nm=c['case'];latest[role][nm]={'case':nm,'status':c['status'],'receipt':loc,'checks':{k:'pass' if d['pass'] else d.get('state','fail') for k,d in c['checks'].items()},'documents':[d['path'] for d in c.get('documents',[])],'pageErrors':c.get('pageErrors',[])}
    for d in c.get('documents',[]):
     need(d['status'] in (200,404) and d['sha256'],'unverified browser document');rec={'case':nm,'caseStatus':c['status'],'receipt':loc,'responseSHA256':d['sha256']};bucket=docs[role][d['path']];
     if rec not in bucket:bucket.append(rec)
 rows=[]
 for m in man:
  path=m['path'];kind=m['kind'];root=html.fromstring((orig/path.strip('/')/'index.html').read_bytes());tokens=set(' '.join(root.xpath('//main//*[@class]/@class')).split());ids=set(root.xpath('//main//*[@id]/@id'));assets=root.xpath('//main//a[@download]/@href');tests=FAMILIES[kind][0].split(',');variants=[]
  def add(k,test=None):
   variants.append(k)
   if test and test not in tests:tests.append(test)
  if 'workflow-worksheet' in tokens:add('Editable time/cost worksheet, validation, add/remove, export, tracked contact handoff','specialty-worksheet')
  if 'specialty-cover' in tokens and 'motion-film' in tokens:add('Compact HD/4K film replaces specialty still; actual play/pause','specialty-cover-films')
  if 'animation-collection' in tokens:add('Animation collection: additional project cards/keyboard previews','specialty-cover-films')
  if 'website-redesign-brief' in ids:add('Website redesign brief and two native files','offering-family')
  if 'game-brief-watch' in tokens:add('Game interface / Footbridge: disclosure creates/disposes a captioned local native player','game-brief')
  if 'market-film' in tokens:add('Toronto reconciliation: first activation replaces link with focused local video + captions','markets')
  if 'project-media' in tokens:
   host='Watch the film' in ' '.join(root.xpath('//*[contains(@class,"project-media-tabs")]//button//text()'));add('Provider film: off until explicit play; iframe creation/close only (provider traffic is blocked)' if host else 'Website presentation: local walkthrough, full-image and gated live-site tabs','case-film-gate' if host else 'case-media')
  if 'completed-project-film' in tokens:add('Separate local project film; optional 4K only where offered','case-media')
  if 'completed-project-gallery' in tokens:add('Completed-source gallery: preserve frames, links and optional Game UI brief','case-cover-gallery')
  if 'case-cover' in tokens:add('Static source capture must not parallax' if 'is-site-capture' in tokens else 'Illustrated case cover moves relative to its container','case-cover-gallery')
  if 'concept-identity' in tokens:add('Visible wordmark opacity transition; do not assume positional displacement','case-concept')
  if 'case-extra-media' in tokens:add('Local motion study plays on view','case-concept')
  if 'workflow-concept' in tokens:add('Five synthetic stages / next / replay; no external send','case-workflows')
  if kind=='resource-article':add('Native reading links only' if not assets else 'Published file(s) read through actual browser download')
  if not variants:variants.append('Base family behavior')
  rows.append({'path':path,'kind':kind,'familyBehavior':FAMILIES[kind][1],'variant':variants,'localDownloadHrefs':assets,'representativeOracleCases':tests,'perPathReplay':['--paths',path],'directBrowserDocuments':{k:docs[k].get(path,[]) for k in good if docs[k].get(path)}})
 coverage={k:{'canonical':sum(x['kind']==k for x in rows),**{r:sum(bool(x['directBrowserDocuments'].get(r)) for x in rows if x['kind']==k) for r in ('reference','interim')}} for k in FAMILIES}
 record={'scope':'All exact canonical paths from the sealed original sitemap+manifest; direct browser-document labels mean witnessed responses in guarded runs, NOT every action on that URL passed. Other rows inherit only their tested family, not an individual pass. 404 separate. No new public run.','sourceRevision':identity['original']['sourceRevision'],'manifestSHA256':dh(orig/'route-manifest.json'),'interimManifestSHA256':dh(srcs['candidate']/'route-manifest.json'),'sitemapSHA256':dh(orig/'sitemap.xml'),'canonicalCount':len(rows),'kindCountsAndDirectBrowserDocuments':coverage,'globalSurfaces':SHARED,'rows':rows,'unknown404':{k:docs[k].get(MISSING,[]) for k in ('reference','interim')},'uncheckedKinds':sorted(set(x['kind'] for x in rows)-FAMILIES.keys())};need(not record['uncheckedKinds'] and sum(x['canonical'] for x in coverage.values())==178,'unassigned kind');save(HERE/'route-coverage.json',record);save(HERE/'results-index.json',{'method':'Most recent complete, socket-audited case per target/name. Superseded cases remain in their original receipts. Visual-* passes mean capture only. Not a performance or release gate.','receipts':receipts,'excludedRuns':quarantined,'latest':dict(latest)});isolated=[]
 for f in sorted((HERE/'isolated-runs').glob('*/result.json')):
  z=load(f);db=z.get('database',{});isolated.append({'receipt':f.relative_to(HERE).as_posix(),'target':z['target'],'passed':z['ok'],'cases':{c['case']:c['status'] for c in z['cases']},'fatal':z.get('fatal'),'bookingContracts':z.get('booking',{}).get('count',0),'persistedTotals':z.get('persistedD1',{}).get('totals'),'upstream':db.get('upstream'),'externalWorkerAttempts':db.get('externalWorkerAttempts'),'proof':z.get('proofChecks',{}),'guardrails':z.get('guardrails',{})})
 save(HERE/'isolated-index.json',{'note':'Per fresh isolated UUID; no fixture or booking-double row belongs to a shared frontend. A missing database readback is not a success. Do not count the same contract twice.','runs':isolated});return record,good,latest

def sheets(good):
 target=HERE/'visuals';target.mkdir(exist_ok=True);rows=[];font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',18);small=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',14)
 for event,title in [('first','Home, first visit (intro or absence)'),('settled','Home, 1.8 s after Enter or absent intro'),('assistant','About, first keyboard activation or absent launcher')]:
  wslot=480;hslot=520;img=Image.new('RGB',(wslot*3,1125),'#182029');dd=ImageDraw.Draw(img);dd.text((15,10),title,fill='white',font=font);dd.text((15,38),'Original above / interim below. Same viewport and cue, not necessarily the same rendered state. Frames are not synchronized.',fill='#c3d2dd',font=small)
  for rn,role in enumerate(('reference','interim')):
   for cn,w in enumerate((390,768,1440)):
    pair=next(((fp,r,c) for fp,r in reversed(good.get(role,[])) for c in r['cases'] if c['case']==f'visual-{w}' and c['status']=='pass'),None)
    if not pair:continue
    fp,r,c=pair;f=fp.parent/f'cue-{w}-{event}.jpg';z=c['cues'];state=('intro visible' if z['firstVisit']['dialog'] else 'no intro') if event=='first' else ('motion '+str(z['afterEnterOrNoDialog']['motion'])) if event=='settled' else ('panel opened / static network only' if z['innerAssistant']['opened'] else 'no launcher');thumb=Image.open(f).convert('RGB');thumb.thumbnail((wslot-16,hslot-39));x=cn*wslot;y=66+rn*hslot;dd.text((x+8,y),f'{role} | {w}px | {state}',fill='white',font=small);img.paste(thumb,(x+(wslot-thumb.width)//2,y+27));rows.append({'role':role,'width':w,'cue':event,'observed':state,'originalScreenshot':f.relative_to(HERE).as_posix(),'sha256':dh(f),'receipt':fp.relative_to(HERE).as_posix()})
  if len([x for x in rows if x['cue']==event])==6:img.save(target/(event+'-paired.jpg'),'JPEG',quality=80,optimize=True)
 if rows:save(target/'index.json',{'notFormalVisualAcceptance':True,'cells':rows})
 return rows
if __name__=='__main__':
 record,good,latest=index();c=sheets(good);print('Canonical:',record['canonicalCount'],'direct documents:',{r:sum(bool(x['directBrowserDocuments'].get(r)) for x in record['rows']) for r in ('reference','interim')});print('Contact sheet cells:',len(c));print('Last audited non-visual, non-per-path behavior:',{r:dict(Counter(x['status'] for k,x in v.items() if not k.startswith(('visual-','path:')))) for r,v in latest.items()});print('Exact per-path actions:',{r:dict(Counter(x['status'] for k,x in v.items() if k.startswith('path:'))) for r,v in latest.items()})
