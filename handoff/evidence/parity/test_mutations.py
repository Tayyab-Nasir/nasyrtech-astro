"""Executable mutation contracts. A missing diff, or a failed self-compare, is a test failure."""
import unittest
from pathlib import Path
from copy import deepcopy
import parity

DOC='''<!doctype html><html lang="en"><head><title>Title</title><link rel="canonical" href="https://example.invalid/a/"><meta name="robots" content="noindex"><meta name="description" content="Summary"><meta property="og:title" content="Social"><meta name="twitter:card" content="summary"><script type="application/ld+json">{"@type":"Article","name":"Real"}</script></head><body><main><h1 aria-label="All choices"><span class="sr-only">First</span><span aria-hidden="true">Alternate words</span></h1><p>Alpha</p><p>Beta</p><a href="/buy/?x=1&amp;y=2#target" download="score.csv">Score</a><figure style="object-position:12% 18%"><img src="/a.webp" srcset="/a.webp 1x, /b.webp 2x" alt="Blue" width="640" height="400"></figure><video poster="/frame.webp"><source src="/m.mp4" type="video/mp4"><track kind="captions" src="/m.vtt"></video><label for="hours">Weekly hours</label><input id="hours" min="1" max="40" type="number"><div id="target">Destination</div></main></body></html>'''
MUTATIONS=[('semantic copy order','<p>Alpha</p><p>Beta</p>','<p>Beta</p><p>Alpha</p>','copy'),('accessible label','All choices','All wrong','labels'),('hidden variant','Alternate words','Other words','hidden_copy'),('screen-reader alternative','>First<','>Changed<','screen_reader_copy'),('href query/fragment','y=2#target','y=3#other','links'),('link text','>Score<','>Matrix<','links'),('title','>Title<','>Wrong<','title'),('canonical','invalid/a/','invalid/b/','canonical'),('description','Summary','Other','meta'),('robots','noindex','index','meta'),('open graph','Social','New','meta'),('twitter','content="summary"','content="wrong"','meta'),('structured data','"Real"','"Wrong"','jsonld'),('srcset','/b.webp 2x','/c.webp 2x','media'),('image src','src="/a.webp"','src="/b.webp"','media'),('alt','alt="Blue"','alt="Red"','media'),('crop','12% 18%','9% 8%','crops'),('video','/m.mp4','/m2.mp4','media'),('poster','/frame.webp','/wrong.webp','media'),('captions','/m.vtt','/n.vtt','media'),('download','score.csv','other.csv','links'),('worksheet bound','max="40"','max="8"','controls'),('fragment target','id="target"','id="moved"','targets')]
class MutationContract(unittest.TestCase):
    def test_field_failures_use_real_differ(self):
        self.assertTrue(Path(__file__).with_name('verify.py').exists(),'integrated verifier must exist')
        import verify
        exp=parity.extract(DOC)
        self.assertEqual(verify.fields_diff('/a/',exp,parity.extract(DOC)),[])
        for label,before,after,field in MUTATIONS:
            with self.subTest(change=label):
                self.assertIn(before,DOC)
                ds=verify.fields_diff('/a/',exp,parity.extract(DOC.replace(before,after)))
                self.assertIn(field,{d['field'] for d in ds})
        # JSON object-key order has no meaning; array order still does.
        reordered=DOC.replace('{"@type":"Article","name":"Real"}','{"name":"Real","@type":"Article"}')
        self.assertEqual(verify.fields_diff('/a/',exp,parity.extract(reordered)),[])
    def test_network_and_binary_fail_closed(self):
        self.assertTrue(Path(__file__).with_name('verify.py').exists(),'integrated verifier must exist')
        import verify
        for field,before,after in [('status',404,200),('location','/dst/?a=1#here','/dst/?a=1'),('sha256','0'*64,'1'*64),('mime','text/html','text/plain')]:
            self.assertIn(field,{d['field'] for d in verify.fields_diff('/probe',{field:before},{field:after})})
        for path in ['/api/assistant/inbox','//elsewhere.invalid/x','/assistant-inbox/private','/x/../api/site-count','/%61pi/site-count']:
            with self.assertRaises(ValueError):verify.safe_target(path)
if __name__=='__main__': unittest.main(verbosity=2)
