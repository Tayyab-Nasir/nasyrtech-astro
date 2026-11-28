import sys,json,unittest,io,asyncio,hashlib
from pathlib import Path
O=Path(__file__).resolve().parent;sys.path.insert(0,str(O));import offline_controls as t,parent_canary as pc
pc.prepare();ws=pc.worksheet();assert ws.__base_file__==str(t.A/'worksheet_first_browser.py')
s=unittest.defaultTestLoader.loadTestsFromNames(['worksheet_witness_test','native_popup_witness_test','offline_controls']);b=io.StringIO();r=unittest.TextTestRunner(stream=b,verbosity=2).run(s);assert r.wasSuccessful() and not r.skipped,b.getvalue()
async def main():
 rows={}
 for mode in ('ordinary','partial','early','all absent','no request','no response','no wire','no finish','wrong ID','wrong chunk','wrong session','swapped','304','finished early','decoded only','short','bad prefix','bad first good later','wrong'):
  state,d,calls=await t.exercise(mode,ws);assert state==('MISMATCH' if mode=='wrong' else 'VERIFIED' if mode in ('ordinary','partial') else 'UNVERIFIED'),(mode,state,d);rows[mode]=dict(state=state,diagnostic=d,commands=calls)
 return rows
print(json.dumps({'scope':'offline; real R3 navigation verifier, R4 stream channel, in-memory transport only','tests':r.testsRun,'skipped':len(r.skipped),'unitLog':b.getvalue(),'integrated':asyncio.run(main())},separators=(',',':')))
