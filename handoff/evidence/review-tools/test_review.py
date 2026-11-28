"""Offline regression tests; no fixture ever writes through a link to a frozen file."""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LAB = ROOT.parent / 'astra-r2/lab/original'
PAR = ROOT.parent / 'astra-r2/parity'


class PairTests(unittest.TestCase):
    def test_exact_one_pixel_control_keeps_all_72_keys(self):
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
            dest = Path(tmp) / 'pair'
            cmd = [sys.executable, '-B', str(ROOT/'visual.py'), '--candidate', str(LAB), '--one-pixel-control', '--out', str(dest)]
            proc = subprocess.run(cmd, capture_output=True, text=True)
            self.assertEqual(proc.returncode, 1, proc.stderr)
            report = json.loads((dest/'report.json').read_bytes())
            self.assertEqual(report['counts']['compared'], 72)
            self.assertEqual(report['counts']['changed_pairs'], 1)
            self.assertEqual(report['counts']['changed_pixels'], 1)
            self.assertEqual(report['counts']['static_watch_flags'], 1)
            self.assertEqual(report['counts']['coverage_issues'], 0)
            self.assertEqual(len(list(dest.rglob('*.png'))), 2)  # mutation + exact diff, not 72 raster copies


if __name__ == '__main__':
    unittest.main()
