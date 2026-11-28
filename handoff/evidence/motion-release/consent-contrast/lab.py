"""Parent-only Chrome launcher. The shared guard expects a real upstream TCP connection; here none is permitted."""
from contrast import *
import contextlib,shutil
from collections import Counter
ARGS=['--proxy-bypass-list=<-loopback>','--host-resolver-rules=MAP * ~NOTFOUND','--dns-prefetch-disable','--disable-quic','--disable-background-networking','--disable-component-update','--disable-sync','--disable-domain-reliability','--disable-client-side-phishing-detection','--disable-breakpad','--disable-crash-reporter','--no-first-run','--no-pings','--enable-features=EnableIPv6ReachabilityOverride,kEnableIPv6ReachabilityOverride','--force-webrtc-ip-handling-policy=disable_non_proxied_udp','--disable-features=Prerender2,SpeculationRulesPrefetchFuture,SpeculationRulesPrerender']
def audit(log,sink):
 types={v:k for k,v in log['constants']['logEventTypes'].items()};events=[(types[e['type']],e.get('params',{}),e['source']['id'],e['phase']) for e in log['events']];need(events,'empty NetLog');probe='[2001:4860:4860::8888]:443';ids={i for k,p,i,ph in events if k=='UDP_CONNECT' and p.get('address')==probe};endpoints=Counter()
 for i in ids:
  seq=[(k,ph) for k,p,src,ph in events if src==i];need(seq in [[('SOCKET_ALIVE',1),('UDP_CONNECT',1),('UDP_CONNECT',2),('UDP_LOCAL_ADDRESS',0),('SOCKET_ALIVE',2)],[('SOCKET_ALIVE',1),('UDP_CONNECT',1),('UDP_CONNECT',2),('SOCKET_ALIVE',2)]],'unexpected route probe')
 for k,p,i,ph in events:
  need(not ('UDP_' in k and any(w in k for w in ('SENT','RECEIVED','SEND_TO'))) and 'QUIC_SESSION_PACKET' not in k and k not in ('SOCKET_BYTES_SENT','SOCKET_BYTES_RECEIVED'),'network bytes: '+k)
  if i in ids:continue
  if k in ('TCP_CONNECT_ATTEMPT','TCP_CONNECT','UDP_CONNECT','UDP_CONNECTED','SOCKET_ALIVE'):
   for key in ('address','address_list','remote_address','peer_address'):
    if key not in p:continue
    vals=p[key] if isinstance(p[key],list) else [p[key]]
    for x in vals:need(x=='127.0.0.1:'+str(sink),'unexpected network endpoint');endpoints[x]+=1
   if k in ('TCP_CONNECT','TCP_CONNECT_ATTEMPT') and ph==2:need(isinstance(p.get('net_error'),int) and p['net_error']<0,'successful/unknown TCP connect')
 return {'endpoints':dict(endpoints),'transferredBytes':0,'unconnectedIPv6RouteChecks':len(ids),'netLogEvents':len(events),'noUpstream':True}
@contextlib.contextmanager
def browser(out,report):
 G.tools();tmp=out/'runtime';tmp.mkdir();net=tmp/'chrome-net.json';env=G.cleanenv(tmp);env.update({k:str(tmp) for k in ['HOME','USERPROFILE','APPDATA','LOCALAPPDATA']});orig={k:os.environ.get(k) for k in ('TEMP','TMP','TMPDIR','PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD')};os.environ.update({k:env[k] for k in orig})
 try:
  with G.browser_lock(G.LOCK,report,25),G.bind_guard() as s,G.sync_playwright() as pw:
   sink=s.getsockname()[1];b=pw.chromium.launch(headless=True,executable_path=str(G.CHROME),args=[*ARGS,f'--proxy-server=http://127.0.0.1:{sink}',f'--log-net-log={net}','--net-log-capture-mode=Default'],env=env,downloads_path=str(tmp),timeout=25000)
   try:need(b.version==G.VERSION,'Chrome version drift');yield b
   finally:b.close();report['socketAudit']=audit(G.load(net),sink)
 finally:
  for k,v in orig.items():
   if v is None:os.environ.pop(k,None)
   else:os.environ[k]=v
  if 'socketAudit' in report:shutil.rmtree(tmp,ignore_errors=True)
