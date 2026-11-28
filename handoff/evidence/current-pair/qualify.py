"""Real saved-body/mounted-package and trace controls; negative origins never opened. No browser, no listeners."""
import copy,json,subprocess,sys
from collections import Counter
from pathlib import Path
from unittest.mock import patch
sys.dont_write_bytecode=True
import admission as A,pair,runtime as R

def main():
 pf=A.load(A.H/'check-only.json');A.need(pf['protocolSha256']==pair.protocol_hash(),'rerun --check-only with current protocol');pk=pf['packages'];A.need(pf['timingRuns']==pf['browserLaunches']==0,'admission must not sample');spec=A.INTERIM;preview=A.load(A.check_pins(spec));orig=A.safe_relative(A.ROOT,pk['original']['listener']['mountedRoot'])/'client';c=A.safe_relative(A.ROOT,pk['candidate']['listener']['mountedRoot']);br=A.load(c/'server/local-preview.json');controls=[];positives=[]
 def neg(label,fn,expected):
  try:fn()
  except (ValueError,FileNotFoundError) as e:
   A.need(expected.lower() in str(e).lower(),f'{label}: wrong rejection: {e}');controls.append({'case':label,'refusal':str(e)});return
  raise AssertionError(label+' unexpectedly passed')
 # Every network constructor is forbidden throughout negative controls. Prove fail-before-connect.
 with patch.object(A.http.client,'HTTPConnection',side_effect=AssertionError('control attempted a network connection')) as net:
  for name,role,url in [('swapped original','original',A.ORIGINS['candidate']),('swapped candidate','candidate',A.ORIGINS['original']),('historical 4870','original','http://127.0.0.1:4870'),('outside loopback','candidate','https://example.invalid'),('userinfo host trick','candidate','http://127.0.0.1:4871@public.invalid'),('lookalike localhost','candidate','http://localhost:4871')]:neg(name,lambda:A.get(role,url,'/',{'/'}),'role/origin')
  for path in ['/api/site-count','/cdn-cgi/rum','/analytics.js','/assets/%252e%252e/api/site-count','//other.invalid/script.js','/pricing/?analytics=1']:
   neg('forbidden path '+path,lambda:A.get('candidate',A.ORIGINS['candidate'],path,{path}),'disallowed GET')
  for key in ('sourceRevision','reviewId','buildId','workerSha256'):
   f=dict(preview);f[key]='not-the-mounted-'+key;neg('stale '+key,lambda:A.verify_preview(f,spec),'stale preview')
  changed=dict(preview);changed['workerdPid']=-1;neg('stale mount PID',lambda:A.listener('candidate',c,changed),'stale candidate process');neg('swapped mounted package',lambda:A.listener('candidate',orig.parent,preview),'wrong mounted candidate cwd')
  raw=(orig/'index.html').read_bytes();neg('actual current original body passed for candidate',lambda:A.match_body(raw,pk['candidate']['routes']['home']['sha256'],'swapped home'),'body digest mismatch');k=next(iter(pk['candidate']['assets']));b=(c/'client'/k.lstrip('/')).read_bytes();neg('one-byte corruption in actual linked candidate asset',lambda:A.match_body(b[:-1]+bytes([b[-1]^1]),pk['candidate']['assets'][k]['sha256'],k),'body digest mismatch');art=copy.deepcopy(pk['candidate']['artifact']);art['migrations']['count']+=1;neg('actual build tuple corrupted in memory',lambda:A.verify_artifact(art,br,spec),'artifact/buildId');neg('no ready receipt',lambda:pair.ready(None),'no explicit');neg('interim pin cannot be promoted',lambda:A.not_interim(spec),'interim');
  vp=A.H/'controls/interim-not-ready.json';A.put(vp,{'candidate':spec,'decision':'NOT_APPROVED_TEST_FIXTURE','warning':'Rejection fixture only; cannot enable sampling.'});neg('explicit interim JSON also refused',lambda:pair.ready(vp),'interim');
  paths={'/','/assets/app.js','/metrics/x'};A.need(A.allow_request('original',A.ORIGINS['original']+'/assets/app.js','GET',paths),'legitimate static GET blocked');
  for label,url,method in [('CDN preconnect/request','https://d8j0ntlcm91z4.cloudfront.net/','GET'),('mutating method',A.ORIGINS['original']+'/','POST'),('same-origin metric',A.ORIGINS['original']+'/metrics/x','GET'),('other local port',A.ORIGINS['candidate']+'/','GET')]:neg(label,lambda:A.need(A.allow_request('original',url,method,paths),'browser policy denied'),'denied')
  demo={'constants':{'logEventTypes':{'TCP_CONNECT_ATTEMPT':1}},'events':[{'type':1,'params':{'address':'127.0.0.1:4873'}}]};A.need(R.socket_audit(demo,4873,31001)['noNonloopbackEndpoints'],'good socket audit failed');bad=copy.deepcopy(demo);bad['events'].append({'type':1,'params':{'address':'192.0.2.1:443'}});neg('speculative public socket in in-memory NetLog',lambda:R.socket_audit(bad,4873,31001),'out-of-scope');neg('NetLog with no visitor socket',lambda:R.socket_audit({'constants':demo['constants'],'events':[]},4873,31001),'lacks actual target');A.need(net.call_count==0,'negative controls made network calls')
 look={r:{s:v['inlineExecutableSourceBytes'] for s,v in obj['routes'].items()} for r,obj in pk.items()};
 for role,root in [('original',orig),('candidate',c/'client')]:
  for s,p in A.ROUTES.items():
   blob=(root/p.strip('/')/'index.html').read_bytes();row=pk[role]['routes'][s];A.match_body(blob,row['sha256'],s);h=A.HTML();h.feed(blob.decode());h.close();A.need(sum(h.inline)==row['inlineExecutableSourceBytes'],s+' inline')
  for path,row in pk[role]['assets'].items():A.need(A.dh(root/path.lstrip('/'))==row['sha256'],'asset receipt mismatch')
 positives+=['All 12 saved HTTP route receipts and all directly linked JS/CSS digests match their mounted files; inline executable source re-parsed.','Visitor socket accepted; out-of-scope socket refused in synthetic NetLog (not live browser evidence).','Candidate Astro artifact tuple reproduced its clean, pinned buildId.'];A.verify_artifact(pk['candidate']['artifact'],br,spec);sched=list(R.schedule());A.need(len(set(sched))==60 and all(n==5 for n in Counter((r,s) for r,s,k in sched).values()),'unbalanced future schedule')
 hist=A.E/'astra-r2/lab/original/performance';reg=[]
 for slug,i,cut in [('home',1,18000),('home',4,18000),('home',1,14000),('workflow',1,18000)]:
  d=hist/slug/f'run-{i:02}';old=A.load(d/'metrics.json');before={f:A.dh(d/f) for f in ('trace.json.gz','devtoolslog.json.gz','raw.json','metrics.json')};m=json.loads(subprocess.check_output(['node',str(A.H/'score.mjs'),'archive-regression','original',str(d),str(cut)],text=True,timeout=60));after={f:A.dh(d/f) for f in before};A.need(before==after,'historical evidence changed');
  if cut==18000:A.need(all(m[k]==old[k] for k in ('lcpMs','cls','tbtMs','ttiMs','jsWireBytes','jsEncodedBodyBytes')),'R2 archive mismatch')
  else:A.need(m['tbtMs'] is None and m['ttiMs'] is None and old['tbtMs'] is not None,'tail-only TBT accepted')
  reg.append({'archive':d.relative_to(A.E).as_posix(),'cutoffMs':cut,'onlyHistorical':True,'metrics':{k:m[k] for k in ('lcpMs','cls','tbtMs','ttiMs','jsEncodedBodyBytes','jsWireBytes')},'checksumsBeforeEqualAfter':True,'inputSHA256':before})
 A.need(not (A.H/'cohorts').exists(),'unexpected current pair cohort');A.need(not any((A.H/'controls').rglob('*.gz')),'controls should not copy raw traces');result={'utc':A.utc(),'currentPairTimingRuns':0,'chromeLaunches':0,'checkOnlySha256':A.dh(A.H/'check-only.json'),'protocolSha256':pair.protocol_hash(),'negativeCount':len(controls),'negativeNetworkCalls':0,'negativeControls':controls,'positiveChecks':positives,'identity':{r:{'documentGETs':len(j['routes']),'directLocalAssetGETs':len(j['assets']),'totalGETs':j['httpGETs']} for r,j in pk.items()},'inlineSourcesByRoute':look,'offlineHistoricalScorerControls':reg,'plannedScheduleOnly':{'primaryVisits':len(sched),'visualGroups':36,'visualPhasesIfPresent':144,'fallbackNumberedVisitsIfTriggeredAndBothPilotsObserved':10,'fallbackWarmupsIfTriggered':2},'browserRuntimeExercised':False};A.put(A.H/'qualification.json',result);print('PASS',len(controls),'negative controls; 0 negative requests;',len(reg),'offline score controls; 0 current visits')
if __name__=='__main__':main()
