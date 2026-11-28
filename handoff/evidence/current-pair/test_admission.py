"""All negative controls operate on memory/files only; never send a negative URL."""
import unittest
from pathlib import Path
H=Path(__file__).resolve().parent
class PairAdmission(unittest.TestCase):
 def test_safe_origins_are_role_bound(self):
  self.assertTrue((H/'admission.py').exists(),'current-pair admission implementation missing')
  import admission as a
  for role,origin in [('original',a.ORIGINS['candidate']),('candidate',a.ORIGINS['original']),('original','http://127.0.0.1:4870'),('candidate','https://public.invalid'),('candidate','http://127.0.0.1:4871@public.invalid')]:
   with self.subTest(role=role,origin=origin), self.assertRaises(ValueError):a.require_origin(role,origin)
 def test_interim_never_ready(self):
  self.assertTrue((H/'admission.py').exists(),'current-pair admission implementation missing')
  import admission as a
  with self.assertRaisesRegex(ValueError,'interim'):a.not_interim(a.INTERIM)
if __name__=='__main__':unittest.main()
