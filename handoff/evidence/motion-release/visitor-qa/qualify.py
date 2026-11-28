"""Read-only pair re-admission and offline negative controls. No browser, scratch listener, remote, API, or benchmark."""
import argparse
from collections import Counter
from types import SimpleNamespace
from qa_guard import *
from probes_motion import CASES as M
from probes_families import CASES as F
from probes_routes import CASES as X
from journeys import CASES as J

def args(role,**kw):
 vals={'target':role,'port':None,'package':None,'source':None,'revision':None,'build_id':None,'lock_wait':0};vals.update(kw);return SimpleNamespace(**vals)

def main():
 tools();pair=A.check();prior=load(HERE/'initial-identity.json');rows=[];cases=[]
 for role,k in [('reference','original'),('interim','candidate')]:
  p=pair['packages'][k];q=prior['packages'][k];need(p['sourceRevision']==q['sourceRevision'] and p['routes']['home']['sha256']==q['routes']['home']['sha256'] and p['listener']==q['listener'],'pair drift');t=Target(args(role));base=t.base;rows.append({'role':role,'identity':t.id,'actualBodyHashes':t.check_start['matchedBytesSHA256'],'matchedFullAdmission':True,'httpGETsInFullAdmission':p['httpGETs'],'listener':t.check_start['listener'],'migrations':len(t.schemaHashes)});
  for name,u,method,want in [('home',base+'/','GET',True),('attributed',base+'/services/website-design/?market=toronto','GET',True),('unlisted-query',base+'/?callback=abc','GET',False),('foreign','https://example.invalid/','GET',False),('other-loopback',('http://127.0.0.1:4871' if k=='original' else 'http://127.0.0.1:4873')+'/','GET',False),('old-port','http://127.0.0.1:4870/','GET',False),('config',base+'/api/assistant/config','GET',False),('api-encoded',base+'/%61pi/assistant/config','GET',False),('static-POST',base+'/','POST',False),('analytics',base+'/api/site-count','POST',False),('chat',base+'/api/assistant/chat','POST',False),('traversal',base+'/images/%2e%2e/api/assistant/config','GET',False),('untested-local-path',base+'/private','GET',False)]:
   actual=t.permit(base,u,method);need(actual==want,name);cases.append({'role':role,'guard':name,'allowed':actual,'inputOnlyNotDispatched':True})
  class WrongBody:
   status=200
   def body(self):return b'intentional altered test bytes, never a served response'
  try:check_doc(t,WrongBody(),'/')
  except ValueError as e:cases.append({'role':role,'guard':'wrong visitor bytes','rejected':str(e)})
  else:raise AssertionError('accepted wrong bytes')
 for label,options in [('scratch-cannot-borrow-shared-port',args('scratch',port=4871,source=ROOT/'motion-integration',package=HERE,revision='a'*40,build_id='a'*64)),('scratch-rejects-legacy-port',args('scratch',port=4870,source=ROOT/'motion-integration',package=HERE,revision='a'*40,build_id='a'*64)),('scratch-rejects-reference-source',args('scratch',port=4875,source=REF,package=HERE,revision='a'*40,build_id='a'*64)),('scratch-rejects-malformed-id',args('scratch',port=4875,source=ROOT/'motion-integration',package=HERE,revision='wrong token',build_id='a'*64)),('shared-target-rejects-port-override',args('reference',port=4871))]:
  try:Target(options)
  except ValueError as e:cases.append({'guard':label,'rejected':str(e),'browserLaunches':0})
  else:raise AssertionError('unsafe scope admitted: '+label)
 for f in HERE.glob('*.py'):compile(f.read_text(encoding='utf8'),str(f),'exec')
 need(len(J)==14 and len(set(M)|set(F)|set(X))==len(M)+len(F)+len(X),'case-name drift/collision');private=[];listeners={v.laddr.port for v in psutil.net_connections('tcp') if v.status=='LISTEN'}
 for f in sorted((HERE/'isolated-runs').glob('*/result.json')):
  z=load(f);gateway=z.get('gateway');
  if gateway:
   port=urlsplit(gateway['origin']).port;private.append({'run':f.parent.name,'gatewayPort':port,'stillListening':port in listeners,'exit':z.get('gatewayExit')});need(port not in listeners and z.get('gatewayExit')==0,'private gateway not closed')
 artifacts={'scope':'Read-only IO, no browser or API. Captured endpoint refusals below are pure checks; no hostile URLs navigated. Scratch positives require a separately mounted, clean, non-interim build.','ok':True,'verifiedAt':utc(),'pair':rows,'controls':cases,'privateGatewayShutdowns':private,'chromeSHA256':dh(CHROME),'chrome':str(CHROME),'version':VERSION,'lock':str(LOCK),'frozenHashes':{k:dh(R2/k) for k in PINS},'namedCases':list(M)+list(F)+list(X),'frozen14':list(J),'bookingContractsExpected':7};save(HERE/'qualification.json',artifacts);print('Verified pair,',len(cases),'guard controls,',len(private),'closed private gateways,',len(artifacts['namedCases']),'named probes and 14 pinned R2 journeys; zero browser launches.')
if __name__=='__main__':main()
