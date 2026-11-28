"""Black-box acceptance on the package produced by npm run build; Python stdlib only."""
from html.parser import HTMLParser
from pathlib import Path
import hashlib
import json
import re
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
CLIENT, SERVER = ROOT / 'dist/client', ROOT / 'dist/server'
ORIGIN = 'https://www.nasyrtech.com'


class Document(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.tags, self.data, self.stack, self.scripts, self.islands = [], [], [], [], []
        self.feed(path.read_text(encoding='utf8'))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags.append((tag, attrs))
        if tag == 'astro-island' or 'data-hydrate' in attrs:
            self.islands.append((tag, attrs, []))
        if tag not in ('area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'):
            self.stack.append((tag, attrs))
        for _, owner, descendants in self.islands:
            if any(a is owner for _, a in self.stack):
                descendants.append((tag, attrs))
        if tag == 'script':
            self.scripts.append([attrs, '', any(t == 'head' for t, _ in self.stack)])

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        if self.stack and self.stack[-1][0] == 'script':
            self.scripts[-1][1] += data
        else:
            self.data.append(data)

    def attrs(self, tag):
        return [a for t, a in self.tags if t == tag]


def doc(route):
    return Document(CLIENT / route.strip('/') / 'index.html')


class BuiltSite(unittest.TestCase):
    def test_publication(self):
        manifest = CLIENT / 'route-manifest.json'
        self.assertTrue(manifest.is_file(), 'Missing built source-route manifest in dist/client')
        pages = json.loads(manifest.read_text(encoding='utf8'))
        paths = [p['path'] for p in pages]
        self.assertEqual(len(set(paths)), 177)
        self.assertEqual(len(paths), len(set(paths)))
        self.assertNotIn('/404/', paths)
        ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
        for name, expected in [('sitemap.xml', paths), ('service-areas-sitemap.xml', [p for p in paths if p.startswith('/service-areas/')]), ('services-sitemap.xml', [p for p in paths if p.startswith('/services/')])]:
            # Test fixture is this checkout’s local build output, never an external XML upload.
            tree = ET.parse(CLIENT / name)
            self.assertEqual([el.text for el in tree.findall('s:url/s:loc', ns)], [ORIGIN+p for p in expected])
        for p in paths:
            self.assertTrue((CLIENT / p.strip('/') / 'index.html').is_file(), p)
        self.assertIn('<lastmod>2026-11-24</lastmod>', (CLIENT/'sitemap.xml').read_text())

    def test_static_readability_and_island_ownership(self):
        self.assertTrue((CLIENT/'index.html').is_file(), 'Missing built home document')
        for route in ['/', '/service-areas/toronto/', '/services/website-design/', '/pricing/', '/contact/', '/resources/tourism-website-redesign/', '/case-studies/boddle/']:
            with self.subTest(route=route):
                d = doc(route)
                self.assertEqual(len(d.attrs('h1')), 1)
                self.assertIn({'rel':'canonical','href':ORIGIN+route}, d.attrs('link'))
                self.assertTrue(d.attrs('noscript'))
                self.assertTrue(any(a.get('id') == 'main' for a in d.attrs('main')))
                scripts = [a.get('src','')+' '+s for a,s,_ in d.scripts if a.get('type') != 'application/ld+json']
                self.assertNotRegex(' '.join(scripts), r'/src/main\.tsx|/@vite/client|@react-refresh|/assets/(?:index|InnerPages|HomePage)-')
                for _, attrs, descendants in d.islands:
                    self.assertFalse(any(t in ('main','header','footer','h1','body') or a.get('id')=='root' for t,a in descendants), attrs)
                expected = 1 if route in ('/', '/pricing/', '/contact/') else 0
                self.assertEqual(len(d.islands), expected, route)
                if expected:
                    ids = {a.get('id') for _,a in d.islands[0][2]}
                    self.assertIn('packages' if route=='/pricing/' else 'project-brief', ids)
                for a in d.attrs('link'):
                    if a.get('rel') in ('stylesheet','modulepreload'):
                        self.assertTrue((CLIENT/a['href'].lstrip('/')).is_file(),a)
        pricing = doc('/pricing/')
        self.assertIn('Choose complete',' '.join(''.join(pricing.data).split()))
        self.assertTrue(any(not head and json.loads(s).get('@type')=='FAQPage' for a,s,head in pricing.scripts if a.get('type')=='application/ld+json'))
        self.assertTrue(any(a.get('type')=='submit' and 'disabled' in a for a in doc('/contact/').attrs('button')))
        self.assertTrue(any('market=toronto' in a.get('href','') and '/services/website-design/' in a['href'] for a in doc('/service-areas/toronto/').attrs('a')))

    def test_source_image_preloads_and_social_head(self):
        # React's renderToString emitted these from the source images (not from
        # page.image, which is a social card). Only regional high-priority links
        # must move directly after the viewport declaration on the head.
        for route, expected in [('/', 1), ('/case-studies/boddle/', 1), ('/case-studies/forme/', 2), ('/portfolio/', 2), ('/locations/', 1), ('/resources/', 1), ('/pricing/', 0), ('/service-areas/toronto/', 1)]:
            with self.subTest(route=route):
                d = doc(route)
                hints = [a for a in d.attrs('link') if a.get('rel') == 'preload' and a.get('as') == 'image']
                self.assertEqual(len(hints), expected)
                self.assertTrue(all(a.get('href') or a.get('imagesrcset') for a in hints))
                if route in ('/', '/service-areas/toronto/', '/case-studies/boddle/'):
                    self.assertEqual(hints[0].get('fetchpriority'), 'high')
                if route == '/service-areas/toronto/':
                    pos = next(i for i, (t,a) in enumerate(d.tags) if t=='meta' and a.get('name')=='viewport')
                    self.assertEqual(d.tags[pos+1], ('link', hints[0]))
                keys = [a.get('property') or a.get('name') for a in d.attrs('meta')]
                self.assertEqual([k for k in keys if k and (k.startswith('og:') or k == 'twitter:card')], ['og:type','og:site_name','og:url','og:image','og:image:alt','twitter:card','og:title','og:description'])

    def test_market_context_ready_before_links_are_actionable(self):
        for route, expected in [('/services/website-design/', True), ('/pricing/',True), ('/contact/',True), ('/service-areas/toronto/',False), ('/',False)]:
            with self.subTest(route=route):
                scripts=[(a,head) for a,_,head in doc(route).scripts if 'data-project-link-context' in a]
                self.assertEqual(len(scripts),int(expected))
                for a,head in scripts:
                    self.assertTrue(head)
                    self.assertNotIn('defer',a); self.assertNotIn('async',a)
                    self.assertNotEqual(a.get('type'),'module')
                    self.assertTrue((CLIENT/a['src'].lstrip('/')).is_file())

    def test_artwork_stylesheets(self):
        # Digests of the two approved, served stylesheets. This check reads only
        # newly compiled candidate bytes, never uses reference CSS as an input.
        expect = ['c674b15c84ce5bc14816d17343769b0b9a91b26ed534c847e2d9d9dff8be2eb3',
                  '9695088f287ff7b8904d019f96882952d0735d78ddef5402d43bb69de2edaf2c']
        urls = [a['href'] for a in doc('/pricing/').attrs('link') if a.get('rel')=='stylesheet']
        self.assertEqual([hashlib.sha256((CLIENT / u.lstrip('/')).read_bytes()).hexdigest() for u in urls], expect)

    def test_not_found(self):
        self.assertTrue((CLIENT/'404.html').is_file(), 'Missing standalone 404.html')
        d = Document(CLIENT/'404.html')
        self.assertIn({'name':'robots','content':'noindex,follow'}, d.attrs('meta'))
        self.assertIn({'rel':'canonical','href':ORIGIN+'/404/'}, d.attrs('link'))
        self.assertFalse((CLIENT/'404/index.html').exists())
        self.assertEqual(len(d.attrs('h1')),1)

    def test_genuine_local_worker_package(self):
        self.assertTrue((SERVER/'index.js').is_file(), 'Missing packaged Worker dist/server/index.js')
        config = json.loads((SERVER/'local-preview.json').read_text(encoding='utf8'))
        self.assertEqual(config['host'],'127.0.0.1')
        self.assertEqual(config['port'],4871)
        self.assertEqual(config['assets'],'../client')
        self.assertEqual(config['source'],'worker/index.ts')
        self.assertEqual(config['sourceSha256'],hashlib.sha256((ROOT/config['source']).read_bytes()).hexdigest())
        self.assertEqual(config['workerSha256'],hashlib.sha256((SERVER/'index.js').read_bytes()).hexdigest())
        self.assertEqual(config['bindings']['ASSISTANT_LEAD_CAPTURE_ENABLED'],'true')
        self.assertTrue(all(v=='false' for k,v in config['bindings'].items() if k!='ASSISTANT_LEAD_CAPTURE_ENABLED'))
        self.assertNotIn('database_id',config)
        original = sorted((ROOT/'drizzle').glob('*.sql'))
        packaged = sorted((SERVER/'drizzle').glob('*.sql'))
        self.assertGreater(len(original),0)
        self.assertEqual([(p.name,p.read_bytes()) for p in original],[(p.name,p.read_bytes()) for p in packaged])


if __name__ == '__main__':
    unittest.main(verbosity=2)
