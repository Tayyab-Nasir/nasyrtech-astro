"""No browser, real socket, synthetic backlog, driver edit or network access."""
import sys, asyncio, json, base64, selectors, time, unittest, hashlib
from pathlib import Path
O=Path(__file__).resolve().parent; D=O.parent; A=D/'integration-r2/r3-witness-work/apply-check/tests/astro';sys.path[:0]=[str(O),str(A)]
class Timers(selectors.SelectSelector):
 def select(self,timeout=None):
  assert not self.get_map() and timeout is not None
  if timeout>0:time.sleep(timeout)
  return []
class Loop(asyncio.SelectorEventLoop):
 def __init__(self):super().__init__(Timers())
 def _make_self_pipe(self):pass
 def _close_self_pipe(self):pass
 def _write_to_self(self):pass
class Policy(asyncio.DefaultEventLoopPolicy):_loop_factory=Loop
asyncio.set_event_loop_policy(Policy())
def audit(name,args):
 if name.startswith('socket.') or name in ('subprocess.Popen','os.system','os.startfile'):raise RuntimeError('offline only: '+name)
sys.addaudithook(audit); assert __debug__ and sys.dont_write_bytecode
import native_popup_channel as baseline
try:from stream_diagnostic import Channel
except ModuleNotFoundError as ex:
 if ex.name!='stream_diagnostic':raise
 Channel=baseline.NativeBodyChannel
from native_popup_witness_test import RecordingBrowser,Tab,Context,BASE,URL,BODY,TARGET
import worksheet_first_browser as ws
enc=lambda b:base64.b64encode(b).decode('ascii')
PROOF=dict(frameId='main',loaderId='first',requestId='first'); bad=b'X'+BODY[1:]
class Transport:
 def __init__(self,mode):self.mode=mode;self.cb={};self.calls=[];self.ready=False;self.ends=0
 def on(self,k,fn):self.cb[k]=fn
 def emit(self,m,sid='s'):
  self.cb['Target.receivedMessageFromTarget'](dict(sessionId=sid,targetId='main',message=json.dumps(m)))
 def e(self,k,p,sid='s'):self.emit(dict(method='Network.'+k,params=p),sid)
 async def detach(self):pass
 async def send(self,k,a):
  if k=='Target.attachToTarget':return {'sessionId':'s'}
  assert k=='Target.sendMessageToTarget' and a['sessionId']=='s';m=json.loads(a['message']);cmd=m['method'];self.calls.append((cmd,m['params']));reply={'id':m['id']}
  if cmd=='Network.enable':
   if self.mode=='early':self.req()
   reply['result']={};self.ready=True
  elif cmd=='Network.streamResourceContent':
   assert m['params']=={'requestId':'first'}
   if self.mode=='decoded only':reply['error']={'message':'unsupported'}
   else:reply['result']={'bufferedData':enc(BODY[:3] if self.mode in ('partial','bad prefix') else b'')}
   if self.mode=='partial':self.chunk(BODY[3:])
  elif cmd=='Network.getResponseBody':reply['result']={'body':BODY.decode(),'base64Encoded':False}
  else:raise AssertionError(cmd)
  self.emit(reply);return {}
 def doc(self,rid='first'):return dict(frameId='main',loaderId=rid,requestId=rid,type='Document')
 def req(self,rid='first'):self.e('requestWillBeSent',{**self.doc(rid),'request':{'url':TARGET,'method':'GET'}})
 def resp(self,rid='first',**over):self.e('responseReceived',{**self.doc(rid),'response':dict(url=TARGET,status=200,mimeType='text/html',**over)})
 def wire(self,s=200):self.e('responseReceivedExtraInfo',dict(requestId='first',statusCode=s))
 def chunk(self,b,rid='first',sid='s'):self.e('dataReceived',dict(requestId=rid,dataLength=len(b),data=enc(b)),sid)
async def exercise(mode,integrated=None):
 n=Transport(mode); c=Channel(n,set(),'ctx'); c.authorized=TARGET;c.expected_size=len(BODY)
 n.cb['Target.targetCreated']({'targetInfo':dict(targetId='main',type='page',browserContextId='ctx')});await c.task
 if mode not in ('no request','early','swapped','all absent'):n.req()
 if mode!='all absent':
  if mode!='no wire':n.wire(304 if mode=='304' else 200)
  if mode!='no response':n.resp('other' if mode=='wrong ID' else 'first')
  if mode=='swapped':n.req()
  if mode in ('partial','bad prefix'):n.e('dataReceived',{'requestId':'first','dataLength':3 if mode=='partial' else 2})
  if mode=='finished early':n.e('loadingFinished',{'requestId':'first'})
  await asyncio.sleep(0);await asyncio.sleep(0)
  if mode not in ('partial','decoded only'):
   b=bad if mode in ('bad first good later','wrong') else BODY[:-1] if mode=='short' else BODY
   n.chunk(b,'other' if mode=='wrong chunk' else 'first','foreign' if mode=='wrong session' else 's')
  if mode=='bad first good later':n.req('later');n.resp('later');n.chunk(BODY,'later')
  if mode!='no finish':n.e('loadingFinished',{'requestId':'first'})
 try:
  if integrated:
   b=RecordingBrowser();b.recording=True;t=Tab();b.document(t);tr=integrated.PopupTrace(b);tr.existing={'source'};w=integrated.NavigationBodies(Context(),BASE);w.channel=c
   try:await w.require(t,URL,BODY,(0,0,tr),native_popup=True);state='VERIFIED'
   except integrated.BodyMismatch:state='MISMATCH'
   except AssertionError:state='UNVERIFIED'
   return state,c.snapshot(),n.calls
  body=await c.read(PROOF,TARGET);state='VERIFIED' if body==BODY else 'MISMATCH'
 except AssertionError:state='UNVERIFIED'
 summary=c.snapshot() if hasattr(c,'snapshot') else {};await c.close(); return state,summary,n.calls
class Controls(unittest.IsolatedAsyncioTestCase):
 async def test_timely_direct_200(self):
  state,d,calls=await exercise('ordinary');self.assertEqual(state,'VERIFIED');self.assertIn('events',d);self.assertTrue(d['counts']['networkEnabled']);self.assertEqual([k for k,p in calls],['Network.enable','Network.streamResourceContent'])
 async def test_adverse(self):
  for mode in ['all absent','early','no request','no response','no wire','wrong ID','wrong chunk','wrong session','swapped','304','no finish','finished early','decoded only','short','bad prefix','bad first good later','partial','wrong']:
   with self.subTest(mode=mode):
    state,d,calls=await exercise(mode);self.assertEqual(state,'VERIFIED' if mode=='partial' else 'MISMATCH' if mode=='wrong' else 'UNVERIFIED');self.assertNotIn('Network.getResponseBody',[k for k,p in calls]);self.assertNotIn(TARGET,json.dumps(d));self.assertIn('reasons',d)
    if mode=='all absent':self.assertIn('request_absent',d['reasons']);self.assertNotIn('request_conflict',d['reasons'])
    if mode=='bad first good later':self.assertIn('request_conflict',d['reasons']);self.assertIsNone(d['bodySha256'])
if __name__=='__main__':unittest.main(verbosity=2)
