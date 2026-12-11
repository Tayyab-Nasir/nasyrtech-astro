"""Black-box acceptance on the package produced by npm run build; Python stdlib only."""
from html.parser import HTMLParser
from pathlib import Path
import base64
import hashlib
import json
import re
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
CLIENT, SERVER = ROOT / 'dist/client', ROOT / 'dist/server'
ORIGIN = 'https://www.nasyrtech.com'
# Preserve the historical URL fixture and apply subsequent publication decisions explicitly.
PUBLIC_PATHS = Path(__file__).with_name('publication-2026-11-28.txt').read_text(encoding='ascii').splitlines()
RETIRED_CASES = {'/case-studies/' + slug + '/' for slug in ('vora','play-shift','signal','kinetic','animation-straightsource')}
SPORTS_PATH = '/resources/sports-club-website-redesign/'
LAB_EDITORIAL_PATHS = {
    '/labs/', '/case-studies/burger-lab/', '/case-studies/bookiewookie/',
    '/case-studies/gap/', '/case-studies/microsoft-onenote/', '/case-studies/beautyline/',
    '/case-studies/matchday-pass/',
    '/case-studies/emirates-seat-experience/',
    '/case-studies/wildkard/',
    '/resources/football-ticketing-website-design/',
    '/resources/3d-airline-seat-map/',
    '/resources/dubai-mobile-app-scoping/',
    '/resources/gtm-engineering-project-scope/',
    '/resources/2d-vs-3d-explainer-videos/',
    '/resources/ai-workflow-testing/',
    '/resources/dubai-restaurant-launch-marketing/',
    '/resources/workflow-automation-quote-checklist/',
}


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
        self.assertEqual(len(set(PUBLIC_PATHS)), 176)
        self.assertTrue(RETIRED_CASES.isdisjoint(paths))
        self.assertEqual([p for p in paths if p not in LAB_EDITORIAL_PATHS], [p for p in PUBLIC_PATHS if p not in RETIRED_CASES])
        self.assertEqual(set(paths) - set(PUBLIC_PATHS), LAB_EDITORIAL_PATHS)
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

    def test_sports_club_editorial(self):
        headline = 'Sports club website redesign checklist'
        image = '/images/resources/sports-club-cover.webp'
        workbook = '/downloads/sports-club-website-one-program-test.xlsx'
        route = CLIENT / SPORTS_PATH.strip('/') / 'index.html'
        with self.subTest('resource directory entry'):
            hub = (CLIENT/'resources/index.html').read_text(encoding='utf8')
            self.assertEqual(hub.count(f'href="{SPORTS_PATH}"><h3>{headline}</h3>'), 1)
        with self.subTest('article body, links, labels and metadata'):
            self.assertTrue(route.is_file(), SPORTS_PATH)
            # Current published article DOM fingerprint. JSX and Astro indentation
            # and a void element's optional trailing slash do not change its content.
            fragments = re.findall(rb'<article\b[^>]*>.*?</article>', route.read_bytes(), re.S)
            class Content(HTMLParser):
                def __init__(self): super().__init__(); self.tokens=[]
                def handle_starttag(self,tag,attrs):
                    self.tokens.append([tag,sorted((k,v or '') for k,v in attrs)])
                def handle_startendtag(self,tag,attrs): self.handle_starttag(tag,attrs)
                def handle_endtag(self,tag): self.tokens.append(['end',tag])
                def handle_data(self,data):
                    text=' '.join(data.split())
                    if text:self.tokens.append(['text',text])
            self.assertEqual(len(fragments),1)
            crosslink = b'<p>If you also sell match tickets, follow a fixture change through seat selection and the entry confirmation. Our <a href="/resources/football-ticketing-website-design/">football ticketing website checklist for clubs</a> covers seat maps, full prices and gate directions.</p>'
            self.assertEqual(fragments[0].count(crosslink), 1)
            article=Content();article.feed(fragments[0].replace(crosslink, b'').decode())
            encoded=json.dumps(article.tokens,ensure_ascii=False,separators=(',',':')).encode()
            self.assertEqual(hashlib.sha256(encoded).hexdigest(),'d1fa4b7f77a9503a90eb8c849c60c1b2980fdcb3043ea4083a13fee9e92312dd')
            d = Document(route)
            self.assertEqual(len(d.attrs('h1')), 1)
            self.assertIn(f'<h1>{headline}</h1>'.encode(), fragments[0])
            self.assertIn(b'November 28, 2026</time>', fragments[0])
            self.assertEqual(d.attrs('time'), [{'datetime':'2026-11-28'}])
            self.assertEqual([a.get('href') for a in d.attrs('link') if a.get('rel')=='canonical'], [ORIGIN+SPORTS_PATH])
            self.assertEqual(['download' in a for a in d.attrs('a') if a.get('href')==workbook], [True])
            entities = [json.loads(s).get('mainEntity') for a,s,head in d.scripts if head and a.get('type')=='application/ld+json']
            self.assertEqual([e for e in entities if isinstance(e,dict) and e.get('@type')=='Article'], [{
                '@type':'Article','headline':headline,'description':'Plan a sports club website redesign around registration, schedules, sponsor pages, accessible forms and a CMS your volunteers can manage.',
                'image':ORIGIN+image,'datePublished':'2026-11-28','dateModified':'2026-11-29',
                'author':{'@id':ORIGIN+'/#organization'},'publisher':{'@id':ORIGIN+'/#organization'},'mainEntityOfPage':ORIGIN+SPORTS_PATH,
            }])
        for asset, size, digest in [(image,83378,'3a8bac074195401977f86c738c8cc64f93a5b22525972b4316883106586295ab'),
                                   (workbook,5475,'54e7adcbda427c125a1de8d23d6a008d85a9e38738a4f185c8909542ec1438d6')]:
            with self.subTest(asset=asset):
                file = CLIENT/asset.lstrip('/')
                self.assertTrue(file.is_file(), asset)
                self.assertEqual((file.stat().st_size, hashlib.sha256(file.read_bytes()).hexdigest()), (size,digest))
        with self.subTest('article sitemap date'):
            # This XML is our generated local artifact, not an external upload.
            urls = ET.parse(CLIENT/'sitemap.xml').findall('{*}url')
            self.assertEqual([u.findtext('{*}lastmod') for u in urls if u.findtext('{*}loc')==ORIGIN+SPORTS_PATH], ['2026-11-29'])

    def test_matchday_portfolio_and_demo(self):
        portfolio = doc('/portfolio/')
        links = [a.get('href') for a in portfolio.attrs('a')]
        self.assertEqual(links.count('/case-studies/matchday-pass/'), 1)
        self.assertEqual(links.count('/labs/matchday-pass/'), 1)
        self.assertTrue(any(a.get('id') == 'matchday-pass' for a in portfolio.attrs('article')))
        self.assertTrue((CLIENT/'images/matchday-pass/fixture.webp').is_file())
        case = doc('/case-studies/matchday-pass/')
        self.assertTrue(any(a.get('href') == '/labs/matchday-pass/' for a in case.attrs('a')))
        self.assertIn('concept', ' '.join(case.data).lower())
        demo = doc('/labs/matchday-pass/')
        self.assertTrue(any(a.get('name') == 'robots' and 'noindex' in a.get('content','') for a in demo.attrs('meta')))
        self.assertTrue((CLIENT/'labs/matchday-pass/view/north/b12/index.html').is_file())
        self.assertTrue((CLIENT/'labs/matchday-pass/pass/west/p01-pair/index.html').is_file())
        self.assertNotIn('/labs/matchday-pass/', (CLIENT/'sitemap.xml').read_text(encoding='utf8'))

    def test_static_readability_and_island_ownership(self):
        self.assertTrue((CLIENT/'index.html').is_file(), 'Missing built home document')
        for route in ['/', '/service-areas/toronto/', '/services/website-design/', '/services/workflow-automation/', '/pricing/', '/contact/', '/resources/tourism-website-redesign/', SPORTS_PATH, '/case-studies/boddle/']:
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
                expected = int(route=='/pricing/')
                self.assertEqual(len(d.islands), expected, route)
                if expected:
                    ids = {a.get('id') for _,a in d.islands[0][2]}
                    self.assertIn('packages', ids)
                if route=='/services/workflow-automation/':
                    self.assertTrue(any(a.get('id')=='time-savings' and 'data-worksheet-native' in a for a in d.attrs('section')))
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

    def test_home_enquiry_starts_before_scrolling(self):
        for route in ('/','/contact/'):
            page=doc(route)
            self.assertTrue(any(a.get('id')=='project-brief' and 'data-enquiry-form' in a for a in page.attrs('form')))
            self.assertTrue(any('ProjectForm.astro' in a.get('src','') and a.get('type')=='module' for a in page.attrs('script')))
            self.assertFalse(any('ContactIsland' in a.get('component-url','') for a in page.attrs('astro-island')))
        offers=list((CLIENT/'assets/enquiry-options').glob('*.json'))
        self.assertEqual(len(offers),85)
        self.assertEqual(sum(len(json.loads(f.read_bytes())['plans']) for f in offers),255)

    def test_native_pricing_assets_match_their_build_integrity(self):
        import html
        from urllib.parse import urlsplit, parse_qs
        config=json.loads(json.loads(doc('/pricing/').attrs('astro-island')[0]['opts'])['value'])
        families={slug:family['category'] for family in config['index'] for slug in family['offers']}
        canonical=config['index'][0]['offers'][0]
        fragments=CLIENT/'assets/pricing-views'
        self.assertEqual(set(config['integrity']),set(families)-{canonical})
        self.assertEqual({p.stem for p in fragments.glob('*.json')},set(config['integrity']))
        for slug,digest in config['integrity'].items():
            with self.subTest(slug=slug):
                raw=(fragments/(slug+'.json')).read_bytes()
                self.assertEqual('sha256-'+base64.b64encode(hashlib.sha256(raw).digest()).decode(),digest)
                view=json.loads(raw);self.assertEqual(view['slug'],slug)
                self.assertIn(f'aria-labelledby="pricing-service-{slug}"',view['html'])
                links=[urlsplit(html.unescape(u)) for u in re.findall(r'href="([^"]*package=[^"]*)"',view['html'])]
                self.assertEqual([p.path for p in links],['/contact/']*3)
                self.assertEqual([p.fragment for p in links],['project-brief']*3)
                self.assertEqual([parse_qs(p.query) for p in links],
                    [{'service':[families[slug]],'offering':[slug],'package':[plan]} for plan in ('Focused','Complete','Connected')])

    def test_guarantee_labels_on_every_package_and_first_review_terms(self):
        pricing = doc('/pricing/')
        guarantees = (
            '100% satisfaction guarantee',
            '100% moneyback guarantee',
            '100% custom artwork',
        )
        entities = (json.loads(data).get('mainEntity') for attrs, data, _ in pricing.scripts
                    if attrs.get('type') == 'application/ld+json')
        catalog = next(entity for entity in entities if isinstance(entity, dict) and entity.get('@type') == 'OfferCatalog')
        plans = [plan for service in catalog['itemListElement'] for plan in service['itemListElement']]
        self.assertEqual(len(plans), 255)
        for guarantee in guarantees:
            self.assertEqual(pricing.data.count(guarantee), 3)
            for plan in plans:
                self.assertEqual(plan['description'].count(guarantee), 1, plan['name'])
        terms = doc('/terms-and-conditions/')
        self.assertIn('cancellations-and-refunds', [a.get('id') for a in terms.attrs('section')])
        self.assertIn('ask for a refund at that review, before you approve it', ' '.join(terms.data))

    def test_artwork_stylesheets(self):
        # Digests of the two approved, served stylesheets. This check reads only
        # newly compiled candidate bytes, never uses reference CSS as an input.
        expect = ['c674b15c84ce5bc14816d17343769b0b9a91b26ed534c847e2d9d9dff8be2eb3',
                  '9695088f287ff7b8904d019f96882952d0735d78ddef5402d43bb69de2edaf2c']
        urls = [a['href'] for a in doc('/pricing/').attrs('link') if a.get('rel')=='stylesheet']
        common,inner=[(CLIENT/u.lstrip('/')).read_bytes() for u in urls]
        [footer] = (CLIENT/'assets').glob('caveat-footer-*.woff2')
        self.assertEqual(hashlib.sha256(footer.read_bytes()).hexdigest(), '02950347200f839b3b0f19a712e06423817fe5e70f6894bedf0c0099622044f8')
        face = (f'@font-face{{font-family:Caveat Variable;font-style:normal;font-weight:400 700;font-display:swap;'
                f'src:url(/assets/{footer.name}) format("woff2");unicode-range:U+0020,U+002E,U+0045,U+004C-004D,'
                'U+0061,U+0063,U+0065,U+0068-0069,U+006B-0070,U+0072-0074,U+0078,U+2019}').encode()
        compact=b'.roll-rest{line-height:1.13;font-kerning:none;font-variant-ligatures:none}'
        additions = face + compact + b'\n'
        self.assertTrue(common.endswith(additions))
        matchday = (b'.portfolio-demo-card{min-width:0}'
                    b'.portfolio-demo-card .portfolio-caption>span{justify-self:start;border:1px solid var(--line);border-radius:2rem;padding:.35rem .65rem;color:var(--ink)}'
                    b'.portfolio-demo-card>.text-link{display:inline-flex;gap:.5rem;align-items:center;min-height:44px;margin-top:.45rem}')
        editorial = (b'.case-editorial-title{display:block}.case-editorial-title h1{max-width:20ch}'
                     b'.case-editorial-title>p{max-width:48ch;margin-top:1.5rem}')
        evidence = (b'.matchday-evidence .completed-gallery-grid figure:first-child{grid-column:auto}'
                    b'.matchday-evidence .completed-gallery-grid img{display:block;width:100%;height:auto}'
                    b'.matchday-evidence .completed-gallery-grid a{display:block}'
                    b'.matchday-evidence figcaption .text-link{display:inline-flex;align-items:center;gap:.4rem;min-height:44px;margin-top:.3rem}'
                    b'.matchday-evidence .section-intro>p{max-width:38ch}'
                    b'.matchday-evidence .matchday-test-note{margin-top:clamp(2.5rem,6vw,6rem)}')
        scroll_gallery = (b'.is-scroll-sequence .service-copy-collection{display:grid}'
                          b'.is-scroll-sequence .service-gallery-detail{grid-area:1 / 1}'
                          b'.is-scroll-sequence .service-gallery-detail[hidden]{display:grid;visibility:hidden}'
                          b'.is-scroll-sequence .service-panel-body img{transition:transform .5s cubic-bezier(.32,0,.18,1)}'
                          b'.is-scroll-sequence .service-photo-caption{transition:opacity .28s var(--ease),transform .38s var(--ease)}'
                          b'.is-scroll-sequence .is-expanded .service-photo-caption{transition-delay:.1s}')
        original = common.removesuffix(additions)
        for addition in (matchday, editorial, evidence, scroll_gallery):
            self.assertEqual(original.count(addition), 1)
            original = original.replace(addition, b'')
        self.assertEqual([hashlib.sha256(data).hexdigest() for data in (original+b'\n',inner)],expect)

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
        # Inspect the actual Wrangler input, independently of its receipt/writer.
        w = json.loads((SERVER/'wrangler.json').read_bytes())
        self.assertEqual(w['main'], 'index.js')
        self.assertEqual(w['dev'], {'ip':'127.0.0.1','port':4871,'local_protocol':'http'})
        self.assertIs(w['workers_dev'],False); self.assertIs(w['preview_urls'],False)
        self.assertEqual(w['assets']['directory'],'../client'); self.assertEqual(w['assets']['binding'],'ASSETS')
        self.assertEqual((SERVER/w['assets']['directory']).resolve(),CLIENT.resolve())
        self.assertEqual(w['assets']['not_found_handling'],'404-page')
        self.assertEqual(w['d1_databases'],[{'binding':'DB','database_name':'astro-review-disposable',
            'database_id':'11111111-1111-4111-8111-111111111111','remote':False,'migrations_dir':'drizzle'}])
        self.assertEqual(w['vars'],{'ASSISTANT_LEAD_CAPTURE_ENABLED':'true','ASSISTANT_CALENDAR_ENABLED':'false',
            'ASSISTANT_GMAIL_ENABLED':'false','ASSISTANT_ZOHO_ENABLED':'false','ASSISTANT_ZOHO_RELAY_ENABLED':'false'})
        self.assertEqual(set(w),{'name','main','compatibility_date','compatibility_flags','workers_dev','preview_urls','assets','d1_databases','vars','dev'})
        hosting = CLIENT.parent / '.openai'
        self.assertEqual((hosting/'hosting.json').read_bytes(), (ROOT/'.openai/hosting.json').read_bytes())
        for source in (ROOT/'drizzle').rglob('*'):
            if source.is_file():
                self.assertEqual((hosting/source.relative_to(ROOT)).read_bytes(), source.read_bytes())
        original = sorted((ROOT/'drizzle').glob('*.sql'))
        packaged = sorted((SERVER/'drizzle').glob('*.sql'))
        self.assertGreater(len(original),0)
        self.assertEqual([(p.name,p.read_bytes()) for p in original],[(p.name,p.read_bytes()) for p in packaged])


if __name__ == '__main__':
    unittest.main(verbosity=2)
