"""Offline regression: an R2-observed home visit, its real censor, and a shortened cutoff."""
import json, subprocess, unittest
from pathlib import Path
H=Path(__file__).resolve().parent
R=H.parent/'astra-r2/lab/original/performance/home'
class Scoring(unittest.TestCase):
    def score(self,idx,ms):
        self.assertTrue((H/'score.mjs').exists(),'per-capture offline scorer not implemented')
        d=R/f'run-{idx:02}'
        p=subprocess.run(['node',str(H/'score.mjs'),str(d),str(ms)],capture_output=True,text=True,check=True)
        return json.loads(p.stdout),json.loads((d/'metrics.json').read_bytes())
    def test_observed_matches_r2(self):
        s,old=self.score(1,18000); self.assertAlmostEqual(s['tbtMs'],old['tbtMs'],places=7); self.assertAlmostEqual(s['ttiMs'],old['ttiMs'],places=7)
    def test_real_censor_is_null(self):
        s,_=self.score(4,18000); self.assertIsNone(s['tbtMs']);self.assertIsNone(s['ttiMs']);self.assertEqual(s['metricFailures']['TBT']['code'],'NO_TTI_CPU_IDLE_PERIOD')
    def test_recording_tail_cannot_prove_a_quiet_period(self):
        s,_=self.score(1,14000);self.assertIsNone(s['tbtMs']);self.assertIsNone(s['ttiMs'])
if __name__=='__main__':unittest.main()
