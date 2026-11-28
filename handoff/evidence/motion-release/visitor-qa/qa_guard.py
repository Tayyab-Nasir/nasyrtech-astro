"""Visitor QA admission & Windows browser guard. No builds, remote operations, or shared API calls."""
import contextlib, hashlib, http.client, importlib.metadata, json, os, re, shutil, socket, sys, tempfile, uuid
from collections import Counter
from pathlib import Path
from urllib.parse import parse_qsl, unquote, urlsplit
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent; E=HERE.parents[1]; ROOT=E.parent; REF=ROOT/'reference/92e3337'; R2=E/'astra-r2/journeys'; LOCK=R2.parent/'browser-lab.lock'
sys.path[:0]=[str(E/'current-pair'),str(R2)]; import admission as A
from r2_support import browser_lock
from runtime import bind_guard, socket_audit
import psutil
from playwright.sync_api import sync_playwright
CHROME=Path('C:/Program Files/Google/Chrome/Application/chrome.exe'); CHASH='c1d2873147c9a28809e7883b13cbd140356920d50602d857e19c687e020e7373'; VERSION='158.0.8127.88'
PINS={'booking-contracts.mjs':'4f6e4918b1de427f2dd8f680f7bbf372e6873323700a8e4a6b410799a6ed49ee','isolated-gateway.cjs':'c5b62f7dd4c125f7c189d0edc9aa51d4823037a2cfd83386e4b2ed910bc05feb','journeys.py':'97695821b145851d7572e42f9f48a42801e40ef9cefe88512debf83d527cbb14','r2_cases.py':'660049d6b1dd127924b16a1d3802ff72749ee8bbd3579f5d7051ec4fef23d2fe','r2_support.py':'9fc31e6dfa124cea79b7bc1979f255cb376b712641cdfc699221ef458ca6b81b','run.py':'ccbb2155663469ffd36ac21fc56e293033c9c9261a449745704ea54e3fc4a5c7'}
MISSING='/visitor-qa-not-a-real-page/'; EXTS=set('.js .mjs .css .png .jpg .jpeg .webp .avif .svg .woff .woff2 .ttf .mp4 .webm .gif .vtt .ico .glb .gltf .bin .ktx2 .hdr .wasm .webmanifest .json .xlsx .pdf .csv .docx .txt'.split()); QUERY=set('service category market offering package utm_source utm_medium utm_campaign worksheet'.split()); need=A.need; sha=A.sha; dh=A.dh; utc=A.utc; load=A.load

def measured(value):
 # parseFloat(computedStyle.top) of a nonsticky interim is NaN (CSS auto), not 0px. Preserve the distinction in strict JSON.
 import math
 if isinstance(value,float) and not math.isfinite(value):return {'notNumeric':str(value)}
 if isinstance(value,(list,tuple)):return [measured(x) for x in value]
 if isinstance(value,dict):return {k:measured(x) for k,x in value.items()}
 return value

def save(p,data):
 p=Path(p).resolve();need(p.is_relative_to(HERE),'unowned output');p.parent.mkdir(parents=True,exist_ok=True);t=p.with_name(p.name+'.writing');t.write_text(json.dumps(measured(data),ensure_ascii=True,indent=2,allow_nan=False)+'\n',encoding='utf8');os.replace(t,p)

def cleanenv(tmp):
 keep={'PATH','PATHEXT','SYSTEMROOT','WINDIR','COMSPEC','LOCALAPPDATA','PROGRAMFILES','PROGRAMFILES(X86)','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS','SYSTEMDRIVE','APPDATA','PROGRAMDATA','ALLUSERSPROFILE'}; env={k:v for k,v in os.environ.items() if k.upper() in keep};env.update(TEMP=str(tmp),TMP=str(tmp),TMPDIR=str(tmp),PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD='1',CLOUDFLARE_CF_FETCH_ENABLED='false',WRANGLER_SEND_METRICS='false',NO_COLOR='1',NODE_ENV='test');return env

def base_args(p):
 p.add_argument('--target',required=True,choices=['reference','interim','scratch']);p.add_argument('--port',type=int,help='identified scratch workerd on an explicit private IPv4 loopback port (not 4870..4873)');p.add_argument('--package',type=Path);p.add_argument('--source',type=Path);p.add_argument('--revision');p.add_argument('--build-id');p.add_argument('--lock-wait',type=int,default=25)

def safe_origin(port):need(type(port)==int and 1024<=port<=65535 and port!=4870,'legacy/invalid port');return 'http://127.0.0.1:'+str(port)
def httpget(port,path):
 need(A.safe_path(path),'unsafe identity path');c=http.client.HTTPConnection('127.0.0.1',port,timeout=8)
 try:
  c.request('GET',path,headers={'Accept-Encoding':'identity','Connection':'close'});r=c.getresponse();body=r.read(20*1024*1024+1);need(len(body)<=20*1024*1024 and r.getheader('Content-Encoding','identity') in ('','identity'),'unbounded/encoded body');return r.status,body
 finally:c.close()

def migration_hashes(folder):return {p.name:dh(p) for p in sorted(folder.glob('*.sql'))}
class Target:
 def __init__(self,args):
  self.role=args.target;need(0<=args.lock_wait<=90 and __debug__,'bad lock bound or Python -O');self.wait=args.lock_wait
  if self.role=='scratch':
   need(all([args.port,args.package,args.source,args.revision,args.build_id]) and args.port not in (4870,4871,4872,4873),'scratch needs a distinct named port, source, package, revision and build ID');self.port=args.port;self.base=safe_origin(args.port);self.pkg=args.package.resolve();self.src=args.source.resolve();need(self.pkg.is_relative_to(ROOT) and self.src.is_relative_to(ROOT) and self.src not in (REF,ROOT/'site') and not self.pkg.is_relative_to(REF) and not self.pkg.is_relative_to(ROOT/'site/.astro-local'),'scratch must be a distinct build under migration scope');need(re.fullmatch('[0-9a-f]{40}',args.revision) and re.fullmatch('[0-9a-f]{64}',args.build_id),'malformed pin');br=load(self.pkg/'server/local-preview.json');need(br['sourceRevision']==args.revision and br['buildId']==args.build_id and br['sourceDirtyAtBuild'] is False and br['host']=='127.0.0.1' and br['scope']=='loopback-only-production-build','unidentified/dirty build');need(args.build_id!=A.INTERIM['buildId'] and args.revision!=A.INTERIM['sourceRevision'],'interim masquerading as integrated');need(A.git(self.src,'rev-parse','HEAD').decode().strip()==args.revision and not A.git(self.src,'status','--porcelain','--untracked-files=no').strip(),'source must match a clean committed scratch build');art={'clientTree':A.tree(self.pkg/'client'),'workerSha256':dh(self.pkg/'server/index.js'),'migrations':A.tree(self.pkg/'server/drizzle'),'wranglerSha256':dh(self.pkg/'server/wrangler.json')};A.verify_artifact(art,br,{'buildId':args.build_id});self.id={'sourceRevision':args.revision,'buildId':args.build_id,'workerSha256':art['workerSha256']};self.preview=None
  else:
   need(not any([args.port,args.package,args.source,args.revision,args.build_id]),'shared targets take no overrides');self.pair=load(HERE/'initial-identity.json')['packages'];key='original' if self.role=='reference' else 'candidate';self.item=self.pair[key];self.pkg=(ROOT/self.item['listener']['mountedRoot']).resolve();self.base=self.item['origin'];self.port=urlsplit(self.base).port;self.src=REF if self.role=='reference' else ROOT/'site';self.id={k:self.item[k] for k in ('sourceRevision','packageSha256','buildId','reviewId','workerSha256') if k in self.item};self.preview={} if key=='original' else load(E/A.INTERIM['previewReceipt']);need((self.port,self.id['sourceRevision'])==((4873,A.REV) if key=='original' else (4871,A.INTERIM['sourceRevision'])),'unexpected pinned target')
  self.client=self.pkg/'client';self.worker=self.pkg/'server/index.js';self.schema=self.pkg/'.openai/drizzle' if self.role=='reference' else self.pkg/'server/drizzle';need(dh(self.worker)==self.id['workerSha256'],'Worker drift');self.schemaHashes=migration_hashes(self.schema);need(len(self.schemaHashes)==11 and self.schemaHashes==migration_hashes(REF/'drizzle'),'schema differs from the 11 current original migrations');self.routes={r['path']:r['kind'] for r in load(self.client/'route-manifest.json')};original_routes=load(Path(load(E/'current-reference/package.json')['visitor_assets'])/'route-manifest.json');need(len(self.routes)==178 and self.routes=={r['path']:r['kind'] for r in original_routes},'current canonical URL/family set changed');self.allowed=set(self.routes)|{MISSING}|{s for f in self.client.rglob('*') if f.is_file() and f.suffix.lower() in EXTS and A.safe_path(s:='/'+f.relative_to(self.client).as_posix())};self.check_start=self.verify()
  if self.role=='reference':need(self.id.get('packageSha256')==A.PKG and self.id['workerSha256']==load(E/'current-reference/package.json')['private_server_entry_sha256'],'wrong sealed original package or worker')
  elif self.role=='interim':need(all(self.id.get(k)==A.INTERIM[k] for k in ('buildId','reviewId','sourceRevision','workerSha256')),'interim receipt pin drift')
  else:
   config=load(self.pkg/'server/local-preview.json');blob=A.git(self.src,'cat-file','blob',self.id['sourceRevision']+':worker/index.ts');need(config.get('source')=='worker/index.ts' and config.get('sourceSha256') in (sha(blob),sha(blob.replace(b'\r\n',b'\n').replace(b'\n',b'\r\n'))),'scratch worker source hash differs from committed source');need(len(load(self.client/'route-manifest.json'))==178,'duplicate scratch manifest rows')
 def disk(self,path):return self.client/'404.html' if path==MISSING else self.client/path.strip('/')/'index.html' if path in self.routes else self.client/unquote(path).lstrip('/')
 def listener(self):
  if self.role!='scratch':return A.listener('original' if self.role=='reference' else 'candidate',self.pkg,self.preview)
  procs=[c for c in psutil.net_connections('tcp') if c.status=='LISTEN' and c.laddr.port==self.port];need(len(procs)==1 and procs[0].laddr.ip=='127.0.0.1','not one private scratch listener');p=psutil.Process(procs[0].pid);need(p.name().lower()=='workerd.exe' and Path(p.cwd()).resolve()==(self.pkg/'server').resolve(),'scratch visitor must be the workerd mounted on this exact server folder');return {'pid':p.pid,'created':p.create_time(),'mountedRoot':str(self.pkg),'address':self.base}
 def verify(self):
  listener=self.listener();need(self.role=='scratch' or listener==self.item['listener'],'listener differs from identified mount');docs=['/','/resources/sports-club-website-redesign/'];assets=set();out={}
  for path in docs:
   status,data=httpget(self.port,path);need(status==200 and sha(data)==dh(self.disk(path)),'mount identity failed: '+path);out[path]=sha(data);h=A.HTML();h.feed(data.decode('utf8'));h.close();assets.update(u for u in h.links if u.startswith('/') and u in self.allowed)
  if self.role!='scratch':need(out['/']==self.item['routes']['home']['sha256'],'homepage differs from accepted pin')
  need(assets,'no mounted JS/CSS');
  for path in sorted(assets):
   status,b=httpget(self.port,path);need(status==200 and sha(b)==dh(self.disk(path)),'entry digest mismatch: '+path);out[path]=sha(b)
  return {'at':utc(),'origin':self.base,'identity':self.id,'listener':listener,'matchedBytesSHA256':out,'migrations':self.schemaHashes}
 def permit(self,origin,url,method):
  u=urlsplit(url);return (method=='GET' and origin==u.scheme+'://'+u.netloc and not u.username and not u.password and A.safe_path(u.path) and u.path in self.allowed and (not u.query or u.path in self.routes and len(u.query)<=6000 and all(k in QUERY for k,v in parse_qsl(u.query,keep_blank_values=True))))

def tools():
 need(os.name=='nt' and LOCK.is_file() and LOCK.stat().st_size==1,'original 1-byte Windows lock missing');need(dh(CHROME)==CHASH and importlib.metadata.version('playwright')=='1.62.0','unpinned browser or Playwright');
 for n,h in PINS.items():need(dh(R2/n)==h,'frozen journey input drift: '+n)

def run_folder(label):
 need(re.fullmatch('[a-z0-9-]+',label),'invalid label');p=HERE/'runs'/(label+'-'+str(uuid.uuid4())[:8]);p.mkdir(parents=True,exist_ok=False);return p

@contextlib.contextmanager
def browser(t,origin,report,out,wait=25):
 tools();u=urlsplit(origin);port=u.port;need(origin==safe_origin(port) and (origin==t.base or port not in (4870,4871,4872,4873)),'browser target mismatch');tmp=out/('.runtime-'+uuid.uuid4().hex[:6]);tmp.mkdir();net=tmp/'net.json';env=cleanenv(tmp);orig={k:os.environ.get(k) for k in ('TEMP','TMP','TMPDIR','PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD')};os.environ.update({k:env[k] for k in orig});report['browserExecutable']={'path':str(CHROME),'sha256':CHASH,'requiredVersion':VERSION};slot={};report.setdefault('locks',[]).append(slot)
 try:
  with bind_guard() as sock,browser_lock(LOCK,slot,wait),sync_playwright() as pw:
   sink=sock.getsockname()[1];args=[f'--proxy-server=http://127.0.0.1:{sink}',f'--proxy-bypass-list=<-loopback>;{origin}','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--dns-prefetch-disable','--disable-quic','--disable-background-networking','--disable-component-update','--disable-sync','--disable-domain-reliability','--disable-client-side-phishing-detection','--disable-breakpad','--disable-crash-reporter','--no-first-run','--no-pings','--enable-features=EnableIPv6ReachabilityOverride,kEnableIPv6ReachabilityOverride','--force-webrtc-ip-handling-policy=disable_non_proxied_udp','--disable-features=Prerender2,SpeculationRulesPrefetchFuture,SpeculationRulesPrerender',f'--log-net-log={net}','--net-log-capture-mode=Default'];b=pw.chromium.launch(headless=True,executable_path=str(CHROME),args=args,env=env,downloads_path=str(tmp),timeout=25000)
   try:need(b.version==VERSION,'Chrome version drift: '+b.version);yield b
   finally:b.close()
  nl=load(net);names={v:k for k,v in nl['constants']['logEventTypes'].items()};events=Counter();
  for ev in nl['events']:
   typ=names.get(ev['type'],'');pp=ev.get('params',{});
   if typ in ('TCP_CONNECT_ATTEMPT','TCP_CONNECT','UDP_CONNECT','UDP_CONNECTED','QUIC_SESSION_PACKET_SENT','SOCKET_ALIVE'):
    for key in ('address','address_list','remote_address','peer_address'):
     if key in pp:events[(typ,key,str(pp[key]))]+=1
  report.setdefault('netEndpoints',[]).append({'target':port,'sink':sink,'events':[{'type':k,'key':s,'address':a,'events':n} for (k,s,a),n in events.items()]});network_types={names.get(x['type'],'') for x in nl['events']};ids={ev['source']['id'] for ev in nl['events'] if names.get(ev['type'])=='UDP_CONNECT' and ev.get('params',{}).get('address')=='[2001:4860:4860::8888]:443'};sub=[{'type':names.get(x['type']),'phase':x['phase'],'id':x['source']['id'],'params':x.get('params',{})} for x in nl['events'] if x['source']['id'] in ids];report.setdefault('chromiumRouteProbes',[]).append({'sources':sub,'udpTrafficEvents':sorted(k for k in network_types if ('UDP_' in k and ('SENT' in k or 'RECEIVED' in k or 'SEND_TO' in k)) or 'QUIC_SESSION_PACKET' in k)});need(not report['chromiumRouteProbes'][-1]['udpTrafficEvents'],'unexpected non-HTTP UDP traffic');
  # UDP connect() / getsockname() / close is a local route lookup: UDP has no handshake. Reject ANY data, unexpected endpoint, unexpected event or socket that didn't close. Record this separately; not a claim Chrome never asked Windows for a route.
  for i in ids:
   rows=[x for x in sub if x['id']==i];seq=[(x['type'],x['phase']) for x in rows];need(seq in ([('SOCKET_ALIVE',1),('UDP_CONNECT',1),('UDP_CONNECT',2),('UDP_LOCAL_ADDRESS',0),('SOCKET_ALIVE',2)],[('SOCKET_ALIVE',1),('UDP_CONNECT',1),('UDP_CONNECT',2),('SOCKET_ALIVE',2)]),'unexpected event on route-check socket');need(rows[1]['params']=={'address':'[2001:4860:4860::8888]:443'},'unexpected UDP destination');
   for x in rows:
    if x['type']=='UDP_LOCAL_ADDRESS':x['params']={'localAddressAssigned':True}
  clean={**nl,'events':[x for x in nl['events'] if x['source']['id'] not in ids]};audit=socket_audit(clean,port,sink);audit.pop('noNonloopbackEndpoints',None);audit['browserIPv6LocalRouteLookupsWithoutDatagrams']=len(ids);audit['scope']='HTTP/TCP and transferred datagrams; OS IPv6 source-address selection reported separately';report.setdefault('socketAudit',[]).append(audit)
 finally:
  for k,v in orig.items():
   if v is None:os.environ.pop(k,None)
   else:os.environ[k]=v
  shutil.rmtree(tmp,ignore_errors=True)

# Observe contexts actually requested by the application; never create a 3D context on its canvas to obtain a pass.
CANVAS="""(()=>{const rec=new WeakMap();window.__qaCanvas=el=>{const r=rec.get(el);return r?{kind:r.kind,draws:r.draws,renderer:r.renderer}:null};const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){if(window.__qaNoGL&&/webgl/i.test(k))return null;const c=old.call(this,k,...args);if(c&&!rec.has(this)){let renderer=null;if(/webgl/i.test(k)){const ext=c.getExtension('WEBGL_debug_renderer_info');renderer=ext?c.getParameter(ext.UNMASKED_RENDERER_WEBGL):c.getParameter(c.RENDERER)}rec.set(this,{kind:k,draws:0,renderer});}return c};for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext])if(C)for(const n of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){const fn=C.prototype[n];if(fn)C.prototype[n]=function(...a){const s=rec.get(this.canvas);if(s)s.draws++;return fn.apply(this,a)}}})()"""
def context_guard(ctx,t,origin,rep,api=frozenset()):
 def block(req):
  r=req.request;u=urlsplit(r.url);local=u.scheme+'://'+u.netloc==origin;key=r.method+' '+u.path
  ok=t.permit(origin,r.url,r.method) or (origin!=t.base and local and not u.query and key in api)
  if ok:
   row=rep.setdefault('allowedMethods',{});row[r.method]=row.get(r.method,0)+1
   if key in api:need(origin!=t.base,'shared API');rep.setdefault('privateAPIRequests',[]).append(key)
   req.continue_()
  else:
   row=rep.setdefault('blocked',{});tag=r.method+' '+(u.path if local else '<foreign origin>')+' ['+r.resource_type+']';row[tag]=row.get(tag,0)+1;req.abort('blockedbyclient')
 ctx.route('**/*',block);ctx.route_web_socket('**/*',lambda ws:(rep.setdefault('blockedWebSockets',[]).append('blocked'),ws.close(code=1000,reason='Offline QA')))

def check_doc(t,resp,path):
 path=urlsplit(path).path;need(path in t.routes or path==MISSING,'not a known document');need(resp and resp.status==(404 if path==MISSING else 200) and sha(resp.body())==dh(t.disk(path)),'actual browser document != mounted package: '+path);return {'path':path,'status':resp.status,'sha256':dh(t.disk(path))}
