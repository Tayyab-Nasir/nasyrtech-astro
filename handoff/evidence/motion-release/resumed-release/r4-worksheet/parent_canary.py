"""One parent-owned capability sample against the pinned static allowlist; never a release gate."""
import hashlib, importlib.metadata, sys, types
from pathlib import Path
O=Path(__file__).resolve().parent;D=O.parent;P=D/'r3-release-review/parent-validation';A=D/'integration-r2/r3-witness-work/apply-check/tests/astro'
H=lambda b:hashlib.sha256(b).hexdigest()
def once(s,a,b):
 if s.count(a)!=1:raise RuntimeError('pinned QA anchor changed: '+a[:55])
 return s.replace(a,b)
def worksheet():
 src=(A/'worksheet_first_browser.py').read_text(encoding='utf8'); assert H(src.encode())=='4fed4ceb036eb9433f321de31b72f5c7fbd346ef947567501efa40b4d3e5535c'
 src=once(src,'from native_popup_channel import NativeBodyChannel','from stream_diagnostic import Channel as NativeBodyChannel')
 src=once(src,"            await network.send('Target.setDiscoverTargets'","            self.channel.authorized,self.channel.expected_size=self.admitted\n            await network.send('Target.setDiscoverTargets'")
 src=once(src,'            click_mark = await witness.popup_mark',"            if native_document is not None:\n                assert permit_native(native_document), 'parent static allowlist denied destination'\n                witness.admitted=(native_document,len(dest))\n            click_mark = await witness.popup_mark")
 src=once(src,'            proof = trace.first_document','            self.channel.observedIdentity=identity\n            proof = trace.first_document')
 src=once(src,"        assert body == expected, 'first native document bytes differ from the named package'", "        if body != expected: raise BodyMismatch('first native document bytes differ from the named package')")
 src=once(src,"answer = receipt(body, 'Chrome Network.getResponseBody(requestId)')", "answer = receipt(body, 'Chrome Network.streamResourceContent(requestId)'); answer['state']='VERIFIED'")
 src=once(src,'    except Exception as ex:row.update(ok=False,error=',"    except BodyMismatch as ex:\n        row['documents']['contact']={'verified':False,'state':'MISMATCH','sha256':witness.channel.digest};row.update(ok=False,error=str(ex))\n    except Exception as ex:row.update(ok=False,error=")
 src=once(src,"        if getattr(witness,'channel',None): await witness.channel.close()", "        if getattr(witness,'channel',None):\n            c=witness.channel; await c.close(); d=row['documents'].setdefault('contact',{'verified':False,'state':'UNVERIFIED'})\n            if c.reasons or errors or (not d.get('verified') and d.get('state')!='MISMATCH'):\n                c.fail('outer_check_failed'); d.clear();d.update(verified=False,state='UNVERIFIED');row['ok']=False\n            d['diagnostic']=c.snapshot()")
 m=types.ModuleType('r4_verified_worksheet');m.__file__=str(O/'parent_canary.py');m.__base_file__=str(A/'worksheet_first_browser.py');m.BodyMismatch=type('BodyMismatch',(AssertionError,),{});exec(compile(src,m.__file__,'exec'),m.__dict__);return m

def parent_source():
 raw=(P/'worksheet_trial.py').read_bytes();assert H(raw)=='df97bfefbaa696595fde1ce686776f3e81de70b4a5e70d361b7f8495beadb4bd';s=raw.decode().replace('\r\n','\n')
 s=once(s,";import worksheet_first_browser as ws",";ws=worksheet()")
 s=once(s,'Path(ws.__file__).resolve()', 'Path(ws.__base_file__).resolve()')
 s=once(s,"CASES=('new-tab','middle')","CASES=('new-tab',)")
 s=once(s,"    reader=next(t.client.glob", "    ws.permit_native=lambda url:t.permit(t.base,url,'GET')\n    reader=next(t.client.glob")
 s=once(s,"out=HERE/'native-runs'", "out=D/'r4-worksheet-parent-canaries'")
 s=once(s,"One attempt for each physical modified click, on unchanged R2 application; only the test code is R3.","Single parent-authorized observer capability canary on approved bound app; not product acceptance.")
 s=once(s,"row={'case':mode,'gestureRunnerOK'", "row={'state':d.get('state','UNVERIFIED'),'diagnostic':d.get('diagnostic',{}),'case':mode,'gestureRunnerOK'")
 s=once(s,"and len({v['firstDocument'].get('targetId') for v in rows})==2", "and len(rows)==1 and rows[0]['state']=='VERIFIED' and rows[0]['diagnostic'].get('bodySha256')==rep['frozenContactSha256']")
 s=once(s,"'firstDocument':first,'sha256':d.get('sha256'),'error':str(result.get('error',''))[:450]","'firstDocument':{k:(safe_id(v) if k.endswith('Id') else v) for k,v in first.items()},'sha256':d.get('sha256'),'error':('see structured diagnostic' if result.get('error') else '')")
 s=once(s,"rep['allowedMethods']=dict(allowed)","rep['scope']='Single capability canary, not packaged qualification';rep['addonSha256']=addon_hashes();rep['allowedMethods']=dict(allowed)")
 return s

def addon_hashes():return {n:H((O/n).read_bytes()) for n in ('parent_canary.py','stream_diagnostic.py')}
def prepare():
 assert __debug__ and sys.flags.isolated and sys.dont_write_bytecode and importlib.metadata.version('playwright')=='1.62.0'
 sys.path[:0]=[str(O),str(A),str(P)];import playwright
 pkg=Path(playwright.__file__).parent/'driver/package';assert H((pkg/'types/protocol.d.ts').read_bytes())=='b836eed98b79fabb54f1df73252a0ce178b8df4a89794251ade2fa0c5e52b678' and H((pkg/'lib/coreBundle.js').read_bytes())=='3258d1cf334c6afc95f22aa9c292436cb976b391e0437f1359c83b84f0cb9d66'
 assert H((P/'verify_offline.py').read_bytes())=='9d1a36de52ea0bdd0da4a3fa444beb6ab9ca268d35b37d5db1e832a37fa43fa5'
 s=parent_source();return compile(s,str(P/'worksheet_trial.py'),'exec')
if __name__=='__main__':
 code=prepare()
 if sys.argv[1:]==['--offline-check']:
  worksheet();print('Pinned worksheet and parent overlays compiled; browser path NOT invoked.')
 elif sys.argv[1:]==['--parent-capability-canary']:
  ns=dict(__name__='r4_guarded_parent',__file__=str(P/'worksheet_trial.py'),D=D,worksheet=worksheet,addon_hashes=addon_hashes,safe_id=lambda x:H(x.encode())[:24] if isinstance(x,str) and x else None);exec(code,ns);raise SystemExit(ns['main']())
 else:raise SystemExit('Use --offline-check; only the parent may authorize --parent-capability-canary.')
