"""Contracts for the public, source-driven gate; all test content is synthetic."""
import importlib.util
from pathlib import Path
import unittest

class SemanticContract(unittest.TestCase):
    def test_roll_labels_and_alternate_spelling_preserve_order(self):
        f = Path(__file__).with_name('parity.py')
        self.assertTrue(f.is_file(), 'source semantic verifier must exist')
        import parity as p
        a = '<html><body><main><h1 aria-label="Source heading"><span aria-hidden="true">AAii</span></h1><a href="/buy/?v=2#id"><span class="sr-only">Read</span><span aria-hidden="true">RReeaadd</span></a><p>This <em>is</em> co<span>py</span>.</p><p aria-hidden="true">Decorative alternative</p></main></body></html>'
        s = p.extract(a)
        self.assertEqual(s['copy'], 'Source heading Read This is copy.')
        self.assertEqual(s['links'][0]['text'], 'Read')
        self.assertEqual(s['links'][0]['attrs']['href'], '/buy/?v=2#id')
        self.assertIn('Decorative alternative',str(s['hidden_copy']))

if __name__ == '__main__':
    unittest.main(verbosity=2)
