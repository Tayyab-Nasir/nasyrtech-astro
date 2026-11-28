"""No browser, network, database, process spawn, or opt-in execution."""
from pathlib import Path
import sys, unittest
HERE = Path(__file__).absolute().parent
sys.path.insert(0, str(HERE))

class OfflinePrivacy(unittest.TestCase):
    def test_current_exact_fixture_is_not_affirmative_authorization(self):
        self.assertTrue((HERE/'replay.py').is_file(), 'missing new build-bound disk-only replay')
        import replay as r
        m = r.fixture()
        self.assertEqual(m['sourceRevision'], '6725852be1d5f5a761d16ecd5f57b5129a60dfad')
        self.assertEqual(m['reviewOrigin'], 'http://127.0.0.1:52986')
        self.assertEqual(len(m['assets']), 88)
        self.assertEqual(set(x for x in m['assets'] if not r.p.shared_safe(x)), {r.p.READER})
        self.assertFalse(m['executionAuthorized'])

    def test_both_strict_runs_remain_failed_not_opt_out_passes(self):
        import replay as r
        for i in (0,1):
            row=r.archive(i);self.assertEqual((row['readerDeniedSuiteWide'],row['countPosts'],row['siteCounts'],row['consent']),(27,0,[],'TIMEOUT'))
        uid,rev,build,rh,ph=r.ARCHIVES[1];base=r.RUNS/uid;a=r.p.obj(r.p.read(base/'result.json',rh));b=r.p.obj(r.p.read(base/'private-plan.json',ph))
        for x in (a|{'privateAPIRequests':['POST '+r.p.API]},a|{'blocked':{}},a|{'database':a['database']|{'siteCounts':[{}]}}):
            with self.assertRaises(ValueError):r.strict(x,b,uid,rev,build)

    def test_deny_negative_phases_wrong_build_and_false_204(self):
        import replay as r,store
        p=r.p;m=r.fixture();h={'origin':p.ORIGIN,'content-type':'application/json','sec-fetch-site':'same-origin'}
        for stage in ('strict','off','gpc','dnt','legal','nojs'):
            self.assertIsNone(p.static(p.ORIGIN+p.READER,'GET','script',m['assets'],stage))
            if stage!='strict':self.assertIsNone(p.static(p.ORIGIN+p.SENDER,'GET','script',m['assets'],stage))
            with self.assertRaises(ValueError):p.count(p.ORIGIN+p.API,'POST','fetch',p.ORIGIN+'/about/',stage,0,h,p.enc(p.BODY))
        with self.assertRaises(ValueError):p.decision({},r.gate.MH,m)
        with self.assertRaises(ValueError):p.identity('f48ee881-6cb1-4f43-affa-2f45883a6c74',p.REV,p.BUILD)
        with self.assertRaises(ValueError):p.read(p.MOUNT,'82e4ae8ef94dc544ac41baf5271b7ec789901489d0dac071f3a026e4fb9edca4')
        with self.assertRaises(ValueError):store.delta(store.ZERO,store.ZERO,{'2026-11-28'})
        self.assertFalse((HERE/'decision.json').exists());self.assertFalse((HERE/'runs').exists())

if __name__ == '__main__': unittest.main(verbosity=2)
