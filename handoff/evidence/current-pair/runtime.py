"""FUTURE, opt-in collector. No CLI; pair.py supplies separately approved UI and package receipts. No starts/builds."""
import base64,contextlib,gzip,ipaddress,json,math,os,shutil,socket,subprocess,sys,time
from pathlib import Path
import admission as A
BATCH='NT-ASTRO-1128-current-pair';CHROME='158.0.8127.88';NORMAL=18000;LONG=45000

def schedule():
 for n in range(1,6):
  for ix,s in enumerate(A.ROUTES):
   for role in (('original','candidate') if (n+ix)%2 else ('candidate','original')):yield role,s,n

def kernel_args(origin,sink,netlog,original):
 A.need(origin in A.ORIGINS.values() and 1024<=sink<=65535,'invalid outbound guard');args=[a for a in original if not a.startswith(('--proxy-server=','--proxy-bypass-list=','--log-net-log='))];return args+[f'--proxy-server=http://127.0.0.1:{sink}',f'--proxy-bypass-list=<-loopback>;{origin}','--dns-prefetch-disable','--disable-features=Prerender2,SpeculationRulesPrefetchFuture,SpeculationRulesPrerender','--disable-quic',f'--log-net-log={netlog}','--net-log-capture-mode=Default']
def socket_audit(log,target,sink):
 names={v:k for k,v in log['constants']['logEventTypes'].items()};endpoints=set();target_seen=False
 def walk(v):
  if isinstance(v,str):yield v
  elif isinstance(v,list):
   for a in v:yield from walk(a)
  elif isinstance(v,dict):
   for a in v.values():yield from walk(a)
 for event in log['events']:
  typ=names.get(event['type'],'');p=event.get('params',{});
  if typ not in ('TCP_CONNECT_ATTEMPT','TCP_CONNECT','UDP_CONNECT','UDP_CONNECTED','QUIC_SESSION_PACKET_SENT','SOCKET_ALIVE'):continue
  for k in ('address','address_list','remote_address','peer_address'):
   for v in walk(p.get(k,[])):
    if not isinstance(v,str) or ':' not in v:continue
    host,_,port=v.rpartition(':');host=host.strip('[]');A.need(host=='127.0.0.1' and port.isdigit() and int(port) in (target,sink),'out-of-scope socket endpoint in NetLog');endpoints.add(v);target_seen|=int(port)==target
 A.need(target_seen,'NetLog lacks actual target socket; fail closed');return {'ipSocketAttemptEndpoints':sorted(endpoints),'expectedVisitorPort':target,'closedProxyPort':sink,'noNonloopbackEndpoints':True}

def bind_guard():
 # A bound, never-listening exclusive socket cannot forward traffic or be taken by another listener.
 s=socket.socket(socket.AF_INET,socket.SOCK_STREAM);s.setsockopt(socket.SOL_SOCKET,socket.SO_EXCLUSIVEADDRUSE,1);s.bind(('127.0.0.1',0));return s

def qstats(xs):
 a=sorted(v for v in xs if isinstance(v,(int,float)) and math.isfinite(v));n=len(a)
 def q(p):
  if not n:return None
  k=(n-1)*p;lo=math.floor(k);hi=math.ceil(k);return a[lo]+(a[hi]-a[lo])*(k-lo)
 return {'n':n,'missing':len(xs)-n,'min':q(0),'q1':q(.25),'median':q(.5),'q3':q(.75),'iqr':q(.75)-q(.25) if n else None,'max':q(1)}
def identity(m):return {r:(v['listener'],{s:h['sha256'] for s,h in v['routes'].items()},{s:h['sha256'] for s,h in v['assets'].items()},v.get('buildId',v.get('packageSha256'))) for r,v in m['packages'].items()}

def collect(z,path,pf):
 from pair import ready,protocol_hash
 approved,p=ready(path);A.need(approved==z,'approval changed');A.not_interim(z['candidate']);A.need(pf['packages']['candidate']['buildId']==z['candidate']['buildId'],'candidate preflight mismatch');A.guard_tools();sys.path.append(str(A.SCRIPTS));from playwright.sync_api import sync_playwright
 import importlib.metadata,lab,visual,isolation
 A.need(importlib.metadata.version('playwright')=='1.62.0' and lab.CHROME.is_file() and lab.ROUTES==A.ROUTES,'browser/protocol prerequisite mismatch');A.need(isolation.LOCK.resolve()==(A.E/'astra-r2/browser-lab.lock').resolve(),'shared lock mismatch');tag=z['candidate']['reviewId']+'-'+str(time.time_ns());out=A.H/'cohorts'/tag;out.mkdir(parents=True,exist_ok=False);A.put(out/'admission-start.json',pf);A.put(out/'authorization.json',{'readyFile':str(p.relative_to(A.H)),'readySha256':A.dh(p),'decision':z,'protocolSha256':protocol_hash()});rt=out/'.runtime';rt.mkdir();os.environ.update({k:str(rt) for k in ('TMPDIR','TEMP','TMP')});os.environ.update(PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD='1',LAB_LOCK_WAIT_S='45');end=time.monotonic()+7200;acc=[];visuals=[];base_device=lab.device;orig_args=list(lab.ARGS);cap=z['futureOutputBudgetBytes'];pinned=identity(pf);seed={};sizes={}
 for role,item in pf['packages'].items():
  root=A.safe_relative(A.ROOT,item['listener']['mountedRoot']);src=root/'client';allowed=set(A.ROUTES.values());exts={'.js','.mjs','.css','.png','.jpg','.jpeg','.webp','.avif','.svg','.woff','.woff2','.ttf','.mp4','.webm','.gif','.vtt','.ico','.glb','.gltf','.bin','.ktx2','.hdr','.wasm','.webmanifest','.json'}
  for f in src.rglob('*'):
   if f.is_file() and f.suffix.lower() in exts:
    n='/'+f.relative_to(src).as_posix();
    if A.safe_path(n):allowed.add(n)
  seed[role]=(root,allowed,A.load(A.safe_relative(A.E,z['candidate']['previewReceipt'])) if role=='candidate' else {})
 def headroom():
  A.need(time.monotonic()<end,'2h collection budget reached');used=sum(f.stat().st_size for f in out.rglob('*') if f.is_file());A.need(used+128*1024**2<cap and shutil.disk_usage(out).free>512*1024**2,'output budget or disk headroom exhausted; raw partial retained')
 def check_route(role,slug):
  row=pf['packages'][role];root,allowed,pr=seed[role];origin=row['origin'];A.need(A.listener(role,root,pr)==row['listener'],'listener/mount drift');h=row['routes'][slug];b,_=A.get(role,origin,h['path'],allowed);A.match_body(b,h['sha256'],'current document');
  for key in h['linkedLocalJSAndCSS']:
   b,_=A.get(role,origin,key,allowed);A.match_body(b,row['assets'][key]['sha256'],'current linked asset')
 def with_device(role,slug,d):
  @contextlib.contextmanager
  def device(pw,origin,w,perf):
   root,allowed,pr=seed[role];A.require_origin(role,origin);doc=pf['packages'][role]['routes'][slug];net=d/'chrome-netlog.json'; replies=[];docids=[];violations=[];syn=[]
   with bind_guard() as sock:
    sink=sock.getsockname()[1];lab.ARGS=kernel_args(origin,sink,net,orig_args);lab.allowed=lambda declared,u,m:declared==origin and A.allow_request(role,u,m,allowed)
    try:
     with base_device(pw,origin,w,perf) as info:
      pg,cd,blocked,errors,version=info;A.need(version==CHROME,'Chrome differs from protocol pin');methods={};cd.on('Network.requestWillBeSent',lambda e:methods.__setitem__(e['requestId'],e['request']['method']))
      def reply(e):
       r=e['response'];url=r['url'];meth=methods.get(e['requestId']);
       if not A.allow_request(role,url,meth,allowed) or r.get('remoteIPAddress') not in ('127.0.0.1',) or r.get('fromDiskCache') or r.get('fromServiceWorker') or r.get('fromPrefetchCache') or r['status']==304:violations.append((url,meth,r.get('remoteIPAddress')))
       replies.append((url,r['status']));
       if e['type']=='Document' and url==origin+doc['path'] and r['status']==200:docids.append(e['requestId'])
      cd.on('Network.responseReceived',reply);yield info
      A.need(not violations and len(docids)==1,'browser policy/document violation');body=cd.send('Network.getResponseBody',{'requestId':docids[0]});bytes_=base64.b64decode(body['body']) if body['base64Encoded'] else body['body'].encode('utf8');A.match_body(bytes_,doc['sha256'],'actual Chrome document');A.put(d/'browser-identity.json',{'role':role,'route':slug,'sha256':A.sha(bytes_),'expected':doc['sha256'],'replies':len(replies),'denied':len(blocked),'origin':origin})
     audit=socket_audit(A.load(net),int(origin.rsplit(':',1)[1]),sink);A.put(d/'socket-audit.json',audit)
     with net.open('rb') as i,gzip.open(net.with_suffix('.json.gz'),'wb',compresslevel=2) as o:shutil.copyfileobj(i,o)
     net.unlink()
    finally:lab.ARGS=orig_args
  return device
 def visit(pw,role,slug,n,mode,cut):
  headroom();root=out/mode/role/slug/(str(n) if mode=='visual' else ('pilot' if n==0 else f'run-{n:02}'));row=pf['packages'][role];uri=row['origin'];contract=row['routes'][slug]
  for attempt in (1,2):
   d=root/f'attempt-{attempt}';d.mkdir(parents=True,exist_ok=False)
   for probe in range(1,5):
    with isolation.browser_slot(d/'admission',probe):
     check_route(role,slug);a=isolation.cpu_snapshot();time.sleep(3);ad=isolation.cpu_delta(a,isolation.cpu_snapshot());A.put(d/f'admission/cpu-{probe}.json',ad)
     if not ad['contentionFlag']:
      lab.device=with_device(role,slug,d);lab.WINDOW_MS=cut
      if mode=='visual':
       visual.visual_run(pw,uri,slug,contract['path'],d,n,lab.device,A.put,A.utc);ph=A.load(d/'phases.json');A.need(len(ph['captures'])==4 and not ph['signals'],'visual incomplete/landmark mismatch; retain actual images');visuals.append({'role':role,'slug':slug,'width':n,'phases':len(ph['captures']),'path':d.relative_to(out).as_posix()});return None
      lab.perf_run(pw,uri,slug,contract['path'],d,n);raw=A.load(d/'raw.json');raw.update(batch=BATCH,role=role,targetMs=cut,cohort=tag);A.put(d/'raw.json',raw);env=dict(os.environ);env.pop('LIGHTHOUSE_DIR',None);env.pop('NODE_OPTIONS',None);m=json.loads(subprocess.check_output(['node',str(A.H/'score.mjs'),'paired',role,str(d),str(cut)],env=env,text=True,timeout=90));m.update(role=role,slug=slug,number=n,series=mode,inlineExecutableSourceBytes=contract['inlineExecutableSourceBytes'],inlineExecutableScriptCount=contract['inlineExecutableScriptCount'],capturePath=d.relative_to(out).as_posix(),retained=not raw['hostCPU']['contentionFlag']);A.put(d/'metrics.json',m)
      if m['retained']:
       if n:acc.append(m)
       return m
      break
    if probe<4:time.sleep(10)
   else:raise RuntimeError('admission remained >=25% external CPU; batch stopped')
  raise RuntimeError('two contaminated captures; partial batch retained, no replacement by best timing')
 def verify_full(label):
  fresh=A.check(z['candidate']);A.put(out/(label+'.json'),fresh);A.need(identity(fresh)==pinned,'identity drift: quarantine cohort')
 def save_status(status,reason=''):
  summary={}
  for mode in ('primary18','home45'):
   rows=[r for r in acc if r['series']==mode];summary[mode]={}
   for side in A.ORIGINS:
    summary[mode][side]={}
    for s in (A.ROUTES if mode=='primary18' else ['home']):
     rr=[r for r in rows if r['role']==side and r['slug']==s];summary[mode][side][s]={'visits':len(rr),'planned':5,'notCollected':5-len(rr),'metrics':{k:qstats([r[k] for r in rr]) for k in ('jsEncodedBodyBytes','jsWireBytes','inlineExecutableSourceBytes','lcpMs','cls','tbtMs')}}
  A.put(out/'result.json',{'status':status,'reason':reason,'protocolSha256':protocol_hash(),'original':A.PKG,'candidate':z['candidate'],'notASpeedupClaim':True,'primaryVisits':sum(r['series']=='primary18' for r in acc),'fallbackVisits':sum(r['series']=='home45' for r in acc),'summary':summary,'visits':acc,'visualGroups':visuals,'finishedUTC':A.utc()})
 try:
  with sync_playwright() as pw:
   for side,s,n in schedule():visit(pw,side,s,n,'primary18',NORMAL)
   verify_full('post-primary');homes=[r for r in acc if r['slug']=='home' and r['series']=='primary18'];A.need(len(homes)==10,'primary home slots missing');
   if any(r['tbtMs'] is None for r in homes):
    pilots=[visit(pw,role,'home',0,'home45',LONG) for role in A.ORIGINS];
    if all(r['tbtMs'] is not None for r in pilots):
     for side,s,n in schedule():
      if s=='home':visit(pw,side,s,n,'home45',LONG)
    else:A.put(out/'home45/pilot-stop.json',{'reason':'At least one clean feasibility pilot was censored; no matched long subset or proxy reported.'})
   for width in (390,768,1440):
    for s in A.ROUTES:
     for side in A.ORIGINS:visit(pw,side,s,width,'visual',NORMAL)
  verify_full('admission-end');A.need(len(visuals)==36,'paired visual set incomplete');save_status('collection-ended; inspect missing observations and visual evidence')
 except BaseException as exc:save_status('quarantined-or-incomplete; no paired acceptance',str(exc));raise
 finally:lab.device=base_device;lab.ARGS=orig_args
if __name__=='__main__':raise SystemExit('Refused: use pair.py --collect --ready <owner-provided later receipt>')
