"""Compare both running Workers against the published route and download contracts."""
import argparse
import hashlib
import http.client
import json
import re
import os
import sys
from xml.etree import ElementTree
from collections import Counter
from pathlib import Path
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'handoff/evidence/astra-r2/parity'))
from parity import extract, norm
from representations import ld_semantics
from native_document import animation_model, printed_runs

PORTS = tuple(int(os.environ.get(key,port)) for key,port in [('REFERENCE_PORT',4873),('ASTRO_PORT',4871)])
HOST = 'https://www.nasyrtech.com'
PIN_HEADERS = ('content-type','content-disposition','x-robots-tag','referrer-policy','x-frame-options')


def read(port, target, method='GET'):
    connection = http.client.HTTPConnection('127.0.0.1', port, timeout=15)
    try:
        connection.request(method, target, headers={'Accept-Encoding':'identity'})
        res = connection.getresponse()
        headers = dict((k.lower(),v) for k,v in res.getheaders())
        headers['location'] = headers.get('location','').replace(f'http://127.0.0.1:{port}', '{ORIGIN}')
        return res.status, headers, res.read()
    finally:
        connection.close()


def search_expectations(path, kind, original_html, expected, actual):
    """Derive the two intended markup changes from the original visible UI."""
    if kind not in ('offering', 'specialty'):
        return []
    fragment = re.search(r'<nav\b[^>]*aria-label="Breadcrumb"[^>]*>.*?</nav>', original_html, re.S).group()
    trail = [element for element in ElementTree.fromstring(fragment)
             if element.tag == 'a' or element.get('aria-current') == 'page']
    breadcrumb = next(node for node in expected['jsonld'] if node.get('@type') == 'BreadcrumbList')
    breadcrumb['itemListElement'] = [
        {'@type':'ListItem', 'position':i, 'name':''.join(element.itertext()).strip(), 'item':HOST + element.get('href', path)}
        for i, element in enumerate(trail, 1)]
    expected['jsonld'] = ld_semantics(expected['jsonld'])
    changes = ['service breadcrumb']
    for i, media in enumerate(expected['media']):
        if media['tag'] != 'img' or not any(c.get('class') == 'specialty-cover' for c in media.get('context', [])):
            continue
        attrs = media['attrs']
        original = attrs['srcset']
        name = Path(attrs['src']).stem.removesuffix('-1440')
        srcset = actual['media'][i]['attrs']['srcset']
        assert srcset.startswith(original + ', '), (path, 'original image candidates')
        extra = srcset.removeprefix(original + ', ')
        assert re.fullmatch(r'/assets/' + re.escape(name) + r'-[\w-]+\.webp 960w', extra), (path, extra)
        assert (ROOT/'dist/client'/extra.split()[0][1:]).is_file()
        sizes = '(max-width: 520px) calc((100vw - 44px) * 80 / 63), (max-width: 760px) calc((100vw - 48px) * 80 / 63), (max-width: 800px) calc(100vw - 48px), (min-width: 1700px) 1564px, 92vw'
        attrs.update(srcset=srcset, sizes=sizes)
        preload = next(r for r in expected['resources'] if r.get('imagesrcset') == original)
        preload.update(imagesrcset=srcset, imagesizes=sizes)
        changes.append('responsive specialty image and preload')
    return changes


def compare(reference, output, search_tuning=False):
    routes = (ROOT/'tests/astro/publication-2026-11-28.txt').read_text().splitlines()
    report = {'canonicalCount':len(routes), 'routes':{}, 'errors':[]}
    passed, issues = Counter(), report['errors']
    changes = Counter()
    kinds = {r['path']:r['kind'] for r in json.loads((reference/'route-manifest.json').read_bytes())}
    refs, targets = set(), {}
    for path in routes + ['/__astro-build-probe-not-found__/']:
        status = 200 if path in routes else 404
        docs = [read(port, path) for port in PORTS]
        if any(row[0] != status for row in docs): issues.append([path,'HTTP status'])
        old,new = [animation_model(doc[2].decode('utf-8')) for doc in docs]
        a,b = extract(old),extract(new)
        intentional = search_expectations(path, kinds.get(path), old, a, b) if search_tuning else []
        changes.update(intentional)
        # Astro and JSX indent at different element boundaries. Preserve complete
        # headings, links, form labels and the actual words inside each text run.
        same_runs = printed_runs(old)==printed_runs(new)
        whitespace = []
        for doc in (a,b):
            doc['verbatim_body_text'] = norm(doc['verbatim_body_text'])
            # Framework script filenames and island display:contents CSS change.
            # Font/image preload hints, literal markup, all structured data and copy remain gated.
            doc['resources'] = [r for r in doc['resources'] if r.get('as') in ('image','font')]
            doc.pop('inline_css')
        diff = [k for k in a if a[k] != b[k]]
        for k in ('copy','body_text','visible_copy','verbatim_body_text'):
            if k in diff and same_runs and re.sub(r'\s+','',a[k])==re.sub(r'\s+','',b[k]):
                diff.remove(k);whitespace.append(k)
        if diff: issues.append([path,diff])
        passed.update(k for k in a if k not in diff)
        report['routes'][path] = {'status':docs[1][0], 'fields':len(a), 'differences':diff, 'links':len(b['links']), 'formattingWhitespace':whitespace, 'identicalPrintedRuns':same_runs}
        targets[path] = set(b['targets'])
        for link in b['links']:
            u = urlsplit(urljoin(HOST + path, link['attrs']['href']))
            if u.netloc == 'www.nasyrtech.com': refs.add((u.path,u.fragment))
    report['matchingDocumentFields'] = dict(passed)
    if search_tuning:
        assert changes == {'service breadcrumb':85, 'responsive specialty image and preload':10}, changes
        report['verifiedMarkupChanges'] = dict(changes)
    report['anchorTargets'] = sum(bool(f) for p,f in refs)
    report['inheritedNonStaticFragments'] = sorted(f'{p}#{f}' for p,f in refs if f and p in targets and f not in targets[p])
    # Compare all original public files except generated document and JS/CSS entrypoints.
    generated = re.compile(r'^(?:assets|_astro)/[\w@.~-]+[-.][\w-]{6,}\.(?:js|css)$')
    files = [(f.relative_to(reference).as_posix(), f) for f in reference.rglob('*') if f.is_file()]
    protected = [(name,f) for name,f in files if not name.endswith('.html') and not generated.fullmatch(name)]
    download_checks = []
    for name,old in protected:
        new = ROOT/'dist/client'/name
        if not new.is_file() or hashlib.sha256(old.read_bytes()).digest() != hashlib.sha256(new.read_bytes()).digest():
            issues.append([name,'asset bytes'])
        # Verify the HTTP representation of every download, sitemap, verification file and robots.
        if '/' not in name and name.endswith(('.xml','.txt','.json')) or name.startswith('downloads/'):
            a,b = [read(port,'/'+name) for port in PORTS]
            if not (a[0] == b[0] == 200 and a[2] == b[2] and all(a[1].get(k) == b[1].get(k) for k in PIN_HEADERS)):
                issues.append([name,'HTTP asset or headers'])
            download_checks.append(name)
    report['protectedFiles'] = len(protected)
    report['httpResources'] = download_checks
    aliases = json.loads((ROOT/'tests/astro/worker-aliases.json').read_bytes())
    aliases.extend(dict(method='HEAD', target=p.rstrip('/'), status=307, location=p) for p in routes if p!='/')
    aliases.extend(dict(method='GET', target=p+'index.html', status=307, location=p) for p in routes)
    assert len(aliases) == len({a['target'] for a in aliases}) == 398
    for alias in aliases:
        for port in PORTS:
            status,headers,_ = read(port, alias['target'], alias['method'])
            if (status,headers['location']) != (alias['status'],alias['location']):
                issues.append([alias['target'],port,'redirect',status,headers['location']])
    report['redirectChecksPerBuild'] = len(aliases)
    missing = ['/__astro-build-probe-not-found__/', '/__nasyrtech-migration-nonexistent-page__/',
               '/assets/__missing__.js','/images/__missing__.webp','/downloads/__missing__.xlsx',
               '/first-workflow/not-a-real-channel/','/game-brief/unmapped-control/','/.assetsignore','/_headers']
    for path in missing:
        if any(read(p,path)[0] != 404 for p in PORTS): issues.append([path,'missing route status'])
    report['notFoundChecksPerBuild'] = len(missing)
    for path in ['/assistant-inbox', '/assistant-inbox/', '/assistant-inbox/index.html','/api/assistant/admin/leads']:
        a,b = [read(p,path,'HEAD' if 'inbox' in path else 'GET') for p in PORTS]
        if a[0]!=b[0] or any(a[1].get(k)!=b[1].get(k) for k in PIN_HEADERS): issues.append([path,'inbox access or headers'])
    report['internalLinks'] = sum(row['links'] for p,row in report['routes'].items() if p in routes)
    output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print({k:v for k,v in report.items() if k not in ('routes','errors','httpResources','matchingDocumentFields')}, flush=True)
    if issues: raise AssertionError(issues[:12])


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('reference', type=Path, help='Verified original dist/client directory')
    p.add_argument('--output', type=Path, default=ROOT / '.astro-evidence/routes.json')
    p.add_argument('--search-tuning', action='store_true', help='Check the reviewed service breadcrumbs and responsive specialty covers')
    options = p.parse_args()
    compare(options.reference, options.output, options.search_tuning)
