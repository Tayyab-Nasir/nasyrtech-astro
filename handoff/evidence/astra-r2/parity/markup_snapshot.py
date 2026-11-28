"""Public semantic snapshots from the pinned compiler output ONLY; no socket use."""
import collections, concurrent.futures as cf, csv, gzip, json, os, re, xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlsplit, urljoin, unquote
from freeze import HERE,DIST,LEDGER,SITEMAPS,dump,digest,SECRET_CONTENT
from parity import extract,sha,sig
G=HERE/'golden'; UNKNOWN='/__nasyrtech-migration-nonexistent-page__/'
def load(p):return json.loads(p.read_text(encoding='utf8'))
def page_data(path):return extract(path.read_text(encoding='utf8'))
def page_file(rel):return 'pages/'+rel.removesuffix('.html')+'.json.gz'
def read_page(route,idx):return json.loads(gzip.decompress((G/idx[route]['snapshot']).read_bytes()))
def write_page(task):
    route,rel,expected=task; f=DIST/rel
    raw=f.read_bytes()
    if SECRET_CONTENT.search(raw):raise ValueError('Private marker in public HTML; no snapshot saved: '+rel)
    if sha(raw)!=expected:raise ValueError('Changed since receipt: '+rel)
    data=extract(raw.decode('utf8')); dest=G/page_file(rel);dest.parent.mkdir(exist_ok=True,parents=True)
    zipped=gzip.compress(json.dumps(data,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode(),compresslevel=5,mtime=0)
    with dest.open('xb') as s:s.write(zipped)
    return route,{'snapshot':page_file(rel),'snapshot_sha256':sha(zipped),'field_sha256':{k:sig(v) for k,v in data.items()},'counts':{k:len(v) for k,v in data.items() if isinstance(v,list)},'canonical_copy_characters':len(data['copy'])}

def stylesheet_rules(text):
    # CSS receipts cover entire files; this additional readable index is for crop reviews.
    text=re.sub(r'/\*[\s\S]*?\*/','',text); entries=[];stack=[];buf='';quote='';escape=False
    for ch in text:
        if escape:buf+=ch;escape=False;continue
        if ch=='\\':buf+=ch;escape=True;continue
        if quote:
            buf+=ch
            if ch==quote:quote=''
        elif ch in ('"',"'"):quote=ch;buf+=ch
        elif ch=='{':stack.append(buf.strip());buf=''
        elif ch=='}':
            decl=re.findall(r'(?:^|;)\s*((?:object-(?:fit|position)|aspect-ratio|background-(?:position|size)|clip-path|--[\w-]*(?:focal|crop|aspect|position))\s*:[^;]+)',buf,re.I)
            if stack and decl:entries.append({'context':stack[:],'declarations':decl})
            if stack:stack.pop()
            buf=''
        else:buf+=ch
    return entries

def xml_data(path):
    raw=path.read_bytes()
    # Bounded UTF-8 static source sitemap only; reject DTD/entities before stdlib Expat.
    if len(raw)>5_000_000 or b'\x00' in raw or re.search(rb'<!\s*(?:DOCTYPE|ENTITY)',raw,re.I):raise ValueError('Non-public or unsafe sitemap')
    root=ET.fromstring(raw);return [{'loc':e.findtext('{*}loc'),'lastmod':e.findtext('{*}lastmod')} for e in root.findall('{*}url')]

def capture():
    fr=load(G/'freeze.json');files=load(G/'build-files.json');routes={r:v['file'] for r,v in fr['routes'].items()};routes[UNKNOWN]='404.html'
    if (G/'pages-index.json').exists() or (G/'pages').exists():raise ValueError('Refusing to replace frozen page snapshots')
    tasks=[(r,rel,files[rel]['sha256']) for r,rel in sorted(routes.items())]
    # Sequential, below-normal priority. Do not contend with the parallel lab's browser timing.
    idx=dict(map(write_page,tasks))
    dump(G/'pages-index.json',idx)
    css={rel:{'sha256':v['sha256'],'crop_rules':stylesheet_rules((DIST/rel).read_text(encoding='utf8')),'urls':re.findall(r'url\(([^)]+)\)',(DIST/rel).read_text(encoding='utf8'))} for rel,v in files.items() if rel.endswith('.css')}
    # Exclude embedded data payloads from the readable URL index (file hash still covers them).
    for v in css.values():v['urls']=[u if not u.lstrip('\"\'').startswith('data:') else 'data:sha256:'+sha(u.encode()) for u in v['urls']]
    dump(G/'styles.json',css)
    sitemaps={name:xml_data(DIST/name) for name in SITEMAPS};robots=(DIST/'robots.txt').read_text(encoding='utf8').splitlines()
    dump(G/'discovery.json',{'sitemaps':sitemaps,'robots':robots})
    print(json.dumps({'source_pages':len(idx),'field_totals':dict(sum((collections.Counter(r['counts']) for r in idx.values()),collections.Counter())),'css_files':len(css),'crop_rules':sum(len(v['crop_rules']) for v in css.values()),'sitemap_entries':{k:len(v) for k,v in sitemaps.items()}},sort_keys=True))
if __name__=='__main__':capture()
