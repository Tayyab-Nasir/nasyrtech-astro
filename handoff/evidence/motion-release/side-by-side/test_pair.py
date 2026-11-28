"""Offline verifier controls only; no socket, browser, output files, or release result."""
import copy, importlib.util, unittest
from PIL import Image

class ComparatorControls(unittest.TestCase):
    def test_wrong_word_cannot_enter_paired_pixel_comparison(self):
        self.assertIsNotNone(importlib.util.find_spec('visual_pair'), 'paired state comparator not implemented')
        from visual_pair import alignment
        a = {'word':'inspire','source':'/videos/ambient/hero-mobile.mp4','playing':True,'preFrame':4,'postFrame':4.08,'framesAdvanced':True}
        self.assertEqual(alignment(a,a),[])
        for k,v in [('word','inspi'),('source','/different.mp4'),('postFrame',4.8),('playing',False),('framesAdvanced',False),('preFrame',None)]:
            with self.subTest(k=k):self.assertTrue(alignment(a,dict(a,**{k:v})))

if __name__=='__main__':unittest.main(verbosity=2)
