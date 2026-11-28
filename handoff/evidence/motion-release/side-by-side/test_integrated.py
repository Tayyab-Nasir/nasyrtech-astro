"""Real sealed package on disk; no Git, HTTP, socket, browser or source-file reads."""
import argparse, copy, unittest
from unittest.mock import patch
import replay as R
import repair_pin as P

NAME='integrated-be02494'; REV='be024942aa141f687fb58a009dd363ff05c3a5de'; TREE='4a6f684f43d41f6ea1d4212de55513bd736c3dc1'; PARENT='826acdd0baefc580e609e4efe16ee81e2fe95537'; REVIEW='fb5048d8-74b8-4a38-80c5-c60488a936b1'; BUILD='06c99d24dded96b8c0f1c8b4d92790d744851f364b6488f59247dd568e3100bd'; ORIGIN='http://127.0.0.1:52984'; HOME='0a140bc7a005fb3d2edc275edf310db36254c550c1f893d6fd0b38dd0f618ee2'; PKG=P.SOURCE/'.astro-local'/REVIEW/'package'

def args(**over):
    return argparse.Namespace(**(dict(qualification=NAME,revision=REV,source=P.SOURCE,package=PKG,build_id=BUILD,port=52984,lock_wait=0,budget_seconds=300)|over))

class Integrated(unittest.TestCase):
 def test_package_only_and_closed_selectors(self):
    self.assertTrue(hasattr(P,'check_files'),'missing independently selectable disk-only qualification')
    with patch.object(R.A,'git',side_effect=AssertionError('offline: no Git')):
        x=P.check_files(args());self.assertEqual((x['selection'],x['revision'],x['tree'],x['reviewedParent'],x['origin'],x['homeSha256']),(NAME,REV,TREE,PARENT,ORIGIN,HOME));self.assertEqual(P.disk_artifact(PKG)['clientTree'],{'count':949,'sha256':'51c03d97a89d2b249ec87f8accb3af0b8443e99a5391a515fbbd04f3d0395c29'})
        self.assertEqual(R.G.dh(PKG/'client/index.html'),HOME);self.assertEqual(R.G.dh(PKG/'server/index.js'),P.WORKER)
        for k,v in [('revision',P.REV),('revision',REV+'\n'),('revision',REV.upper()),('build_id',P.BUILD),('source',R.G.ROOT/'site'),('package',P.PKG),('port',P.PORT),('lock_wait',91),('qualification','repair-06adced'),('qualification','legacy'),('qualification','unlisted'),('budget_seconds',461)]:
            with self.subTest(k=k,v=v),self.assertRaises(ValueError): R.qualification(args(**{k:v}))
 def test_historical_inputs_still_separately_pinned(self):
    old=args(qualification='repair-06adced',revision=P.REV,package=P.PKG,build_id=P.BUILD,port=P.PORT)
    with patch.object(R.A,'git',side_effect=AssertionError('offline: no Git')):
        self.assertEqual(P.check_files(old)['homeSha256'],P.HOME);self.assertIsNone(R.qualification(args(qualification='legacy',revision=R.PIN)))
        with self.assertRaises(ValueError):P.check_files(args(qualification='repair-06adced'))
        with self.assertRaises(ValueError):P.check_files(argparse.Namespace(**(vars(old)|{'qualification':NAME})))
 def test_frozen_bytes_and_mount(self):
    pin=P.check_files(args()); original=R.G.dh
    for p in [PKG/'client/index.html',PKG/'server/index.js',PKG/'server/local-preview.json',PKG.parent/'review.json']:
        with self.subTest(file=p.name),patch.object(R.G,'dh',side_effect=lambda f:'f'*64 if f==p else original(f)),self.assertRaises(ValueError):P.check_files(args())
    mount=dict(origin=ORIGIN,listener=dict(mountedRoot=str(PKG),address=ORIGIN,pid=9,created=2),identity=dict(sourceRevision=REV,buildId=BUILD,workerSha256=P.WORKER),matchedBytesSHA256={'/':HOME});P.check_mount(pin,mount)
    for section,key,val in [('listener','mountedRoot',str(P.PKG)),('listener','address',P.ORIGIN),('listener','pid',0),('listener','created',0),('identity','sourceRevision',P.REV),('identity','buildId',P.BUILD),('identity','workerSha256','f'*64),('matchedBytesSHA256','/',P.HOME)]:
        bad=copy.deepcopy(mount);bad[section][key]=val
        with self.subTest(key=key),self.assertRaises(ValueError):P.check_mount(pin,bad)
 def test_source_guard_contract_without_invoking_git(self):
    # Pure control inputs, not testimony about the checkout. Every live call is still required.
    rows={('rev-parse','--show-toplevel'):str(P.SOURCE),('rev-parse','--absolute-git-dir'):str(R.G.ROOT/'site/.git/worktrees/motion-integration'),('rev-parse','HEAD'):REV,('rev-parse','HEAD^{tree}'):TREE,('rev-parse','HEAD^'):PARENT,('merge-base',PARENT,REV):PARENT,('status','--porcelain','--untracked-files=normal'):''}
    def check(data):
        with patch.object(R.A,'git',side_effect=lambda p,*v:data[v].encode()) as g:
            pin=R.qualification(args());self.assertEqual({c.args[1:] for c in g.call_args_list},set(rows));return pin
    self.assertEqual(check(rows)['selection'],NAME)
    for key in rows:
        bad=rows|{key:'unexpected'}
        with self.subTest(key=key),self.assertRaises(ValueError):check(bad)

if __name__=='__main__':unittest.main(verbosity=2)
