"""Read built text and existing CDP logs only. No browser, network, or server imports."""
import gzip
import html
from html.parser import HTMLParser
import json
import posixpath
import re
from collections import Counter,defaultdict
from urllib.parse import unquote,urljoin,urlsplit
from common import ROUTES, inside, local, readj, sha


def pathname(url):
    return posixpath.normpath(unquote(urlsplit(url).path)).lstrip('/')


def page_url(rel):
    return '/'+rel[:-10] if rel.endswith('index.html') and (rel=='index.html' or rel.endswith('/index.html')) else '/'+rel


URL_ATTRS={'src','href','poster','data','action','formaction','xlink:href','data-src','data-href','data-poster','component-url','renderer-url','before-hydration-url'}
class Refs(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.refs=[];self.base=None
    def handle_starttag(self,tag,attrs):
        for k,v in attrs:
            if not v:continue
            if tag=='base' and k=='href' and self.base is None:self.base=v
            elif k in URL_ATTRS:self.refs.append((tag+'.'+k,v))
            elif k in ('srcset','imagesrcset','data-srcset'):
                for cand in v.split(','):
                    fields=cand.strip().split()
                    if fields:self.refs.append((tag+'.'+k,fields[0]))


def static_hits(text,rel,deleted,origin):
    """Structured URL resolution plus conservative unexecuted literal mentions, labeled separately."""
    if not deleted:return []
    base=origin+page_url(rel); refs=[]
    if rel.lower().endswith(('.html','.htm')):
        parser=Refs();parser.feed(text);parser.close();base=urljoin(base,parser.base or '');refs=parser.refs
    for m in re.finditer(r'''(?:url\(\s*|(?:import\s*(?:\(\s*)?|from\s+|@import\s+|new\s+URL\(\s*))['"]?([^\s'"()<>;,]+)''',text,re.I):refs.append(('CSS/JS literal URL',m[1]))
    got=set();structured=set()
    for kind,val in refs:
        if val.startswith(('#','data:','blob:','javascript:')):continue
        try:
            u=urljoin(base,val);p=pathname(u)
            if p in deleted:
                got.add((p,kind,'same-origin' if urlsplit(u).netloc==urlsplit(origin).netloc else 'other-origin'));structured.add(p)
        except ValueError:continue
    # Flags stale inline preloads, JSON/import maps, escaped literals, source comments, and dynamic import tables.
    # A basename-only hit is deliberately NOT represented as a browser request.
    decoded=unquote(html.unescape(text).replace('\\/','/'))
    for p in deleted-structured:
        if p.rsplit('/',1)[-1] in decoded:got.add((p,'literal filename mention (may be inert)','not resolved'))
    return [{'source':rel,'deleted_file':p,'evidence':k,'origin_relation':o} for p,k,o in sorted(got)]


def scan_dist(root,reported_root,expected,deleted,digest_for,origin):
    root=local(root);errors=[]; hits=[];nhtml=ncode=0
    if root!=local(reported_root):return {'state':'incomplete','errors':['--dist differs from the strict report dist; refusing to mix builds'],'hits':[]}
    seen=set()
    if not root.is_dir():return {'state':'incomplete','errors':['Build root missing'],'hits':[]}
    for p in root.rglob('*'):
        if p.is_symlink() or p.resolve()!=p.absolute():raise ValueError('Refusing linked build entries')
        if p.is_file():seen.add(p.relative_to(root).as_posix())
    if seen!=expected:
        errors.append(f'File inventory differs from raw strict report: {len(expected-seen)} missing, {len(seen-expected)} extra')
    for rel in sorted(expected & seen):
        ext=rel.rsplit('.',1)[-1].lower()
        if ext not in {'html','htm','js','mjs','cjs','css'}:continue
        p=inside(root,rel);digest=digest_for(rel)
        if not digest or sha(p)!=digest:
            errors.append('Missing digest or scan input does not match strict evidence: '+rel);continue
        if ext in {'html','htm'}:nhtml+=1
        else:ncode+=1
        hits.extend(static_hits(p.read_text(encoding='utf-8-sig'),rel,deleted,origin))
    return {'state':'stale references found' if hits else ('incomplete' if errors else 'no references found in scanned files'),'errors':errors,'hits':hits,'html_files':nhtml,'js_css_files':ncode,'expected_build_files':len(expected),'observed_build_files':len(seen),'root':str(root)}


def scan_browser(lab,origin,wire,dist):
    """Validate the existing 6×5 cold-navigation capture and return request paths, not headers/bodies."""
    root=local(lab);receipt=readj(inside(root,'origin.json'));errors=[];runs=[];requests=[];coverage=defaultdict(list)
    if receipt.get('origin')!=origin or local(receipt.get('buildRoot',''))!=local(dist):
        return {'errors':['Browser origin/buildRoot differs from raw strict report; refusing to mix builds'],'runs':[],'coverage':{},'request_count':0},[]
    for slug,route in ROUTES.items():
        r=receipt.get('routes',{}).get(slug,{})
        if r.get('path')!=route or r.get('matchesFile') is not True or not r.get('sha256') or r['sha256']!=wire.get(route,{}).get('sha256'):
            errors.append('Browser origin receipt differs from strict served HTML: '+route)
        for i in range(1,6):
            name=f'performance/{slug}/run-{i:02d}/devtoolslog.json.gz';p=inside(root,name)
            if not p.is_file():errors.append('Missing '+name);continue
            with gzip.open(p,'rt',encoding='utf-8') as f:events=json.load(f)
            if not isinstance(events,list):raise ValueError('Unexpected DevTools recording: '+name)
            req=[e['params'] for e in events if e.get('method')=='Network.requestWillBeSent']; docs=[e.get('request',{}).get('url') for e in req if e.get('type')=='Document'];
            if not docs or docs[0]!=origin+route:
                errors.append('Unexpected initial document/origin: '+name);continue
            coverage[slug].append(i);runs.append({'file':name,'sha256':sha(p),'requests':len(req),'route':route})
            for e in req:
                u=e.get('request',{}).get('url',''); bits=urlsplit(u)
                if bits.scheme not in ('https','http'):continue
                requests.append((pathname(u),name,('same-origin' if (bits.scheme+'://'+bits.netloc)==origin else 'other-origin'),e.get('type','unknown'),bool(bits.query)))
    return {'lab_root':str(root),'origin_receipt_sha256':sha(root/'origin.json'),'errors':errors,'runs':runs,'coverage':dict(coverage),'request_count':sum(r['requests'] for r in runs),'scope':'Existing CDP requestWillBeSent events, including failed/blocked attempts. Six routes × five cold navigations; no new browser and no interaction coverage.'},requests


def browser_hits(requests,deleted):
    counts=Counter((p,name,relation,kind,q) for p,name,relation,kind,q in requests if p in deleted)
    return [{'deleted_file':p,'recording':name,'origin_relation':relation,'request_type':kind,'query_present':q,'count':n} for (p,name,relation,kind,q),n in sorted(counts.items())]
