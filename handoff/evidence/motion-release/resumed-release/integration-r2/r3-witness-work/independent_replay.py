import asyncio, base64, hashlib, importlib.util, json, subprocess, sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
S=HERE/'tests/astro'; sys.path.insert(0,str(S))
import worksheet_first_browser as guard
import native_popup_witness_test as fixtures
import playwright
I=Path(r"C:/Users/Asus/NasyrTech/Astro-Migration/evidence/motion-release/resumed-release/review-b2/worksheet")
s=importlib.util.spec_from_file_location('independent',I/'independent.py'); v=importlib.util.module_from_spec(s); s.loader.exec_module(v)
v.DRIVER=json.loads(subprocess.check_output(['node',str(I/'driver-body.cjs'),str(Path(playwright.__file__).parent/'driver/package/lib/coreBundle.js')]))
b=fixtures.RecordingBrowser(); b.recording=True; tab=fixtures.Tab(); b.document(tab); v.TEMPLATE=b.events
# Keep independent.check, Bus trace, Page, Context, and installed driver callback unmodified.
# Adapt only the two new browser-session capabilities absent from the historical transport.
if hasattr(guard,'NativeBodyChannel'):
    original_bus=v.Bus
    class R3Bus(original_bus):
        async def new_browser_cdp_session(self):
            if hasattr(self,'network'): return self.network
            self.network=fixtures.MemoryNetwork(); instances.append(self.network); return self
        async def send(self,name,args=None):
            if name=='Target.getTargets':
                self.log.append(name)
                return {'targetInfos':[{'targetId':'source','type':'page','browserContextId':'isolated','url':fixtures.BASE+guard.PATH+guard.Q}]}
            return await super().send(name,args)
        def doc(self,loader,**kwargs):
            super().doc(loader,**kwargs)
            payload={'driver_fallback':b'', 'unbound_pair':v.BAD, 'valid':v.BODY,'stop_pair':v.BODY}[self_case[0]]
            self.network.document('popup',loader,v.DEST,payload)
    v.Bus=R3Bus
instances=[]; self_case=['']
async def main():
    out={}
    for case in ('driver_fallback','unbound_pair'):
        self_case[0]=case
        row=await v.check(guard,case,True); out[case]=row
        print(case,json.dumps(row,sort_keys=True))
    if hasattr(guard,'NativeBodyChannel'):
        for case in ('stop_pair','valid'):
            self_case[0]=case; row=await v.check(guard,case, case=='valid'); print(case,json.dumps(row,sort_keys=True)); assert row['accepted']==(case=='valid'), row
        assert all(not x['bodyReadFromRequest'] for x in out.values())
        assert all(net.reads==[{'requestId':'first'}] for net in instances[:2]), [n.reads for n in instances]
        assert 'empty' in out['driver_fallback']['reason'] and 'bytes differ' in out['unbound_pair']['reason']
    print('installed driver',json.dumps(v.DRIVER,sort_keys=True))
    assert not any(x['accepted'] for x in out.values()), 'original first response falsely certified'
if __name__=='__main__':asyncio.run(main())
