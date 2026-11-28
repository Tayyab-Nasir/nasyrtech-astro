"""Disk-only projections; public HTTP bytes must separately equal these exact files."""
import html as htm, re, sys
from collections import Counter,defaultdict
from urllib.parse import unquote,urljoin,urlsplit
from publication_gate import *
for k in ('integration/compare_current_packages.py','astra-r2/parity/parity.py','astra-r2/parity/representations.py'):need(dh(E/k)==PINS[k],'semantic program pin changed')
sys.path.insert(0,str(E/'integration'))
import compare_current_packages as old
from parity import extract,norm,sig
FIELDS=sorted(old.BASE_FIELDS);need(len(FIELDS)==23,'23-field extractor changed'); MAPS=old.SITEMAPS
STATIC_EXT=re.compile(r'\.(?:js|mjs|css|woff2?|ttf|otf|webp|avif|svg|png|jpe?g|ico|mp[34]|webm|vtt|xlsx|csv|json|txt|xml|pdf)$',re.I)
REL_HINT={'preload','modulepreload','prefetch','preconnect','dns-prefetch','prerender'}
TAGS=re.compile(r'<(meta|astro-island)\b([^<>]*?)>',re.I); ATTR=re.compile(r'''\s([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')''')
def attr_dict(s):return {k.lower():htm.unescape(a or b) for k,a,b in ATTR.findall(' '+s)}
def refparts(route,value):
 if not isinstance(value,str) or not value.strip() or value.startswith(('#','data:','blob:','javascript:','mailto:','tel:')):return None
 u=urlsplit(urljoin(HOST+route,value.strip()));return u

def analyze_client(client,files):
 records={};refby=defaultdict(set);outside=set();links=[];targets={};errors=[];totals=Counter();seen_ref=set();all_routes=route_list();known=set(all_routes);oldpaths=set(original());genres=defaultdict(int)
 def asset(route,v,kind):
  u=refparts(route,v)
  if not u or u.scheme not in ('http','https'):return
  if u.hostname not in ('nasyrtech.com','www.nasyrtech.com'):outside.add(u.hostname or '');return
  path=unquote(u.path).lstrip('/');
  if not path:return
  refby[path].add((route,kind))
 def srcset(route,s,kind):
  if s and not s.startswith('data:'):
   for item in s.split(','):
    if item.strip():asset(route,item.strip().split()[0],kind)
 for t in [*all_routes,NF]:
  n=htmlfile(t);raw=(client/n).read_bytes();need(sha(raw)==files[n],'document changed after sealing: '+t);text=raw.decode('utf8');z=extract(text);need(set(z)==old.BASE_FIELDS|old.OTHER_FIELDS,'parsed field contract changed');fs={k:sig(z[k]) for k in FIELDS};rs=z['resources'];hints=[r for r in rs if set(r.get('rel','').lower().split())&REL_HINT];css=[]
  for r in rs:
   rel=r.get('rel','').lower().split()
   if 'stylesheet' in rel:
    v=r.get('href','');u=refparts(t,v);css.append({'href':v,'sha256':files.get(unquote(u.path).lstrip('/')) if u and u.hostname in ('nasyrtech.com','www.nasyrtech.com') else None})
  verify=[];islands=[]
  for m in TAGS.finditer(text):
   a=attr_dict(m[2]);key=a.get('name','').lower()
   if m[1].lower()=='meta' and key in ('google-site-verification','msvalidate.01'):verify.append([key,sha(a.get('content','').encode())]);
   if m[1].lower()=='astro-island':
    for k in ('component-url','renderer-url','before-hydration-url'):
     if a.get(k):asset(t,a[k],k);islands.append([k,a[k]])
  for r in rs+z['head_links']:
   rel=r.get('rel','').lower().split()
   if not set(rel)&{'canonical','alternate','preconnect','dns-prefetch'}:asset(t,r.get('href') or r.get('src'),'head-asset')
   srcset(t,r.get('imagesrcset'),'image-preload:srcset')
  for r in z['media']:
   a=r['attrs'];genres[r['tag']]+=1
   for k in ('src','poster','href','xlink:href','data-src','data-poster','data-video','data-hd','data-4k'):asset(t,a.get(k),r['tag']+':'+k)
   for k in ('srcset','data-srcset'):srcset(t,a.get(k),r['tag']+':'+k)
  meta=defaultdict(list)
  for r in z['meta']:meta[r['key']].append(r.get('content'))
  for k in ('og:image','twitter:image'):
   for v in meta.get(k,[]):asset(t,v,k)
  for r in z['links']:
   v=r['attrs']['href'];u=urlsplit(urljoin(HOST+t,v));
   if u.hostname not in ('nasyrtech.com','www.nasyrtech.com'):continue
   if STATIC_EXT.search(u.path) or 'download' in r['attrs']:asset(t,v,'anchor/download')
   else:links.append((t,u.path,unquote(u.fragment)))
  targets[t]=set(z['targets']);
  for v in re.findall(r'''\bimport\s*\(\s*["']([^"']+\.(?:m?js|css))["']\s*\)''',text):asset(t,htm.unescape(v),'inline-import')
  canonical=z['canonical'];invalid=any(isinstance(r,dict) and '!invalid_json_sha256' in r for r in z['jsonld']);
  if invalid:errors.append([t,'invalid JSON-LD'])
  if canonical!=[HOST+('/404/' if t==NF else t)]:errors.append([t,'self-canonical / 404 canonical'])
  if t!=NF and (len(z['title'])!=1 or not z['title'][0] or len(meta.get('description',[]))!=1 or not meta.get('description',[None])[0] or meta['og:url']!=[HOST+t] or any(not meta.get(k) for k in ('og:title','og:description','og:image','twitter:card')) or 'noindex' in ','.join(meta.get('robots',[])).lower()):errors.append([t,'indexable canonical metadata'])
  if t==NF and 'noindex' not in ','.join(meta.get('robots',[])).lower():errors.append([t,'404 not noindex'])
  if sorted(v[0] for v in verify)!=(['google-site-verification','msvalidate.01'] if t=='/' else []):errors.append([t,'home verification-meta placement'])
  counts={'jsonld':len(z['jsonld']),'links':len(z['links']),'media':len(z['media']),'animatedWords':len(z['animated_words'])};totals.update(counts)
  records[t]={'file':n,'fileSha256':files[n],'semanticSHA256':sig({k:z[k] for k in FIELDS}),'fieldSha256':fs,'extraGates':{'normalized_verbatim_body_text':sig(norm(z['verbatim_body_text'])),'font_image_preload':sig([r for r in rs if r.get('as') in ('image','font')]),'verification_meta':sig(verify)},'nonGating':{k:sig(z[k]) for k in sorted(old.OTHER_FIELDS)},'linkedStyles':css,'frameworkResources':[r for r in rs if r.get('tag')=='script' or r.get('rel') in ('stylesheet','modulepreload')],'islandEntrypoints':islands,'loadingHints':hints,'counts':counts,'canonical':canonical,'title':z['title'],'robots':meta.get('robots',[]),'verificationNames':[v[0] for v in verify]}
 for n in files:
  if n.endswith('.css'):
   text=(client/n).read_text(encoding='utf8');
   for u in re.findall(r'''url\(\s*([^)]*?)\s*\)''',text,re.I):asset('/'+n,u.strip(' \t\n\r\"\''),'css:url')
  if GEN.fullmatch(n) and n.endswith('.js'):
   text=(client/n).read_text(encoding='utf8');
   for u in re.findall(r'''(?:\bfrom\s*|\bimport\s*\(?\s*)["']((?:\./|\.\./|/)[^'"\s]+\.(?:js|mjs|css))["']''',text):asset('/'+n,u,'literal-js-import')
 missing={red(path):sorted([list(x) for x in sources]) for path,sources in refby.items() if path not in files};unknown=sorted({(r,p,f) for r,p,f in links if p not in known and p not in ('/404/',NF) and p not in files and not p.startswith('/assistant-inbox')});broken=sorted({(r,p,f) for r,p,f in links if f and p in targets and f not in targets[p]});
 return {'records':records,'independentSeoErrors':errors,'missingReferencedLocalAssets':missing,'unresolvedInternalPages':unknown,'unresolvedLocalFragments':broken,'uniqueReferencedLocalAssets':len(refby),'assetCoverage':{red(k):sorted({kind for _,kind in v}) for k,v in refby.items()},'externalResourceHostsNotFetched':sorted(outside),'counts':dict(totals),'mediaTagCounts':dict(genres)}
def protected(files):return {n:h for n,h in files.items() if not old.generated(n) and not n.endswith('.html') and not n.startswith(PFX)}
def negative(client,files):
 raw=(client/htmlfile(ADD)).read_bytes().decode('utf8');doc=extract(raw);out={}
 for name,pat,repl,field in [('title',r'(<title>)',r'\1QA-only ','title'),('article_text',r'(<article\b[^>]*>)',r'\1<p>QA-only altered paragraph.</p>','visible_copy'),('destination',r'(<a\b[^<>]*?\bhref=")[^"]+',r'\1/qa-only/','links')]:
  changed,n=re.subn(pat,repl,raw,1,flags=re.I);caught=old.compare_doc(doc,extract(changed));need(n==1 and field in caught,'semantic control did not fail: '+name);out[name]=caught
 a=protected(files);b=dict(a);b[WORKBOOK]=sha((client/WORKBOOK).read_bytes()+b'\0');delta=old.differences(a,b);need(delta['changed']==[WORKBOOK],'workbook control did not fail');out['workbook']=delta['changed'];return out

def discovery(client,files):
 result={};routes=route_list()
 for n,prefix in zip(MAPS,('/','/services/','/service-areas/')):
  actual=old.url_locs(client/n);orig=old.url_locs(ORIGPKG/'client'/n);expected={HOST+t for t in routes if t.startswith(prefix)};need(actual==orig and len(actual)==len(set(actual)) and set(actual)==expected,'sitemap/order mismatch: '+n);result[n]={'entries':len(actual),'orderedURLSha256':sig(actual),'originalSha256':original()[n],'candidateSha256':files[n],'byteExact':files[n]==original()[n]}
 rob=(client/'robots.txt').read_text(encoding='utf8').splitlines();need({l[9:] for l in rob if l.startswith('Sitemap: ')}=={HOST+'/'+n for n in MAPS},'robots discovery mismatch');return {'sitemaps':result,'robots':{'directives':rob,'originalSha256':original()['robots.txt'],'candidateSha256':files['robots.txt'],'byteExact':files['robots.txt']==original()['robots.txt']}}

def compare_docs(a,b):
 out={};implementation={};hints={};styles={};extra=[];changed=defaultdict(list);docs=a['records'];need(set(docs)==set(b['records'])==set(route_list())|{NF},'incomplete semantic coverage')
 for route,x in docs.items():
  y=b['records'][route];fields=[k for k in FIELDS if x['fieldSha256'][k]!=y['fieldSha256'][k]];gates=[k for k in x['extraGates'] if x['extraGates'][k]!=y['extraGates'][k]]
  for k in fields+gates:changed[k].append(route)
  if fields or gates:out[route]={k:{'original':(x['fieldSha256']|x['extraGates'])[k],'candidate':(y['fieldSha256']|y['extraGates'])[k]} for k in fields+gates}
  imp=[k for k in x['nonGating'] if x['nonGating'][k]!=y['nonGating'][k]]
  if imp:implementation[route]=imp
  if x['loadingHints']!=y['loadingHints']:hints[route]={'original':x['loadingHints'],'candidate':y['loadingHints']}
  if x['frameworkResources']!=y['frameworkResources'] or x['islandEntrypoints']!=y['islandEntrypoints'] or x['linkedStyles']!=y['linkedStyles']:styles[route]={'original':{'links':x['frameworkResources'],'island':x['islandEntrypoints'],'stylesheetPayloads':x['linkedStyles']},'candidate':{'links':y['frameworkResources'],'island':y['islandEntrypoints'],'stylesheetPayloads':y['linkedStyles']}}
 return {'exactFields':FIELDS,'extraGates':['self canonical','valid JSON-LD','normalized_verbatim_body_text','font_image_preload','verification_meta'],'perFieldDifferences':dict(changed),'differences':out,'originalIndependentSeoErrors':a['independentSeoErrors'],'candidateIndependentSeoErrors':b['independentSeoErrors'],'comparedDocuments':len(docs),'semanticMatches':sum(x['semanticSHA256']==b['records'][t]['semanticSHA256'] for t,x in docs.items()),'wholeHTMLBytesEqual':sum(x['fileSha256']==b['records'][t]['fileSha256'] for t,x in docs.items())},implementation,styles,hints
