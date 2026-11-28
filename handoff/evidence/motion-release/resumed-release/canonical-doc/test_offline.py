"""No HTTP, listener or browser: real package inputs, real frozen guard, dispatch doubles only."""
import sys, unittest, socket, http.client
from pathlib import Path
from types import SimpleNamespace as S
from unittest.mock import patch
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent; OLD=HERE.parents[1]/'visitor-qa'
sys.path.insert(0,str(OLD))
import qa_guard as G
P='/services/api-integrations/'; REAL_TARGET=G.Target

def old_receipt(C,source):
 import json
 d=json.loads((C.PUB/'runs'/source/'http.json').read_bytes());m=d['package'];return dict(origin=d['origin'],revision=m['sourceRevision'],identity=m.get('packageSha256',m.get('buildId')),method=d['rows'][P]['method'],path=P,wire=d['rows'][P])
class Case(unittest.TestCase):
 def test_original_reproduction_and_positive(self):
  import json
  old=json.loads((OLD/'runs/scratch-visitor-9c15357f/result.json').read_bytes()); bad=[x for x in old['cases'] if x['status']!='pass']; self.assertEqual([x['case'] for x in bad],['path:'+P]); self.assertEqual(bad[0]['checks'],{}); self.assertIn('ERR_BLOCKED_BY_CLIENT',bad[0]['error']); self.assertEqual(old['blocked']['GET '+P+' [document]'],1)
  self.assertFalse(G.A.safe_path(P)); self.assertTrue((HERE/'canonical.py').is_file(),'missing byte-only canonical document handler; strict guard rejects the real offering')
  import canonical as C
  for role in C.ROLES:
   pkg,meta,paths,body=C.disk_inputs(role); self.assertEqual([p for p in paths if not G.A.safe_path(p)],[P]); self.assertEqual(len(set(paths)),178);self.assertEqual(G.sha(body),C.ROLES[role]['sha']); self.assertEqual(paths.count(P),1)
   t=S(base=C.ROLES[role]['origin'],role=role,client=pkg/'client'); frame=S(parent_frame=None);page=S(main_frame=frame,url='about:blank'); frame.page=page
   req=S(url=t.base+P,method='GET',resource_type='document',post_data_buffer=None,redirected_from=None,service_worker=None,frame=frame,is_navigation_request=lambda:True)
   actions=[]; rt=S(request=req,fulfill=lambda **k:actions.append(('fulfill',k)),abort=lambda *a:actions.append(('abort',a)),fallback=lambda:actions.append(('fallback',None)))
   # Prior real static rows are never relabeled as a current capture. Candidate bytes are
   # identical to its predecessor: the stale port/revision/build must nevertheless fail.
   source='original-20261128T075022614643Z' if role=='reference' else 'final-20261128T105849511374Z';receipt=old_receipt(C,source)
   if role=='scratch':
    self.assertEqual(receipt['wire']['bodySha256'],G.sha(body))
    with self.assertRaisesRegex(ValueError,'identity'):C.Ticket(t,page,body,receipt,{})
    continue
   ticket=C.Ticket(t,page,body,receipt,{}); ticket.armed=True;ticket.handle(rt);self.assertEqual([x[0] for x in actions],['fulfill']);self.assertEqual(actions[0][1]['body'],body);ticket.handle(rt);self.assertEqual(actions[-1][0],'abort')
 def test_adversarial_dispatch_with_real_default_guard(self):
  import canonical as C
  pkg,_,paths,body=C.disk_inputs('reference'); receipt=old_receipt(C,'original-20261128T075022614643Z');t=REAL_TARGET.__new__(REAL_TARGET);t.role='reference';t.base=C.ROLES[t.role]['origin'];t.routes=dict.fromkeys(paths);t.allowed=set(paths)|{'/'+str(f.relative_to(pkg/'client').as_posix()) for f in (pkg/'client/assets').iterdir() if f.is_file()};frame=S(parent_frame=None);page=S(main_frame=frame,url='about:blank');frame.page=page;rep={};captured={};ctx=S(route=lambda pattern,cb:captured.update(guard=cb),route_web_socket=lambda pattern,cb:captured.update(ws=cb));G.context_guard(ctx,t,t.base,rep)
  def dispatch(expected,armed=True,**change):
   req=S(**dict(dict(url=t.base+P,method='GET',resource_type='document',post_data_buffer=None,redirected_from=None,service_worker=None,frame=frame,is_navigation_request=lambda:True),**change));acts=[];route=S(request=req,fulfill=lambda **k:acts.append('bytes'),abort=lambda *x:acts.append('deny'),continue_=lambda:acts.append('old-wire'));route.fallback=lambda:captured['guard'](route);ticket=C.Ticket(t,page,body,receipt,rep);ticket.armed=armed;ticket.handle(route);self.assertEqual(acts,[expected],change);return ticket
  variants=[P[:-1],P+'index.html',P+'?service=x',P+'#x',P+'?','/services/API-integrations/',P.replace('api','%61pi'),P.replace('api','ａｐｉ'),P.replace('/api','//api'),'/services/../services/api-integrations/','/api/assistant/config','/api','/metrics/x','/analytics/','/cdn-cgi/x','/assets/analytics-choice.js','/unlisted.html'];other=['http://localhost:4873'+P,'https://127.0.0.1:4873'+P,'http://127.0.0.1:4871'+P,'http://127.0.0.1:52986'+P,'http://example.invalid'+P,'http://u@127.0.0.1:4873'+P]
  for url in [t.base+x for x in variants]+other:
   with self.subTest(url=url):dispatch('deny',url=url)
  for method in ['POST','HEAD','PUT','OPTIONS','DELETE']:
   with self.subTest(method=method):dispatch('deny',method=method)
  for typ in ['xhr','fetch','script','image','ping','eventsource','other']:
   with self.subTest(resource=typ):dispatch('deny',resource_type=typ)
  for ch in [dict(post_data_buffer=b''),dict(redirected_from=object()),dict(service_worker=object()),dict(is_navigation_request=lambda:False),dict(frame=S(parent_frame=frame,page=page)),dict(frame=S(parent_frame=None,page=object())),dict(frame=None),dict(armed=False)]:dispatch('deny',**ch)
  dispatch('deny',frame=S(parent_frame=frame,page=page),url=t.base+'/about/');page.url=t.base+'/about/';dispatch('deny');page.url='about:blank';dispatch('old-wire',url=t.base+'/about/')
  asset=next(x for x in sorted(t.allowed) if x.startswith('/assets/') and x.endswith('.js') and 'analytics' not in x.casefold() and G.A.safe_path(x));dispatch('old-wire',url=t.base+asset,resource_type='script',is_navigation_request=lambda:False);dispatch('deny',url=t.base+asset);self.assertEqual(rep['allowedMethods'],{'GET':2});ws=[];captured['ws'](S(close=lambda **k:ws.append(k)));self.assertEqual(len(ws),1)
 def test_bad_static_or_edited_bytes_never_arm(self):
  import canonical as C
  _,_,_,body=C.disk_inputs('reference');r=old_receipt(C,'original-20261128T075022614643Z');C.validate_receipt('reference',r,body)
  for bad in [dict(method='POST'),dict(path=P+'?x=1'),dict(origin='http://127.0.0.1:52986'),dict(identity='0'*64),dict(revision='0'*40)]:
   with self.assertRaises(ValueError):C.validate_receipt('reference',dict(r,**bad),body)
  for bad in [dict(status=307),dict(location=P),dict(mime='application/json'),dict(bytes=0),dict(bodySha256='0'*64)]:
   with self.assertRaises(ValueError):C.validate_receipt('reference',dict(r,wire=dict(r['wire'],**bad)),body)
  with self.assertRaises(ValueError):C.validate_receipt('reference',r,body[:-1]+bytes([body[-1]^1]))
 def test_controller_can_only_attempt_the_pinned_literal(self):
  import canonical as C
  class NoTransmission(Exception):pass
  for role,pin in C.ROLES.items():
   pkg,_,_,body=C.disk_inputs(role); pid=(G.load(OLD/'initial-identity.json')['packages']['original']['listener']['pid'] if role=='reference' else G.load(HERE.parent/'scratch-mount.json')['workerdPid']);t=S(role=role,port=pin['port'],base=pin['origin'],pkg=pkg,check_start={'listener':{'pid':pid}})
   with patch.object(C.PG,'listener',return_value={'pid':pid}),patch.object(C.PH,'wire',side_effect=NoTransmission) as no_wire:
    with self.assertRaises(NoTransmission):C.capture_static(t,body)
    no_wire.assert_called_once_with(pin['origin'],pin['port'],P,{'method':'GET','kind':'canonical','location':None});no_wire.reset_mock();t.port=4870
    with self.assertRaisesRegex(ValueError,'wrong target'):C.capture_static(t,body)
    no_wire.assert_not_called()
 def test_historical_run_cannot_be_relabelled(self):
  import importlib.util,json
  spec=importlib.util.spec_from_file_location('_canonical_parent_run',HERE/'run.py');run=importlib.util.module_from_spec(spec);spec.loader.exec_module(run)
  old=json.loads((OLD/'runs/scratch-visitor-9c15357f/result.json').read_bytes());c=run.coverage(old['cases'],[s[5:] for s in old['requested']],'scratch');self.assertEqual(c['observedOnWirePrimaryCount'],0);self.assertEqual(c['observedPackageBytesPrimaryCount'],0);self.assertTrue(c['issues']);self.assertEqual(c['sourceCaseStatusCounts'],{'pass':177,'fail':1})
if __name__=='__main__':
 def forbidden(*a,**kw): raise AssertionError('offline qualification attempted network/browser')
 with patch.object(socket.socket,'connect',forbidden),patch.object(http.client.HTTPConnection,'request',forbidden),patch.object(G,'browser',forbidden),patch.object(G,'httpget',forbidden),patch.object(G,'Target',side_effect=forbidden):unittest.main(verbosity=2)
