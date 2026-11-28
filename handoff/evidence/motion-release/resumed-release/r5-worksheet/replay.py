"""Offline ONLY. stdout is a bounded, sanitized result. No physical mode."""
import sys,ast,asyncio,contextlib,io,json,runpy,unittest,hashlib
from pathlib import Path
assert __debug__ and sys.flags.isolated and sys.dont_write_bytecode
O=Path(__file__).resolve().parent; sys.path.insert(0,str(O))
blocked=[]
def audit(k,a):
 if k.startswith(('socket.','subprocess.','os.spawn','os.exec','os.posix_spawn','os.startfile')) or k=='os.system':
  blocked.append(k);raise RuntimeError('offline only')
sys.addaudithook(audit)
for k in ('socket.__new__','subprocess.Popen'):
 try:sys.audit(k)
 except RuntimeError:pass
assert blocked==['socket.__new__','subprocess.Popen'];blocked.clear()
import offline_slice as lib
from offline_slice import R,I,H,once

def capture(fn):
 b=io.StringIO(); code=0
 with contextlib.redirect_stdout(b):
  try: fn()
  except SystemExit as e: code=e.code
 return code,json.loads(b.getvalue())

def inputs():
 t,ws,W,P=lib.build();orig=(I/'probe.py').read_text('utf8');s=orig
 old=s[s.index('D=Path('):s.index('def pick(')]
 s=once(s,old,'# Pinned inputs and candidate namespace supplied by offline_slice.build().\n')
 s=once(s,'safe_id=c.safe,CASES=', 'safe_id=c.safe,project=ws.project,CASES=')
 # Explicitly prove the reviewer's schedule, return assertions and entire case table did not change.
 assert s[s.index('class T('):].replace('safe_id=c.safe,project=ws.project,CASES=','safe_id=c.safe,CASES=')==orig[orig.index('class T('):]
 ns=dict(t=t,ws=ws,W=W,P=P,H=H,__file__=str(I/'probe.py')); start=s.index('raise SystemExit(asyncio.run(main()))');exec(compile(s[:start],'<pinned-independent-probe>','exec'),ns)
 return ns,s

def clean(rows):
 keys=('case','expected','state','expectedPredicate','actualPredicate','firstResponseVerified','matchesSpec','digestAtHook','rowDigest','diagnosticDigest','wire','finish','reasons','parentError','parentRowFingerprint','syntheticEditRetained','commands','observedDistinctTraceCauses')
 return [{k:r[k] for k in keys if k in r} for r in rows]

def strong(rows,t):
 for r in rows:
  assert r['matchesSpec'] and r['syntheticEditRetained'] and not r['digestAtHook']
  assert r['firstResponseVerified']==r['actualPredicate']==(r['state']=='VERIFIED')
  assert r['rowDigest']==r['diagnosticDigest']
  if r['state']=='UNVERIFIED':assert r['rowDigest'] is None and r['reasons']
  else:assert r['rowDigest'] and (r['rowDigest']==H(t.BODY))==(r['state']=='VERIFIED')
  assert set(r['commands']) <= {'Network.enable','Network.streamResourceContent'}

def extra(ns,s):
 f=s[s.index('async def exercise('):s.index('async def main():')];f=once(f,'async def exercise(','async def extended(')
 f=once(f,' if not early'," if case.startswith('wrong late'):data=b'X'+t.BODY[1:]\n if case=='complete long':data=t.BODY+b'!'\n if case=='complete empty':data=b''\n if not early")
 f=once(f,'n.chunk(data);',"n.chunk(data[:-1] if case=='incomplete short' else data+b'!' if case=='inconsistent long' else data);")
 f=once(f,' if early:'," if case=='navigation size conflict':tab.nav[0][5]+=1\n if case=='recording loss':b.loss=True\n if early:")
 f=once(f,' n.before_detach_ack=after',"  if case=='wrong late wire':n.wire();assert 'wire_conflict' in c.reasons\n  if case=='wrong late finish':n.e('loadingFinished',{'requestId':'first'});assert 'finish_conflict' in c.reasons\n  if case=='ledger only':c.ledger['wire',c.rid].append(c.seq)  # bypass ingress to test closed reconciliation independently\n n.before_detach_ack=after")
 f=once(f,' return dict(case=case,',' return dict(reads=diag["readAttempts"],sizes=diag["sizes"],closed=diag["observationClosed"],case=case,');exec(compile(f,'<extra-schedules>','exec'),ns)
 cases={'wrong late wire':'UNVERIFIED','wrong late finish':'UNVERIFIED','complete long':'MISMATCH','complete empty':'MISMATCH','incomplete short':'UNVERIFIED','inconsistent long':'UNVERIFIED','navigation size conflict':'UNVERIFIED','recording loss':'UNVERIFIED','ledger only':'UNVERIFIED','trace missing':'UNVERIFIED','trace duplicate':'UNVERIFIED','identified short':'MISMATCH'}
 async def run():return [await ns['extended'](k,v) for k,v in cases.items()]
 rows=asyncio.run(run());strong(rows,ns['t']);by={r['case']:r for r in rows};body=ns['t'].BODY
 for k,data in [('complete long',body+b'!'),('complete empty',b''),('identified short',body[:-1])]:assert by[k]['rowDigest']==H(data)
 for k,n,reason in [('trace missing',0,'trace_request_absent'),('trace duplicate',2,'trace_request_conflict')]:assert by[k]['reads']==0 and by[k]['trace']['request']==n and reason in by[k]['reasons']
 for k,cause in [('wrong late wire','wire_conflict'),('wrong late finish','finish_conflict'),('ledger only','wire_conflict'),('incomplete short','observed_lengths_inconsistent'),('inconsistent long','observed_lengths_inconsistent'),('navigation size conflict','observed_lengths_inconsistent'),('recording loss','trace_collection_failed')]:assert cause in by[k]['reasons']
 assert by['navigation size conflict']['reads']==1 and by['navigation size conflict']['sizes']['trace']==len(body) and by['navigation size conflict']['sizes']['navigation']==len(body)+1
 assert by['recording loss']['wire']==by['recording loss']['finish']==1 and by['recording loss']['reads']==0
 assert all(r['closed'] for r in rows);return rows

def controls(ns):
 import offline_controls as hist
 src=(R/'offline_controls.py').read_text('utf8');f=src[src.index('async def exercise('):src.index('class Controls(')]; a=f.index(' try:\n  if integrated:');z=f.index('   try:await w.require',a)
 setup=f[f.index('   b=RecordingBrowser()',a):z].strip();f=f[:a]+' '+setup+'\n row=await sample(w,t,(0,0,tr),{"case":"new-tab","documents":{"source":{"verified":True}},"handoff":{"editedNoteRetained":True}},[],None)\n env=dict(result=row, mode="new-tab", rep={"frozenContactSha256":H(BODY),"cases":[]},project=ws.project,json=json,CASES=("new-tab",))\n with contextlib.redirect_stdout(io.StringIO()):exec(proj,env)\n env["rows"]=env["rep"]["cases"];exec(gcode,env);r=env["rows"][0];assert env["rep"]["pass"]==(r["state"]=="VERIFIED");d=r["diagnostic"];d["events"]=[e["kind"] for e in c.events];return r["state"],d,n.calls\n'
 env={**vars(hist),**{k:ns[k] for k in ('ws','proj','gcode','H')},'sample':ns['ns']['sample'],'Channel':ns['t'].Channel,'contextlib':contextlib,'io':io};f=once(f,'integrated=None','integrated=ws');exec(compile(f,'<original-control-schedule>','exec'),env);hist.exercise=env['exercise']
 q=(R/'qualify_offline.py').read_text('utf8');q=once(q,q[q.index('O=Path('):q.index('s=unittest.')],'');code,res=capture(lambda:exec(compile(q,'<frozen-control-assertions>','exec'),dict(t=hist,ws=ns['ws'])));assert code==0 and res['tests']==28 and len(res['integrated'])==19
 return dict(tests=res['tests'],skipped=res['skipped'],unitLog=res['unitLog'],integrated={k:{'state':v['state'],'reasons':v['diagnostic']['reasons'],'commands':[c[0] for c in v['commands']]} for k,v in res['integrated'].items()})

if __name__=='__main__':
 assert len(sys.argv)==2 and sys.argv[1] in ('r4','candidate','extra','controls');mode=sys.argv[1];code=0
 if mode=='r4':
  code,rows=capture(lambda:runpy.run_path(str(I/'probe.py'),run_name='__main__'));assert code==1 and rows==json.loads((I/'observed.json').read_bytes());out=clean(rows)
 else:
  ns,s=inputs()
  if mode=='controls':out=controls(ns)
  elif mode=='extra':out=extra(ns,s)
  else:
   code,rows=capture(lambda:sys.exit(asyncio.run(ns['main']())));assert code==0 and len(rows)==11;strong(rows,ns['t']);out=rows
 assert not blocked;print(json.dumps(dict(mode=mode,exit=code,auditCalibration=['socket.__new__','subprocess.Popen'],actualDeniedAttempts=blocked,results=out),indent=1));sys.exit(code)
