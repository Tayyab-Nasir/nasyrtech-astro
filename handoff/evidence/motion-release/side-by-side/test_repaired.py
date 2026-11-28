"""Offline admission controls. No browser, socket, git write or fake checkout."""
import argparse, copy, unittest
from unittest.mock import patch
import replay as r

REV='06adced10e4757076c18c1a2188b5cf96fca56b5'
BUILD='4754a9456e98c28536b01c52044164f9bce073157badc1d85c64abbc0b090af2'
REVIEW='834c0a8a-fbac-48f8-b380-0e217a361808'
SOURCE=r.G.ROOT/'motion-integration'
PKG=SOURCE/'.astro-local'/REVIEW/'package'
def args(**changes):
    return argparse.Namespace(**dict(dict(source=SOURCE,package=PKG,revision=REV,build_id=BUILD,port=52983,lock_wait=0,qualification='repair-06adced',budget_seconds=460),**changes))

class Repaired(unittest.TestCase):
 def test_known_repair_and_legacy_are_separate(self):
    self.assertTrue(hasattr(r,'qualification'),'missing explicit independently pinned repair selector'); pin=r.qualification(args()); self.assertEqual(pin['revision'],REV)
    with self.assertRaises(ValueError):r.validate(args())
    self.assertIsNone(r.qualification(args(qualification='legacy',revision=r.PIN)))
 def test_source_package_digest_mount_and_refusals(self):
    import repair_pin as pin
    attested=r.qualification(args()); self.assertEqual(pin.disk_artifact(PKG)['clientTree']['count'],947)
    for name,val in [('revision',r.PIN),('revision',REV.upper()),('revision',REV+'\n'),('revision','0'*40),('build_id','a'*64),('source',r.G.ROOT/'site'),('source',r.G.REF),('package',SOURCE/'dist'),('package',SOURCE/'.astro-local'/'c4890da3-071b-4cbc-925c-f8b9d0f41017'/'package'),('port',4871),('port',52982),('qualification','other'),('budget_seconds',461)]:
        with self.subTest(name=name,value=val),self.assertRaises(ValueError):r.qualification(args(**{name:val}))
    start={'origin':attested['origin'],'identity':{'sourceRevision':REV,'buildId':BUILD,'workerSha256':attested['workerSha256']},'listener':{'mountedRoot':str(PKG),'address':attested['origin'],'pid':42,'created':1},'matchedBytesSHA256':{'/':attested['homeSha256']}}
    pin.check_mount(attested,start); bad=copy.deepcopy(start);bad['listener']['mountedRoot']=str(SOURCE/'dist')
    with self.assertRaises(ValueError):pin.check_mount(attested,bad)
    for key in ('sourceRevision','buildId'):
        bad=copy.deepcopy(start);bad['identity'][key]='0'*len(bad['identity'][key]);
        with self.assertRaises(ValueError):pin.check_mount(attested,bad)
    bad=copy.deepcopy(start);bad['matchedBytesSHA256']['/']='0'*64
    with self.assertRaises(ValueError):pin.check_mount(attested,bad)
 def test_frozen_receipt_dirty_non_descendant_and_mismatched_head(self):
    import repair_pin as pin
    actual=r.A.git
    for flag,spoof in [('status',b' M tracked.ts\n'),('rev-parse HEAD',r.PIN.encode()),('merge-base',r.PIN[:20].encode()),('rev-parse --show-toplevel',str(r.G.ROOT/'site').encode())]:
        with self.subTest(flag=flag),patch.object(r.A,'git',side_effect=lambda path,*v:spoof if ' '.join(v).startswith(flag) else actual(path,*v)),self.assertRaises(ValueError):r.qualification(args())
    original=r.G.dh
    with patch.object(r.G,'dh',side_effect=lambda p:'0'*64 if p.name=='review.json' else original(p)),self.assertRaises(ValueError):r.qualification(args())
    with patch.object(r.G,'dh',side_effect=lambda p:'0'*64 if p.name=='local-preview.json' else original(p)),self.assertRaises(ValueError):r.qualification(args())

if __name__=='__main__':unittest.main()
