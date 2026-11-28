"""GET-only admission. No browser import/start, no install, no writes outside this directory."""
import gzip,hashlib,http.client,json,os,re,stat,subprocess,sys,uuid
from datetime import datetime,timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote,urljoin,urlsplit
import psutil
sys.dont_write_bytecode=True
H=Path(__file__).resolve().parent; E=H.parent; ROOT=E.parent; SITE=ROOT/'site'; REF=E/'current-reference'; SOURCE=ROOT/'reference/92e3337'; SCRIPTS=E/'astra-r2/lab/scripts'; LONG=E/'home-tbt-supplement/score.mjs'
ORIGINS={'original':'http://127.0.0.1:4873','candidate':'http://127.0.0.1:4871'}; ROUTES={'home':'/','workflow':'/services/workflow-automation/','pricing':'/pricing/','contact':'/contact/','cdrc':'/case-studies/cdrc/','toronto':'/service-areas/toronto/'}
REV='92e33375410cece68bb5a7cb776e7bf1292bd0d8';PKG='71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5';OTREE='aa19a711a5ab14a130700342360126bb138d6398'; INTERIM={'sourceRevision':'162a9163f7181f2ea6a29932fec8a533fda6e2de','buildId':'ee0fa7a8d2dd91c23850164f792c9f8e9758ce33cd40991f9155dba3950cf57a','reviewId':'656fd9cc-ab91-42aa-98fb-dfa07f65c707','workerSha256':'49a0fc1b01eb64b058c21dbadb22382a3b3bb5c9a2ae40dc926aa4eddcfe54ce','previewReceipt':'integration/editorial-162a916/refreshed-preview.json'}
PREP_CAP=20*1024**2
PINS={'lab.py':'168567bbfe8db92f3712ed0fad3707faeaf13b5622ed03b218531dabdcf7b9e8','score.mjs':'af2ac6d7c5201cebc1fa6523cdc8398261a2780b698649bd1fc976feaa57f53d','visual.py':'343ddab607aa4cecd7ff5f9d21247b1417712194edcc749139c9bc3b23e3594e','isolation.py':'693b20ef38ad189ea4ecb24ce256a0fd7e134d5d35d7d4347b0aa7b32be1d31f'}; LONGPIN='c7e8f260d4c5bafc80489269add47c1af9455fc2078f41f708c3b4fb5c9b84a5'
def need(v,msg):
 if not v:raise ValueError(msg)
def utc():return datetime.now(timezone.utc).isoformat()
def load(p):return json.loads(p.read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def dh(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def put(p,x):
 need(p.resolve().is_relative_to(H),'non-owned output');p.parent.mkdir(exist_ok=True,parents=True);t=p.with_name(p.name+'.writing');t.write_text(json.dumps(x,indent=2,ensure_ascii=True,allow_nan=False)+'\n',encoding='utf8');os.replace(t,p)
def git(root,*args):return subprocess.check_output(['git','--no-optional-locks','-C',str(root),*args],stderr=subprocess.PIPE,env=dict(os.environ,GIT_OPTIONAL_LOCKS='0',GIT_TERMINAL_PROMPT='0',GIT_ALLOW_PROTOCOL='file'))
def rel(p):return p.relative_to(ROOT).as_posix()
def guard_tools():
 need(__debug__,'Python -O is not permitted: pinned upstream checks use assertions')
 for n,h in PINS.items():need(dh(SCRIPTS/n)==h,'R2 dependency drift: '+n)
 need(dh(LONG)==LONGPIN,'45s cutoff scorer drift');need((SCRIPTS.parents[1]/'browser-lab.lock').is_file(),'global R2 lock missing')
def require_origin(role,origin):need(role in ORIGINS and origin==ORIGINS[role],'role/origin mismatch');return origin
def not_interim(p):need(all(p.get(k)!=INTERIM[k] for k in ('sourceRevision','buildId','reviewId')),'interim candidate is check-only; later accepted revision/build/review required')
def safe_relative(root,s):
 need(isinstance(s,str) and re.fullmatch(r'[\w./-]+',s) and not s.startswith('/') and '..' not in s.split('/') and ':' not in s and '\\' not in s,'unsafe relative path');p=(root/s).resolve();need(p.is_relative_to(root.resolve()),'outside expected root');return p
def check_pins(pin):
 for k,n in [('sourceRevision',40),('buildId',64),('workerSha256',64)]:need(isinstance(pin.get(k),str) and re.fullmatch('[0-9a-f]{'+str(n)+'}',pin[k]),'invalid '+k)
 need(isinstance(pin.get('reviewId'),str) and str(uuid.UUID(pin['reviewId']))==pin['reviewId'],'invalid review UUID');r=safe_relative(E,pin['previewReceipt']);need(r.is_relative_to((E/'integration').resolve()) and r.suffix=='.json','not an integration receipt');return r
def safe_path(path):
 if not isinstance(path,str) or not path.startswith('/') or path.startswith('//') or any(c in path for c in '\\?#\r\n\x00'):return False
 s=path
 for i in range(3):
  t=unquote(s)
  if t==s:break
  s=t
 if '%' in s or '..' in s.split('/') or '\\' in s or '//' in s or re.search(r'[\x00-\x1f:#?]',s):return False
 return not re.search(r'(^|/)(?:api|cdn-cgi|assistant-inbox|analytics|telemetry|beacon|events|collect|tracking|pixel|metrics)(?:[./_-]|$)',s,re.I)
def allow_request(role,url,method,paths):
 if method not in ('GET','HEAD'):return False
 try:
  u=urlsplit(url);origin=ORIGINS[role];return url.startswith(origin+'/') and (u.scheme+'://'+u.netloc)==origin and not u.username and not u.password and not u.query and not u.fragment and safe_path(u.path) and u.path in paths
 except (ValueError,KeyError):return False
def get(role,origin,path,permitted):
 require_origin(role,origin);need(allow_request(role,origin+path,'GET',permitted),'disallowed GET path');c=http.client.HTTPConnection('127.0.0.1',urlsplit(origin).port,timeout=8)
 try:
  c.request('GET',path,headers={'Accept-Encoding':'gzip','Connection':'close'});r=c.getresponse();need(r.status==200,f'{role} {path}: HTTP {r.status}; redirects never followed');enc=r.getheader('Content-Encoding','identity').lower();need(enc in ('identity','gzip'),'unsupported content encoding');wire=r.read(8*1024**2+1);need(len(wire)<=8*1024**2,'response over bound');b=gzip.decompress(wire) if enc=='gzip' else wire;need(len(b)<=16*1024**2,'decoded response over bound');return b,{'method':'GET','path':path,'status':r.status,'contentType':r.getheader('Content-Type','').split(';')[0].lower(),'encoding':enc,'encodedBodyBytes':len(wire),'decodedBytes':len(b),'sha256':sha(b),'etag':r.getheader('ETag')}
 finally:c.close()
def match_body(b,expected,where):need(sha(b)==expected,'body digest mismatch: '+where)
def tree(folder):
 rows=[]
 for p in folder.rglob('*'):
  st=p.lstat();need(not p.is_symlink() and not (getattr(st,'st_file_attributes',0)&stat.FILE_ATTRIBUTE_REPARSE_POINT),'reparse point in package');
  if p.is_dir():continue
  need(p.is_file(),'unexpected non-file'); rows.append((p.relative_to(folder).as_posix(),dh(p)))
 h=hashlib.sha256()
 for s,v in sorted(rows,key=lambda row:row[0].encode('utf-16-be')):h.update((s+'\0'+v+'\n').encode('utf8'))
 return {'count':len(rows),'sha256':h.hexdigest()}
def build_id(art):return sha(json.dumps(art,separators=(',',':'),ensure_ascii=False).encode('utf8'))
def verify_artifact(art,metadata,pin):need(all(art[k]==metadata.get(k) for k in art) and build_id(art)==pin['buildId'],'mounted candidate artifact/buildId mismatch')
def verify_preview(preview,pin):
 for k in ('reviewId','sourceRevision','workerSha256','buildId'):need(preview.get(k)==pin[k],'stale preview '+k)
 require_origin('candidate',preview['origin']);need(preview['cleanBuild'] is True,'not a clean candidate build')
def listener(role,root,pin):
 origin=ORIGINS[role];port=urlsplit(origin).port;cons=[v for v in psutil.net_connections('tcp') if v.status=='LISTEN' and v.laddr.port==port];need(len(cons)==1 and cons[0].laddr.ip=='127.0.0.1','not exactly one IPv4-loopback-only listener for '+role);p=psutil.Process(cons[0].pid);need(p.name().lower()=='workerd.exe','listener is not workerd');parents=p.parents()[:4];args=[(q,q.cmdline()) for q in parents if q.name().lower()=='node.exe']; matched=[]
 if role=='candidate':
  need(Path(p.cwd()).resolve()==(root/'server').resolve(),'wrong mounted candidate cwd');cfg=(root/'server/wrangler.json').resolve()
  for q,a in args:
   if all(x in a for x in ('dev','--local','--config','--ip','--port','--no-tunnel')) and '--remote' not in a and a[a.index('--ip')+1]=='127.0.0.1' and a[a.index('--port')+1]=='4871' and Path(a[a.index('--config')+1]).resolve()==cfg and any('wrangler' in x.lower() for x in a):matched.append(q.pid)
  need(p.pid==pin['workerdPid'] and bool(set(matched)&set(pin['localWranglerPids'])),'stale candidate process/mount receipt')
 else:
  run=load(REF/'runtime.json');need(run['url']==origin and run['package_sha256']==PKG and Path(run['assets_directory']).resolve()==(root/'client').resolve() and run['worker_outbound']=='denied without forwarding','original runtime does not mount frozen package')
  for q,a in args:
   if q.pid==run['launcher_node_pid'] and PKG in a and str(root) in a and any(Path(x).name=='serve-native.cjs' for x in a):matched.append(q.pid)
  need(matched,'wrong original launcher, seal or mount')
 return {'address':origin,'pid':p.pid,'createdEpoch':p.create_time(),'image':p.name(),'provenLauncherPids':matched,'mountedRoot':rel(root)}
def packages(pin):
 ap=check_pins(pin);preview=load(ap);r=load(REF/'package.json');need(r['source_commit']==REV and r['package_sha256']==PKG,'wrong reference receipt');orig=SOURCE/'.sites-runtime/reference-qa/stash'/PKG/'dist';need(Path(r['stash_dist']).resolve()==orig.resolve(),'stale reference package path');need(git(SOURCE,'rev-parse','HEAD').decode().strip()==REV and git(SOURCE,'rev-parse',REV+'^{tree}').decode().strip()==OTREE and not git(SOURCE,'status','--porcelain','--untracked-files=no').strip(),'original source identity or cleanliness');sys.path.append(str(REF));from seal_package import enumerate_package,digest
 rows=enumerate_package(orig);need(digest(rows)==PKG and rows==load(REF/'package-files.json') and len(rows)==r['file_count'] and all(not(p.stat().st_mode&stat.S_IWRITE) for p in orig.rglob('*') if p.is_file()),'sealed original manifest/read-only mismatch');original={'sourceRevision':REV,'sourceTree':OTREE,'packageSha256':PKG,'files':len(rows),'allReadOnly':True,'workerSha256':dh(orig/'server/index.js')};need(original['workerSha256']==r['private_server_entry_sha256'],'wrong original worker')
 verify_preview(preview,pin);cp=SITE/'.astro-local'/pin['reviewId']/'package';need(Path(preview['mountedPackage']).resolve()==(cp/'server').resolve(),'wrong candidate package path');rv=load(cp.parent/'review.json');br=load(cp/'server/local-preview.json');need(rv['url']==ORIGINS['candidate'] and all(rv[k]==br[k]==pin[k] for k in ('buildId','workerSha256','sourceRevision')),'candidate review/build receipt mismatch');need(br['sourceDirtyAtBuild'] is False and (br['host'],br['port'],br['scope'],br['source'])==('127.0.0.1',4871,'loopback-only-production-build','worker/index.ts'),'stale/dirty candidate or binding')
 art={'clientTree':tree(cp/'client'),'workerSha256':dh(cp/'server/index.js'),'migrations':tree(cp/'server/drizzle'),'wranglerSha256':dh(cp/'server/wrangler.json')};verify_artifact(art,br,pin);rev=pin['sourceRevision'];need(git(SITE,'rev-parse',rev+'^{commit}').decode().strip()==rev,'candidate commit object absent');source=git(SITE,'cat-file','blob',rev+':worker/index.ts');need(br['sourceSha256'] in (sha(source),sha(source.replace(b'\r\n',b'\n').replace(b'\n',b'\r\n'))),'build source hash differs from committed Worker');candidate={**{k:pin[k] for k in ('sourceRevision','buildId','reviewId','workerSha256')},'artifact':art,'sourceTree':git(SITE,'rev-parse',rev+'^{tree}').decode().strip(),'workspaceHeadAtCheck':git(SITE,'rev-parse','HEAD').decode().strip(),'cleanAtBuild':True,'previewReceipt':pin['previewReceipt']};return {'original':(orig,original,{}),'candidate':(cp,candidate,preview)}
class HTML(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=False);self.links=[];self.hints=[];self.inline=[];self.active=False;self.text=[];self.base=None
 def handle_starttag(self,tag,attrs):
  a=dict(attrs);r=set((a.get('rel') or '').lower().split());u=a.get('href')
  if tag=='base' and u:self.base=u
  if tag=='link' and r&{'dns-prefetch','preconnect','prefetch','prerender'} and u:self.hints.append(u)
  if tag=='script':
   if a.get('src'):self.links.append(a['src'])
   typ=(a.get('type') or '').strip().lower().split(';')[0];self.active=not a.get('src') and (typ in ('','module') or typ.endswith(('javascript','ecmascript')));self.text=[]
  if tag=='link' and u and (r&{'stylesheet','modulepreload'} or 'preload' in r and a.get('as') in ('script','style') or re.search(r'\.(?:m?js|css)(?:[?#]|$)',u,re.I)):self.links.append(u)
  if tag=='astro-island':self.links.extend(a[k] for k in ('component-url','renderer-url','before-hydration-url') if a.get(k))
 def handle_data(self,d):
  if self.active:self.text.append(d)
 def handle_endtag(self,t):
  if t=='script' and self.active:
   s=''.join(self.text);self.inline.append(len(s.encode('utf8')));self.links.extend(re.findall(r'''\bimport\s*\(\s*["']([^"']+\.(?:m?js|css))["']\s*\)''',s));self.active=False

def check(pin=None):
 guard_tools();pin=pin or INTERIM;pack=packages(pin);out={'schema':1,'utc':utc(),'mode':'admission only / no browser / GET, no redirects','timingRuns':0,'browserLaunches':0,'packages':{}}
 for role,(root,identity,pr) in pack.items():
  origin=ORIGINS[role];before=listener(role,root,pr);client=root/'client';assets={};routes={};seen=set(ROUTES.values());manifest=load(client/'route-manifest.json');known={r['path'] for r in manifest};need(set(ROUTES.values())<=known,'canonical route missing');
  for slug,route in ROUTES.items():
   b,rec=get(role,origin,route,seen);disk=client/route.strip('/')/'index.html';match_body(b,dh(disk),role+route);need(rec['contentType']=='text/html','route not HTML');h=HTML();h.feed(b.decode('utf8'));h.close();base=urljoin(origin+route,h.base or '');need(urlsplit(base).netloc==urlsplit(origin).netloc,'foreign HTML base');links=set();external=set()
   for raw in h.links:
    u=urlsplit(urljoin(base,raw));
    if (u.scheme+'://'+u.netloc)!=origin:external.add(u.hostname or '<non-network>');continue
    need(not u.query and not u.fragment and safe_path(u.path),'unsafe asset reference '+u.path);links.add(u.path)
   for path in sorted(links):
    if path not in assets:
     f=(client/unquote(path).lstrip('/')).resolve();need(f.is_relative_to(client.resolve()) and f.is_file() and f.suffix.lower() in ('.js','.mjs','.css'),'linked artifact absent/unsafe: '+path);a,v=get(role,origin,path,{path});match_body(a,dh(f),role+path);need('javascript' in v['contentType'] or 'ecmascript' in v['contentType'] or v['contentType']=='text/css','wrong script/style MIME');assets[path]=v
   routes[slug]={**rec,'shaMatchedDisk':True,'linkedLocalJSAndCSS':sorted(links),'externalScriptOrStyleHostsNotFetched':sorted(external),'speculativeHostsDeclaredNotFetched':sorted({urlsplit(urljoin(base,x)).hostname for x in h.hints if urlsplit(urljoin(base,x)).netloc!=urlsplit(origin).netloc}),'inlineExecutableScriptCount':len(h.inline),'inlineExecutableSourceBytes':sum(h.inline)}
  after=listener(role,root,pr);need(before==after,'listener drift during admission');out['packages'][role]={**identity,'origin':origin,'listener':before,'routes':routes,'assets':assets,'uniqueLinkedLocalJSAndCSS':len(assets),'httpGETs':len(routes)+len(assets)}
 need(out['packages']['original']['routes']['home']['sha256']!=out['packages']['candidate']['routes']['home']['sha256'],'swapped/identical homes');return out
