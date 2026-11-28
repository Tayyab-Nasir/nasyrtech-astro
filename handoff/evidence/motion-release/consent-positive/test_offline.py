"""Negative controls for the read-only evidence checker, never a transport."""
import importlib.util
from pathlib import Path
import unittest

HERE=Path(__file__).absolute().parent

class OfflineProof(unittest.TestCase):
    def test_fixed_inputs_have_no_authorization_or_candidate_positive(self):
        path=HERE/'offline.py'
        self.assertTrue(path.is_file(), 'missing independent, offline consent evidence verifier')
        spec=importlib.util.spec_from_file_location('consent_offline',path)
        mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
        report=mod.qualify()
        self.assertIsNone(report['candidateOptInHTTP'])
        self.assertFalse(report['executionAuthorizedByThisReport'])
        self.assertEqual(report['referenceOnly']['optInStatus'],204)
        self.assertEqual(report['strictCandidate']['countPosts'],0)
        self.assertEqual(report['strictCandidate']['readerDenialsAllCases'],27)
        self.assertEqual(report['negativeWorkerControls']['actualPackagedGPC']['before']['counts'],[])
        self.assertEqual(report['negativeWorkerControls']['actualPackagedGPC']['after']['counts'],[])

    def test_archive_null_is_not_a_positive_and_db_scope_remains_owned(self):
        spec=importlib.util.spec_from_file_location('consent_offline',HERE/'offline.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
        r=m.qualify()
        self.assertIn('persistedCountsAfter',r['referenceOnly'],'missing independent WAL-aware original database readback')
        self.assertEqual(r['referenceOnly']['persistedCountsAfter'],[dict(m.BODY,day='2026-11-28',total=1)])
        self.assertIsNone(r['referenceOnly']['sampledPreOptInAggregate'])
        for s in ('../outside','/assets/abs.js','a//b','./index.js','a%2fb','a\\\\b','bad:stream','CON.txt','a?b','thing#other','name.'):
            with self.subTest(path=s),self.assertRaises(ValueError):m.owned(s)
        with self.assertRaisesRegex(ValueError,'digest'):m.read_pin(m.C+'manifest.json','0'*64)
        with self.assertRaisesRegex(ValueError,'duplicate'):m.strict_json('{"stored":0,"stored":1}')
        wrong='jobs/'+m.JOBS['actualPackagedGET'][0]+'/dispatch/'+m.DBTAIL
        with self.assertRaisesRegex(ValueError,'owner|owned'):m.check_db_owner({'databaseFile':wrong.replace('/','\\\\')},'actualPackagedGPC')
        for bad in ('../jobs/'+m.JOBS['actualPackagedGPC'][0],str(m.ROOT/'site'),wrong+'?immutable=1'):
            with self.subTest(store=bad),self.assertRaises(ValueError):m.check_db_owner({'databaseFile':bad},'actualPackagedGPC')
        with self.assertRaisesRegex(ValueError,'identity'):m.check_archive_owner({'uuid':m.ORIGINAL,'gateway':{'uuid':m.STRICT},'target':'reference'},m.ORIGINAL,'reference')
        q=m.strict_json(m.read_pin(m.V+m.STRICT+'/result.json',m.SR));q['gateway']['d1Persist']=str(m.ROOT/'site')
        with self.assertRaisesRegex(ValueError,'owner'):m.check_archive_owner(q,m.STRICT,'scratch')

if __name__=='__main__':unittest.main(verbosity=2)
