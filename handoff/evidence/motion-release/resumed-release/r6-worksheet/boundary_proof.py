"""Negative capability test only. No physical mode. --record writes one NEW local evidence file."""
import ast, asyncio, contextlib, hashlib, io, json, os, sys, types
from pathlib import Path

O = Path(__file__).resolve().parent
D = O.parent
R = D/'r5-worksheet'
I = D/'r5-independent/worksheet'
RECEIPT = 'r5-parent/review-runs/03f5adf5-10c2-4e15-9151-1e21f23acdf1/receipt.json'
assert __debug__ and sys.flags.isolated and sys.dont_write_bytecode and os.name == 'nt'
assert Path(sys.executable).resolve() == Path('C:/Users/Asus/AppData/Local/hermes/hermes-agent/venv/Scripts/python.exe').resolve()
assert Path.cwd() == O/'private/cwd' and Path.home() == O/'private/home'
for k in ('TMP','TEMP','TMPDIR'): assert Path(os.environ[k]) == O/'private/temp'
assert Path(os.environ['SystemRoot']).is_dir() and Path(os.environ['SystemRoot']).drive == os.environ['SystemDrive'] == O.drive
H = lambda data: hashlib.sha256(data).hexdigest()
def encoded(x): return json.dumps(x, sort_keys=True, separators=(',', ':'), ensure_ascii=True, allow_nan=False).encode('ascii')
pins = {
    RECEIPT:'4a3259231575bf1ff08f371ab7ab733b9b21270784b06b9db6509e993a6474a5',
    'r5-parent/R5-DISPOSITION-048d129.md':'2c9241ac20366a1ab9416ee6abf70772198f2c35b3cbb251fd08aa1eab8f1e41',
    'r5-independent/worksheet/REVIEW.md':'9b7721a6ea7cc472c25c78aaff0cd057354946be29d02f387a679fe9b573ad1c',
    'r5-independent/worksheet/probe.py':'2c1bfa3218deeb507790a13cda9ad141c77a542963923e233ff52c5338dfe48d',
    'r5-independent/worksheet/observed.json':'b60fda7236aedf7706b14c26e82da6dd01ff049d5338780e64c0ea8ed277423f',
    'r5-worksheet/SHA256SUMS.txt':'a7c2ae72393df1033f0e5613f8e74dfa06de7c601fbc817b7a8be64d44b6925a'}
def check_pins():
    for k, v in pins.items():
        p = D/k
        assert not p.is_symlink() and H(p.read_bytes()) == v, k
check_pins()
parent = json.loads((D/RECEIPT).read_bytes())
manifest = [line.split('  ') for line in (R/'SHA256SUMS.txt').read_text('ascii').splitlines()]
assert len(manifest) == 8 and {n for h,n in manifest} == {'HANDOFF.md','candidate.json','controls.json','extra.json','final_boundary.py','offline_slice.py','r4.json','replay.py'}
for h,n in manifest:
    k = 'r5-worksheet/'+n
    assert parent['pins']['evidence/motion-release/resumed-release/'+k] == h
    pins[k] = h
check_pins()
sys.path.insert(0,str(R))
import replay  # frozen audit (socket/process deny + calibration), transport, timer-only policy
N,_ = replay.inputs()
t,ws = N['t'],N['ws']
import final_boundary as fb
import offline_controls as historic
sample5 = N['ns']['sample']
old = json.loads((I/'observed.json').read_bytes())
assert old['passed'] == 6 and old['total'] == 7
assert parent['worksheet']['wronglyAcceptedRow'] == 'a74c28240488c02c25926e96d3aebb496adfefe7bc747893d4dcadf1e9463385'

# Only this list of immutable values is available to the capability guard. Never keep
# a reference to the simulator's history array: that would retroactively change old replies.
class Tape:
    def __init__(self): self.lines = []
    def add(self, key, value=None): self.lines.append(encoded([key, value]))
    def values(self): return [json.loads(x) for x in self.lines]

def boundary(tape):
    events = tape.values()
    histories = [(i,v) for i,(k,v) in enumerate(events) if k == 'tab.reply:Page.getNavigationHistory']
    tabclose = [i for i,(k,_) in enumerate(events) if k == 'tab.detach.ack']
    ack = [i for i,(k,_) in enumerate(events) if k == 'native.detach.ack']
    nack = [i for i,(k,_) in enumerate(events) if k == 'native.detach.error']
    assert len(tabclose) == 1 and len(ack)+len(nack) == 1
    end = max(tabclose[0], (ack or nack)[0])
    # No admissible source emits history in either detach acknowledgement.
    assert all(v is None for k,v in events if k in ('tab.detach.ack','native.detach.ack'))
    reason = 'history_observation_missing'
    if histories:
        i,h = histories[-1]
        assert i < tabclose[0] <= end  # never promote unknown/unmodeled protocols
        nonblank = [e for e in h['entries'] if e['url'] != 'about:blank']
        first = histories[0][1]; initial = first['entries'][first['currentIndex']]['id']
        current = h['entries'][h['currentIndex']]['id']
        reason = 'history_identity_conflict' if len(nonblank) != 1 or current != initial else 'history_interval_uncovered'
    return {'reason':reason,'lastHistoryIndex':histories[-1][0] if histories else None,
            'historyReplies':len(histories),'tabAckIndex':tabclose[0],'nativeAckIndex':ack[0] if ack else None,'endIndex':end}

# Negative experiment, not a collector: run the real finalizer, inserting precisely one
# evidence rejection AFTER raw reconciliation and BEFORE its first possible body hash.
# The hash tripwire is in this private namespace only. Unknown layouts fail the test.
ft = next(x for x in ast.parse((R/'final_boundary.py').read_bytes()).body if getattr(x,'name','')=='finalize')
at, = [i for i,x in enumerate(ft.body) if isinstance(x,ast.Assign) and ast.unparse(x.targets[0])=='reasons']
ft.body[at:at] = ast.parse("c.fail(boundary(c.tape)['reason'])").body

def forbidden_body_hash(*_): raise AssertionError('body digest attempted for an uncovered run')
fg = dict(vars(fb), boundary=boundary, sha256=forbidden_body_hash)
exec(compile(ast.fix_missing_locations(ast.Module(body=[ft],type_ignores=[])),'<negative-finalizer>','exec'),fg)
sample6 = types.FunctionType(sample5.__code__,dict(sample5.__globals__,finalize=fg['finalize']))

# Fixture stimulus and private truth reside here. Neither is passed into boundary().
class World:
    def __init__(self, when):
        self.when = when; self.fired = []
        self.entries = [{'id':2,'url':t.URL,'transitionType':'link'}]
    def advance(self, seam):
        if self.when == seam:
            assert not self.fired
            self.entries.append({**self.entries[0],'id':self.entries[0]['id']+1})
            self.fired.append(seam)
    def score(self):
        return {'injectedAt':self.fired.copy(),'ids':[x['id'] for x in self.entries],
                'currentId':self.entries[-1]['id'],'sameURL':self.entries[-1]['url']==self.entries[0]['url']}

async def exercise(sample, when='', fault='', source=True, note=True):
    tape= Tape(); world=World(when); seams=[]; errors=[]
    assert type(asyncio.get_running_loop()) is historic.Loop
    def listen(obj, parent_on, kind, name, fn):
        tape.add(kind+'.on',name)
        def relay(v):
            tape.add(kind+'.event:'+name,v)
            return fn(v)
        return parent_on(name,relay)
    class Wire(t.Transport):
        def on(self,name,fn): return listen(self,super().on,'native',name,fn)
        async def send(self,cmd,args):
            tape.add('native.call:'+cmd,args); value=await super().send(cmd,args)
            tape.add('native.reply:'+cmd,value); return value
        async def detach(self):
            tape.add('native.detach.begin'); await asyncio.sleep(0)
            # Scorer checks the original boundary was actually reached, with one read and no digest.
            seams.append({'tabAlreadyDetached':tab.closed,'readAttempts':c.reads,'sealed':c.sealed,
                          'provisionalDigest':c.digest is not None or row['documents'].get('contact',{}).get('sha256') is not None})
            world.advance('native-detach')
            if fault=='detach-error':
                tape.add('native.detach.error','RuntimeError'); raise RuntimeError('fixture detach failure')
            if fault=='late-pair': ctx.send(tab,status=503)
            if fault=='late-worksheet': errors.append('synthetic functional error')
            result=await super().detach(); tape.add('native.detach.ack',result);return result
    class Channel(fb.Channel):
        async def read(self,proof,url):
            tape.add('read.call',[proof,url]); value=await super().read(proof,url)
            tape.add('read.bytes.hex',value.hex());return value
    class Tab(t.Tab):
        # Public URL and frame equality are observations too; only emit an opaque local frame token.
        def __getattribute__(self,k):
            val=super().__getattribute__(k)
            if k=='url': tape.add('page.url',val)
            if k=='main_frame':
                if not frames: frames.append(val)
                assert val is frames[0]; tape.add('page.main_frame','F0')
            return val
        def on(self,name,fn): return listen(self,super().on,'tab',name,fn)
        async def new_cdp_session(self,p):
            value=await super().new_cdp_session(p);tape.add('tab.session','T0');return value
        async def evaluate(self,expr):
            if 'length' in expr: world.advance('before-history')
            value=await super().evaluate(expr); tape.add('evaluate:'+expr,value);return value
        async def send(self,cmd,opts=None):
            assert not any(k=='tab.detach.ack' for k,v in tape.values())
            tape.add('tab.call:'+cmd,opts);value=await super().send(cmd,opts)
            tape.add('tab.reply:'+cmd,value);return value
        async def detach(self):
            tape.add('tab.detach.begin');await asyncio.sleep(0);world.advance('tab-detach')
            result=await super().detach();tape.add('tab.detach.ack',result);return result
    class Browser(t.RecordingBrowser):
        def on(self,name,fn): return listen(self,super().on,'trace',name,fn)
        async def send(self,cmd,args=None):
            tape.add('trace.call:'+cmd,args);value=await super().send(cmd,args);tape.add('trace.reply:'+cmd,value);return value
        async def detach(self):
            value=await super().detach();tape.add('trace.detach.ack',value);return value
    class Context(t.Context):
        def on(self,name,fn):
            tape.add('context.on',name)
            def relay(v):
                req=v.request if name=='response' else v
                fact={'frame':'F0' if req.frame is tab.main_frame else 'other','url':req.url,'method':req.method,
                      'resourceType':req.resource_type,'navigation':req.is_navigation_request(),
                      'redirectFrom':req.redirected_from is not None,'redirectTo':req.redirected_to is not None}
                if name=='response':fact.update(status=v.status,headers=v.headers,worker=v.from_service_worker)
                tape.add('context.event:'+name,fact);return fn(v)
            return super().on(name,relay)
    frames=[]; data=t.BODY[:-2] if fault in ('detach-error','wrong-short') else t.BODY
    n=Wire('ordinary');c=Channel(n,set(),'ctx');c.tape=tape;c.authorized=t.TARGET;c.expected_size=len(t.BODY)
    n.cb['Target.targetCreated']({'targetInfo':{'targetId':'main','type':'page','browserContextId':'ctx'}})
    await c.task;n.req();n.wire();n.resp();await asyncio.sleep(0);await c.worker
    n.chunk(data);n.e('loadingFinished',{'requestId':'first'})
    tab=Tab(content=data,history=world.entries);tab.nav[0][5]=len(data)
    ctx=Context();w=ws.NavigationBodies(ctx,t.BASE);w.channel=c
    b=Browser();b.recording=True;b.document(tab);tr=ws.PopupTrace(b);tr.existing={'source'}
    row={'case':'new-tab','documents':{'source':{'verified':source}},'handoff':{'editedNoteRetained':note}}
    tape.add('worksheet.independent-inputs',[source,note]); result=await sample(w,tab,(0,0,tr),row,errors,None)
    tape.add('worksheet.errors',errors); tape.add('native.journal',c.events)
    env=dict(mode='new-tab', result=result, rep={'frozenContactSha256':H(t.BODY),'cases':[]},
             json=json, safe_id=c.safe, project=ws.project, CASES=('new-tab',))
    with contextlib.redirect_stdout(io.StringIO()): exec(N['proj'],env)
    env['rows']=env['rep']['cases'];exec(N['gcode'],env);projected,=env['rows']; diag=projected['diagnostic']
    assert [k for k,p in n.calls]==['Network.enable','Network.streamResourceContent']
    assert diag['readAttempts']==1 and diag['counts']['wire']==diag['counts']['finish']==1
    assert seams==[dict(tabAlreadyDetached=True,readAttempts=1,sealed=False,provisionalDigest=False)]
    assert projected['sourceVerified'] is source and projected['noteEditObserved'] is note
    assert diag['observationClosed'] is (fault!='detach-error')
    sc=world.score(); assert sc['injectedAt']==([when] if when else []) and sc['sameURL']
    return tape,sc,seams[0],projected,env['rep']['pass']

# Keep the seven independent oracle outputs on their original interpretation; never relabel
# a historic VERIFIED/MISMATCH as satisfying the stricter through-close requirement.
SCHEDULES=[('short body; detach error','','detach-error',True,True),('late main-frame pair','','late-pair',True,True),
 ('late worksheet error','','late-worksheet',True,True),('same-URL history change before last history read','before-history','',True,True),
 ('same-URL history change','native-detach','',True,True),('source absent; note retained','','',False,True),
 ('source verified; note absent','','',True,False),('ordinary','','',True,True),('during tab detach','tab-detach','',True,True),
 ('identified shorter bytes','','wrong-short',True,True)]
async def main():
    table=[]; transcripts={}; orig={r['case']:r for r in old['rows']}
    for name,*params in SCHEDULES:
        tape,score,seam,r5,p5=await exercise(sample5,*params)
        negative,score6,seam6,r6,p6=await exercise(sample6,*params)
        assert tape.lines==negative.lines and score==score6 and seam==seam6
        key=H(encoded(tape.values()));transcripts.setdefault(key,tape.values());assert transcripts[key]==tape.values()
        info=boundary(negative);d=r6['diagnostic'];assert info['reason'] in d['reasons']
        assert r6['state']=='UNVERIFIED' and r6['sha256'] is d['bodySha256'] is None and not r6['firstResponseVerified'] and not p6
        assert set(r5['diagnostic']['reasons'])-{'package_bytes_differ'} <= set(d['reasons'])
        rid=H(encoded(r5)); base=orig.get(name)
        if base:
            assert rid==base['serializedRowSHA256'] and p5==base['observed']['accepted']
            oracle=base['expected']; matched=base['match']
        else:
            want={'ordinary':'VERIFIED','during tab detach':'UNVERIFIED','identified shorter bytes':'MISMATCH'}[name]
            oracle={'state':want,'accepted':want=='VERIFIED'};matched=(r5['state']==want and p5==oracle['accepted'])
        table.append(dict(case=name,transcript=key,externalScorer=score,atAwait=seam,cut=info,
                          oldOracle=oracle,oldMatched=matched,frozenR5Row=r5,frozenR5RowSHA256=rid,frozenR5Parent=p5,
                          negativeRow=r6,negativeParent=p6))
    by={r['case']:r for r in table}; stable=by['ordinary'];late=by['same-URL history change'];early=by['same-URL history change before last history read'];tablate=by['during tab detach']
    assert stable['transcript']==late['transcript']==tablate['transcript']!=early['transcript']
    assert stable['frozenR5RowSHA256']==late['frozenR5RowSHA256']==parent['worksheet']['wronglyAcceptedRow']
    assert stable['externalScorer']['ids']==[2] and all(r['externalScorer']['ids']==[2,3] for r in (early,late,tablate))
    assert early['cut']['reason']=='history_identity_conflict' and all(r['cut']['reason']=='history_interval_uncovered' for r in (stable,late,tablate))
    assert by['identified shorter bytes']['frozenR5Row']['state']=='MISMATCH' and not by['identified shorter bytes']['frozenR5Parent']
    assert sum(r['oldMatched'] for r in table[:7])==6 and not late['oldMatched']
    assert isinstance(asyncio.get_running_loop()._selector,historic.Timers) and not replay.blocked
    return {'finding':'UNPROVABLE_THROUGH_CLOSE','collectorQualified':False,'physicalAllowance':False,
            'scope':'existing R5 timer-only in-memory interface; transcript indexes zero-based; synthetic bytes only',
            'inputSHA256':pins,'audit':{'calibrated':['socket.__new__','subprocess.Popen'],'deniedAfterCalibration':replay.blocked,
            'isolated':bool(sys.flags.isolated),'noBytecode':sys.dont_write_bytecode,'loop':type(asyncio.get_running_loop()).__name__,
            'selector':type(asyncio.get_running_loop()._selector).__name__,'privateCwdHomeTemp':True,'retainedSystemDrive':os.environ['SystemDrive']},
            'schedules':table,'observableTranscripts':transcripts}
if __name__=='__main__':
    assert sys.argv[1:] in ([],['--record'])
    result=asyncio.run(main());check_pins();payload=encoded(result)+b'\n';out=O/'observations.json'
    assert len(payload)<200_000
    if sys.argv[1:]==['--record']:
        with out.open('xb') as f: f.write(payload)
    else: assert out.read_bytes()==payload, 'retained result differs'
    print(json.dumps({'finding':result['finding'],'historicOracleMatched':'6/7','schedules':len(result['schedules']),
          'withheld':sum(not r['negativeParent'] for r in result['schedules']),'transcripts':len(result['observableTranscripts']),
          'proofBytes':len(payload),'proofSHA256':H(payload),'afterCalibration':replay.blocked,'collectorQualified':False}))
