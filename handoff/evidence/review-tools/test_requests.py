import unittest
from common import PAR, LAB, readj
from requests_audit import static_hits, browser_hits, scan_browser


class StaleReferences(unittest.TestCase):
    def test_relative_and_inline_references_not_confused_with_requests(self):
        old='assets/index-Duf16p08.js'
        hits=static_hits('<base href="/assets/"><script type="module" src="index-Duf16p08.js?v=1#probe"></script>','contact/index.html',{old},'http://127.0.0.1:4871')
        self.assertEqual([(x['evidence'],x['deleted_file']) for x in hits],[('script.src',old)])
        self.assertEqual(static_hits('<p>not the old bundle</p>','index.html',{old},'http://127.0.0.1:4871'),[])
        self.assertTrue(static_hits('const p="index-Duf16p08.js";','_astro/new.12345678.js',{old},'http://127.0.0.1:4871')[0]['evidence'].startswith('literal filename'))

    def test_real_browser_records_are_not_verifier_http_probes(self):
        raw=readj(PAR/'reports/golden-self-compare.json');audit,req=scan_browser(LAB,'http://127.0.0.1:4870',raw['http_observations'],raw['summary']['dist']);self.assertFalse(audit['errors']);self.assertEqual(len(audit['runs']),30)
        self.assertTrue(browser_hits(req,{'assets/index-Duf16p08.js'}));self.assertFalse(browser_hits(req,{'assets/not-loaded.js'}))
