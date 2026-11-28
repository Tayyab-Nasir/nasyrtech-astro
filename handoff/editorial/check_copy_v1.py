"""Read-only check for the editorial review sheet. No network or provider access.
Run from any directory: python -B check_copy_v1.py. Optional: --negative-controls.
Prints JSON (or a helpful failure). Nothing is installed, mounted or written.
"""
import argparse
import csv
import gzip
import hashlib
import io
import json
import re
import subprocess
from functools import lru_cache
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

EDITORIAL = Path(__file__).resolve().parent
BASE = EDITORIAL.parent
REF = BASE / 'reference' / '92e3337'
REV = '92e33375410cece68bb5a7cb776e7bf1292bd0d8'
GOLDEN = BASE / 'evidence/astra-r2/parity/golden'
PKG = BASE / 'site/.astro-local/6ace1e5d-d3fe-49b6-9dee-453554e79259/package'
FROZEN_BUILD = '932a241173b8026f7dac9577f9415b5f979073be67785c1e4bdb10d2e3ff28f8'
HOST = 'https://www.nasyrtech.com'
SHEET = EDITORIAL / 'organic-enquiry-copy-v1.csv'
SCHEMA_Q = 'Should I choose a custom website, a landing page or an online store?'

def require(test, name):
    if not test:
        raise ValueError(name)

def norm(s):
    return ' '.join(s.split())

def digest(b):
    return hashlib.sha256(b).hexdigest()

@lru_cache(None)
def blob(name):
    return subprocess.check_output(['git', '-C', str(REF), 'show', f'{REV}:{name}'], timeout=20).decode('utf8')

class Document(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.inbody = False
        self.skipping = False
        self.bits = []
        self.meta = {}
        self.canon = []
        self.links = []
        self.schema = []
        self.schema_now = False
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'body': self.inbody = True
        if tag == 'link' and (a.get('rel') or '').lower() == 'canonical': self.canon.append(a.get('href'))
        if tag == 'meta' and a.get('name'): self.meta[a['name'].lower()] = a.get('content', '')
        if tag == 'a' and a.get('href'): self.links.append(a['href'])
        if tag in ('script','style'):
            self.skipping = True
            self.schema_now = tag == 'script' and a.get('type') == 'application/ld+json'
        if self.inbody and not self.skipping and tag in ('br','p','div','section','li','h1','h2','h3','h4','nav','a'): self.bits.append(' ')
    def handle_endtag(self, tag):
        if tag == 'body': self.inbody = False
        if tag in ('script','style'): self.skipping = self.schema_now = False
        if self.inbody and not self.skipping and tag in ('p','div','li','a'): self.bits.append(' ')
    def handle_data(self,s):
        if self.schema_now: self.schema.append(json.loads(s))
        if self.inbody and not self.skipping: self.bits.append(s)
    @property
    def body(self): return norm(''.join(self.bits))

def source_checks(r):
    i = r['id']; old = r['original']
    site_files = {'C1':'src/completed-projects.ts', 'A1':'src/showcase-content.ts', 'Q1':'src/buyer-questions.ts', 'R1':'src/ResourcesPage.tsx', 'H1':'src/HomePage.tsx', 'E1':'src/ContactSection.tsx'}
    if i in site_files: require(old in blob(site_files[i]), f'{i}: original not in tracked source')
    if i == 'P1':
        require(old in norm(re.sub(r'<[^>]+>', ' ', blob('src/CatalogPages.tsx'))), 'P1: pricing source')
        require('selecting a package does not charge you' in blob('src/pricing-faq-data.ts'), 'P1: selection is a brief, not a checkout')
    if i == 'W1':
        require('Packages from {priceSummary(focused)}.' in blob('src/CatalogPages.tsx'), 'W1: dynamic source')
        inventory = [a for a in csv.DictReader(io.StringIO(blob('docs/pricing-package-inventory.csv'))) if urlsplit(a['Service URL']).path == '/services/website-design/' and a['Package'] == 'Focused']
        require(len(inventory) == 1, 'W1: ambiguous inventory')
        a = inventory[0]; scope = a['Scope and inclusions']
        require(a['Currency'] == 'USD' and a['Billing unit'] == 'project' and a['Price'] == '1499', 'W1: price or billing changed')
        require(re.findall(r'\$[\d,]+',r['proposed']) == [f"${int(a['Price']):,}"], 'W1: proposed amount differs from inventory')
        require(all(n in scope for n in ['Up to 5 unique website pages','Contact form','2 consolidated review rounds']), 'W1: inventory scope')
        require(re.search(r'up to five\b',r['proposed']) and 'contact form' in r['proposed'] and 'two rounds of review' in r['proposed'], 'W1: proposed caps')
    if i == 'M1':
        require('${project.name}: ${project.type}. Explore NasyrTech' in blob('src/routes.ts') and 'Branding, website design, development & SEO' in blob('src/completed-projects.ts'), 'M1: resolve description template from source')
    if i in ('C1','M1'):
        s=blob('src/completed-projects.ts');require(all(x in s for x in ['Canadian Design Resource Center','Architecture and interior images are content from CDRC’s own portfolio','/videos/cdrc-homepage-walkthrough.mp4','SEO foundations']),f'{i}: proof and rights')
        if i=='C1': require('CDRC’s portfolio' in r['proposed'] and 'SEO foundations' in r['proposed'], 'C1: retain attribution and scope')

def run(rows):
    index=json.loads((GOLDEN/'pages-index.json').read_bytes()); pkg=json.loads((PKG/'server/local-preview.json').read_bytes());require(pkg['buildId']==FROZEN_BUILD,'wrong Astro comparison package')
    require(len(rows)==9 and {r['id'] for r in rows}=={'W1','P1','Q1','R1','C1','A1','H1','E1','M1'}, 'unexpected sheet items')
    witness=[]; pages=set()
    for r in rows:
        i=r['id']; require(r['decision']=='Not applied' and r['original']!=r['proposed'], f'{i}: status'); source_checks(r)
        for url in [r['url']] + ([r['also_affected']] if r['also_affected'] else []):
            u=urlsplit(url); p=u.path;require(url==HOST+p and p.endswith('/') and p in index,f'{i}: canonical page')
            packed=(GOLDEN/index[p]['snapshot']).read_bytes(); require(digest(packed)==index[p]['snapshot_sha256'],f'{i}: baseline snapshot fingerprint'); g=json.loads(gzip.decompress(packed));pages.add(p)
            b=(PKG/'client'/p.strip('/')/'index.html').read_bytes(); doc=Document();doc.feed(b.decode('utf-8'));doc.close()
            require(doc.canon==[url] and g['canonical']==[url],f'{i}: canonical')
            if i=='M1':
                actual=next(m['content'] for m in g['meta'] if m['key']=='description');require(actual==doc.meta['description']==r['original'],'M1: meta mismatch'); a=actual
            else:
                require(r['original'] in g['copy'] and r['original'] in doc.body, f'{i}: old field not on both pages');a=doc.body
            require(r['proposed'] not in a,f'{i}: proposal already in candidate comparison field')
            if i=='Q1':
                for collection in (doc.schema,g['jsonld']):
                    ans=[q['acceptedAnswer']['text'] for item in collection if item.get('@type')=='FAQPage' for q in item.get('mainEntity',[]) if q.get('name')==SCHEMA_Q];require(ans==[r['original']],'Q1: structured and visible answer disagree')
            if i in ('W1','H1','R1','A1'):
                dest={'W1':'/pricing/?category=websites-ecommerce&service=website-design#packages','H1':'/contact/','R1':'/services/workflow-automation/','A1':'/contact/?service=ai-automation&offering=workflow-automation#project-brief'}[i]
                require(dest in doc.links and any(l.get('attrs',{}).get('href')==dest for l in g['links']),f'{i}: existing destination')
            witness.append({'id':i,'path':p,'originalAndCanonicalMatch':True,'proposedAbsentFromComparisonField':True,'snapshotSha256':digest(packed),'astroHtmlSha256':digest(b)})
    return {'status':'PASS','scope':'Editorial field and claim check only; not an interactive test or whole-site certification. No network.','sourceRevision':REV,'comparisonBuild':FROZEN_BUILD,'comparisonRevision':pkg['sourceRevision'],'sheetSha256':digest(SHEET.read_bytes()),'proposals':len(rows),'distinctPages':len(pages),'rowPageChecks':len(witness),'checks':witness}

if __name__ == '__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--negative-controls',action='store_true');args=ap.parse_args()
    with SHEET.open('r',newline='',encoding='utf-8-sig') as f: rows=list(csv.DictReader(f))
    receipt=run(rows)
    if args.negative_controls:
        cases=[('W1','proposed','$1,499','$1,999','W1: proposed amount differs from inventory'),('H1','original','Make something great','Invented button label','H1: original not in tracked source'),('E1','also_affected',HOST+'/',HOST+'/this-is-not-a-real-page/','E1: canonical page')];receipt['negativeControls']=[]
        for id_,field,old,new,expect in cases:
            copied=[dict(r) for r in rows];r=next(r for r in copied if r['id']==id_);require(old in r[field], 'bad control setup');r[field]=r[field].replace(old,new)
            try: run(copied)
            except ValueError as exc:
                require(str(exc)==expect, f'wrong failure: {exc}');receipt['negativeControls'].append({'id':id_,'expectedRejection':str(exc)})
            else: raise ValueError('negative control incorrectly passed: '+id_)
    print(json.dumps(receipt,indent=2,ensure_ascii=True))
