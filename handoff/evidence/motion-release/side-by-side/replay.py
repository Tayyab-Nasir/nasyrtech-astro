"""Unthrottled, static-only paired visual evidence. Never accepts a URL or UI approval."""
import argparse,base64,io,json,re,stat,sys,time,uuid
from pathlib import Path
from urllib.parse import urlsplit
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'visitor-qa'))
import qa_guard as G
from oracle import Visit
from PIL import Image
from visual_pair import PIN,SIZES,alignment,pixels,changes,tile
from steps import STEPS,INSTALL,SNAP,WIT,action,predicate
from steps import PRICE_WIT,PRICE_CUE
from film_capture import capture_stream,select_pair
from repair_pin import PROFILES
A=G.A; need=G.need

def put(p,data):
    p=p.resolve();need(p.is_relative_to(HERE/'runs'),'outside owned outputs');p.write_text(json.dumps(data,indent=1,allow_nan=False,ensure_ascii=True)+'\n',encoding='utf8')

def validate(a):
    for p in (a.source,a.package):
        need(p.is_absolute() and p.drive.lower()==G.ROOT.drive.lower() and p.is_relative_to(G.ROOT) and '..' not in p.parts,'use absolute local migration paths only')
    need(a.source.resolve()==(G.ROOT/'motion-integration').resolve() and a.revision==PIN,'wrong integration source or revision');need(re.fullmatch('[a-f0-9]{64}',a.build_id or '') and a.build_id!=A.INTERIM['buildId'],'invalid or interim build pin');need(1024<=a.port<=65535 and a.port not in (4870,4871,4872,4873),'not a scratch port');need(0<=a.lock_wait<=90,'lock wait out of bounds');need(list(STEPS)==list(A.ROUTES) and len(STEPS)==6,'six-route contract drift')

def original_seal(t):
    sys.path.insert(0,str(A.REF));from seal_package import enumerate_package,digest
    rows=enumerate_package(t.pkg);need(digest(rows)==A.PKG and rows==G.load(A.REF/'package-files.json') and all(not(f.stat().st_mode&stat.S_IWRITE) for f in t.pkg.rglob('*') if f.is_file()),'reference seal/read-only drift');need(A.git(t.src,'rev-parse','HEAD').decode().strip()==A.REV and A.git(t.src,'rev-parse','HEAD^{tree}').decode().strip()==A.OTREE and not A.git(t.src,'status','--porcelain','--untracked-files=no').strip(),'reference source drift');return {'files':len(rows),'packageSha256':A.PKG,'tree':A.OTREE}

def qualification(a):
    need(1<=a.budget_seconds<=460,'collection budget out of bounds')
    if a.qualification=='legacy':validate(a);return None
    need(a.qualification in PROFILES and list(STEPS)==list(A.ROUTES) and len(STEPS)==6,'unknown qualification or route drift')
    from repair_pin import check
    return check(a)

def mounted(pin, target):
    if pin:
        from repair_pin import check_mount
        check_mount(pin,target.check_start)

class PairedVisit(Visit):
    def navigate(self,path):
        need(path in A.ROUTES.values(),'out-of-scope browser navigation');self.ctx.add_init_script(INSTALL)
        # Fallback chains to Visit.go's actual context_guard; never replaces it or forwards a request.
        def documents(route):
            r=route.request;u=urlsplit(r.url)
            if r.resource_type=='document' and (r.url!=self.t.base+u.path or u.path not in A.ROUTES.values()):
                self.rep.setdefault('blockedExtraDocuments',[]).append('out-of-scope document');route.abort('blockedbyclient')
            else:route.fallback()
        self.ctx.route('**/*',documents)
        def headers(r):
            if r.request.resource_type=='document' and r.url==self.t.base+path:self.item['responseHeaders']={k:v for k,v in r.headers.items() if k in ('content-type','content-security-policy','x-content-type-options','referrer-policy','cache-control','content-encoding')}
        self.page.on('response',headers);return super().navigate(path)

def raster(p):
    raw=p.screenshot(type='png',scale='css',animations='allow',caret='initial',timeout=4000);return raw

def realfonts(cd,sel):
    try:
        root=cd.send('DOM.getDocument',{'depth':0})['root']['nodeId'];n=cd.send('DOM.querySelector',{'nodeId':root,'selector':sel})['nodeId'];return sorted({x['familyName'] for x in cd.send('CSS.getPlatformFontsForNode',{'nodeId':n})['fonts'] if x['glyphCount']>0}) if n else []
    except Exception as e:raise RuntimeError('platform-font inspection failed') from e

def capture(p,cd,slug,w,step,folder):
    name,selector,marks,expr=step;selector=PRICE_CUE if name=='comparison-open' else selector;cond=predicate(expr);h,dpr=SIZES[w];action(p,name,w);loc=p.locator(selector).first;loc.wait_for(state='attached',timeout=3800)
    fixed=name in ('first-intro','settled-hero','top','assistant-open') or (name=='service-selected' and w==1440)
    def scroll():
        if name=='comparison-open':
            loc.evaluate("e=>scrollTo({top:Math.max(0,scrollY+e.getBoundingClientRect().top-innerHeight*.65),behavior:'instant'})");return
        loc.evaluate("e=>scrollTo({top:Math.max(0,scrollY+e.getBoundingClientRect().top-72),behavior:'instant'})")
    if not fixed:scroll()
    p.wait_for_function("document.fonts.status==='loaded' && document.querySelector('[data-motion]')?.dataset.motion==='on'",timeout=4500)
    if name=='first-intro':p.wait_for_function('window.__pairedQA.mount!==null && performance.now()-window.__pairedQA.mount>=1700',timeout=3500)
    elif name=='settled-hero' and w!=390:
        return capture_stream(p,cd,slug,w,step,folder,cond,A.ROUTES[slug],realfonts)
    elif name=='settled-hero':
        p.wait_for_function("window.__pairedQA.words.includes('matter') && document.querySelector('[data-typed-word]')?.textContent==='inspire' && window.__pairedQA.lastFrame>=4 && window.__pairedQA.lastFrame<=4.10",timeout=8500)
    else:
        p.wait_for_timeout(950)
        if not fixed:scroll()
        p.evaluate('()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))')
    p.wait_for_function(cond,timeout=2200)
    if name not in ('first-intro','settled-hero'):
        p.wait_for_function("()=>[...document.images].every(e=>{let r=e.getBoundingClientRect();return !(r.width&&r.height&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))||e.complete&&e.naturalWidth>0})",timeout=3000)
    wit=PRICE_WIT if name=='comparison-open' else WIT
    a=p.evaluate(wit);raw=raster(p);b=p.evaluate(wit);ok=p.evaluate(cond);data=p.evaluate(SNAP,{'selector':selector,'marks':marks});data['platformFonts']={s:realfonts(cd,s) for s in dict.fromkeys(['h1','.site-header .wordmark',selector])};file=folder/(slug+'-'+name+'.png');file.write_bytes(raw)
    size=Image.open(io.BytesIO(raw)).size;err=[]
    if not ok or data['path']!=A.ROUTES[slug] or not data['anchor'] or not data['anchor']['visible'] or data['viewport']!=[w,h,dpr] or tuple(size)!=(w,h) or data['reduced'] or data['visibility']!='visible' or data['fonts']!='loaded' or data['touch']!=(w!=1440) or any(x['motion']!='on' for x in (a,b)):err.append('state, dimensions, fonts or visible landmark not bracketed')
    if name=='comparison-open':
        x=a.get('pricingCue',{});y=b.get('pricingCue',{})
        if not x.get('open') or not x.get('visible') or x!=y:err.append('expanded-only inclusion not visible and stable across raster')
    if name!='first-intro' and any(x['intro'] or x['inert'] for x in (a,b)):err.append('unexpected intro or inert shell')
    if name=='first-intro' and not all(x['intro'] and x['inert'] and x['focusedIntro'] and x['introAge'] is not None and 1650<=x['introAge']<=2050 for x in (a,b)):err.append('intro not bracketed at focus/inert + 1.7s cue')
    film=None
    if name=='settled-hero':
        film={'word':a.get('word') if a.get('word')==b.get('word') else None,'source':a.get('source') if a.get('source')==b.get('source') else None,'playing':a.get('playing') and b.get('playing'),'preFrame':a.get('frame'),'postFrame':b.get('frame'),'framesAdvanced':a.get('framesAdvanced') and b.get('framesAdvanced') and a.get('settled') and b.get('settled') and 'matter' in a['wordTrace'] and len(a['wordTrace'])>3};err+=alignment(film,film)
    return {'name':name,'errors':err,'shot':str(file.relative_to(folder.parent).as_posix()),'sha256':G.sha(raw),'state':data,'before':a,'after':b,'film':film}

def guard_complete(rep,n):
    return set(rep.get('allowedMethods',{}))=={'GET'} and not rep.get('privateAPIRequests') and len(rep.get('socketAudit',[]))==len(rep.get('locks',[]))==n and all(z['browserLock'].get('acquired') and z['browserLock'].get('released') for z in rep['locks'])

def compare(out,r):
    rows=[];sheets=[]
    for w in SIZES:
        for slug,steps in STEPS.items():
            stack=[]
            for name,*_ in steps:
                key=f'{w}/{slug}/{name}';a,b=(r['samples'].get(side,{}).get(key,{}) for side in ('reference','scratch'));issues=[]
                if name=='settled-hero' and w!=390:
                    a,b,why=select_pair(a,b);issues.extend(why)
                for side,x in [('reference',a),('candidate',b)]:
                    if not x or not x.get('shot') or x.get('errors'):issues.append([side,x.get('errors') or ['absent capture']])
                if name=='settled-hero' and not issues:issues+=alignment(a['film'],b['film'])
                if name=='first-intro' and not issues and (max(a['after']['introAge'],b['after']['introAge'])-min(a['before']['introAge'],b['before']['introAge'])>280):issues.append('intro age brackets span >280 ms')
                ims=[Image.open(out/x['shot']).convert('RGB') if x.get('shot') else None for x in (a,b)];row={'key':key,'issues':issues,'shots':[a.get('shot'),b.get('shot')]}
                if name=='settled-hero' and w!=390 and not issues:
                    row['matchedFilm']={side:{k:z[k] for k in ('shot','sha256','film','stream')} for side,z in [('reference',a),('candidate',b)]}
                if issues:row['outcome']='unmatched';stack.append(tile(ims[0],ims[1],key+' UNMATCHED - not a valid pixel comparison',matched=False))
                else:
                    d=pixels(*ims);fields=changes(a['state'],b['state']);row.update(pixels=d,fieldDifferences=fields,outcome='observed-difference' if fields or d['changedPixels'] else 'no-difference-detected');stack.append(tile(*ims,key+' '+row['outcome']));
                rows.append(row)
            s=Image.new('RGB',(750,288*len(stack)));[s.paste(im,(0,i*288)) for i,im in enumerate(stack)];f=f'{w}-{slug}-sheet.jpg';s.save(out/f,quality=86);sheets.append(f)
    counts={s:sum(z['outcome']==s for z in rows) for s in ('unmatched','observed-difference','no-difference-detected')};return {'counts':counts,'pairs':rows,'sheets':sheets,'uiApproval':None}

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--source',required=True,type=Path);ap.add_argument('--package',required=True,type=Path);ap.add_argument('--revision',required=True);ap.add_argument('--build-id',required=True);ap.add_argument('--port',required=True,type=int);ap.add_argument('--lock-wait',type=int,default=10);ap.add_argument('--qualification',choices=('legacy',*PROFILES),default='legacy');ap.add_argument('--budget-seconds',type=int,default=460);a=ap.parse_args();pin=qualification(a);G.tools();orig=argparse.Namespace(target='reference',port=None,source=None,package=None,revision=None,build_id=None,lock_wait=a.lock_wait);a.target='scratch';targets={s:G.Target(z) for s,z in [('reference',orig),('scratch',a)]};mounted(pin,targets['scratch']);seal=original_seal(targets['reference']);out=HERE/'runs'/str(uuid.uuid4());out.mkdir(parents=True,exist_ok=False);print('OUTPUT',out,flush=True);r={'mode':'visual static GET only; no benchmark or UI acceptance','qualification':pin or 'legacy','routes':A.ROUTES,'sizes':SIZES,'referenceSeal':seal,'start':{s:t.check_start for s,t in targets.items()},'samples':{},'guards':{},'visits':{}};deadline=time.monotonic()+a.budget_seconds
    try:
        for w,(h,dpr) in SIZES.items():
            for role,t in targets.items():
                need(time.monotonic()<deadline,'collection deadline');rep=r['guards'].setdefault(role,{});samples=r['samples'].setdefault(role,{});folder=out/f'{role}-{w}';folder.mkdir();start=t.verify();need(start['listener']==t.check_start['listener'] and start['matchedBytesSHA256']==t.check_start['matchedBytesSHA256'],'mount drift')
                with G.browser(t,t.base,rep,folder,t.wait) as br:
                    for slug,path in A.ROUTES.items():
                        if time.monotonic()>=deadline:break
                        print(role,w,slug,flush=True);v=PairedVisit(t,br,folder,rep);item=v.item={};r['visits'][f'{role}/{w}/{slug}']=item
                        try:
                            p=v.go(path,w=w,h=h,dpr=dpr,mobile=w!=1440);cd=v.ctx.new_cdp_session(p);cd.send('DOM.enable');cd.send('CSS.enable');
                            for step in STEPS[slug]:
                                key=f'{w}/{slug}/{step[0]}';
                                try:samples[key]=capture(p,cd,slug,w,step,folder)
                                except Exception as e:
                                    sample=samples[key]={'name':step[0],'errors':[str(e)[:550]]}
                                    try:
                                        sample['witness']=p.evaluate(WIT);f=folder/(slug+'-'+step[0]+'-unmatched.png');raw=raster(p);f.write_bytes(raw);sample.update(shot=f.relative_to(out).as_posix(),sha256=G.sha(raw))
                                    except Exception as diag:sample['diagnosticError']=str(diag)[:200]
                        except Exception as e:
                            item['navigationError']=str(e)[:650]
                            if not item.get('documents'):rep['unverifiedDocument']=True
                        finally:v.restore()
                need(guard_complete(rep,list(SIZES).index(w)+1) and not rep.get('unverifiedDocument'),'incomplete document identity, guard, lock or socket audit');put(out/'progress.json',r)
        end={s:G.Target(ns) for s,ns in [('reference',orig),('scratch',a)]};mounted(pin,end['scratch']);need(qualification(a)==pin,'qualification changed');r['end']={s:t.check_start for s,t in end.items()};need(original_seal(end['reference'])==seal and all(all(r['start'][s][k]==r['end'][s][k] for k in ('listener','matchedBytesSHA256','identity')) for s in end),'end identity drift');r['guardVerified']=True
    except Exception as e:r['fatal']=str(e)[:1000]
    put(out/'observations.json',r)
    if not r.get('guardVerified'):print('QUARANTINED',r.get('fatal','unknown'));return 3
    comparison=compare(out,r);comparison['visitDiagnostics']={k:v for k,v in r['visits'].items() if v.get('navigationError') or v.get('pageErrors') or any('ERR_BLOCKED_BY_CLIENT' not in m for m in v.get('consoleErrors',[]))};put(out/'comparison.json',comparison);print(comparison['counts'],flush=True);return 2 if comparison['counts']['unmatched'] or comparison['visitDiagnostics'] else 1 if comparison['counts']['observed-difference'] else 0
if __name__=='__main__':
    try:raise SystemExit(main())
    except Exception as e:print('REFUSED:',str(e),file=sys.stderr);raise SystemExit(3)
