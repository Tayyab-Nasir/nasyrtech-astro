"""Restricted document delivery for two pinned local artifacts. Importing does not open a socket."""
import hashlib, json, sys
from pathlib import Path
from urllib.parse import urlsplit
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent; MOTION=HERE.parents[1]; E=MOTION.parent; ROOT=E.parent
V=MOTION/'visitor-qa'; PUB=MOTION/'publication'
PATH='/services/api-integrations/'; CASE='path:'+PATH; FILE='services/api-integrations/index.html'
SEAL='71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5'
SRC=ROOT/'motion-integration'; REVIEW='799f330c-8764-44cc-bcf3-32e3fe89ae25'
ROLES={
 'reference':dict(origin='http://127.0.0.1:4873',port=4873,rev='92e33375410cece68bb5a7cb776e7bf1292bd0d8',identity=SEAL,sha='719ca148cc3aa5026f98ba5d10a66ee7941ac79f6ae33aefa22615929287ea94',bytes=141140,package=ROOT/'reference/92e3337/.sites-runtime/reference-qa/stash'/SEAL/'dist',pub='original'),
 'scratch':dict(origin='http://127.0.0.1:52986',port=52986,rev='6725852be1d5f5a761d16ecd5f57b5129a60dfad',identity='9db46498b1cf20c1b8fb6ff7db4ccc45c1f44a932dd0aa8eb61f39f6781c7b5f',sha='1c4af17e06495ec449c4106baa92fa50b01cbd3e2ee7adf04888f032be94897c',bytes=144797,package=SRC/'.astro-local'/REVIEW/'package',pub='final')}
PINS={V/'oracle.py':'8eaef7e66d0db7f282f20716438e0211ec8b95a7551154f7fe8989a22f6f5650',V/'qa_guard.py':'d3d94727a64ab8c2adf38d65004504d15d23ea8c36ea1de7f53b436a429c0303',V/'probes_routes.py':'02dcca2d81a5d102bb54ba79a89e5d37807a7a150981d8815f3f94f802fefae8',V/'probes_families.py':'9668f67facd87c0f763e1c552c0c67a4b8aabce2b0b78fe089a22dad5061b190',V/'probes_motion.py':'a59620b831c3be5f8eae775b8728a72960accf9e71b04ceac7d47c94c0978337',V/'initial-identity.json':'f9c9d6ecdbf764bfaf6817812e621f659cba4cf59ce2ff1aec4a91e9d3b2f9d5',PUB/'publication_gate.py':'b2227bff356c355ffb143c2e36c01eefd1d20a88f29f27302a52a5dd1858059b',PUB/'publication_http.py':'cd6d147074bb579df15a6419f593a83fe24e6ed6bd1a6c38e4d439c184c56932',E/'current-pair/admission.py':'f5292120f2eab28698549cce6e621a015b19bc0028614f0d4791a47b760d6150',E/'current-pair/runtime.py':'3cb01b05865066d3a1961494cec606b0ee19760bedcd36dcd91f764f46276e95',E/'astra-r2/journeys/r2_support.py':'9fc31e6dfa124cea79b7bc1979f255cb376b712641cdfc699221ef458ca6b81b'}
def need(ok,message):
 if not ok:raise ValueError(message)
def sha(b):return hashlib.sha256(b).hexdigest()
need(__debug__,'optimized Python is not supported')
for f,h in PINS.items():need(sha(f.read_bytes())==h,'trusted input changed: '+f.name)
sys.path[:0]=[str(V),str(PUB)]
import qa_guard as G, publication_gate as PG, publication_http as PH

def disk_inputs(role):
 pin=ROLES[role]; pkg=pin['package']; checkout=G.REF if role=='reference' else SRC
 need(G.A.git(checkout,'rev-parse','HEAD').decode().strip()==pin['rev'] and not G.A.git(checkout,'status','--porcelain','--untracked-files=no').strip(),'wrong or dirty tracked source checkout')
 PG.pins(); files,meta=PG.package(pin['pub'],pkg,pin['origin']); ident='packageSha256' if role=='reference' else 'buildId'
 need(meta[ident]==pin['identity'] and meta['sourceRevision']==pin['rev'],'wrong sealed source or build'); paths=PG.route_list(); manifest=PG.load(pkg/'client/route-manifest.json');PG.exact_routes([r['path'] for r in manifest]);need(files['route-manifest.json']==PG.MANIFEST and [r['kind'] for r in manifest if r['path']==PATH]==['offering'] and [p for p in paths if not G.A.safe_path(p)]==[PATH],'canonical inventory or denial set drift')
 body=(pkg/'client'/FILE).read_bytes();need(files[FILE]==sha(body)==pin['sha'] and len(body)==pin['bytes'],'independent package document hash/length mismatch');return pkg,meta,paths,body

def validate_receipt(role,receipt,body):
 p=ROLES[role]; need((receipt['origin'],receipt['revision'],receipt['identity'],receipt['method'],receipt['path'])==(p['origin'],p['rev'],p['identity'],'GET',PATH),'wrong static receipt identity or target'); w=receipt['wire'];need((w['status'],w['location'],w['mime'],w['bytes'],w['bodySha256'])==(200,None,'text/html',p['bytes'],p['sha']) and len(body)==p['bytes'] and sha(body)==p['sha'],'static receipt or independent package bytes mismatch');return w

def capture_static(t,body):
 # Parent only. No URL/path/method from CLI, no proxy, redirect following or credentials.
 p=ROLES[t.role];need((t.base,t.port,t.pkg)==(p['origin'],p['port'],p['package']),'wrong target before static witness');prior=PG.listener(p['pub'],p['origin'],t.pkg);need(prior['pid']==t.check_start['listener']['pid'],'wrong process before static witness'); w=PH.wire(p['origin'],p['port'],PATH,{'method':'GET','kind':'canonical','location':None});after=PG.listener(p['pub'],p['origin'],t.pkg);need(prior==after,'listener changed during static witness');r=dict(origin=p['origin'],revision=p['rev'],identity=p['identity'],method='GET',path=PATH,at=G.utc(),listenerBefore=prior,listenerAfter=after,wire=w);validate_receipt(t.role,r,body);return r

class Ticket:
 """Context layer installed ABOVE the original guard; no network-forwarding primitive here."""
 def __init__(self,t,page,body,receipt,report):
  self.t=t;self.page=page;self.body=body;self.report=report;self.armed=False;self.claim=None;self.delivered=False
  need(t.base==ROLES[t.role]['origin'],'wrong target origin');w=validate_receipt(t.role,receipt,body)
  # Preserve selected real security headers only. Never replay cookies, redirects or encoding.
  self.headers={k:v for k,v in w['relevantHeaders'].items() if k in PH.PIN_HEADERS};self.headers.update({'content-type':'text/html; charset=utf-8','cache-control':'no-store'})
 def handle(self,route):
  r=route.request; kind='abort';tag='unattributed request'
  try:
   u=urlsplit(r.url);local=u.scheme+'://'+u.netloc==self.t.base;tag=r.method+' '+(u.path if local else '<foreign origin>')+' ['+r.resource_type+']';f=r.frame
   main=f is self.page.main_frame and f.parent_frame is None and f.page is self.page
   safe=local and r.method=='GET' and r.service_worker is None and r.post_data_buffer is None and r.redirected_from is None and main and not u.fragment
   if safe and r.url==self.t.base+PATH:
    if self.armed and self.claim is None and self.page.url=='about:blank' and r.resource_type=='document' and r.is_navigation_request() is True:kind='bytes'
   elif (safe and (r.resource_type!='document' or u.path in self.t.routes or u.path==G.MISSING or
                   (u.path.startswith('/downloads/') and u.path.endswith(('.csv','.txt','.xlsx'))))
         and 'analytics' not in u.path.casefold() and 'telemetry' not in u.path.casefold()
         and self.t.permit(self.t.base,r.url,r.method)):kind='old-guard'
  except Exception:pass # Missing frame, missing attribution or malformed URLs are not a grant.
  if kind=='bytes':
   self.claim=r;self.armed=False # consume before fulfill, even if fulfillment raises
   route.fulfill(status=200,headers=self.headers,body=self.body);self.delivered=True;return
  if kind=='old-guard':return route.fallback() # only the unmodified strict guard can continue
  blocks=self.report.setdefault('blocked',{});blocks[tag]=blocks.get(tag,0)+1;return route.abort('blockedbyclient')
