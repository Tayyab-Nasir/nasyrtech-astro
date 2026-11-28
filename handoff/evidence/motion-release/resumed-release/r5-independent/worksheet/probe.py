"""Independent, in-memory teardown schedules. No driver, target, or launcher."""
import asyncio, contextlib, hashlib, io, json, re, sys
from pathlib import Path

D = Path(__file__).resolve().parents[2]
R = D / 'r5-worksheet'
H = lambda data: hashlib.sha256(data).hexdigest()
assert __debug__ and sys.flags.isolated and sys.dont_write_bytecode
manifest = (R / 'SHA256SUMS.txt').read_bytes()
assert H(manifest) == 'a7c2ae72393df1033f0e5613f8e74dfa06de7c601fbc817b7a8be64d44b6925a'
names = {'candidate.json','controls.json','extra.json','final_boundary.py','HANDOFF.md','offline_slice.py','r4.json','replay.py'}
entries = [re.fullmatch(r'([0-9a-f]{64})  ([A-Za-z0-9_.]+)', line).groups() for line in manifest.decode('ascii').splitlines()]
assert len(entries) == len(names) and {n for h,n in entries} == names
for pin, name in entries:
    path = R / name
    assert not path.is_symlink() and H(path.read_bytes()) == pin
sys.path.insert(0, str(R))
import replay  # installs/calibrates audit hook; no __main__, no broad suite
ns, _ = replay.inputs()  # pinned timer-only loop, fixture classes and exact R5 AST fragments
t, ws = ns['t'], ns['ws']

class AwaitedDetach(t.Transport):
    async def detach(self):
        await asyncio.sleep(0)
        self.at_ack()  # inside the awaited native close, after require() returned

async def exercise(case, expected_state, expected_accept, source=True, note=True):
    n = AwaitedDetach('ordinary'); c = t.Channel(n, set(), 'ctx')
    c.authorized = t.TARGET; c.expected_size = len(t.BODY)
    n.cb['Target.targetCreated']({'targetInfo':{'targetId':'main','type':'page','browserContextId':'ctx'}})
    await c.task
    data = t.BODY[:-2] if case == 'short body; detach error' else t.BODY
    n.req(); n.wire(); n.resp(); await asyncio.sleep(0); await c.worker
    n.chunk(data); n.e('loadingFinished', {'requestId':'first'})
    def add_history_entry(tab):
        tab.history.append({**tab.history[0], 'id':tab.history[0]['id'] + 1})
    class HistoryTimingTab(t.Tab):
        async def evaluate(self, expression):
            if case == 'same-URL history change before last history read' and 'length' in expression:
                add_history_entry(self)
            return await super().evaluate(expression)
    tab = HistoryTimingTab(content=data); tab.nav[0][5] = len(data)
    ctx = t.Context(); w = ws.NavigationBodies(ctx, t.BASE); w.channel = c
    trace_input = t.RecordingBrowser(); trace_input.recording = True; trace_input.document(tab)
    trace = ws.PopupTrace(trace_input); trace.existing = {'source'}
    errors = []; row = {'case':'new-tab','documents':{'source':{'verified':source}},'handoff':{'editedNoteRetained':note}}
    seam = {}; initial_entry = tab.history[0]['id']; initial_url = tab.url
    def at_ack():
        seam.update(fired=True, tabSessionAlreadyDetached=tab.closed, hasProvisionalDigest=bool(c.digest or row['documents'].get('contact',{}).get('sha256')))
        assert tab.closed and c.reads == 1 and not c.sealed
        if case == 'short body; detach error': raise RuntimeError('fixture detach failure')
        if case == 'late main-frame pair': ctx.send(tab, status=503)
        if case == 'late worksheet error': errors.append('synthetic functional error')
        if case == 'same-URL history change':
            # A same-document history transition: no second HTTP response is alleged or manufactured.
            add_history_entry(tab)
    n.at_ack = at_ack
    result = await ns['ns']['sample'](w,tab,(0,0,trace),row,errors,None)
    env = dict(mode='new-tab', result=result, rep={'frozenContactSha256':H(t.BODY),'cases':[]}, json=json, safe_id=c.safe, project=ws.project, CASES=('new-tab',))
    with contextlib.redirect_stdout(io.StringIO()): exec(ns['proj'], env)
    env['rows'] = env['rep']['cases']; exec(ns['gcode'], env)
    actual = env['rows'][0]; diag = actual['diagnostic']; digest = H(data) if expected_state in ('VERIFIED','MISMATCH') else None
    expected = dict(state=expected_state, rowSha=digest, diagnosticSha=digest, firstResponseVerified=expected_state=='VERIFIED', accepted=expected_accept, sourceVerified=source, noteEditObserved=note)
    observed = dict(state=actual['state'], rowSha=actual['sha256'], diagnosticSha=diag['bodySha256'], firstResponseVerified=actual['firstResponseVerified'], accepted=env['rep']['pass'], sourceVerified=actual['sourceVerified'], noteEditObserved=actual['noteEditObserved'])
    assert seam['fired'] and seam['tabSessionAlreadyDetached'] and not seam['hasProvisionalDigest']
    assert [cmd for cmd,_ in n.calls] == ['Network.enable','Network.streamResourceContent']
    assert diag['readAttempts'] == 1 and diag['counts']['wire'] == diag['counts']['finish'] == 1
    assert diag['observationClosed'] == (case != 'short body; detach error')
    causes={'short body; detach error':'detach_failed','late main-frame pair':'late_navigation_conflict','late worksheet error':'worksheet_errors'}
    if case in causes: assert causes[case] in diag['reasons']
    if case.startswith('same-URL history change'): assert len(tab.history)==2 and tab.history[-1]['id']!=initial_entry and tab.url==initial_url
    return dict(case=case,expected=expected,observed=observed,match=expected==observed,atAwait=seam,closed=diag['observationClosed'],reasons=diag['reasons'],historyEntries=len(tab.history),sameEntry=tab.history[-1]['id']==initial_entry,unchangedURL=tab.url==initial_url,serializedRowSHA256=H(json.dumps(actual,sort_keys=True,separators=(',',':')).encode()))

async def main():
    return [await exercise(*args) for args in [('short body; detach error','UNVERIFIED',False),('late main-frame pair','UNVERIFIED',False),('late worksheet error','UNVERIFIED',False),('same-URL history change before last history read','UNVERIFIED',False),('same-URL history change','UNVERIFIED',False),('source absent; note retained','VERIFIED',False,False,True),('source verified; note absent','VERIFIED',False,True,False)]]

rows=asyncio.run(main()); assert not replay.blocked
print(json.dumps(dict(scope='offline fixtures only',manifestSHA256=H(manifest),auditDeniedAttempts=replay.blocked,passed=sum(r['match'] for r in rows),total=len(rows),rows=rows),indent=1))
sys.exit(int(not all(r['match'] for r in rows)))
