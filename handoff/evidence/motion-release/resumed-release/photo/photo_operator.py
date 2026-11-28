"""Parent-only, two fresh desktop pairs. No URL, build, port or output-path overrides."""
import argparse,io,json,math,sys,time,uuid
from pathlib import Path
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parents[1]/'side-by-side'))
import replay as R
from repair_pin import PROFILES,SOURCE,check_mount
from PIL import Image
G=R.G
BASE='6725852be1d5f5a761d16ecd5f57b5129a60dfad';DEFAULT='repair-6725852'
SRC='/images/services/websites-ecommerce-1440.webp'; ASSET='4afa713e520adfb66661bef2eef00083910bb6c977be67afa7493ed4f4223925'
ROI=(192,85,1067,558);PAPER=(252,252,250);BLUE=(36,71,255);LINE=(222,222,217)
JS=(HERE/'observe-selected.js').read_text(encoding='utf8'); GEOM=('gallery','panel','clip','image','caption')
class Cue(Exception):pass
def require(ok,msg):
    if not ok:raise Cue(msg)

def selection(name):
    s=PROFILES.get(name);G.need(s is not None and s.name==name,'unregistered selection')
    if name==DEFAULT:G.need(s.rev==BASE and s.build=='9db46498b1cf20c1b8fb6ff7db4ccc45c1f44a932dd0aa8eb61f39f6781c7b5f' and s.port==52986,'resumed pin drift')
    else:G.need(s.rev!=BASE and G.A.git(SOURCE,'merge-base',BASE,s.rev).decode().strip()==BASE,'not a registered later descendant')
    return s

def raw(a,b):return R.pixels(a.crop(ROI),b.crop(ROI))
def edges(im):
    require(im.size==(1440,900),'wrong raster size');pix=im.load();out=[]
    for y in (80,100,150,175):
        l=[x for x in range(90,320) if pix[x-1,y]==BLUE and pix[x,y]!=BLUE and all(pix[x-i,y]==BLUE for i in range(1,9))];r=[x for x in range(850,1190) if pix[x-1,y]!=PAPER and pix[x+1,y]==PAPER and all(pix[x+i*60,y]==LINE for i in range(5))];require(len(l)==len(r)==1,'missing or ambiguous painted rail signature');out.append((l[0],r[0]))
    require(len(set(out))==1,'painted divider differs across scanlines');return out[0]

def paint_matches(s,e):
    x,_,w,_=s['clip'];return max(abs(x-e[0]),abs(x+w-e[1]))<=1

def bezel(im):
    # Fixed search windows on the right black laptop bezel. No reference template or image alignment.
    pix=im.load();xs=[]
    for y in (300,340,400):
        hits=[];start=None
        for x in range(635,705):
            dark=max(pix[x,y])<65
            if dark and start is None:start=x
            if not dark and start is not None:
                if 4<=x-start<=11:hits.append(start)
                start=None
        require(len(hits)==1,'missing or ambiguous laptop bezel');xs.append(hits[0])
    return sorted(xs)[1]

def settled(s):
    if not (s.get('ready') and all(s.get(k) is True for k in ('normal','local','focusOK','visible')) and s.get('route')=='/' and s.get('viewport')==[1440,900,1] and s.get('motion')=='on' and s.get('active')=='websites-ecommerce' and s.get('expanded')=='true' and s.get('detail')=='service-copy-websites-ecommerce' and s.get('selectedCount')==s.get('expandedCount')==1 and s.get('source')==SRC and s.get('natural')==[792,445] and s.get('effect')==[False,False,False,0] and s.get('running')==[] and len(s.get('rails',[]))==7):return False
    x,y,w,h=s['clip'];return x<ROI[0] and y<ROI[1] and x+w>ROI[2] and y+h>ROI[3] and s['caption'][1]>=ROI[3] and all(abs(g-float(i==1))<=.001 for i,(_,g) in enumerate(s['rails']))

def geometry(s):return [s['scrollY'],*(n for k in GEOM for n in s[k]),*(x for x,_ in s['rails'])]
def geom_equal(a,b):return max(abs(u-v) for u,v in zip(geometry(a),geometry(b)))<=.25
def stable(frames):
    if len(frames)<2 or not all(settled(s) for s in frames):return False
    return (all(a['at']<b['at'] for a,b in zip(frames,frames[1:])) and all(s['paint']==frames[0]['paint'] for s in frames) and all(max(v)-min(v)<=.25 for v in zip(*(geometry(s) for s in frames))))

def pair_result(a,b,ea,eb,stats,bezel_delta=0):
    require(settled(a) and settled(b) and paint_matches(a,ea) and paint_matches(b,eb),'unmatched selection or paint');require(abs(a['scrollY']-b['scrollY'])<=1,'different scroll positions')
    same_geom=geom_equal(a,b);same_paint=a['paint']==b['paint'];same_zoom=a['paint'][2:4]==b['paint'][2:4];return {'leftDelta':eb[0]-ea[0],'rightDelta':eb[1]-ea[1],'bezelDelta':bezel_delta,'matchedGeometry':same_geom,'matchedPaintStyle':same_paint,'roi':stats,'roiTrigger':same_geom and same_zoom and stats['pixelsOver16']*100>stats['size'][0]*stats['size'][1]}

def disposition(pairs):
    if len(pairs)!=2 or any(p is None for p in pairs):return 'unmatched'
    landmarks=('leftDelta','rightDelta','bezelDelta')
    if any(all(p[k]*sgn>=2 for p in pairs) for k in landmarks for sgn in (-1,1)) or all(p['roiTrigger'] for p in pairs):return 'repeatable-material-trigger'
    if any(any(abs(p[k])>=2 for k in landmarks) or p['roiTrigger'] or not p['matchedGeometry'] or not p['matchedPaintStyle'] for p in pairs):return 'inconsistent'
    return 'no-material-trigger'

# Independent browser animation frames; no clock, style, media, scroll or application writes.
FRAMES='''() => new Promise((resolve,reject)=>{const sample=(\n'''+JS+'''\n), frames=[], timer=setTimeout(()=>reject(Error('no live animation frames')),1600);function next(){frames.push(sample());if(frames.length<4)requestAnimationFrame(next);else{clearTimeout(timer);resolve(frames)}}requestAnimationFrame(next)})'''
class PhotoVisit(R.PairedVisit):
    def navigate(self,path):
        self.responses=[]
        self.page.on('response',lambda resp:self.responses.append(resp) if resp.url==self.t.base+SRC else None)
        return super().navigate(path)

def capture(v,folder,sample):
    p=v.go('/',w=1440,h=900,dpr=1,mobile=False,motion='no-preference');p.get_by_role('dialog',name='Welcome to NasyrTech').wait_for(state='visible');R.action(p,'settled-hero',1440)
    # Same preceding Work landmark and registered desktop scroll, no simulated selected state.
    p.locator('#work.case-studies').evaluate("e=>scrollTo({top:Math.max(0,scrollY+e.getBoundingClientRect().top-72),behavior:'instant'})")
    p.evaluate('()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))');R.action(p,'service-selected',1440)
    p.wait_for_function(R.predicate(R.STEPS['home'][-1][3]),timeout=4500,polling='raf');deadline=time.monotonic()+7;frames=[]
    while time.monotonic()<deadline:
        frames=p.evaluate(FRAMES)
        if stable(frames):break
    sample['approach']=frames;allframes=list(frames);images=[];marks=[];bezels=[];sample['paints']=[]
    for phase in ('pre','post'):
        rec={'phase':phase};sample['paints'].append(rec);before=p.evaluate(JS);buf=R.raster(p);after=p.evaluate(JS);name=phase+'.png';(folder/name).write_bytes(buf);rec.update(before=before,after=after,png=name,sha256=G.sha(buf));allframes.extend((before,after));im=Image.open(io.BytesIO(buf)).convert('RGB');images.append(im)
        try:mark=edges(im);rec['paintedEdges']=list(mark)
        except Cue as ex:mark=None;rec['edgeError']=str(ex)
        marks.append(mark)
        try:bx=bezel(im);rec['bezelX']=bx
        except Cue as ex:bx=None;rec['bezelError']=str(ex)
        bezels.append(bx)
        if phase=='pre':between=p.evaluate(FRAMES);sample['between']=between;allframes.extend(between)
    require(v.item.get('documents')==[{'path':'/','status':200,'sha256':v.t.check_start['matchedBytesSHA256']['/']}],'unverified actual page');require(bool(v.responses),'missing actual selected-image response');disk=G.dh(v.t.disk(SRC));sample['asset']={'path':SRC,'packageSha256':disk,'actual':[]}
    for response in v.responses:
        body=response.body();sample['asset']['actual'].append({'status':response.status,'sha256':G.sha(body),'bytes':len(body),'type':response.headers.get('content-type')})
    G.need(disk==ASSET and all(a['status']==200 and a['sha256']==disk and a['type'].split(';')[0]=='image/webp' for a in sample['asset']['actual']),'selected image response/package pin drift')
    sample['withinVisitRawROI']=raw(*images);require(stable(frames) and stable(allframes) and all(s.get('controls')=='service-detail-1 service-copy-websites-ecommerce' for s in allframes),'gallery moved or control changed across capture');require(marks[0] is not None and marks[0]==marks[1] and all(paint_matches(s,mark) for rec,mark in zip(sample['paints'],marks) for s in (rec['before'],rec['after'])),'paint moved or disagrees with observed clip');require(bezels[0] is not None and bezels[0]==bezels[1],'bezel missing or moved between paints');require(sample['withinVisitRawROI']['changedPixels']==0,'raw photo paint changed within visit');return [(rec['before'],edge,im,bx) for rec,edge,im,bx in zip(sample['paints'],marks,images,bezels)]

def main(argv=None):
    ap=argparse.ArgumentParser(description=__doc__,allow_abbrev=False);ap.add_argument('--selection',default=DEFAULT,choices=tuple(PROFILES));s=selection(ap.parse_args(argv).selection)
    a=argparse.Namespace(target='scratch',source=SOURCE,package=s.pkg,revision=s.rev,build_id=s.build,port=s.port,qualification=s.name,lock_wait=15,budget_seconds=260);o=argparse.Namespace(target='reference',source=None,package=None,revision=None,build_id=None,port=None,lock_wait=15)
    pin=R.qualification(a);G.tools();targets={k:G.Target(n) for k,n in [('reference',o),('scratch',a)]};R.mounted(pin,targets['scratch']);seal=R.original_seal(targets['reference']);out=HERE/'runs'/str(uuid.uuid4());G.need(out.resolve().is_relative_to(HERE),'outside evidence');out.mkdir(parents=True,exist_ok=False);print('OUTPUT',out,flush=True)
    report={'mode':'diagnostic only; two independent pairs; raw CSS-pixel PNGs','uiApproval':None,'roi':ROI,'qualification':pin,'referenceSeal':seal,'start':{k:t.check_start for k,t in targets.items()},'guards':{},'visits':{},'pairs':[],'guardVerified':False};due=time.monotonic()+a.budget_seconds
    def save():
        tmp=out/'receipt.tmp';tmp.write_text(json.dumps(report,indent=1,allow_nan=False)+'\n',encoding='utf8');tmp.replace(out/'receipt.json')
    try:
        for i in (1,2):
            captures={}
            for k,t in targets.items():
                G.need(time.monotonic()<due,'collection deadline');fresh=t.verify();G.need(all(fresh[z]==t.check_start[z] for z in ('listener','identity','matchedBytesSHA256')),'mount drift');
                if k=='scratch':check_mount(pin,fresh)
                key=f'{i}-{k}';folder=out/key;folder.mkdir();guard=report['guards'].setdefault(k,{});item=report['visits'][key]={}
                with G.browser(t,t.base,guard,folder,t.wait) as br:
                    v=PhotoVisit(t,br,folder,guard);v.item=item
                    try:captures[k]=capture(v,folder,item)
                    except (Cue,RTimeout) as exc:item['unmatched']=str(exc)[:400]
                    finally:v.restore()
                G.need(R.guard_complete(guard,i) and not guard.get('blockedExtraDocuments') and item.get('documents')==[{'path':'/','status':200,'sha256':t.check_start['matchedBytesSHA256']['/']}],'incomplete document, lock or socket audit');
                if item.get('pageErrors') or any('ERR_BLOCKED_BY_CLIENT' not in x for x in item.get('consoleErrors',[])):item['unmatched']='unexpected visit diagnostics';captures.pop(k,None)
                save()
            result=None
            if len(captures)==2:
                try:
                    phases=[pair_result(l[0],r[0],l[1],r[1],raw(l[2],r[2]),r[3]-l[3]) for l,r in zip(captures['reference'],captures['scratch'])];require(phases[0]==phases[1],'cross-pair metrics changed across paints');result=phases[0]
                except Cue as exc:report.setdefault('pairErrors',{})[i]=str(exc)
            report['pairs'].append(result);save()
        end={k:G.Target(n) for k,n in [('reference',o),('scratch',a)]};R.mounted(pin,end['scratch']);G.need(R.qualification(a)==pin and R.original_seal(end['reference'])==seal,'qualification/seal drift');report['end']={k:t.check_start for k,t in end.items()};G.need(all(report['start'][k][z]==report['end'][k][z] for k in end for z in ('listener','identity','matchedBytesSHA256')),'end mount drift');report['guardVerified']=True;label=disposition(report['pairs']);report['result']=label;code={'no-material-trigger':0,'repeatable-material-trigger':1,'unmatched':2,'inconsistent':2}[label]
    except Exception as exc:report.update(result='quarantined',fatal=str(exc)[:600]);code=3
    save();print(report['result'],out/'receipt.json',flush=True);return code
from playwright.sync_api import TimeoutError as RTimeout
if __name__=='__main__':
    try:raise SystemExit(main())
    except Exception as ex:print('REFUSED:',ex,file=sys.stderr);raise SystemExit(3)
