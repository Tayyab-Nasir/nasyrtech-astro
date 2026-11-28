"""Offline only. Run installed Hermes python -I -B probe.py. Prints synthetic results, writes nothing."""
import ast, asyncio, builtins, contextlib, hashlib, io, json, sys
from pathlib import Path
assert __debug__ and sys.flags.isolated and sys.dont_write_bytecode
D=Path(__file__).resolve().parents[2]; O=D/'r4-worksheet'
H=lambda b:hashlib.sha256(b).hexdigest()
for name,sha in [('parent_canary.py','a8555514fdf5a345e2654ba03801927364ab96442af288f2b5b7a766926b2bd0'),('stream_diagnostic.py','b327760b0179f4003ad55af58527ed5b6a033229d32269b53e77676e50ba9bbc')]: assert H((O/name).read_bytes())==sha
# Reuse only timer-only loop, audited transport plumbing, tab and trace fixture. No author cases.
sys.path.insert(0,str(O));import offline_controls as t, parent_canary as pc
pc.prepare(); captured=[]
def grab(src,name,mode): captured.append(src);return builtins.compile(src,name,mode)
pc.compile=grab;ws=pc.worksheet();del pc.compile
W=ast.parse(captured[0]);P=ast.parse(pc.parent_source())
def pick(tree,kind,test):
    hits=[n for n in ast.walk(tree) if isinstance(n,kind) and test(n)];assert len(hits)==1,(kind,len(hits));return hits[0]
run=pick(W,ast.AsyncFunctionDef,lambda n:n.name=='run');outer=pick(run,ast.Try,lambda n:len(n.handlers)==2 and any(isinstance(h.type,ast.Name) and h.type.id=='BodyMismatch' for h in n.handlers))
# Execute real worksheet exception handling and channel finalizer around actual require(); no browser/route.
channel_final=next(n for n in outer.finalbody if isinstance(n,ast.If) and "'channel'" in ast.unparse(n.test))
mini=ast.parse('async def sample(witness,tab,mark,row,errors,after):\n try:\n  row["documents"]["contact"]=await witness.require(tab,URL,BODY,mark,native_popup=True)\n  row["ok"]=True\n except Exception: pass\n finally: pass\n return row')
mini.body[0].body[0].handlers=outer.handlers;mini.body[0].body[0].finalbody=[channel_final]
ns={**ws.__dict__,'URL':t.URL,'BODY':t.BODY};exec(compile(ast.fix_missing_locations(mini),'<actual-exception-and-finalization>','exec'),ns)
loop=pick(P,ast.For,lambda n:ast.unparse(n.target)=='mode');idx=next(i for i,n in enumerate(loop.body) if isinstance(n,ast.Assert) and 'result' in ast.unparse(n.test));proj=compile(ast.Module(body=loop.body[idx:],type_ignores=[]),'<actual-parent-row>','exec')
gate=pick(P,ast.Assign,lambda n:ast.unparse(n.targets[0])=="rep['pass']");gcode=compile(ast.Module(body=[gate],type_ignores=[]),'<actual-parent-predicate>','exec')
class T(t.Transport):
 async def detach(self):
  asyncio.get_running_loop().call_soon(self.before_detach_ack);await asyncio.sleep(0)
 async def send(self,k,a):
  if k=='Target.attachToTarget':assert a=={'targetId':'main','flatten':False}
  return await super().send(k,a)
async def exercise(case,want):
 n=T('ordinary');c=t.Channel(n,set(),'ctx');c.authorized=t.TARGET;c.expected_size=len(t.BODY)
 n.cb['Target.targetCreated']({'targetInfo':{'targetId':'main','type':'page','browserContextId':'ctx'}});await c.task
 early=case.startswith('trace ');data=(b'X'+t.BODY[1:] if case=='wrong body' else t.BODY[:-1] if case=='identified short' else t.BODY)
 if not early and case!='all raw absent':
  n.req();n.wire();n.resp();await asyncio.sleep(0);await c.worker;n.chunk(data);n.e('loadingFinished',{'requestId':'first'})
 if case=='precheck duplicate wire':n.wire()
 b=t.RecordingBrowser();b.recording=True;tab=t.Tab(content=data);tab.nav[0][5]=len(data);b.document(tab)
 if early:
  ev=next(e for e in b.events if e['name']=='ResourceSendRequest');b.events.remove(ev) if case=='trace missing' else b.events.append(ev.copy())
 trace=ws.PopupTrace(b);trace.existing={'source'};w=ws.NavigationBodies(t.Context(),t.BASE);w.channel=c
 during=[]
 def after():
  during.append(bool(c.digest))
  if case=='late duplicate wire':n.wire()
  if case=='late duplicate finish':n.e('loadingFinished',{'requestId':'first'})
  if case=='late same-session wrong target':c.message({'sessionId':'s','targetId':'different','message':json.dumps({'method':'Network.loadingFinished','params':{'requestId':'first'}})})
  if case=='unrelated session after read':n.chunk(t.BODY,rid='unrelated',sid='other')
 n.before_detach_ack=after
 result=await ns['sample'](w,tab,(0,0,trace),{'case':'new-tab','documents':{'source':{'verified':True},'contact':{'verified':False,'state':'UNVERIFIED'}},'handoff':{'editedNoteRetained':True}},[],after)
 env=dict(mode='new-tab',result=result,rep={'frozenContactSha256':H(t.BODY),'cases':[]},json=json,safe_id=c.safe,CASES=('new-tab',));
 with contextlib.redirect_stdout(io.StringIO()):exec(proj,env)
 env['rows']=env['rep']['cases'];exec(gcode,env);row=json.loads(json.dumps(env['rows'][0]));diag=row['diagnostic'];expected_pass=want=='VERIFIED'
 return dict(case=case,expected=want,state=row['state'],expectedPredicate=expected_pass,actualPredicate=env['rep']['pass'],firstResponseVerified=row['firstResponseVerified'],matchesSpec=row['state']==want and env['rep']['pass']==expected_pass and (want!='UNVERIFIED' or (row['sha256'] is None and diag['bodySha256'] is None)),digestAtHook=during[0],rowDigest=row['sha256'],diagnosticDigest=diag['bodySha256'],wire=diag['counts']['wire'],finish=diag['counts']['finish'],trace=diag['trace'],reasons=diag['reasons'],parentError=row['error'],parentRowFingerprint=H(json.dumps(row,sort_keys=True).encode()),syntheticEditRetained=row['noteEditObserved'],commands=[m for m,p in n.calls])
async def main():
 cases={'ordinary':'VERIFIED','wrong body':'MISMATCH','precheck duplicate wire':'UNVERIFIED','late duplicate wire':'UNVERIFIED','late duplicate finish':'UNVERIFIED','late same-session wrong target':'UNVERIFIED','unrelated session after read':'VERIFIED','all raw absent':'UNVERIFIED','trace missing':'UNVERIFIED','trace duplicate':'UNVERIFIED','identified short':'MISMATCH'}
 rows=[await exercise(k,v) for k,v in cases.items()]; early=[r for r in rows if r['case'].startswith('trace ')];different=early[0]['parentRowFingerprint']!=early[1]['parentRowFingerprint']
 for r in early:r.update(expectedDistinctTraceCauses=True,observedDistinctTraceCauses=different,matchesSpec=r['matchesSpec'] and different)
 print(json.dumps(rows,indent=1));return int(not all(r['matchesSpec'] for r in rows))
raise SystemExit(asyncio.run(main()))
