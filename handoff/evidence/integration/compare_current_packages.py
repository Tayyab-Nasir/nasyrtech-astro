"""Compare pinned public artifacts; no network, credentials, application build or writes.
Run with -B and a parent HTTP readback receipt. JSON on stdout; nonzero on a gating difference.
Does not certify hydration, screenshots, JS transfer, CSS application or launch readiness.
"""
from collections import Counter, defaultdict
from functools import lru_cache
from pathlib import Path
import datetime as dt
import hashlib
import json
import re
import subprocess
import sys
from xml.etree import ElementTree as ET

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
EVIDENCE = HERE.parent
SITE = EVIDENCE.parent / 'site'
LAB = EVIDENCE / 'astra-r2' / 'parity'
sys.path.insert(0, str(LAB))
from parity import extract, norm, sig

HOST = 'https://www.nasyrtech.com'
NF = '/__astro-build-probe-not-found__/'
BASE_FIELDS = set('title meta canonical head_links jsonld headings links labels hidden_copy screen_reader_copy media crops controls targets noscript landmarks lang copy body_text visible_copy animated_words visible_headings credit_labels'.split())
OTHER_FIELDS = {'verbatim_body_text', 'inline_css', 'resources'}
SITEMAPS = ('sitemap.xml', 'services-sitemap.xml', 'service-areas-sitemap.xml')
ADDITION = '/resources/sports-club-website-redesign/'

def load(path):
    return json.loads(Path(path).read_bytes())

def require(ok, message):
    if not ok:
        raise ValueError(message)

def sha(b):
    return hashlib.sha256(b).hexdigest()

@lru_cache(maxsize=12000)
def file_sha(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()

def generated(p):
    return p.startswith(('assets/', '_astro/')) and p.endswith(('.js', '.css'))

def fixed(rows):
    return {p:h for p,h in rows.items() if not p.endswith('.html') and not generated(p)}

def differences(a, b):
    return {'missing':sorted(a.keys()-b.keys()), 'unexpected':sorted(b.keys()-a.keys()),
            'changed':sorted(p for p in a.keys()&b.keys() if a[p] != b[p])}

def inventory(root):
    out = {}
    for p in root.rglob('*'):
        require(not p.is_symlink() and not (hasattr(p,'is_junction') and p.is_junction()), 'linked file in package')
        if p.is_file():
            out[p.relative_to(root).as_posix()] = file_sha(p)
    return out

def css_files(record, files):
    rows=[]
    for r in record['resources']:
        if r.get('tag')=='link' and 'stylesheet' in r.get('rel','').lower().split():
            uri=r.get('href','')
            require(uri.startswith('/') and not uri.startswith('//') and uri[1:] in files, 'unexpected stylesheet path')
            rows.append(files[uri[1:]])
    return rows

def compare_doc(a,b):
    require(set(a)==set(b)==BASE_FIELDS|OTHER_FIELDS, 'extractor contract changed')
    return sorted(k for k in BASE_FIELDS if sig(a[k]) != sig(b[k]))

def url_locs(path):
    raw=path.read_bytes()
    require(len(raw)<5_000_000 and b'\0' not in raw and not re.search(rb'<!\s*(?:doctype|entity)',raw,re.I), 'unexpected sitemap encoding/markup')
    # Only sealed local UTF-8 XML reaches this parser: reject DTD/entity declarations,
    # NUL/UTF-16 and oversized input above. Never dereference <loc> or follow XInclude.
    doc=ET.fromstring(raw.decode('utf-8'))
    require(doc.tag=='{http://www.sitemaps.org/schemas/sitemap/0.9}urlset','unexpected sitemap root')
    return [v.findtext('{*}loc') for v in doc.findall('{*}url')]

def main(receipt_path):
    original=load(EVIDENCE/'current-reference/package.json')
    require(original['source_commit']=='92e33375410cece68bb5a7cb776e7bf1292bd0d8' and original['package_sha256']=='71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5','current-original identity changed')
    seal=subprocess.run([sys.executable,'-B',str(EVIDENCE/'current-reference/seal_package.py'),'verify'],capture_output=True,timeout=60)
    require(seal.returncode==0 and original['package_sha256'].encode() in seal.stdout, 'original package seal failed')
    outer=load(receipt_path); http=load(outer['report']); pa=Path(original['visitor_assets']); ms=Path(outer['mountedPackage']).resolve(); pb=ms.parent/'client'
    require(ms==(SITE/'.astro-local'/outer['reviewId']/'package/server').resolve() and outer['origin']=='http://127.0.0.1:4871','unexpected candidate mount')
    cfg=load(ms/'local-preview.json')
    require(not cfg['sourceDirtyAtBuild'] and http['cleanBuild'] and all(cfg[k]==outer[k]==http[k] for k in ('sourceRevision','buildId','workerSha256')),'candidate identity mismatch')
    require(file_sha(ms/'index.js')==cfg['workerSha256'],'mounted worker mismatch')
    af,bf=inventory(pa),inventory(pb)
    tree=sha(''.join(p+'\0'+bf[p]+'\n' for p in sorted(bf)).encode('utf-8'))
    require({'count':len(bf),'sha256':tree}==cfg['clientTree'],'mounted client fingerprint mismatch')
    ma=load(pa/'route-manifest.json'); mb=load(pb/'route-manifest.json'); paths=[x['path'] for x in ma]
    footprint=(SITE/'tests/astro/publication-2026-11-28.txt').read_text('utf-8').splitlines()
    require(len(paths)==len(set(paths))==178 and ADDITION in paths and paths==footprint and ma==mb, 'current route fixture or full manifest mismatch')
    require(all(p=='/' or re.fullmatch(r'/(?:[a-z0-9-]+/)+',p) for p in paths),'unexpected route syntax')
    require(set(http['pages'])==set(paths)|{NF}, 'HTTP receipt does not cover all pages')
    want_html={p.strip('/')+'/index.html' if p!='/' else 'index.html' for p in paths}|{'404.html'}
    require({p for p in af if p.endswith('.html')}=={p for p in bf if p.endswith('.html')}==want_html,'extra or missing HTML file')
    sitemaps={}
    for name in SITEMAPS:
        a,b=url_locs(pa/name),url_locs(pb/name)
        require(a==b and len(a)==len(set(a)) and set(a).issubset({HOST+p for p in paths}), 'sitemap URL mismatch')
        if name=='sitemap.xml': require(set(a)=={HOST+p for p in paths},'sitemap omits a canonical')
        sitemaps[name]={'urls':len(a),'byteIdentical':af[name]==bf[name]}
    contract=defaultdict(list);other=defaultdict(list); per_route={}; total=Counter(); status=Counter(); hint_changes=defaultdict(list)
    for route in [*paths, NF]:
        file='404.html' if route==NF else (route.strip('/')+'/index.html' if route!='/' else 'index.html')
        h=http['pages'][route];require(h['sha256']==bf[file] and h['status']==(404 if route==NF else 200),'recorded HTTP body/status differs from candidate: '+route);status[h['status']]+=1
        a=extract((pa/file).read_bytes().decode('utf-8'));b=extract((pb/file).read_bytes().decode('utf-8'))
        dif=compare_doc(a,b)
        for field in dif:contract[field].append(route)
        if route!=NF and (a['canonical'] != [HOST+route] or b['canonical'] != [HOST+route]):contract['self_canonical'].append(route)
        if any('!invalid_json_sha256' in row for row in b['jsonld'] if isinstance(row,dict)):contract['invalid_jsonld'].append(route)
        if norm(a['verbatim_body_text'])!=norm(b['verbatim_body_text']):contract['normalized_verbatim_body_text'].append(route)
        hints=lambda row:[r for r in row['resources'] if r.get('as') in ('image','font')]
        if hints(a)!=hints(b):contract['font_image_preload'].append(route)
        if css_files(a,af)!=css_files(b,bf):other['linked_stylesheet_payload_or_order'].append(route)
        for field in OTHER_FIELDS:
            if a[field]!=b[field]:other[field].append(route)
        conn=lambda row:[(r['rel'],r.get('href')) for r in row['resources'] if r.get('rel') in ('preconnect','dns-prefetch')]
        if conn(a)!=conn(b):hint_changes[json.dumps([conn(a),conn(b)],separators=(',',':'))].append(route)
        total.update(jsonld=len(b['jsonld']),links=len(b['links']),animated_word_groups=len(b['animated_words']),whole_html_byte_equal=int(af[file]==bf[file]))
        per_route[route]={'contractMatch':not dif,'semanticSHAOriginal':sig({k:a[k] for k in BASE_FIELDS}),'semanticSHACandidate':sig({k:b[k] for k in BASE_FIELDS}), 'servedStatus':h['status']}
    fa,fb=fixed(af),fixed(bf);asset_diff=differences(fa,fb)
    # Real document and binary controls, in memory only. Never rewrite the package.
    article_html=(pb/ADDITION.strip('/')/'index.html').read_bytes().decode('utf-8'); doc=extract(article_html);mutants={}
    for name,pat,repl,field in [('title',r'(<title>)',r'\1QA-only ', 'title'),('article_text',r'(<article\b[^>]*>)',r'\1<p>QA-only altered paragraph.</p>','visible_copy'),('destination',r'(<a\b[^<>]*?\bhref=")[^"]+',r'\1/qa-only/', 'links')]:
        changed,n=re.subn(pat,repl,article_html,1,flags=re.I);caught=compare_doc(doc,extract(changed));require(n==1 and field in caught,'negative control not detected: '+name);mutants[name]=caught
    fname='downloads/sports-club-website-one-program-test.xlsx';altered=dict(fb);altered[fname]=sha((pb/fname).read_bytes()+b'\0');require(differences(fb,altered)['changed']==[fname],'workbook control not detected');mutants['workbook']=[fname]
    ga={p:h for p,h in af.items() if generated(p)}; gb={p:h for p,h in bf.items() if generated(p)}
    return {'interim':True,'checkedUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'scope':'Static publication, selected source-markup contracts and non-bundled visitor file URLs/bytes. Not sign-off on generated scripts, visual/CSS application, UI, real providers, or benchmarks.', 'protectedPass':not contract and not any(asset_diff.values()), 'original':{'revision':original['source_commit'],'sealedPackage':original['package_sha256']},'candidate':{'revision':cfg['sourceRevision'],'build':cfg['buildId'],'clientTree':tree,'reviewId':outer['reviewId']},'routeCount':len(paths),'documentCount':len(per_route),'httpStatuses':dict(status),'fieldsCompared':sorted(BASE_FIELDS),'extraGates':['self_canonical','valid_jsonld','normalized_verbatim_body_text','font_image_preload'], 'publicFieldDifferences':dict(contract),'markupCountsIncluding404':dict(total),'allRouteRecords':per_route,'sitemaps':sitemaps,'robotsIdentical':af['robots.txt']==bf['robots.txt'],'protectedFileCounts':[len(fa),len(fb)],'protectedFileDifferences':asset_diff,'allVisitorFiles':[len(af),len(bf)],'generatedFiles':{'counts':[len(ga),len(gb)],**differences(ga,gb)},'implementationDifferences':dict(other),'connectionHintDifferences':[{'beforeAfter':json.loads(k),'affectedDocuments':len(v),'examples':v[:4]} for k,v in sorted(hint_changes.items())],'negativeControlsDetected':mutants}

if __name__=='__main__':
    result=main(Path(sys.argv[1]).resolve()); print(json.dumps(result,indent=2,ensure_ascii=False));sys.exit(0 if result['protectedPass'] else 1)
