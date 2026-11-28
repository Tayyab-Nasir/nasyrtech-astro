"""Local admission controls; never mutate a real package or start a server."""
import hashlib, importlib.util, json, os, sys, tempfile, unittest
from pathlib import Path
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
try: import publication_gate as g
except ModuleNotFoundError: g=None
class Admission(unittest.TestCase):
 def setUp(self): self.assertIsNotNone(g,'publication admission adapter not implemented')
 def test_exact_loopback(self):
  for u in ('https://127.0.0.1:4871','http://localhost:4871','http://127.0.0.1:4872','http://127.0.0.1:4871/','http://127.0.0.1:4871@elsewhere','http://127.0.0.1:4873'):
   with self.subTest(u=u), self.assertRaises(ValueError): g.port_for('final',u)
  self.assertEqual(g.port_for('final','http://127.0.0.1:49984'),49984)
 def test_private_file_rejected_even_when_hash_consistent(self):
  with tempfile.TemporaryDirectory(dir=HERE) as t:
   p=Path(t)/'.env.fixture';p.write_bytes(b'harmless QA fixture');self.assertTrue(hashlib.sha256(p.read_bytes()).digest())
   with self.assertRaisesRegex(ValueError,'private|unknown|forbidden'):g.public_names(Path(t),set())
 def test_unknown_file_or_unhashed_framework_refused(self):
  for n in ('another.json','assets/ordinary.js','assets/pricing-views/unknown.json','assets/sub/app-12345678.js'):
   with tempfile.TemporaryDirectory(dir=HERE) as t:
    p=Path(t)/n;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b'QA');
    with self.assertRaises(ValueError):g.public_names(Path(t),set())
 def test_stale_body(self):
  with self.assertRaisesRegex(ValueError,'body'):g.bind_body('0'*64,'1'*64,'/')
 def test_interim_and_pricing_only_cannot_be_final(self):
  for cfg in (g.INTERIM,g.FIX):
   with self.assertRaises(ValueError):g.delivery_identity(cfg)
 def test_bad_transport_target(self):
  for t,m in [('/api/site-count','GET'),('/%61pi/foo','GET'),('//example.invalid/logo','GET'),('/assistant-inbox/','GET'),('/consent','GET'),('/analytics/collect','HEAD'),('/index.html','POST'),('/assets/../foo','GET'),('/.env.example','GET')]:
   with self.subTest(t=t,m=m),self.assertRaises(ValueError):g.safe_request(t,m)
 def test_same_count_route_and_fragment_substitutions(self):
  routes=g.route_list();self.assertEqual(len(routes),178)
  with self.assertRaises(ValueError):g.exact_routes([*routes[:-1],'/different-page/'])
  pricing=g.pricing_fixture();self.assertEqual(len(pricing),84);bad=dict(pricing);key=next(iter(bad));bad['substitution.json']=bad.pop(key)
  with self.assertRaises(ValueError):g.pin_fragment_map(bad)
if __name__=='__main__':unittest.main(verbosity=2)
