"""Read-only QA against the frozen local R2 semantic digests; never a build input."""
import gzip
import hashlib
import json
import re
import sys
from collections import defaultdict
from datetime import datetime, timezone
from importlib import import_module
from pathlib import Path
from xml.etree import ElementTree


ROOT = Path(__file__).resolve().parents[2]
QA = ROOT.parent / 'evidence/astra-r2/parity'
GOLDEN = QA / 'golden'
CLIENT = ROOT / 'dist/client'
UNKNOWN = '/__nasyrtech-migration-nonexistent-page__/'
# Resource bundles, raw whitespace, and Astro island display:contents styles
# are still reported below; they aren't public copy, links or schema.
IMPLEMENTATION_FIELDS = {'resources', 'inline_css', 'verbatim_body_text'}


def load(path):
    return json.loads(path.read_bytes())


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(QA))
    extractor = import_module('parity')
    seal = load(GOLDEN / 'seal.json')
    for name, hexdigest in seal['files'].items():
        assert sha(GOLDEN / name) == hexdigest, ('changed frozen receipt', name)
    index, asset_index = load(GOLDEN / 'pages-index.json'), load(GOLDEN / 'build-files.json')
    same, different = defaultdict(int), defaultdict(list)
    hint_diffs, body_text_diffs = [], []
    for route, frozen in index.items():
        path = CLIENT / ('404.html' if route == UNKNOWN else route.strip('/')+'/index.html' if route != '/' else 'index.html')
        new = extractor.extract(path.read_bytes().decode('utf8'))
        assert set(new) == set(frozen['field_sha256'])
        for field, digest in frozen['field_sha256'].items():
            if extractor.sig(new[field]) == digest:
                same[field] += 1
            else:
                different[field].append(route)
        archived = GOLDEN / frozen['snapshot']
        assert sha(archived) == frozen['snapshot_sha256']
        old = json.loads(gzip.decompress(archived.read_bytes()))
        # Raw whitespace is additionally compared after normalization; don't hide
        # words just because framework document styles and JS are expected to differ.
        if extractor.norm(old['verbatim_body_text']) != extractor.norm(new['verbatim_body_text']):
            body_text_diffs.append(route)
        def hints(record):
            return [r for r in record['resources'] if r.get('as') in ('image','font')]
        if hints(old) != hints(new):
            hint_diffs.append(route)
    fixed_files = [p for p, rec in asset_index.items() if not p.endswith('.html') and not (p.startswith('assets/') and p.endswith(('.js', '.css')))]
    asset_diffs = [p for p in fixed_files if not (CLIENT / p).is_file() or sha(CLIENT / p) != asset_index[p]['sha256']]
    rights = load(GOLDEN / 'rights-index.json')
    # Source-code files are recorded as provenance, not a demand to retain the
    # old implementation. Actual design, notice and license documents are gated.
    rights_paths = [p for p in rights if not p.endswith(('.ts','.tsx','.mjs','.js','.css'))]
    rights_diffs = [p for p in rights_paths if not (ROOT / p).is_file() or sha(ROOT / p) != rights[p]['sha256']]
    discovery = load(GOLDEN / 'discovery.json')
    # Only generated local UTF-8 files; reject entity declarations, DTDs, NULs
    # and oversized input before calling Expat. Never fetch the listed URLs.
    def xml_data(path):
        raw = path.read_bytes()
        if len(raw)>5_000_000 or b'\x00' in raw or re.search(rb'<!\s*(?:DOCTYPE|ENTITY)',raw,re.I):
            raise ValueError('Unexpected XML in local publication')
        root = ElementTree.fromstring(raw.decode('utf8'))
        return [{'loc':u.findtext('{*}loc'),'lastmod':u.findtext('{*}lastmod')} for u in root.findall('{*}url')]
    xml = {name:xml_data(CLIENT/name) for name in discovery['sitemaps']}
    robot_ok = (CLIENT/'robots.txt').read_text(encoding='utf8').splitlines() == discovery['robots']
    sitemap_ok = xml == discovery['sitemaps']
    manifest = [r['path'] for r in load(CLIENT / 'route-manifest.json')]
    routes_ok = len(manifest) == len(set(manifest)) == 177 and set(manifest) | {UNKNOWN} == set(index)
    contractual_diffs = {k:v for k,v in different.items() if k not in IMPLEMENTATION_FIELDS}
    report = {'ok':not(contractual_diffs or asset_diffs or rights_diffs or hint_diffs or body_text_diffs) and robot_ok and sitemap_ok and routes_ok,
              'scope':'Static semantic and asset checks only. Not full migration or browser/performance acceptance.',
              'buildId':load(ROOT/'dist/server/local-preview.json')['buildId'],'goldenCommit':load(GOLDEN/'freeze.json')['commit'],
              'documents':len(index),'publishedRoutes':len(manifest),'routeSetMatches':routes_ok,
              'equalDocumentCounts':{k:same[k] for k in sorted(index['/']['field_sha256'])},'differingRoutesByField':dict(different),
              'normalizedVerbatimBodyMismatches':body_text_diffs,'imageAndFontPreloadMismatches':hint_diffs,
              'publicNonImplementationFiles':len(fixed_files),'fixedPublicFileMismatches':asset_diffs,
              'rightsDocuments':len(rights_paths),'rightsMismatches':rights_diffs,'robotsMatch':robot_ok,
              'sitemapsMatch':sitemap_ok,'sitemapEntries':{k:len(v) for k,v in xml.items()},'contractualFieldMismatchCounts':{k:len(v) for k,v in contractual_diffs.items()}}
    name = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ-static.json')
    out = ROOT/'.astro-evidence'/name; out.parent.mkdir(exist_ok=True)
    with out.open('x',encoding='utf8') as stream: json.dump(report,stream,indent=2)
    print(json.dumps({**{k:v for k,v in report.items() if k!='differingRoutesByField'},'allFieldMismatchCounts':{k:len(v) for k,v in different.items()},'report':str(out)},indent=2))
    return 0 if report['ok'] else 1

if __name__ == '__main__':
    sys.exit(main())
