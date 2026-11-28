"""Offline only. python -B replay.py {red,green}; no server, browser or Git writes."""
from pathlib import Path
import asyncio
import sys
import unittest

here = Path(__file__).resolve().parent
original = here.parents[3] / 'motion-integration/tests/astro'
assert original.is_dir()
mode, = sys.argv[1:]
assert mode in ('red','green')
sys.dont_write_bytecode = True
sys.path.insert(0, str(original if mode=='red' else here))
if mode=='green': sys.path.insert(1, str(original))
import worksheet_first_browser as implementation
sys.path.insert(0, str(here))
import native_popup_witness_test as cases
assert Path(implementation.__file__).resolve().parent==(original if mode=='red' else here)
assert Path(cases.__file__).resolve().parent==here

if mode=='red':
    async def original_control():
        ctx=cases.Context(); witness=implementation.NavigationBodies(ctx,cases.BASE)
        tab=cases.Tab(content=b'X'+cases.BODY[1:]); mark=witness.mark()
        try: await witness.require(tab,cases.URL,cases.BODY,mark,native_popup=True)
        except AssertionError as error: print('BASELINE wrong byte rejected:',error,flush=True)
        else: raise AssertionError('the baseline failed to detect the one-byte control')
    asyncio.run(original_control())
    names=['native_popup_witness_test.FirstCommitChronology.'+name for name in (
        'test_wrong_first_byte_replaced_before_first_loader_sample',
        'test_lone_good_response_after_unobserved_replacement_is_not_proof')]
else: names=['worksheet_witness_test','native_popup_witness_test']
result=unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromNames(names))
raise SystemExit(not result.wasSuccessful())
