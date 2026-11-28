import csv,json,subprocess,sys,tempfile,unittest
from pathlib import Path
from PIL import Image
from common import ROOT,LAB,PAR
from visual import full_diff
from assets import kind,availability


class Guards(unittest.TestCase):
    def test_alpha_only_and_rgb_under_transparency_count(self):
        x=Image.new('RGBA',(2,1),(20,20,20,0));y=x.copy();y.putpixel((0,0),(21,20,20,0));y.putpixel((1,0),(20,20,20,1));m,n,box=full_diff(x,y);self.assertEqual((n,box),(2,(0,0,2,1)))
    def test_asset_naming_is_not_a_blanket_exemption(self):
        self.assertEqual(kind('_astro/app.Abcd1234.js',{},set()),'generated-implementation');self.assertTrue(kind('assets/app-ABCD1234.js',{}, {'assets/app-ABCD1234.js'}).startswith('protected'))
        for path in ('_astro/font.ABCDefgh.woff2','images/generated/body-720.webp','downloads/notice.css','assistant-inbox/inbox.js','licenses/NOTICE','DESIGN.md','assets/custom.js'):
            self.assertTrue(kind(path,{},set()).startswith('protected'),path)
        self.assertIsNone(availability(None,'a'*64)['serves_original_bytes']);self.assertFalse(availability({'status':200,'sha256':'b'*64},'a'*64)['serves_original_bytes']);self.assertFalse(availability({'status':302,'location':'/font-new'},'a'*64)['serves_original_bytes'])
    def test_missing_duplicate_and_extra_manifest_keys_fail_closed(self):
        with tempfile.TemporaryDirectory(dir=ROOT) as t:
            tmp=Path(t);cand=tmp/'capture';cand.mkdir();dest=tmp/'report'
            with (LAB/'screenshots.csv').open(encoding='utf-8-sig',newline='') as f:
                reader=csv.DictReader(f);fields=reader.fieldnames;first=next(reader)
            with (cand/'screenshots.csv').open('w',newline='',encoding='utf8') as f:
                wr=csv.DictWriter(f,fieldnames=fields);wr.writeheader();wr.writerow(first);wr.writerow(first);wr.writerow(dict(first,name='extra-unregistered'))
            p=subprocess.run([sys.executable,'-B',str(ROOT/'visual.py'),'--candidate',str(cand),'--out',str(dest)],capture_output=True,text=True)
            self.assertEqual(p.returncode,2,p.stderr);r=json.loads((dest/'report.json').read_bytes());self.assertEqual(r['counts']['missing'],71);self.assertEqual(r['counts']['invalid'],1);self.assertGreaterEqual(r['counts']['coverage_issues'],74)
    def test_output_cannot_overwrite_input(self):
        p=subprocess.run([sys.executable,'-B',str(ROOT/'visual.py'),'--candidate',str(LAB),'--out',str(LAB)],capture_output=True,text=True)
        self.assertEqual(p.returncode,2);self.assertIn('outside inputs',p.stderr)

    def test_invalid_prerequisites_still_leave_readable_and_machine_reports(self):
        with tempfile.TemporaryDirectory(dir=ROOT) as t:
            p=Path(t);empty=p/'empty';empty.mkdir();invalid=p/'bad.json';invalid.write_text('{}',encoding='utf8')
            for script,args,name in [('visual.py',['--candidate',str(empty)],'index.html'),('assets.py',['--raw',str(invalid)],'review.md')]:
                out=p/script.split('.')[0];proc=subprocess.run([sys.executable,'-B',str(ROOT/script),*args,'--out',str(out)],capture_output=True,text=True)
                self.assertEqual(proc.returncode,2);self.assertTrue((out/name).is_file());self.assertEqual(json.loads((out/'report.json').read_bytes())['exit_code'],2)

if __name__=='__main__':unittest.main()
