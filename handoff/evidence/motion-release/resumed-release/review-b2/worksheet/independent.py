"""Offline differential QA. No browser creation, network, or shared-tree writes."""
import asyncio, base64, copy, gzip, hashlib, importlib.util, json, subprocess, sys, tempfile
from pathlib import Path
from types import SimpleNamespace as NS
from urllib.parse import urldefrag

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[4]; REPO=ROOT/'motion-integration'; FIX=HERE.parents[1]/'fix-worksheet'
BASE='6725852be1d5f5a761d16ecd5f57b5129a60dfad'; PATCH=FIX/'worksheet-first-document.patch'
SH='135683eab94f1f4ecadfbfea468c5d476cf1b7027bad35c26056db0784b53331'
SAMPLE=ROOT/'evidence/astra-r2/lab/original/performance/contact/run-01'
sha=lambda b:hashlib.sha256(b).hexdigest()
BODY=b'<html>exact</html>'; BAD=b'<html>stale</html>'; URL='http://127.0.0.1:50020/contact/?worksheet=qa#project-brief'; DEST=urldefrag(URL).url

def load(name,p):
    spec=importlib.util.spec_from_file_location(name,p); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m

def original(rel): return subprocess.check_output(['git','-C',str(REPO),'show',BASE+':tests/astro/'+rel])

def sample():
    logs=json.loads(gzip.open(SAMPLE/'devtoolslog.json.gz','rb').read()); top=next(e['params']['frame'] for e in logs if e['method']=='Page.frameNavigated' and 'parentId' not in e['params']['frame']); fid,lid,url=[top[k] for k in ('id','loaderId','url')]; events=[]
    with gzip.open(SAMPLE/'trace.json.gz','rb') as f:
        for line in f:
            if not any(n in line for n in [b'"name":"'+z+b'"' for z in [b'navigationStart',b'CommitLoad',b'ResourceSendRequest',b'ResourceReceiveResponse',b'ResourceFinish']]): continue
            e=json.loads(line.rstrip(b',\r\n')); a=e.get('args',{}); d=a.get('data',{}); name=e['name'];
            if ((name=='navigationStart' and (a.get('frame')==fid and d.get('navigationId')==lid)) or (name=='CommitLoad' and d.get('frame')==fid and d.get('url')==url) or d.get('requestId')==lid): events.append(e)
    assert len(events)==5; size=next(e['args']['data']['decodedBodyLength'] for e in events if e['name']=='ResourceFinish'); return events,(fid,lid),url,size

class Bus:
    def __init__(self): self.h={}; self.events=[]; self.record=False; self.loss=False; self.end_hook=None; self.log=[]
    async def new_browser_cdp_session(self): return self
    def on(self,n,fn): self.h[n]=fn
    async def detach(self): pass
    async def send(self,n,args=None):
        self.log.append(n)
        if n=='Target.getTargets': return {'targetInfos':[{'targetId':'source'}]}
        if n=='Tracing.start': self.record=True; return {}
        assert n=='Tracing.end' and self.record
        frozen=copy.deepcopy(self.events); self.record=False
        if self.end_hook: self.end_hook()
        self.h['Tracing.dataCollected']({'value':frozen}); self.h['Tracing.tracingComplete']({'dataLossOccurred':self.loss}); return {}
    def doc(self,loader,*,status=200):
        assert self.record
        for e in TEMPLATE:
            e=copy.deepcopy(e); a=e['args']; d=a['data']; n=e['name']; e['ts']+=len(self.events)*1000000
            if 'frame' in a: a['frame']='popup'
            if 'frame' in d:d['frame']='popup'
            if 'page' in d:d['page']='popup'
            if 'navigationId' in d:d['navigationId']=loader
            if 'requestId' in d:d['requestId']=loader
            if 'url' in d:d['url']=DEST
            if 'documentLoaderURL' in d:d['documentLoaderURL']=DEST
            if n=='ResourceFinish':d['decodedBodyLength']=len(BODY)
            if n=='ResourceReceiveResponse':d['statusCode']=status
            self.events.append(e)

class Page:
    def __init__(self):
        self.main_frame=object(); self.url=URL; self.context=self; self.h={}; self.log=[]; self.loader='first'; self.content=BODY; self.intervene=None; self.off=False; self.observed=[]
    def on(self,n,fn): self.h[n]=fn
    async def new_cdp_session(self,p): assert p is self; return self
    async def evaluate(self,q): return True if 'opener' in q else (1 if 'length' in q else [[DEST,'navigate',0,200,0,len(BODY)]])
    async def send(self,n,a=None):
        self.log.append(n)
        if n=='Page.getFrameTree':
            if self.intervene: fn,self.intervene=self.intervene,None;fn()
            return {'frameTree':{'frame':{'id':'popup','loaderId':self.loader,'url':URL,'mimeType':'text/html'}}}
        if n=='Target.getTargetInfo':return {'targetInfo':{'type':'page','targetId':'popup'}}
        if n=='Page.getNavigationHistory': return {'entries':[{'id':4,'url':URL,'transitionType':'link'}],'currentIndex':0}
        if n=='Network.emulateNetworkConditions': assert a['offline']; self.off=True
        elif n=='Page.getResourceContent':
            assert self.off and a=={'frameId':'popup','url':DEST};return {'base64Encoded':True,'content':base64.b64encode(self.content).decode()}
        else: assert n in ('Page.enable','Network.enable'), n
        return {}
    async def detach(self): pass

class Context:
    def __init__(self): self.h={}
    def on(self,n,fn): self.h[n]=fn
    def pair(self,page,loader,body=BODY,status=200,redirect=False,unreadable=False):
        r=NS(frame=page.main_frame,resource_type='document',is_navigation_request=lambda:True,method='GET',url=DEST,redirected_from='previous' if redirect else None,redirected_to=None,protocol_request_id=loader)
        async def read():
            page.observed.append(loader)
            if unreadable:raise ValueError('body evicted')
            return body
        s=NS(request=r,frame=r.frame,url=DEST,status=status,from_service_worker=False,headers={'content-type':'text/html'},body=read)
        self.h['request'](r);self.h['response'](s)

async def check(mod,kind,pair=False):
    ctx=Context(); page=Page(); bus=Bus(); w=mod.NavigationBodies(ctx,'http://127.0.0.1:50020'); traced=hasattr(w,'popup_mark'); mark=await w.popup_mark(bus) if traced else w.mark()
    if traced:bus.doc('first')
    if kind=='replace':
        page.content=BAD
        def swap():
            page.loader='second';page.content=BODY
            if traced:bus.doc('second')
            page.h['Page.frameNavigated']({'frame':{'id':'popup','loaderId':'second'}})
            if pair:ctx.pair(page,'second')
        page.intervene=swap
    elif kind=='unbound_pair':
        # One WRONG first commit and one good later HTTP response. The latter
        # has no renderer commit in the finite observation. No post-stop events.
        page.content=BAD;ctx.pair(page,'second')
    elif kind=='driver_fallback':
        page.content=BAD;ctx.pair(page,'first',body=base64.b64decode(DRIVER['results']['empty-unfulfilled']['body']))
    elif kind=='stop_pair':bus.end_hook=lambda:ctx.pair(page,'late',body=BAD)
    elif kind in ('bad','redirect','304','unreadable'):
        if pair:ctx.pair(page,'first',body=BAD if kind=='bad' else BODY,status=304 if kind=='304' else 200,redirect=kind=='redirect',unreadable=kind=='unreadable')
        else:page.content=BAD
    elif pair:ctx.pair(page,'first')
    try:
        r=await w.require(page,URL,BODY,mark,native_popup=True); result={'accepted':True,'receipt':r}
    except AssertionError as ex: result={'accepted':False,'reason':str(ex)}
    return {**result,'sampledLoader':page.loader,'pageContentSHA256':sha(page.content),'bodyReadFromRequest':page.observed,'pageCommands':page.log,'browserCommands':bus.log}

async def main(b,c,s):
    ph,ident,url,size=s; trace=c.PopupTrace(Bus()); trace._collect({'value':ph}); historical=trace.first_document(ident,url,size)
    rows={}
    for key,mod in [('base',b),('candidate',c)]:
        for case,pair in [('valid',False),('valid',True),('replace',False),('replace',True),('bad',False),('bad',True),('304',True),('redirect',True),('unreadable',True),('unbound_pair',True)]+([('stop_pair',False)] if key=='candidate' else []):
            rows[f'{key}/{case}/pair={pair}']=await check(mod,case,pair)
    assert all(rows[f'base/replace/pair={p}']['accepted'] and not rows[f'candidate/replace/pair={p}']['accepted'] for p in (False,True))
    assert all(rows[f'candidate/valid/pair={p}']['accepted'] for p in (False,True))
    assert all(not rows[f'candidate/{k}/pair={p}']['accepted'] for k,p in [('bad',False),('bad',True),('304',True),('redirect',True),('unreadable',True),('stop_pair',False)])
    mis=rows['candidate/unbound_pair/pair=True']; assert mis['accepted'] and mis['receipt']['firstDocument']['requestId']=='first' and mis['bodyReadFromRequest']==['second'] and mis['pageContentSHA256']==sha(BAD)
    cf=rows['candidate/driver_fallback/pair=True']=await check(c,'driver_fallback',True)
    assert cf['accepted'] and cf['receipt']['firstDocument']['requestId']=='first' and cf['receipt']['sha256']==sha(BODY) and cf['pageContentSHA256']==sha(BAD)
    return {'base':BASE,'patchSha256':SH,'driver':DRIVER,'historicalSchema':{'source':'evidence/astra-r2/lab/original/performance/contact/run-01/{trace,devtoolslog}.json.gz','notPopup':True,'bytes':size,'traceReceipt':historical},'expectedBodySHA256':sha(BODY),'rows':rows}

if __name__=='__main__':
    assert sha(PATCH.read_bytes())==SH and len(BAD)==len(BODY)
    import playwright, importlib.metadata
    bundle=Path(playwright.__file__).resolve().parent/'driver/package/lib/coreBundle.js'
    DRIVER=json.loads(subprocess.check_output(['node',str(HERE/'driver-body.cjs'),str(bundle)])); DRIVER['playwrightVersion']=importlib.metadata.version('playwright'); rr=DRIVER['results']
    assert base64.b64decode(rr['original']['body'])==BAD and not rr['fulfilled']['body'] and 'evicted' in rr['unreadable']['error']
    assert [v['name'] for v in rr['empty-unfulfilled']['calls']]==['Network.getResponseBody','Network.loadNetworkResource','IO.read','IO.close'] and base64.b64decode(rr['empty-unfulfilled']['body'])==BODY
    with tempfile.TemporaryDirectory(dir=HERE) as tmp:
        folder=Path(tmp)/'tests/astro'; folder.mkdir(parents=True); sys.path.insert(0,str(folder))
        for f in ('worksheet_first_browser.py','native_popup_witness_test.py','review_browser_support.py'): (folder/f).write_bytes(original(f))
        file=folder/'worksheet_first_browser.py'; b=load('base_guard',file)
        subprocess.run(['git','apply',str(PATCH)],cwd=tmp,check=True)
        for f in ('worksheet_first_browser.py','native_popup_witness_test.py'):assert (folder/f).read_text(encoding='utf8')==(FIX/f).read_text(encoding='utf8')
        c=load('candidate_guard',file); saved=sample(); TEMPLATE=saved[0]; proof=asyncio.run(main(b,c,saved)); (HERE/'controls.json').write_text(json.dumps(proof,indent=2)+'\n',encoding='utf8')
        for k,v in proof['rows'].items(): print(k, 'ACCEPT' if v['accepted'] else 'REJECT',v.get('reason',''),v['bodyReadFromRequest'])
        print('schema',proof['historicalSchema'],'patch',SH)
