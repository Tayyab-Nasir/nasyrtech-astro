"""Lossless compositor frames, matched by source and a common one-frame PTS bracket, never by pixels."""
import base64,hashlib,io,math
from PIL import Image
from visual_pair import SIZES,alignment

# Limits are acquisition caps, not extensions of the old qualification window.
MAX_FRAMES=40; MAX_ENCODED=48*1024*1024

def num(x): return type(x) in (int,float) and math.isfinite(x)

def bracket(lo,hi,meta,w,h,dpr,path):
    # Chromium Page.screencastFrame.metadata.timestamp: Unix seconds at frame swap.
    # rVFC times are relative to performance.timeOrigin, converted in-page to epoch ms.
    if not num(meta.get('timestamp')): return None
    t=meta['timestamp']*1000
    if any(meta.get(k)!=v for k,v in dict(offsetTop=0,pageScaleFactor=1,deviceWidth=w,deviceHeight=h,scrollOffsetX=0,scrollOffsetY=0).items()):return None
    if not all(num(row.get(k)) for row in (lo,hi) for k in ('n','pts','submitted','display','callback','observed')):return None
    if not 0<hi['display']-lo['display']<=50:return None  # refuse a compositor stall, even with adjacent PTS
    if hi['n']!=lo['n']+1 or not 4<=lo['pts']<=4.10 or not 0<hi['pts']-lo['pts']<=.042:return None
    # Exclude boundaries and callbacks that arrived late. Do not interpolate a media clock,
    # infer an exact visible video frame or use the host time when the PNG was received.
    if not (max(lo['observed'],lo['callback'],lo['display'],lo['submitted']) < t < min(hi['callback'],hi['display'],hi['submitted'],hi['observed'])):return None
    expected='/videos/ambient/hero-'+('desktop' if w==1440 else 'mobile')+'.mp4'
    for row in (lo,hi):
        x=row['w'];d=row['data'];trace=x.get('wordTrace',[])
        if not (row['clockOK'] and row['generation'] and row['filmVisible'] and x.get('source')==expected and x.get('frame')==row['pts'] and x.get('word')=='inspire' and 'matter' in trace and len(trace)>3 and trace[-1]=='inspire' and x.get('settled') and x.get('playing') and x.get('framesAdvanced') and not x.get('intro') and not x.get('inert') and x.get('motion')=='on'):return None
        if not (d['path']==path and d['viewport']==[w,h,dpr] and d['visibility']=='visible' and d['fonts']=='loaded' and not d['reduced'] and d['touch']==(w!=1440) and d['anchor'] and d['anchor']['visible'] and d['scroll']==0):return None
    if lo['w']['wordTrace']!=hi['w']['wordTrace'] or lo['data']!=hi['data']:return None
    film=dict(word='inspire',source=expected,playing=True,framesAdvanced=True,preFrame=lo['pts'],postFrame=hi['pts'])
    return None if alignment(film,film) else film

def select_pair(a,b):
    def choices(s):
        if s.get('errors') or not s.get('shot'):return []
        valid=[]
        for x in [s,*s.get('frameChoices',[])]:
            try:
                z=x['stream']; state=x['state']; w,h,dpr=state['viewport']
                if w not in (768,1440) or (h,dpr)!=SIZES[w] or z['kind']!='Page.screencastFrame' or z['swap']!=z['metadata']['timestamp'] or not x['shot'] or x['errors']:continue
                lo=dict(z['lo'],w=x['before'],data=state);hi=dict(z['hi'],w=x['after'],data=x['stateAfter'])
                f=bracket(lo,hi,z['metadata'],w,h,dpr,'/')
                if f and f==x['film']:valid.append(x)
            except (KeyError,TypeError,ValueError):continue  # incomplete observation is never a match
        return valid
    def key(x):return tuple(x['film'][k] for k in ('source','preFrame','postFrame'))
    for left in sorted(choices(a),key=key):
        for right in choices(b):
            if key(left)==key(right) and not alignment(left['film'],right['film']):return left,right,[]
    return a,b,['no common qualified compositor/decoded-film bracket']

def capture_stream(p,cd,slug,w,step,folder,cond,path,realfonts):
    name,selector,marks,_=step;h,dpr=SIZES[w]; events=[]; total=0; faults=[]
    # Short bounded burst on first natural passage only. No retry or alternate landmark.
    p.wait_for_function('window.__pairedQA.lastFrame>=3.80 && window.__pairedQA.lastFrame<3.95',timeout=8500)
    p.wait_for_function(cond,timeout=2200)
    p.evaluate('spec=>{const o=window.__pairedQA;o.stream={rows:[],video:o.video,spec}}',{'selector':selector,'marks':marks})
    def received(ev):
        nonlocal total
        try:
            data=ev['data']; total+=len(data)
            if len(events)>=MAX_FRAMES or total>MAX_ENCODED:
                if not faults:faults.append('burst capacity exceeded')
            else:events.append((ev['metadata'],data))
        finally:cd.send('Page.screencastFrameAck',{'sessionId':ev['sessionId']})
    cd.on('Page.screencastFrame',received)
    try:
        cd.send('Page.startScreencast',{'format':'png','maxWidth':w,'maxHeight':h,'everyNthFrame':1})
        try:p.wait_for_function('window.__pairedQA.lastFrame>=4.20',timeout=1800)
        finally:cd.send('Page.stopScreencast')
    finally:
        cd.remove_listener('Page.screencastFrame',received)
        rows=p.evaluate('()=>{const o=window.__pairedQA; const rows=o.stream.rows;o.stream=null;return rows}')
    if faults or not p.evaluate(cond):raise ValueError('film cue unavailable: '+str(faults or ['hero no longer settled']))
    fonts={s:realfonts(cd,s) for s in dict.fromkeys(['h1','.site-header .wordmark',selector])}
    samples=[];seen=set()
    for meta,encoded in sorted(events,key=lambda e:e[0].get('timestamp') or 0):
        for lo,hi in zip(rows,rows[1:]):
            f=bracket(lo,hi,meta,w,h,dpr,path)
            if not f or lo['pts'] in seen:continue
            raw=base64.b64decode(encoded,validate=True)
            with Image.open(io.BytesIO(raw)) as im:
                if im.format!='PNG' or im.size!=(w,h):continue
                im.verify()
            seen.add(lo['pts']);file=folder/(slug+'-'+name+'-stream-'+str(lo['n'])+'.png');file.write_bytes(raw)
            times=lambda r:{k:r[k] for k in ('pts','n','submitted','display','callback','observed','clockOK','generation','filmVisible')}
            samples.append({'name':name,'errors':[],'shot':file.relative_to(folder.parent).as_posix(),'sha256':hashlib.sha256(raw).hexdigest(),'before':lo['w'],'after':hi['w'],'state':dict(lo['data'],platformFonts=fonts),'stateAfter':dict(hi['data'],platformFonts=fonts),'film':f,'stream':{'kind':'Page.screencastFrame','swap':meta['timestamp'],'metadata':meta,'lo':times(lo),'hi':times(hi)}})
    if not samples:raise ValueError('no qualified PNG in actual frame-swap / decoded-callback bracket; events=%d callbacks=%d'%(len(events),len(rows)))
    return dict(samples[0],frameChoices=samples[1:])
