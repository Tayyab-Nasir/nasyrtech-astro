"""Offline control: no Playwright page, sockets, fake DOM, or synthetic images."""
import ast, importlib.util, json, subprocess, sys, unittest
from pathlib import Path
D=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
BASELINE='--baseline' in sys.argv
if BASELINE: sys.argv.remove('--baseline')
sys.path.insert(0,str(D.parent/'photo'))
import photo_operator as P
R=json.loads((D.parent/'photo/runs/ed285809-9bbd-4eaf-b482-621ce097c250/receipt.json').read_text())

class Check(unittest.TestCase):
    def test_receipt(self):
        self.assertTrue(R['guardVerified']); self.assertEqual(P.disposition(R['pairs']),'unmatched')
        self.assertEqual(R['pairs'][0]['roi']['changedPixels'],0); self.assertIsNone(R['pairs'][1]); self.assertNotIn('approach',R['visits']['2-scratch'])
        self.assertEqual(R['visits']['2-scratch']['unmatched'],'Page.wait_for_function: Timeout 4500ms exceeded.')
        self.assertTrue(all(P.stable(R['visits'][k]['approach']) for k in ('1-reference','1-scratch','2-reference')))
    def test_delta(self):
        if BASELINE:
            self.assertIn('failurePhase',R['visits']['2-scratch'],'unmodified receipt has no failure phase or entry geometry')
        self.assertTrue((D/'diagnose.py').is_file(),'missing optional entry/failure recorder')
        import diagnose as M
        self.assertIs(M.P,P)
        import inspect
        for fn,gesture in [(P.capture,M.WORK),(P.R.action,M.SELECT)]:
            self.assertIn(gesture,[n.value for n in ast.walk(ast.parse(inspect.getsource(fn))) if isinstance(n,ast.Constant)])
            js=M.bracket(gesture); self.assertEqual(js.count(gesture),1); self.assertNotIn('scrollTo(',js.replace(gesture,'')); self.assertNotIn('scrollIntoView',js)
            subprocess.run(['node','--check','-'],input='('+js+');',text=True,check=True)
        subprocess.run(['node','--check','-'],input='('+M.FAIL_JS+');',text=True,check=True)
        for phase in ['selection-predicate','settle-or-paint']:
            d={}; real=R['visits']['1-reference']['approach'][0]; failure=P.RTimeout('offline control')
            with self.assertRaises(P.RTimeout) as raised:
                with M.record_failure(d,lambda:phase,lambda:real): raise failure
            self.assertIs(raised.exception,failure); self.assertEqual(d['failurePhase'],phase); self.assertEqual(d['failureObservation'],real)
        d={}
        with self.assertRaises(P.Cue) as raised:
            with M.record_failure(d,lambda:'selection-predicate',lambda:1/0): raise P.Cue('original')
        self.assertEqual(str(raised.exception),'original'); self.assertIn('observationError',d); self.assertNotIn('failureObservation',d)
if __name__=='__main__': unittest.main(verbosity=2)
