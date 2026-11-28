"""Read-only, fail-closed package/Worker admission; never run candidate code."""
import base64, hashlib, html, http.client, json, os, re, stat, sys, time, uuid
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from html.parser import HTMLParser
import psutil
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent; E=HERE.parents[1]; ROOT=E.parent; R2=E/'astra-r2/parity'; REF=E/'current-reference'
REV='92e33375410cece68bb5a7cb776e7bf1292bd0d8'; SEAL='71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5'; MANIFEST='b17b8670c68f39f393635b4a675e5285caf9c6fd1c6d75468061652d4589ac16'; FRAGPIN='a9da585d1487237cc9d175852f8c123aa6f16b2b3cbb29d1c27a4c2e114211c0'
INTERIM={'sourceRevision':'162a9163f7181f2ea6a29932fec8a533fda6e2de','buildId':'ee0fa7a8d2dd91c23850164f792c9f8e9758ce33cd40991f9155dba3950cf57a','reviewId':'656fd9cc-ab91-42aa-98fb-dfa07f65c707'}
FIX={'sourceRevision':'89bd1e255c9c5facbb2c38ce4e4913ccc60421e6','buildId':'edc2795e21f30c48277ef49c553c922e037cb23e1ca3205ccbf3bd968bb0d635','reviewId':'cb9a12fc-d3fd-4eee-8c97-0b7c55a9715d'}
FIXPKG=ROOT/'fix-task-1-round-1/.astro-local'/FIX['reviewId']/'package'; INTPKG=ROOT/'site/.astro-local'/INTERIM['reviewId']/'package'; ORIGPKG=ROOT/'reference/92e3337/.sites-runtime/reference-qa/stash'/SEAL/'dist'
HOST='https://www.nasyrtech.com'; ADD='/resources/sports-club-website-redesign/'; NF='/__astro-build-probe-not-found__/'; PFX='assets/pricing-views/'; CONFIG={'.assetsignore','_headers'}; WORKBOOK='downloads/sports-club-website-one-program-test.xlsx'
GEN=re.compile(r'^(?:assets|_astro)/[A-Za-z0-9_@.~-]+[-.][A-Za-z0-9_-]{6,}\.(?:js|css)$'); VERIF=re.compile(r'^[0-9a-f-]{20,}\.txt$',re.I); MIGRATIONS='40cc82016b743f2d8c6a633b24dea1619162f2df95eeb976cea3c52c2406ba4b'; WRANGLER='cfb3ba180964af57dddd4791d60b08d7526d6b7232167a28f1dfc73e69469461'
PINS={'integration/compare_current_packages.py':'ff764ca3465db91ec858a617251601f9d5aea1d620342da45d20c852953d2bb5','astra-r2/parity/parity.py':'8fd0cd36d280be6ba98124b1b2108ac62182626ebcff93f560a319e031fb13b7','astra-r2/parity/representations.py':'83d9639e8ef7ddd75197f765b03536c455a0a36efc4bbcd6f84e6b7277088a74','astra-r2/parity/inventory/redirect-aliases.json':'ee6afe3e167242723b230bbe4261834459f3a03a2573c30adb74c52ab0db7253','astra-r2/parity/golden/runtime.json':'d26a6e171a4ef09c9e8ddcb38318be77fded90df2fc989ec6f53e7b2e501e3a2','astra-r2/parity/golden/freeze.json':'2e449b960c7301d58e6395af8bd2dd4e97a80d454801f9ce6dad1c5b49a324ba','current-reference/package.json':'ce020b375c3869cedbf9605d4623e8491178854f632b206fdeb3734014433298','current-reference/package-files.json':'c727dded48b2cc46c4639df4b1e5c08f8165461526cb8d7cebc9be2653f817ec','current-reference/visitor-requests.jsonl':'85036ee2daa67e5cefb7afe4ff3660d675b5187ddce85472feb6d0b53d32736e','current-reference/serve-native.cjs':'1c5b7810debb8781540dc6ef654697d1d00d13ffd384e2bad4392ec9854c7729','integration/editorial-162a916/refreshed-preview.json':'f67a39678e0bf017413b09df5b33a564af206ffbac23b5879d23441eded21b8d'}
def need(v,msg):
 if not v:raise ValueError(msg)
def load(p):return json.loads(Path(p).read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def enc(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':')).encode()
def dh(p):
 with Path(p).open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def pins():
 need(__debug__,'optimized Python not permitted');
 for p,h in PINS.items():need(dh(E/p)==h,'trusted input changed: '+p)
def tree(files):return {'count':len(files),'sha256':sha(''.join(n+'\0'+files[n]+'\n' for n in sorted(files,key=lambda n:n.encode('utf-16-be'))).encode())}
def red(n):return ('/<verification-filename-sha256:'+sha(n.lstrip('/').encode())+'>') if VERIF.fullmatch(n.lstrip('/')) else n
def real(p):
 st=p.lstat();need(not p.is_symlink() and not (getattr(st,'st_file_attributes',0)&getattr(stat,'FILE_ATTRIBUTE_REPARSE_POINT',0)), 'linked/reparse package path');return st
def paths_under(base):
 real(base);result={}
 for dirpath,dirs,names in os.walk(base,followlinks=False,onerror=lambda e:(_ for _ in ()).throw(e)):
  for n in dirs:real(Path(dirpath)/n)
  for n in names:
   p=Path(dirpath)/n;st=real(p);need(stat.S_ISREG(st.st_mode),'special package entry');result[p.relative_to(base).as_posix()]=p
 return result
@lru_cache(maxsize=1)
def original():
 rec=load(REF/'package.json');need((rec['source_commit'],rec['package_sha256'],Path(rec['stash_dist']).resolve())==(REV,SEAL,ORIGPKG.resolve()),'wrong original seal or source');expected=load(REF/'package-files.json');fs=paths_under(ORIGPKG);byhash={sha(n.encode()):n for n in fs};need(len(fs)==len(byhash)==len(expected)==802,'original seal file count');client={};sign=[]
 for row in expected:
  n=byhash.get(row['path_sha256']);need(n is not None,'original path missing');p=fs[n];size=p.stat().st_size;h=dh(p);need(size==row['bytes'] and h==row['sha256'] and not(p.stat().st_mode&stat.S_IWRITE),'original seal mismatch');sign.append(f"{row['path_sha256']} {size} {h}\n");
  if n.startswith('client/'):client[n[7:]]=h
 need(sha(''.join(sign).encode('ascii'))==SEAL and client['route-manifest.json']==MANIFEST and len(client)==770,'wrong original package identity');return client
@lru_cache(maxsize=1)
def route_list():
 p=ROOT/'site/tests/astro/publication-2026-11-28.txt';need(dh(p)=='82335bd8a6508a010e0deb30fbbd992e0224a7dd9c2a96045ad5b63bafb951f4','ordered publication fixture changed');r=p.read_text(encoding='utf8').splitlines();need(len(r)==len(set(r))==178 and ADD in r and all(re.fullmatch(r'/(?:[a-z0-9-]+/)*',x) for x in r),'wrong route fixture');need(set(r)-{ADD}==set(load(R2/'golden/freeze.json')['routes']),'historical 177 route set mismatch');return r
def exact_routes(routes):need(list(routes)==route_list(),'exact ordered canonical route list mismatch')
def htmlfile(t):return '404.html' if t==NF else t.lstrip('/')+'index.html'
def pin_fragment_map(x):need(len(x)==84 and sha(enc(x))==FRAGPIN,'pricing fragment URL or content substitution');return x
@lru_cache(maxsize=1)
def pricing_fixture():
 p=HERE/'pricing-fixture.json'
 if p.is_file():return pin_fragment_map(load(p))
 return pin_fragment_map({p.name:dh(p) for p in (FIXPKG/'client'/PFX).glob('*.json')})
def private(n):
 x=n.lower().split('/');return any(s in {'.git','.wrangler','.ssh','api','admin','inbox','db','private','secrets','credentials','sessions','tokens','keys','mailbox'} or s.startswith(('.env','.dev.vars')) for s in x) or bool(re.search(r'\.(?:pem|key|pfx|sqlite3?|db|har|sql|log|bak|map)$',n,re.I))
def public_names(base,allowed):
 fs=paths_under(base)
 for n in fs:
  need(not private(n),'private filename in public tree (not read)');need(n in allowed or GEN.fullmatch(n),'unknown public artifact (not read): '+red(n))
 return fs
def port_for(role,origin):
 m=re.fullmatch(r'http://127\.0\.0\.1:([1-9][0-9]{3,4})',origin);need(m,'literal IPv4 loopback origin required');p=int(m[1]);need((role=='original' and p==4873) or (role=='interim' and p==4871) or (role=='final' and (p==4871 or 49152<=p<=65535)),'port not authorized for role');return p
def delivery_identity(c):
 for old in (INTERIM,FIX):need(all(c[k]!=old[k] for k in old),'known interim/pricing-only control; never a delivery build')
def safe_request(t,m):
 need(m in ('HEAD','GET') and isinstance(t,str) and t.startswith('/') and not t.startswith('//') and not re.search(r'[\x00-\x20\x7f\\#]',t),'forbidden request');u=urlsplit(t);s=u.path
 need(not re.search(r'%|//',s) and not any(x in ('.','..') for x in s.split('/')) and not private(s) and not re.match(r'^/(?:api|analytics|consent|cdn-cgi|events|collect|telemetry|beacon|tracking|metrics|pixel)(?:[./_-]|$)',s,re.I),'forbidden path')
 if s.startswith('/assistant-inbox'):need(s in ('/assistant-inbox','/assistant-inbox/','/assistant-inbox/index.html') and m=='HEAD' or s in ('/assistant-inbox/inbox.js','/assistant-inbox/inbox.css') and m=='GET','inbox body forbidden')
def bind_body(actual,expected,label):need(actual==expected,'HTTP body digest mismatch: '+red(label))
def package(role,pkg,origin=None):
 ref=original();base=pkg.resolve(strict=True);need(base.is_relative_to(ROOT) and base==pkg.absolute(),'package must be a literal local project directory, not a link');p=base
 while p!=ROOT:real(p);p=p.parent
 if role=='original':need(base==ORIGPKG,'wrong original package');return ref,{'role':'original','sourceRevision':REV,'packageSha256':SEAL,'clientTree':tree(ref),'packageFileCount':802}
 need(base.name=='package' and base.parent.parent.name=='.astro-local' and str(uuid.UUID(base.parent.name))==base.parent.name,'immutable .astro-local/<UUID>/package required');need({p.name for p in base.iterdir()}=={'server','client'},'unknown/private package sidecar');server=base/'server';real(server);rvp=base.parent/'review.json';real(rvp);rv=load(rvp);srv=paths_under(server);mg={n:p for n,p in srv.items() if re.fullmatch(r'drizzle/\d{4}_[a-z0-9_]+\.sql',n)};need(len(mg)==11 and set(srv)==set(mg)|{'index.js','local-preview.json','wrangler.json'},'private/unknown server file (not read)');br=load(server/'local-preview.json');c={'sourceRevision':br['sourceRevision'],'buildId':br['buildId'],'reviewId':base.parent.name};need(re.fullmatch('[0-9a-f]{40}',c['sourceRevision']) and re.fullmatch('[0-9a-f]{64}',c['buildId']),'malformed review/build identity');need(br['sourceDirtyAtBuild'] is False and (br['host'],br['port'],br['scope'],br['source'],br['assets'])==('127.0.0.1',4871,'loopback-only-production-build','worker/index.ts','../client'),'dirty/invalid candidate receipt');need(all(rv[k]==br[k] for k in ('sourceRevision','buildId','workerSha256')) and Path(rv['disposableD1']).resolve()==(base.parent/'d1').resolve(),'review/build receipt mismatch');need(origin is None or rv['url']==origin,'stale review origin');
 if role=='final':delivery_identity(c)
 elif role=='interim':need(c==INTERIM and base==INTPKG,'not the exact interim control')
 elif role=='pricing-disk':need(c==FIX and base==FIXPKG,'not the exact independently reviewed pricing disk control')
 else:raise ValueError('unknown candidate role')
 allowed=set(ref)|{PFX+n for n in pricing_fixture()};fs=public_names(base/'client',allowed);bf={n:dh(p) for n,p in fs.items()};a={'clientTree':tree(bf),'workerSha256':dh(server/'index.js'),'migrations':tree({n[8:]:dh(p) for n,p in mg.items()}),'wranglerSha256':dh(server/'wrangler.json')};need(a['wranglerSha256']==WRANGLER and a['migrations']['sha256']==MIGRATIONS and all(br[k]==v for k,v in a.items()) and sha(json.dumps(a,separators=(',',':')).encode())==c['buildId'],'mounted manifest/build fingerprint mismatch');need(load(server/'wrangler.json')['assets']['directory']=='../client','not the intended client mount');return bf,{**c,**a,'cleanBuild':True,'sourceWorkerSha256FromReceipt':br['sourceSha256'],'reviewReceiptSha256':dh(rvp),'buildReceiptSha256':dh(server/'local-preview.json'),'role':role}
def listener(role,origin,pkg):
 port=port_for(role,origin);con=[c for c in psutil.net_connections('tcp') if c.status=='LISTEN' and c.laddr.port==port];need(len(con)==1 and con[0].laddr.ip=='127.0.0.1','listener not unique and IPv4 loopback only');p=psutil.Process(con[0].pid);need(p.name().lower()=='workerd.exe','not a real workerd listener');match=[]
 if role=='original':
  rr=load(REF/'runtime.json');need(rr['url']==origin and rr['package_sha256']==SEAL and rr['worker_outbound']=='denied without forwarding' and Path(rr['assets_directory']).resolve()==pkg/'client','original runtime receipt mismatch');
  for q in p.parents()[:3]:
   if q.name().lower()=='node.exe' and q.pid==rr['launcher_node_pid']:
    a=q.cmdline();need(str(pkg) in a and SEAL in a and str(REF/'serve-native.cjs') in a,'wrong immutable original launcher');match.append(q.pid)
 else:
  need(Path(p.cwd()).resolve()==pkg/'server','stale/wrong live workerd mount');
  for q in p.parents()[:4]:
   if q.name().lower()!='node.exe':continue
   a=q.cmdline()
   if all(x in a for x in ('dev','--local','--config','--ip','--port','--persist-to','--no-tunnel','--no-live-reload','--no-bundle')) and '--remote' not in a and any('wrangler' in x.lower() for x in a) and a[a.index('--ip')+1]=='127.0.0.1' and a[a.index('--port')+1]==str(port) and Path(a[a.index('--config')+1]).resolve()==pkg/'server/wrangler.json' and Path(a[a.index('--persist-to')+1]).resolve()==pkg.parent/'d1':match.append(q.pid)
  if role=='interim':
   rr=load(E/'integration/editorial-162a916/refreshed-preview.json');need(p.pid==rr['workerdPid'] and set(match)&set(rr['localWranglerPids']) and Path(rr['mountedPackage']).resolve()==pkg/'server','stale interim process receipt')
 need(match,'no launcher matches the exact mount and port');return {'origin':origin,'pid':p.pid,'createdEpoch':p.create_time(),'image':p.name(),'verifiedLauncherPids':match,'mountedPackage':str(pkg.relative_to(ROOT).as_posix())}
class Islands(HTMLParser):
 def __init__(self):super().__init__();self.opts=[]
 def handle_starttag(self,t,a):
  v=dict(a)
  if t=='astro-island' and v.get('client')=='pricing':self.opts.append(json.loads(json.loads(v['opts'])['value']))
def pricing(root,files,required):
 names={n[len(PFX):]:h for n,h in files.items() if n.startswith(PFX)};p=Islands();p.feed((root/'pricing/index.html').read_text(encoding='utf8'));p.close()
 if not required:need(not names and not p.opts,'unexpected native-pricing artifacts in control');return {'count':0,'required':False}
 pin_fragment_map(names);need(len(p.opts)==1,'native pricing integrity index missing/duplicated');o=p.opts[0];pairs=[(s,f['category']) for f in o['index'] for s in f['offers']];fam=dict(pairs);need(len(pairs)==len(fam)==85 and pairs[0][0]=='brand-strategy' and set(o['integrity'])==set(fam)-{pairs[0][0]}=={n[:-5] for n in names},'pricing offering/family inventory mismatch');size=0
 for n,h in sorted(names.items()):
  slug=n[:-5];raw=(root/PFX/n).read_bytes();size+=len(raw);need('sha256-'+base64.b64encode(bytes.fromhex(h)).decode()==o['integrity'][slug],'pricing SRI differs: '+slug);doc=json.loads(raw);need(set(doc)=={'slug','html'} and doc['slug']==slug and f'aria-labelledby="pricing-service-{slug}"' in doc['html'],'pricing markup/slug differs');links=[urlsplit(html.unescape(s)) for s in re.findall(r'href="([^"]*package=[^"]*)"',doc['html'])];need(len(links)==3 and all(not u.netloc and not u.scheme and u.path=='/contact/' and u.fragment=='project-brief' and parse_qs(u.query)=={'service':[fam[slug]],'offering':[slug],'package':[tier]} for u,tier in zip(links,('Focused','Complete','Connected'))),'pricing destination differs: '+slug)
 return {'count':len(names),'totalBytes':size,'required':True,'fileNameAndContentMapSha256':sha(enc(names)),'sriAndThreeNativeEnquiryLinksEach':True}
