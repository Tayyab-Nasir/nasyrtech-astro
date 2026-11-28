import json, subprocess,sys,tempfile,unittest
from pathlib import Path
from common import ROOT


class Controls(unittest.TestCase):
    def test_generated_font_and_stale_controls(self):
        with tempfile.TemporaryDirectory(dir=ROOT) as t:
            out=Path(t)/'output';p=subprocess.run([sys.executable,'-B',str(ROOT/'controls.py'),'--out',str(out)],capture_output=True,text=True)
            self.assertEqual(p.returncode,0,p.stderr+p.stdout)
            r=json.loads((out/'report.json').read_bytes());self.assertEqual(r['fixture_only'],True)
            self.assertEqual(r['generated_accounting']['counts']['generated_deltas'],3)
            self.assertEqual(r['generated_accounting']['strict_result'],'FAIL')
            self.assertFalse(r['generated_accounting']['font_urls'][0]['old_url']['serves_original_bytes'])
            self.assertGreater(r['browser_stale_attempts'],0);self.assertTrue(r['stale_static']['hits']);self.assertFalse(r['clean_static']['hits'])
            self.assertEqual(r['without_request_proof_exit'],2)

if __name__=='__main__':unittest.main()
