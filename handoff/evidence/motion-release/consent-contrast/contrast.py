"""Exact sealed artifact / local allowlist. Never connects to anything or delegates to a URL."""
import hashlib,json,os,re,subprocess,sys,uuid,sqlite3
from pathlib import Path
from urllib.parse import urlsplit
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent; ROOT=HERE.parents[2]; W=ROOT/'motion-integration'; V=HERE.parent/'visitor-qa'
REV='be024942aa141f687fb58a009dd363ff05c3a5de'; BUILD='06c99d24dded96b8c0f1c8b4d92790d744851f364b6488f59247dd568e3100bd'; UID='fb5048d8-74b8-4a38-80c5-c60488a936b1'; PKG=W/'.astro-local'/UID/'package'; WORKER='49a0fc1b01eb64b058c21dbadb22382a3b3bb5c9a2ae40dc926aa4eddcfe54ce'
ORIGIN='https://consent-contrast.invalid'; API='/api/site-count'; DOCS={'/privacy-policy/','/terms-and-conditions/','/about/'}; OPT='/assets/analytics-choice.z_NPeNQQ.js'; SENDER='/assets/SiteAnalytics.CbMQUqRK.js'; MAN='ee24801b5f6e5597aa91c924635d48eaf5df4a7d82819a552d583732d737e997'; BODY={'event':'page_open','page':'/about/','channel':'untagged'}
SHARED={V/'qa_guard.py':'d3d94727a64ab8c2adf38d65004504d15d23ea8c36ea1de7f53b436a429c0303',V/'isolated.py':'9f7bf291265681cfc29db2ef35e9aa5321635df7b1a5491076bf21ce70e00fc9',ROOT/'evidence/current-pair/admission.py':'f5292120f2eab28698549cce6e621a015b19bc0028614f0d4791a47b760d6150',ROOT/'evidence/current-pair/runtime.py':'3cb01b05865066d3a1961494cec606b0ee19760bedcd36dcd91f764f46276e95'}
def need(v,m):
 if not v:raise ValueError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def dh(f):
 with f.open('rb') as h:return hashlib.file_digest(h,'sha256').hexdigest()
def pins(d):
 for f,h in d.items():need(dh(f)==h,'digest mismatch: '+f.name)
pins(SHARED); sys.path.insert(0,str(V));import qa_guard as G

def identity(meta):
 need(meta['sourceRevision']==REV and meta['buildId']==BUILD and meta['workerSha256']==WORKER and meta['sourceDirtyAtBuild'] is False and (meta['host'],meta['scope'])==('127.0.0.1','loopback-only-production-build'),'incorrect package identity')
def sealed():
 need(__debug__ and PKG.resolve()==PKG,'unexpected package or Python -O'); meta=G.load(PKG/'server/local-preview.json');identity(meta);rv=G.load(PKG.parent/'review.json');need(all(rv[k]==meta[k] for k in ('sourceRevision','buildId','workerSha256')),'wrong review');art={'clientTree':G.A.tree(PKG/'client'),'workerSha256':dh(PKG/'server/index.js'),'migrations':G.A.tree(PKG/'server/drizzle'),'wranglerSha256':dh(PKG/'server/wrangler.json')};G.A.verify_artifact(art,meta,{'buildId':BUILD});pins({HERE/'manifest.json':MAN});manifest=G.load(HERE/'manifest.json');need(DOCS|{OPT,SENDER}<=manifest.keys(),'missing required dependencies');files={}
 for path,digest in manifest.items():
  need(path in DOCS or re.fullmatch(r'/(?:assets/[\w.-]+\.(?:js|css|woff2)|images/[\w./-]+\.(?:webp|svg)|favicon\.svg)',path),'invalid manifest member');f=(PKG/'client'/(path[1:]+'index.html' if path in DOCS else path[1:]));need(f.resolve()==f and f.is_relative_to(PKG/'client'),'indirect path');b=f.read_bytes();need(sha(b)==digest,'wrong sealed bytes: '+path);files[path]=b
 return files,art

def admit(url,method,resource,files,strict=False):
 # This allowlist only indexes bytes already in memory. No forward/fetch/continue path exists.
 if url!=ORIGIN+urlsplit(url).path or method!='GET':return None
 p=urlsplit(url).path
 if p not in files or strict and not G.A.safe_path(p):return None
 kind='document' if p in DOCS else {'js':'script','woff2':'font','css':'stylesheet','svg':'image','webp':'image'}[p.rsplit('.',1)[-1]]
 return p if resource==kind or (kind=='image' and resource=='other') else None

def positive(url,method,headers,raw,armed,used,*,observe_opaque=False):
 need(armed is True and used==0 and url==ORIGIN+API and method=='POST','non-affirmative/duplicate/wrong target');h={k.lower():v for k,v in headers.items()};need((h.get('origin')==ORIGIN or observe_opaque and h.get('origin') in (None,'null')) and h.get('content-type')=='application/json' and h.get('sec-fetch-site','same-origin')=='same-origin','bad origin or content type');need(not set(h)&{'cookie','authorization','proxy-authorization','referer'} and h.get('sec-gpc')!='1' and h.get('dnt')!='1','credential, referrer or privacy veto');need(isinstance(raw,bytes) and len(raw)<160 and json.loads(raw,object_pairs_hook=lambda pairs: pairs)==list(BODY.items()),'wrong/extra/duplicate count payload');return {k:v for k,v in h.items() if k in {'origin','content-type','sec-fetch-site','sec-gpc','dnt'}}

OLD=V/'isolated-runs/350fb00a-5025-45d8-bd64-950d83bd3c6e/result.json'
def strict_record():
 pins({OLD:'221e70353d3562d3f7c2a53b493f3093fb50423387f4a5d422f61fa598a4f29c'}); r=G.load(OLD);c={x['case']:x for x in r['cases']};n=r['blocked'].get('GET '+OPT+' [script]',0);need(r['start']['identity']['buildId']==BUILD and len(c)==14 and sum(x['status']=='pass' for x in c.values())==12 and c['consent']['status']=='fail' and n>0 and r['database']['siteCounts']==[] and not G.A.safe_path(OPT),'strict evidence does not match');return {'original':str(OLD.relative_to(ROOT)),'sha256':dh(OLD),'caseTotal':14,'passed':12,'consent':c['consent']['error'],'blockedChoiceRequestsAllJourneys':n,'siteCounts':[],'failures':[k for k,v in c.items() if v['status']=='fail']}
