"""PARENT ONLY: locked original visitor cases with a one-use package-document witness."""
import argparse, collections, importlib.util, json, os, sys, uuid
from pathlib import Path
from urllib.parse import urlsplit
sys.dont_write_bytecode=True
import canonical as C
G=C.G; PATH=C.PATH; need=C.need
# Use a private import of the byte-pinned runner; redirect ONLY its report writer.
# The original guard, source case functions and every source assertion remain unchanged.
spec=importlib.util.spec_from_file_location('_pinned_canonical_visitor',C.V/'oracle.py');O=importlib.util.module_from_spec(spec);spec.loader.exec_module(O)
from probes_routes import light

def writer(out):
 def save(p,data):
  p=Path(p);need(p.parent==out and p.name in ('progress.json','result.json','static.json'),'non-owned output');tmp=out/(p.name+'.writing');txt=json.dumps(G.measured(data),indent=2,ensure_ascii=True,allow_nan=False)+'\n'
  with tmp.open('x',encoding='utf8') as f:f.write(txt)
  os.replace(tmp,p)
 return save

class Visit(O.Visit):
 def __init__(self,t,b,out,report,body,receipt):
  super().__init__(t,b,out,report);self.body=body;self.static=receipt;self.attached=None
 def navigate(self,path):
  if self.attached is not self.ctx:
   self.attached=self.ctx;self.ticket=ticket=C.Ticket(self.t,self.page,self.body,self.static,self.rep);page=self.page;item=self.item
   self.ctx.route('**/*',ticket.handle) # Original all-request + WebSocket guards already installed by Visit.go.
   def response(resp):
    r=resp.request
    if r.resource_type!='document':return
    try:
     if r.frame is not page.main_frame:return
     u=urlsplit(r.url);w={'path':u.path,'status':resp.status};need(u.scheme+'://'+u.netloc==self.t.base and r.method=='GET' and not resp.from_service_worker,'unexpected document response origin/method/SW')
     if r is ticket.claim:
      need(r.url==self.t.base+PATH,'overbroad fulfillment');w['transport']='package-bytes';w['sha256']=C.sha(ticket.body)
     else:
      peer=resp.server_addr();need(peer and (peer.get('ipAddress'),peer.get('port'))==('127.0.0.1',self.t.port),'no matching response peer');w.update(transport='browser-on-wire',peer=peer)
     item.setdefault('documentTransportEvents',[]).append(w)
    except Exception as e:item.setdefault('transportErrors',[]).append(str(e)[:200])
   page.on('response',response)
  t=self.ticket;t.armed=(self.case==C.CASE and path==PATH and self.page.url=='about:blank' and t.claim is None)
  try:
   p=super().navigate(path) # source goto + status and actual response.body() vs package SHA
   if path==PATH:
    need(self.case==C.CASE and t.delivered and self.item['documents'][-1]['sha256']==C.ROLES[self.t.role]['sha'],'no verified single-use fulfillment');self.item['verifiedByteDelivery']={'path':PATH,'sha256':C.sha(t.body),'source':'one-shot route.fulfill; NOT a browser network response'}
   return p
  finally:t.armed=False

def coverage(cases,paths,role):
 seen=[];wire=[];byteserved=[];issues=[];pin=C.ROLES[role]
 for c in cases:
  primary=c['case'].removeprefix('path:');seen.append(primary);available=list(c.get('documentTransportEvents',[]));got=[]
  if c.get('transportErrors'):issues.append([primary,'document transport errors',c['transportErrors']])
  for d in c.get('documents',[]):
   event=next((x for x in available if x['path']==d['path'] and x['status']==d['status']),None)
   if not event:issues.append([primary,'missing response transport evidence',d['path']]);continue
   available.remove(event)
   if d['path']==PATH:
    if primary!=PATH or event.get('transport')!='package-bytes' or event.get('sha256')!=pin['sha'] or d.get('sha256')!=pin['sha'] or c.get('verifiedByteDelivery',{}).get('sha256')!=pin['sha']:issues.append([primary,'unverified special document']);continue
   elif event.get('transport')!='browser-on-wire' or (event.get('peer') or {}).get('ipAddress')!='127.0.0.1' or (event.get('peer') or {}).get('port')!=pin['port']:issues.append([primary,'unverified wire document',d['path']]);continue
   got.append(d['path'])
  if primary not in got:issues.append([primary,'requested canonical has no witnessed document'])
  elif primary==PATH:byteserved.append(primary)
  else:wire.append(primary)
  if primary==PATH and (len(got)!=1 or len(c.get('documentTransportEvents',[]))!=1 or set(c['checks'])!={'method-selects-one-real-description','directory-restores-offerings'}):issues.append([primary,'missing or extra source assertions/documents'])
 if seen!=list(paths):issues.append(['ordered case inventory mismatch'])
 if byteserved!=[PATH]:issues.append(['missing or duplicate byte-served canonical'])
 return {'observedOnWirePrimaryCount':len(wire),'observedPackageBytesPrimaryCount':len(byteserved),'onWirePrimaryPaths':wire,'packageBytePrimaryPaths':byteserved,'sourceCaseStatusCounts':dict(collections.Counter(c['status'] for c in cases)),'issues':issues}

def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--target',choices=tuple(C.ROLES),required=True);g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--all-paths',action='store_true');g.add_argument('--canonical-only',action='store_true');ap.add_argument('--lock-wait',type=int,default=60,choices=range(0,91),metavar='0..90');a=ap.parse_args();role=a.target;pin=C.ROLES[role];pkg,meta,allpaths,body=C.disk_inputs(role);paths=list(allpaths) if a.all_paths else [PATH];ids=['path:'+p for p in paths];scratch=role=='scratch'
 args=argparse.Namespace(target=role,port=pin['port'] if scratch else None,package=pkg if scratch else None,source=C.SRC if scratch else None,revision=pin['rev'] if scratch else None,build_id=pin['identity'] if scratch else None,lock_wait=a.lock_wait)
 root=C.HERE/'runs';root.mkdir(exist_ok=True);need(root.resolve()==root and not root.is_symlink(),'unexpected output root');out=root/(role+'-'+str(uuid.uuid4()));out.mkdir(exist_ok=False);save=writer(out);O.save=save
 rep={'mode':'original visitor cases; independent fixed static GET; one byte-served browser document; no benchmark','scope':'all 178 ordered canonical paths' if a.all_paths else 'one canonical only','requested':ids,'role':role,'package':meta,'cases':[],'guardPassed':False,'completed':False,'allChecksPass':False};print('Evidence:',out,flush=True)
 try:
  G.tools();t=G.Target(args);need(t.pkg==pkg and t.base==pin['origin'] and t.id['sourceRevision']==pin['rev'] and list(t.routes)==allpaths,'guard vs independently pinned target mismatch');rep['start']=t.check_start
  if scratch:
   mounted=G.load(C.HERE.parent/'scratch-mount.json');need((mounted['revision'],mounted['buildId'],mounted['origin'],mounted['reviewId'],mounted['workerdPid'])==(pin['rev'],pin['identity'],pin['origin'],C.REVIEW,t.check_start['listener']['pid']),'stale independent scratch mount receipt')
  static=C.capture_static(t,body);rep['staticDocumentReceipt']=static;save(out/'static.json',static)
  for i in range(0,len(paths),3):
   before=t.verify();need(before['listener']==rep['start']['listener'] and before['matchedBytesSHA256']==rep['start']['matchedBytesSHA256'],'mount drift before browser batch')
   with G.browser(t,t.base,rep,out,t.wait) as browser:
    v=Visit(t,browser,out,rep,body,static)
    for p in paths[i:i+3]:v.run('path:'+p,lambda v,p=p:light(v,p))
   save(out/'progress.json',rep)
  rep['end']=t.verify();need(rep['end']['listener']==rep['start']['listener'] and rep['end']['matchedBytesSHA256']==rep['start']['matchedBytesSHA256'],'end mount drift');need(set(rep.get('allowedMethods',{}))=={'GET'} and not rep.get('privateAPIRequests') and len(rep['socketAudit'])==len(rep['locks'])==len(range(0,len(paths),3)) and all(x['browserLock'].get('acquired') and x['browserLock'].get('released') for x in rep['locks']),'guard/lock/socket audit failed');rep['guardPassed']=True;rep['completed']=[c['case'] for c in rep['cases']]==ids
 except Exception as e:rep['fatal']=str(e);print('FATAL:',str(e),flush=True)
 finally:
  rep['coverage']=coverage(rep['cases'],paths,role);rep['allChecksPass']=bool(rep['completed'] and rep['guardPassed'] and not rep['coverage']['issues'] and all(c['status']=='pass' for c in rep['cases']));save(out/'result.json',rep);print('RESULT:',out/'result.json',flush=True)
 return 0 if rep['allChecksPass'] else 2
if __name__=='__main__':raise SystemExit(main())
