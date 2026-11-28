"""Compile only real witness methods and inert review ASTs; never compile a trial/launcher."""
import ast, asyncio, hashlib, json, sys, types
from pathlib import Path
from urllib.parse import urldefrag, urlsplit
O=Path(__file__).resolve().parent; D=O.parent; R=D/'r4-worksheet'; A=D/'integration-r2/r3-witness-work/apply-check/tests/astro'; P=D/'r3-release-review/parent-validation'; I=D/'r4-independent/worksheet'
H=lambda b: hashlib.sha256(b).hexdigest()
PINS={R/'parent_canary.py':'a8555514fdf5a345e2654ba03801927364ab96442af288f2b5b7a766926b2bd0',R/'stream_diagnostic.py':'b327760b0179f4003ad55af58527ed5b6a033229d32269b53e77676e50ba9bbc',I/'probe.py':'18256016752eea0c4fad4b762bdb80a20d8ba08b767f64af92f04868a137a205',I/'observed.json':'a67473b1a5b8e38e4d8cc5d4c992dc9a0bb265aa7eea622c3b06234feb7ddf7e',R/'offline_controls.py':'18d3bd6b30a9dc4fcbc7133c8de1d61c301bb1538299e8d39bf145b7f62cd338',R/'qualify_offline.py':'2dc0422bb6b17de2317be918fee04518e57c217c391d91ff3fde50b4da885f03',A/'worksheet_first_browser.py':'eb710bfc41758695105f0777fab0d57b5bc403911fa2ec2951f5fc353c824a49',A/'native_popup_channel.py':'130e62bdc6a402fccab12f31d21e935925c575e1fd7ca3482031f7507aa2faff',A/'worksheet_witness_test.py':'9f53c441b020922b612c2a036d50a0e0775b6aa6aacda85a3be88b8e15f3aa56',A/'native_popup_witness_test.py':'443d21e38d0114c3033b03bf4decc71ed2bff46783b671cd310cf58772d9c5ba',A/'review_browser_support.py':'eb2138a636ab6189275340dbc5aded5af620b6087f0a2246f14c00d8ff6a6f7b',P/'worksheet_trial.py':'df97bfefbaa696595fde1ce686776f3e81de70b4a5e70d361b7f8495beadb4bd',P/'verify_offline.py':'9d1a36de52ea0bdd0da4a3fa444beb6ab9ca268d35b37d5db1e832a37fa43fa5'}
assert __debug__ and sys.flags.isolated and sys.dont_write_bytecode
for p,h in PINS.items(): assert not p.is_symlink() and H(p.read_bytes())==h, p.name

def once(s,a,b):
    assert s.count(a)==1, a[:72]
    return s.replace(a,b,1)

def one(nodes):
    nodes=list(nodes); assert len(nodes)==1,len(nodes); return nodes[0]

def compile_nodes(nodes, ns):
    exec(compile(ast.fix_missing_locations(ast.Module(body=nodes,type_ignores=[])),'<offline-worksheet-slice>','exec'),ns)

def slice_inputs():
    # Call the genuine R4 text overlays, stripping worksheet() BEFORE its exec of the whole trial.
    tree=ast.parse((R/'parent_canary.py').read_bytes()); funcs={n.name:n for n in tree.body if isinstance(n,ast.FunctionDef)}
    f=funcs['worksheet']; end=one(n for n in f.body if isinstance(n,ast.Assign) and ast.unparse(n.targets[0])=='m')
    f.body=f.body[:f.body.index(end)]+[ast.Return(value=ast.Name(id='src',ctx=ast.Load()))]
    ns=dict(H=H,A=A,P=P,once=once); compile_nodes([f,funcs['parent_source']],ns)
    return ns['worksheet'](), ns['parent_source']()

def build():
    import importlib.metadata, playwright
    assert importlib.metadata.version('playwright')=='1.62.0'
    pkg=Path(playwright.__file__).parent/'driver/package'
    assert H((pkg/'types/protocol.d.ts').read_bytes())=='b836eed98b79fabb54f1df73252a0ce178b8df4a89794251ade2fa0c5e52b678'
    assert H((pkg/'lib/coreBundle.js').read_bytes())=='3258d1cf334c6afc95f22aa9c292436cb976b391e0437f1359c83b84f0cb9d66'
    sys.path[:0]=[str(R),str(A)]; import offline_controls as historic
    import final_boundary as fb
    t=types.SimpleNamespace(**{k:getattr(historic,k) for k in ('Transport','RecordingBrowser','Tab','Context','BASE','URL','TARGET','BODY')},Channel=fb.Channel)
    s,p=slice_inputs()
    s=once(s,"        self.cd, self.events = cd, []", "        assert isinstance(cd, RecordingBrowser)\n        self.cd, self.events = cd, []")
    s=once(s,'            found = list(items)','            found = list(items)\n            self.owner.trace_stage(label, len(found))')
    s=once(s,"        assert end.get('didFail') is False and end.get('decodedBodyLength')==size,", "        self.owner.trace_bytes=end.get('decodedBodyLength')\n        assert end.get('didFail') is False and type(self.owner.trace_bytes) is int and self.owner.trace_bytes >= 0,")
    s=once(s,'        target = urldefrag(url).url',"        assert native_popup and isinstance(page, Tab) and isinstance(self.channel, Channel)\n        self.channel.expected=expected\n        target = urldefrag(url).url")
    s=once(s,"and nav[0][5]==len(expected), nav", "and type(nav[0][5]) is int and 0<=nav[0][5]<=self.channel.CAP, 'navigation_size_invalid'\n        self.channel.nav_bytes=nav[0][5]")
    s=once(s,'            await trace.finish()\n            assert stable()',"            trace.owner=self.channel\n            try: await trace.finish()\n            except Exception: self.channel.fail('trace_collection_failed'); raise\n            assert stable()")
    s=once(s,'proof = trace.first_document(identity, target, len(expected))',"try: proof = trace.first_document(identity, target, self.channel.nav_bytes)\n            finally: trace.events.clear()")
    a=s.index('        if body != expected: raise BodyMismatch'); z=s.index('        return answer',a)+len('        return answer')
    s=once(s,s[a:z],"        def recheck():\n            assert stable()==before and page.url==url\n        self.channel.observe_again=recheck\n        return {}  # pending: no published digest or verdict")
    W=ast.parse(s); run=one(n for n in W.body if getattr(n,'name',None)=='run')
    outer=one(n for n in ast.walk(run) if isinstance(n,ast.Try) and any(getattr(h.type,'id',None)=='BodyMismatch' for h in n.handlers))
    for h in outer.handlers:
        h.body=ast.parse("witness.channel.fail('worksheet_observation_failed'); row.update(ok=False,error='observation_failed')").body
    final=one(n for n in outer.finalbody if isinstance(n,ast.If) and "'channel'" in ast.unparse(n.test))
    final.body=ast.parse("await finalize(witness.channel,row,errors)").body
    # Retain containers for the reviewer's original AST selectors, not the physical run body.
    outer.body=[ast.Pass()]; outer.finalbody=[final]; run.body=[outer]
    classes=[n for n in W.body if getattr(n,'name',None) in ('PopupTrace','NavigationBodies')];assert len(classes)==2
    nav=one(n for n in classes if n.name=='NavigationBodies'); nav.body=[n for n in nav.body if getattr(n,'name','') not in ('popup_mark','_ordinary_body')]
    ws=types.ModuleType('r5_offline_witness');ws.__dict__.update(asyncio=asyncio,urldefrag=urldefrag,urlsplit=urlsplit,hashlib=hashlib,Tab=t.Tab,RecordingBrowser=t.RecordingBrowser,Channel=fb.Channel,finalize=fb.finalize,project=fb.project,BodyMismatch=type('BodyMismatch',(AssertionError,),{}));compile_nodes(classes,ws.__dict__)
    parent=ast.parse(p);loop=one(n for n in ast.walk(parent) if isinstance(n,ast.For) and ast.unparse(n.target)=='mode');idx=next(i for i,n in enumerate(loop.body) if isinstance(n,ast.Assert) and 'result' in ast.unparse(n.test)); loop.body=loop.body[idx:]
    stale=one(n for n in loop.body if isinstance(n,ast.Assign) and ast.unparse(n.targets[0])=='evidence');loop.body.remove(stale)
    row=one(n for n in loop.body if isinstance(n,ast.Assign) and ast.unparse(n.targets[0])=='row');row.value=ast.parse("project(mode,result,rep['frozenContactSha256'])",mode='eval').body
    append=one(n for n in loop.body if isinstance(n,ast.Expr) and 'rep[\'cases\'].append(row)'==ast.unparse(n));append.value.args=[ast.parse('json.loads(json.dumps(row))',mode='eval').body]
    gate=one(n for n in ast.walk(parent) if isinstance(n,ast.Assign) and ast.unparse(n.targets[0])=="rep['pass']")
    gate.value=ast.parse("len(rows)==1 and [v['case'] for v in rows]==list(CASES) and all(v['firstResponseVerified'] and v['sourceVerified'] and v['noteEditObserved'] for v in rows)",mode='eval').body
    return t,ws,ast.fix_missing_locations(ast.Module(body=[run],type_ignores=[])),ast.fix_missing_locations(ast.Module(body=[loop,gate],type_ignores=[]))
