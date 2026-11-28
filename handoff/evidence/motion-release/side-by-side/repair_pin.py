"""Closed evidence-only repair allowlist. No URL/receipt/HEAD trust-on-first-use.

The historical replay's 3c86 entry is independently selected and unchanged.
To add a new revision, qualify its checkout, package and review receipt separately.
"""
from pathlib import Path
from typing import NamedTuple
import qa_guard as G
A=G.A; need=G.need
REV='06adced10e4757076c18c1a2188b5cf96fca56b5'
PARENT='3c86c359a943b0aaedd5ce59b186818ca914fb12'
TREE='4bef6173028cfe004a786d3c32b680c91cc31fdc'
REVIEW='834c0a8a-fbac-48f8-b380-0e217a361808'
BUILD='4754a9456e98c28536b01c52044164f9bce073157badc1d85c64abbc0b090af2'
SOURCE=G.ROOT/'motion-integration'; PKG=SOURCE/'.astro-local'/REVIEW/'package'
PORT=52983; ORIGIN='http://127.0.0.1:52983'
HOME='82785acf30cec83cd0a8b013145024b349ae739066e2d402c56acb5d15b80e95'
BR='dba538a07dc871afd605be60e7da012271de1c6d61326fefa9d6e7b901c6aa24'; RV='5828957d3a5abbfdd604a839825a098283254974d46d8ad7eae9bae6d4c7b9e3'
WORKER='49a0fc1b01eb64b058c21dbadb22382a3b3bb5c9a2ae40dc926aa4eddcfe54ce'

class Selection(NamedTuple):
    name:str; rev:str; tree:str; parent:str; review:str; build:str; port:int; home:str; br:str; rv:str
    @property
    def pkg(self):return SOURCE/'.astro-local'/self.review/'package'
    @property
    def origin(self):return 'http://127.0.0.1:'+str(self.port)
    def proof(self):return {'selection':self.name,'revision':self.rev,'tree':self.tree,'reviewedParent':self.parent,'reviewId':self.review,'package':str(self.pkg),'buildId':self.build,'workerSha256':WORKER,'origin':self.origin,'homeSha256':self.home,'reviewReceiptSha256':self.rv,'buildReceiptSha256':self.br}

REPAIR=Selection('repair-06adced',REV,TREE,PARENT,REVIEW,BUILD,PORT,HOME,BR,RV)
INTEGRATED=Selection('integrated-be02494','be024942aa141f687fb58a009dd363ff05c3a5de','4a6f684f43d41f6ea1d4212de55513bd736c3dc1','826acdd0baefc580e609e4efe16ee81e2fe95537','fb5048d8-74b8-4a38-80c5-c60488a936b1','06c99d24dded96b8c0f1c8b4d92790d744851f364b6488f59247dd568e3100bd',52984,'0a140bc7a005fb3d2edc275edf310db36254c550c1f893d6fd0b38dd0f618ee2','1645d51cb42cd58fe16f27665c850f1ccfd2a0a7a2d075e1e2e51de2e750c210','794528613b07e3d7bb0eff2d8253fc4d7d32e23cbff2ca9ef74465d2be60b794')
CASE_CHAT=Selection('repair-5aabe04', '5aabe04b8847ee32ad968f18c78eb1d0e5940217', '8ae3a231b1248e45fd5a0bb933cff1152d89c923', 'be024942aa141f687fb58a009dd363ff05c3a5de', 'f48ee881-6cb1-4f43-affa-2f45883a6c74', 'd6e0cc299eb70cf7e0ff837c2388e09b3bed57aeeb50021d3af31267f09b7aa8', 52985, '9196ac1af7eadb0872d2ea09ba923cccaccc25bbe1547556fb2a2665fc4e9db3', 'd22ed7be85fcf379f47b9faf8878857b0c36fed61e992057834c25d6ab02f690', '51db34625b7f8a5c420f494ac4f583a9536ff0adac35dfa8cff7138f95516fc3')
RESUMED=Selection('repair-6725852', '6725852be1d5f5a761d16ecd5f57b5129a60dfad', 'c66dba337d22f400206a6f6e806382918d185345', '5aabe04b8847ee32ad968f18c78eb1d0e5940217', '799f330c-8764-44cc-bcf3-32e3fe89ae25', '9db46498b1cf20c1b8fb6ff7db4ccc45c1f44a932dd0aa8eb61f39f6781c7b5f', 52986, 'd418dd0425cd4d4604e838494ed13c1719ebf10cd91de4a27eda58c85914701b', 'e90a2b9087bb4c5d2b9e81a629a14d8f57a19b406dd8a614192e29e82b048c52', '5cc6b904b003efcd9c6057abcf3630663f11a3392878ed40abb5ea7543110126')
CORRECTED=Selection('repair-048d129','048d12980ee8e27a6464d7ff27761f911294d46f','c4bb170e5b26fe659562d94558415a8369f96b42','6725852be1d5f5a761d16ecd5f57b5129a60dfad','10f6be22-7fc7-4d84-ba74-5d46a57af855','459d6acdbbcbbe07970eb115c1d200e87c613a09a615148f56784586a3faf3b3',52987,'d418dd0425cd4d4604e838494ed13c1719ebf10cd91de4a27eda58c85914701b','c3cbf4d1547f1cdb0a37e9f1a3fec21732ac18fda645dba9daede15a3833cf8f','ba343236a4feb4e34f972cea1da26a4a2c72525b6cb8702db4f2c8c17409b9b2')
PROFILES={s.name:s for s in (REPAIR,INTEGRATED,CASE_CHAT,RESUMED,CORRECTED)}

def disk_artifact(pkg):
    s=next((s for s in PROFILES.values() if s.pkg==pkg),None);need(s is not None,'unlisted package')
    br=G.load(pkg/'server/local-preview.json');art={'clientTree':A.tree(pkg/'client'),'workerSha256':G.dh(pkg/'server/index.js'),'migrations':A.tree(pkg/'server/drizzle'),'wranglerSha256':G.dh(pkg/'server/wrangler.json')};A.verify_artifact(art,br,{'buildId':s.build});return art

def check_files(a):
    """File evidence only. A live run must also call check(), Target and check_mount()."""
    s=PROFILES.get(a.qualification);need(__debug__ and s and a.revision==s.rev and a.build_id==s.build,'not the attested qualification/revision/build')
    need(a.port==s.port and 49152<=a.port<=65535 and 0<=a.lock_wait<=90,'not the attested loopback port or lock bound')
    for actual,expected in ((a.source,SOURCE),(a.package,s.pkg)):
        need(actual==expected and '..' not in actual.parts and actual.resolve(strict=True)==expected and expected.is_dir(),'wrong checkout or immutable scratch package path')
    br=s.pkg/'server/local-preview.json';rv=s.pkg.parent/'review.json'
    need(G.dh(br)==s.br and G.dh(rv)==s.rv,'frozen build or review receipt changed');b=G.load(br);v=G.load(rv)
    need(v['url']==s.origin and b['host']=='127.0.0.1' and b['sourceDirtyAtBuild'] is False and b['scope']=='loopback-only-production-build' and all(b[k]==v[k]==x for k,x in [('sourceRevision',s.rev),('buildId',s.build),('workerSha256',WORKER)]),'receipt identity mismatch')
    need(G.dh(s.pkg/'client/index.html')==s.home and G.dh(s.pkg/'server/index.js')==WORKER,'sealed homepage or Worker bytes changed')
    return s.proof()

def check(a):
    proof=check_files(a);s=PROFILES[a.qualification]
    def git(*v):return A.git(SOURCE,*v).decode().strip()
    need(Path(git('rev-parse','--show-toplevel')).resolve()==SOURCE and Path(git('rev-parse','--absolute-git-dir')).resolve()==G.ROOT/'site/.git/worktrees/motion-integration','not the registered integration worktree')
    need(git('rev-parse','HEAD')==s.rev and git('rev-parse','HEAD^{tree}')==s.tree and git('rev-parse','HEAD^')==s.parent and git('merge-base',s.parent,s.rev)==s.parent,'wrong HEAD, tree or reviewed ancestry')
    need(not git('status','--porcelain','--untracked-files=normal'),'dirty or untracked checkout')
    return proof

def check_mount(pin,mount):
    # Called on the actual Target.verify result, never instead of identification.
    s=PROFILES.get(pin.get('selection'));need(s and pin==s.proof(),'unlisted or altered mount qualification')
    listener=mount['listener']; ident=mount['identity'];need(mount['origin']==listener['address']==s.origin and Path(listener['mountedRoot']).resolve()==s.pkg and listener['pid']>0 and listener['created']>0,'wrong identified worker mount')
    need((ident['sourceRevision'],ident['buildId'],ident['workerSha256'])==(pin['revision'],pin['buildId'],pin['workerSha256']) and mount['matchedBytesSHA256'].get('/')==pin['homeSha256'],'wrong mounted repair identity or home bytes')
