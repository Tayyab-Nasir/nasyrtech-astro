"""Offline only. No runtime import/launch, socket, approval file or Worker invocation."""
import sys, unittest
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))

class Binding(unittest.TestCase):
    def test_reviewed_archive_rebinds_without_approving_it(self):
        self.assertTrue((Path(__file__).parent/'policy.py').exists(),'missing read-only binding operator')
        import policy as p
        manifest, bodies = p.archive()
        self.assertEqual(len(bodies),88)
        self.assertEqual(manifest['buildId'],p.OLD_BUILD)
        self.assertEqual(set(k for k in bodies if not p.shared_safe(k)),{p.READER})
        self.assertEqual(p.static(p.ORIGIN+p.READER,'GET','script',bodies,'on',p.READER,p.SENDER),p.READER)
        for stage in ('strict','off','gpc','dnt','legal','nojs'):
            self.assertIsNone(p.static(p.ORIGIN+p.READER,'GET','script',bodies,stage,p.READER,p.SENDER))

class Adverse(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import policy as p,store as s,consent_gate as g
        cls.p=p;cls.s=s;cls.g=g;cls.m,cls.f=g.prepare()
    def test_bound_actual_package_and_drift(self):
        p=self.p;m=self.m;self.assertEqual(m['reviewId'],p.REVIEW);self.assertEqual(m['fixtureBytes'],sum(map(len,self.f.values())));self.assertEqual(len(self.f),88)
        with self.assertRaises(ValueError):p.read(p.HERE/'manifest.json','0'*64)
        with self.assertRaises(ValueError):p.read(p.MOUNT,'0'*64)
        with self.assertRaises(ValueError):p.identity(p.OLD,p.OLD_REV,p.OLD_BUILD)
        with self.assertRaises(ValueError):p.uid('../'+p.REVIEW)
        with self.assertRaises(ValueError):p.obj('{"a":1,"a":2}')
    def test_static_surface(self):
        p=self.p;U=p.ORIGIN+p.READER
        for u,k,t in [(U+'?x=1','GET','script'),(U+'#x','GET','script'),(U,'GET','fetch'),(U,'POST','script'),('http://127.0.0.1:52985'+p.READER,'GET','script'),(U.replace('/assets/','/assets/%2e%2e/'),'GET','script'),(p.ORIGIN+p.API,'GET','fetch'),(p.ORIGIN+'/','GET','document'),(U.replace('https','wss'),'GET','script')]:
            with self.subTest(u=u,k=k,t=t):self.assertIsNone(p.static(u,k,t,self.f,'on'))
        self.assertEqual(p.static(p.ORIGIN+p.SENDER,'GET','script',self.f,'strict'),p.SENDER)
    def test_count_boundary(self):
        p=self.p;h={'origin':p.ORIGIN,'sec-fetch-site':'same-origin','content-type':'application/json'};args=[p.ORIGIN+p.API,'POST','fetch',p.ORIGIN+'/about/','on',0,h,p.enc(p.BODY)];self.assertEqual(p.count(*args),h)
        bad=[(0,p.ORIGIN+'/api/assistant/leads'),(0,'http://127.0.0.1:52985'+p.API),(1,'GET'),(2,'ping'),(3,'about:blank'),(5,1),(7,b'{"event":"page_open","page":"/about/","channel":"untagged","channel":"untagged"}'),(7,p.enc(dict(p.BODY,consent=True))),(7,b'{}'),(7,None)]+[(4,x) for x in ('strict','off','gpc','dnt','legal','nojs')]+[(6,h|{k:v}) for k,v in [('origin','null'),('origin','https://else.invalid'),('sec-fetch-site','cross-site'),('cookie',''),('authorization',''),('referer',''),('sec-gpc','1'),('dnt','1')]]+[(6,{k:v for k,v in h.items() if k!=miss}) for miss in h]
        for ix,val in bad:
            x=args.copy();x[ix]=val
            with self.subTest(ix=ix,val=val),self.assertRaises(ValueError):p.count(*x)
    def test_db_owner_and_stored_delta(self):
        p=self.p;s=self.s;day='2026-11-28';a={**s.ZERO,'counts':[dict(p.BODY,day=day,total=1)]};self.assertEqual(s.delta(s.ZERO,a,{day}),a)
        for before,after in [(s.ZERO,s.ZERO),(a,a),(s.ZERO,a|{'assistant_sessions':1}),(s.ZERO,a|{'counts':[dict(p.BODY,day='2026-11-27',total=1)]}),(s.ZERO,a|{'counts':a['counts']*2})]:
            with self.assertRaises(ValueError):s.delta(before,after,{day})
        with self.assertRaises(ValueError):s.owner(p.C/'jobs'/p.REVIEW,p.REVIEW)
    def test_denied_decisions(self):
        p=self.p;from datetime import datetime,timezone
        with self.assertRaises(ValueError):p.decision({},self.g.MH,self.m)
        # In-memory unit record only, never saved or passed to a launcher.
        now=datetime(2000,1,1,tzinfo=timezone.utc);base={'scope':p.SCOPE,'manifestSha256':self.g.MH,'protocolSha256':p.protocol(),'reviewId':p.REVIEW,'buildId':p.BUILD,'fixtureOrigin':p.ORIGIN,'maxPosts':1,'noEgressEnforced':True,'privateQuotaAndWatchdog':True,'authorityVerifiedOutOfBand':True,'runId':'00000000-0000-4000-8000-000000000000','operator':'unit actor','privacyOwner':'unit witness','coordinator':'unit witness','decisionRef':'test only','issuedUTC':'2000-01-01T00:00:00Z','expiresUTC':'2000-01-01T00:05:00Z'};self.assertEqual(p.decision(base,self.g.MH,self.m,now),base['runId'])
        for k,v in [('scope','all'),('manifestSha256','0'*64),('protocolSha256','0'*64),('reviewId',p.OLD),('buildId',p.OLD_BUILD),('maxPosts',True),('noEgressEnforced',False),('privateQuotaAndWatchdog',False),('privacyOwner','pending'),('expiresUTC','2000-01-01T01:00:00Z'),('expiresUTC','1999-12-31T23:59:59Z')]:
            with self.subTest(k=k),self.assertRaises(ValueError):p.decision(base|{k:v},self.g.MH,self.m,now)

if __name__=='__main__':unittest.main(verbosity=2)
