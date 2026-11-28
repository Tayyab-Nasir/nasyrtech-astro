"""Disk-only release binding and pure admission; does not import a browser or Worker."""
import hashlib, importlib.util, json, os, re, stat, sys, uuid
from datetime import datetime, timezone, timedelta
from pathlib import Path
from urllib.parse import urlsplit
HERE=Path(__file__).absolute().parent; ROOT=HERE.parents[3]; W=ROOT/'motion-integration'; C=HERE.parents[1]/'consent-contrast'; V=HERE.parents[1]/'visitor-qa'; R2=ROOT/'evidence/astra-r2/journeys'
ORIGIN='https://consent-contrast.invalid'; API='/api/site-count'; DOCS={'/privacy-policy/','/terms-and-conditions/','/about/'}; BODY={'event':'page_open','page':'/about/','channel':'untagged'}
OLD='fb5048d8-74b8-4a38-80c5-c60488a936b1'; OLD_BUILD='06c99d24dded96b8c0f1c8b4d92790d744851f364b6488f59247dd568e3100bd'; OLD_REV='be024942aa141f687fb58a009dd363ff05c3a5de'; WORKER='49a0fc1b01eb64b058c21dbadb22382a3b3bb5c9a2ae40dc926aa4eddcfe54ce'; MAN='ee24801b5f6e5597aa91c924635d48eaf5df4a7d82819a552d583732d737e997'
READER='/assets/analytics-choice.z_NPeNQQ.js'; SENDER='/assets/SiteAnalytics.CbMQUqRK.js'; ENTRY='/assets/Site.astro_astro_type_script_index_0_lang.DFSBIpJ_.js'; CAP=8*1024**2
SHARED={ROOT/'evidence/current-pair/admission.py':'f5292120f2eab28698549cce6e621a015b19bc0028614f0d4791a47b760d6150',ROOT/'evidence/current-pair/runtime.py':'3cb01b05865066d3a1961494cec606b0ee19760bedcd36dcd91f764f46276e95',V/'qa_guard.py':'d3d94727a64ab8c2adf38d65004504d15d23ea8c36ea1de7f53b436a429c0303',V/'isolated.py':'9f7bf291265681cfc29db2ef35e9aa5321635df7b1a5491076bf21ce70e00fc9',R2/'journeys.py':'97695821b145851d7572e42f9f48a42801e40ef9cefe88512debf83d527cbb14',R2/'r2_support.py':'9fc31e6dfa124cea79b7bc1979f255cb376b712641cdfc699221ef458ca6b81b',R2/'r2_cases.py':'660049d6b1dd127924b16a1d3802ff72749ee8bbd3579f5d7051ec4fef23d2fe',C/'lab.py':'866e6be733d6d4d2e7ec226c5e537ffb1f7d168eb8f21e11f6a45a0d987c2316',C/'contrast.py':'976081ba9a8aab08cf75dfd6af5ebb0d0c62b6132245579e4d8ac928d2bc926a',C/'run.py':'37365dd2b4efac36612b6f59da00b733417f92616c753744595a642e06f48ab6',C/'handler.py':'e65f41506d537a6921fcbeb1a1ef54963820fe1d34caf0a99194ef64afb51526',C/'worker.capnp':'e05d1306748bcfcbf12f9117de3d8d2334b9c26fff0196de05a8d05634349272'}
QUAL=HERE.parents[1]/'consent-positive/qualification.json'; QHASH='1ada474829aa06fadccbd1393e2eeae33c4de28259aa9bc0216e09f8b67198be'
SCOPE='consent-only/private-disk-reader+one-native-count/no-upstream/strict+off+GPC+DNT+legal+noJS'; TFILES=('policy.py','consent_gate.py','browser_case.py','store.py','driver.mjs')
def need(ok,msg):
    if not ok: raise ValueError(msg)
def sha(data):return hashlib.sha256(data).hexdigest()
def hexid(value,n):need(type(value) is str and re.fullmatch('[a-f0-9]{'+str(n)+'}',value),'malformed digest/revision');return value
def uid(v):need(type(v) is str and re.fullmatch(r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}',v) and str(uuid.UUID(v,version=4))==v,'invalid v4 UUID');return v
def checked(p,dir=False):
    p=Path(p);need(p.is_absolute() and '..' not in p.parts,'non-literal local path')
    for t in [*reversed(p.parents),p]:
        s=t.lstat();need(not stat.S_ISLNK(s.st_mode) and not getattr(s,'st_file_attributes',0)&0x400,'indirect/reparse path')
        need(stat.S_ISDIR(s.st_mode) if t!=p or dir else stat.S_ISREG(s.st_mode) and s.st_nlink==1,'wrong file type or hardlink')
    return p
def read(p,h=None,cap=CAP):
    p=checked(p);s=p.lstat();need(s.st_size<cap,'input size');
    with p.open('rb') as f:
        need(os.path.samestat(s,os.fstat(f.fileno())),'input replaced');b=f.read(s.st_size+1)
    need(len(b)==s.st_size and (h is None or sha(b)==hexid(h,64)),'changed bytes: '+p.name);return b
def obj(b):
    def unique(pairs):
        d={}
        for k,v in pairs:need(k not in d,'duplicate JSON member');d[k]=v
        return d
    return json.loads(b,object_pairs_hook=unique)
def enc(x):return (json.dumps(x,sort_keys=True,indent=2,ensure_ascii=True)+'\n').encode()
def put(p,b):
    checked(p.parent,True)
    with p.open('xb') as f:f.write(b)
    return sha(b)
def shared_inputs():
    for p,h in SHARED.items():read(p,h)
    q=obj(read(QUAL,QHASH));base=V/'isolated-runs/350fb00a-5025-45d8-bd64-950d83bd3c6e';r=obj(read(base/'result.json',q['pinnedInputDigests'][(base/'result.json').relative_to(ROOT).as_posix()]));plan=obj(read(base/'private-plan.json',q['pinnedInputDigests'][(base/'private-plan.json').relative_to(ROOT).as_posix()]))
    need(r['blocked']['GET '+READER+' [script]']==27 and 'POST '+API not in r['privateAPIRequests'] and not r['database']['siteCounts'] and READER not in plan['staticPaths'] and SENDER in plan['staticPaths'] and 'POST '+API in plan['api'],'strict evidence mismatch');return q
from functools import lru_cache
@lru_cache
def _rule():
    p=ROOT/'evidence/current-pair/admission.py';read(p,SHARED[p]);spec=importlib.util.spec_from_file_location('consent_shared_admission',p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m.safe_path
def shared_safe(s):return _rule()(s)
def family(s):return re.sub(r'\.[a-zA-Z0-9_-]{8}\.js$',r'.HASH.js',s)
def identity(review,rev,build,archive=False):
    uid(review);hexid(rev,40);hexid(build,64);need((review==OLD and rev==OLD_REV and build==OLD_BUILD) if archive else ((review,rev,build)==(REVIEW,REV,BUILD)),'wrong candidate/archive');return W/'.astro-local'/review/'package'
def bind(review,rev,build,*,archive=False,sub=None):
    pkg=identity(review,rev,build,archive);qual=shared_inputs(); old=obj(read(C/'manifest.json',MAN));sub=sub or {};need(sub.keys()<=old.keys(),'unknown replacement');server=pkg/'server';client=pkg/'client';rv=read(pkg.parent/'review.json');meta=read(server/'local-preview.json');r=obj(rv);m=obj(meta)
    need(r['url']=='http://127.0.0.1:'+('52984' if archive else '52986') and r['disposableD1']==str(pkg.parent/'d1'),'review binding');need(m['host']=='127.0.0.1' and m['scope']=='loopback-only-production-build' and m['assets']=='../client' and m['source']=='worker/index.ts' and m['sourceDirtyAtBuild'] is False,'not a clean local build')
    for k,v in {'buildId':build,'sourceRevision':rev,'workerSha256':WORKER}.items():need(m[k]==r[k]==v,'identity: '+k)
    art={k:m[k] for k in ('clientTree','workerSha256','migrations','wranglerSha256')};need(sha(json.dumps(art,separators=(',',':')).encode())==build,'bad build digest');need(art['migrations']==qual['artifactMetadata']['migrations'] and art['wranglerSha256']==qual['artifactMetadata']['wranglerSha256'],'schema/config changed');read(server/'wrangler.json',art['wranglerSha256']);read(server/'index.js',WORKER);scm=qual['verifiedMigrationFiles'];need({f.name for f in checked(server/'drizzle',True).iterdir()}==set(scm),'migration list');
    for n,h in scm.items():read(server/'drizzle'/n,h)
    assets=checked(client/'assets',True);names=[f.name for f in assets.iterdir()];files={};mapping={};total=0
    for orig,digest in old.items():
        new=sub.get(orig,orig)
        if orig.startswith('/assets/') and orig.endswith('.js') and orig not in sub and orig.rsplit('/',1)[1] not in names:
            matches=['/assets/'+n for n in names if family('/assets/'+n)==family(orig)];need(len(matches)==1,'ambiguous/missing JS; independent mapping required: '+orig);new=matches[0]
        need(new==orig or (orig not in (READER,SENDER) and re.fullmatch(r'/assets/[A-Za-z0-9_.-]+\.[A-Za-z0-9_-]{8}\.js',new) and family(new)==family(orig)),'replacement outside reviewed family');need(new not in files and (shared_safe(new) or new==READER),'duplicate or denied fixture member');p=client/(new[1:]+('index.html' if new in DOCS else ''));b=read(p,digest if archive or (orig not in DOCS and (not orig.endswith('.js') or orig in (READER,SENDER))) else None);total+=len(b);need(total<CAP,'fixture set over cap');files[new]=b;mapping[orig]=new
    need(set(files)&DOCS==DOCS and not shared_safe(READER) and shared_safe(SENDER) and READER.rsplit('/',1)[1].encode() in files[SENDER] and all(x.rsplit('/',1)[1].encode() in files[mapping[ENTRY]] for x in (READER,SENDER)),'unreviewed dependency graph');need(all(x.encode() in files[SENDER] for x in ('/api/site-count','credentials:"omit"','referrerPolicy:"no-referrer"')),'sender transport changed')
    return {'schema':1,'reviewId':review,'sourceRevision':rev,'buildId':build,'reviewSha256':sha(rv),'metadataSha256':sha(meta),'workerSha256':WORKER,'migrations':scm,'artifact':art,'assets':{p:sha(b) for p,b in files.items()},'substitutions':{k:v for k,v in mapping.items() if k!=v},'reader':READER,'sender':SENDER,'scope':SCOPE,'reviewOrigin':r['url'],'fixtureOrigin':ORIGIN,'fixtureBytes':total},files
REVIEW='799f330c-8764-44cc-bcf3-32e3fe89ae25'; REV='6725852be1d5f5a761d16ecd5f57b5129a60dfad'; BUILD='9db46498b1cf20c1b8fb6ff7db4ccc45c1f44a932dd0aa8eb61f39f6781c7b5f'; MOUNT=HERE.parent/'scratch-mount.json'; MOUNTHASH='ce6d3b1b0ba113c7de4a956b4c7fe690323d6a37c2ab46c771e98b4f5930c56a'
def current():
    m,files=bind(REVIEW,REV,BUILD);r=obj(read(MOUNT,MOUNTHASH));pkg=identity(REVIEW,REV,BUILD);need((r['reviewId'],r['revision'],r['buildId'],r['package'],r['origin'],r['workerSha256'],r['reviewReceiptSha256'],r['buildReceiptSha256'],r['clientTree'])==(REVIEW,REV,BUILD,str(pkg),m['reviewOrigin'],WORKER,m['reviewSha256'],m['metadataSha256'],m['artifact']['clientTree']),'parent seal drift');need(all(r['caseLeaves'][k]==[p.split('/')[-1],m['assets'][p]] for k,p in [('reader',READER),('sender',SENDER)]),'parent dependency pins');prior=obj(read(HERE.parents[1]/'consent-final/manifest.json','2f7de42a5cf1c07076a7f129327b419a344366b6889cc4411dfa14645cbaa04e'));need(m['assets']==prior['assets'] and len(m['assets'])==88 and m['fixtureBytes']==prior['fixtureBytes'] and r['gitTree']=='c66dba337d22f400206a6f6e806382918d185345' and r['parent']==prior['sourceRevision'],'fixture bytes or parent lineage drift');m['parentReceiptSha256']=MOUNTHASH;return m,files
def archive():return bind(OLD,OLD_REV,OLD_BUILD,archive=True)
def static(url,method,kind,files,stage,reader=READER,sender=SENDER):
    path=urlsplit(url).path
    if method!='GET' or url!=ORIGIN+path or path not in files:return None
    if path==reader and stage!='on' or path==sender and stage not in ('strict','on') or path!=reader and not shared_safe(path):return None
    typ='document' if path in DOCS else {'.js':'script','.css':'stylesheet','.woff2':'font','.svg':'image','.webp':'image'}.get(Path(path).suffix)
    return path if typ==kind or (path=='/favicon.svg' and kind=='other') else None
def count(url,method,kind,frame,stage,used,headers,raw):
    need(url==ORIGIN+API and method=='POST' and kind=='fetch' and frame==ORIGIN+'/about/' and stage=='on' and used==0,'out-of-scope count');h={k.lower():v for k,v in headers.items()};need(len(h)==len(headers) and h.get('origin')==ORIGIN and h.get('content-type')=='application/json' and h.get('sec-fetch-site')=='same-origin','missing/foreign origin, fetch site or MIME');need(not set(h)&{'authorization','cookie','cookie2','proxy-authorization','referer','sec-gpc','dnt'},'credential, referrer or signal');need(type(raw) is bytes and len(raw)<160 and obj(raw)==BODY,'invalid count body');return {k:h[k] for k in ('origin','content-type','sec-fetch-site')}
def protocol():return sha(enc({n:sha(read(HERE/n)) for n in TFILES}))
def decision(d,mh,manifest,now=None):
    now=now or datetime.now(timezone.utc);expected={'scope':SCOPE,'manifestSha256':mh,'protocolSha256':protocol(),'reviewId':manifest['reviewId'],'buildId':manifest['buildId'],'fixtureOrigin':ORIGIN,'sourceRevision':REV,'parentReceiptSha256':MOUNTHASH,'maxPosts':1,'noEgressEnforced':True,'privateQuotaAndWatchdog':True,'authorityVerifiedOutOfBand':True};need(set(d)==set(expected)|{'runId','operator','privacyOwner','coordinator','decisionRef','issuedUTC','expiresUTC'},'decision schema');need(all(type(d[k]) is type(v) and d[k]==v for k,v in expected.items()),'decision does not bind protocol and scope');uid(d['runId']);need(all(isinstance(d[k],str) and re.fullmatch(r'[\w .:@/-]{2,150}',d[k]) and not re.search(r'(?i)example|placeholder|pending|TBD|unknown|^none$',d[k]) for k in ('operator','privacyOwner','coordinator','decisionRef')),'named accountable decision required');times=[]
    for k in ('issuedUTC','expiresUTC'):
        need(re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ',d[k]),'absolute UTC required');times.append(datetime.fromisoformat(d[k]))
    need(times[0]<=now<times[1] and times[1]-times[0]<=timedelta(minutes=7),'expired/not yet valid, or authorization too long');return d['runId']
