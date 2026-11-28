import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
ROOT = Path(__file__).resolve().parent
PAR = ROOT.parent/'astra-r2/parity'


class ClassifierCases(unittest.TestCase):
    def test_frozen_negative_preserves_every_strict_row(self):
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
            out = Path(tmp)/'assets'
            raw = PAR/'reports/known-failure.json'
            proc = subprocess.run([sys.executable, '-B', str(ROOT/'assets.py'), '--raw', str(raw), '--out', str(out)], capture_output=True, text=True)
            self.assertEqual(proc.returncode, 1, proc.stderr)
            r = json.loads((out/'report.json').read_bytes())
            self.assertEqual([d['strict'] for d in r['findings']], json.loads(raw.read_bytes())['differences'])
            self.assertEqual(r['strict_result'], 'FAIL')
            self.assertFalse(r['candidate_accepted_by_tool'])
            self.assertEqual(r['counts']['protected_findings'], 14)
            self.assertIn('credit_labels', [d['strict']['field'] for d in r['findings']])


if __name__ == '__main__':
    unittest.main()
