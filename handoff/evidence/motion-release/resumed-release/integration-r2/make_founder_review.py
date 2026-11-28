"""Create an offline evidence reader from named, finalized local reports. Never starts a server."""
import argparse,base64,collections,hashlib,html,json,re,shutil
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit

HERE=Path(__file__).resolve().parent; E=HERE.parents[1]; PROJECT=E.parents[1]; D=HERE.parent
VIS=E/'side-by-side/runs/4518c71d-f19b-46b4-bb31-5b9e4a12e320'; OLD=E/'side-by-side/runs/33df7552-9d30-4369-80c0-6bdca1d5d938'; V=E/'visitor-qa'; PUB=E/'publication/runs/final-20261128T125504039965Z'
PHOTO=D/'photo/runs/c4c5d733-799f-4482-ae05-8031b92746d6/receipt.json'; ROUTES=HERE/'canonical-doc/runs/scratch-c1e594da-c4bd-4a37-a00c-28573ba2ffda/result.json'; REF=D/'canonical-doc/runs/reference-a45159f0-daa5-4ca3-ad0d-d1f2eb92e997/result.json'; FLUTTER=V/'runs/reference-visitor-9b43a6d7/result.json'; COLD=HERE/'cold-family-runs/5e2616e0-db9c-4e13-adf6-b9518b7d3e56/result.json'; WS=HERE/'worksheet-runs/23e4fe5d-224c-43df-b6ed-535ddc4780b9/result.json'; ISO=V/'isolated-runs/c7f167de-9905-40e4-9e15-4edf9d3ffd1a/result.json'
REV='048d12980ee8e27a6464d7ff27761f911294d46f'; BID='459d6acdbbcbbe07970eb115c1d200e87c613a09a615148f56784586a3faf3b3'; OLDREV='6725852be1d5f5a761d16ecd5f57b5129a60dfad'; LABEL={'home':'Home','workflow':'Workflow automation','pricing':'Pricing','contact':'Contact','cdrc':'CDRC case study','toronto':'Toronto service area'}
KEYS=('768/home/first-intro','1440/home/service-selected','390/home/work','390/workflow/use-initial'); OUTPUT=HERE/'Astro-QA-048d129.html'; MAN=HERE/'founder-visual-files.json'
obj=lambda p:json.loads(p.read_bytes()); esc=lambda v:html.escape(str(v),quote=True); sha=lambda b:hashlib.sha256(b).hexdigest()

def bind(o):
    if (o.get('revision',o.get('sourceRevision')),o.get('buildId'))!=(REV,BID):raise ValueError('not the exact corrected build')

def select_image(base,rec,rel):
    if not re.fullmatch(r'(reference|scratch)-(390|768|1440)/[a-z0-9-]+\.png',rel):raise ValueError('unexpected picture path')
    p=base/rel
    if p.resolve()!=p or base not in p.parents:raise ValueError('unsafe picture')
    b=p.read_bytes(); d=sha(b); possible=[v for v in [rec,*rec.get('frameChoices',[])] if v.get('shot')==rel]
    if len(possible)!=1 or possible[0].get('sha256')!=d or not b.startswith(b'\x89PNG\r\n\x1a\n'):raise ValueError('not the selected original capture bytes')
    return b,d

def picture(b,mime,desc,attrs=''):
    return '<img '+attrs+' alt="'+esc(desc)+'" src="data:image/'+mime+';base64,'+base64.b64encode(b).decode('ascii')+'">'

class AssetGuard(HTMLParser):
    def __init__(self):super().__init__();self.ids=[];self.links=[];self.images=[]
    def handle_starttag(self,t,attrs):
        a=dict(attrs)
        if t in {'script','iframe','object','form','link','video','source','embed','base'}:raise ValueError('unexpected active or external content')
        if 'id' in a:self.ids.append(a['id'])
        if 'href' in a:
            if not a['href'].startswith('#'):raise ValueError('nonlocal link')
            self.links.append(a['href'][1:])
        for k in a:
            if k.startswith('on') or k in ('srcset','action','ping'):raise ValueError('unexpected transport attribute')
        if t=='img':
            if not a.get('alt'):raise ValueError('unlabelled image')
            mime,body=a['src'].split(',',1);assert mime in ('data:image/jpeg;base64','data:image/png;base64');self.images.append(sha(base64.b64decode(body,validate=True)))

def test_guard():
    for fn in (lambda:bind({'revision':OLDREV,'buildId':BID}),lambda:AssetGuard().feed('<img alt="x" src="https://example.invalid/x">')):
        try:fn()
        except (ValueError,AssertionError):pass
        else:raise AssertionError('known failure admitted')

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--check',action='store_true');a=ap.parse_args();test_guard()
    pin=obj(HERE/'scratch-mount.json');obs=obj(VIS/'observations.json');comp=obj(VIS/'comparison.json');ph=obj(PHOTO);cold=obj(COLD);ws=obj(WS);iso=obj(ISO);rt=obj(ROUTES);ref=obj(REF);flutter=obj(FLUTTER);stat=obj(PUB/'summary.json');seo=obj(PUB/'seo-discovery.json')
    for source in (pin,obs['qualification'],cold['qualification'],ws['qualification'],iso['start']['identity'],rt['package'],ph['qualification'],stat['package']):bind(source)
    assert obs['guardVerified'] and not comp.get('visitDiagnostics') and not comp['uiApproval'] and ph['result']=='no-material-trigger' and ph['guardVerified'] and len(ph['pairs'])==2 and all(p['roi']['changedPixels']==0 for p in ph['pairs']);assert stat['result']=='PASS-STATIC-ONLY' and not stat['issues'] and stat['canonical200']==178 and stat['standalone404AndErrorCases']==9 and stat['actual404Status']==404 and stat['redirects']==398 and stat['expectedPricingFragments']==84; assert seo['robots']['byteExact'] and len(seo['sitemaps'])==3 and all(v['byteExact'] for v in seo['sitemaps'].values())
    assert rt['allChecksPass'] and rt['guardPassed'] and len(rt['cases'])==178 and rt['coverage']['observedOnWirePrimaryCount']==177 and rt['coverage']['observedPackageBytesPrimaryCount']==1 and not rt['coverage']['issues'];assert [(z['case'],z['status']) for z in ref['cases'] if z['status']!='pass']==[('path:/services/flutter-app-development/','fail')] and flutter['guardPassed'] and flutter['allChecksPass'] and [x['case'] for x in flutter['cases']]==['path:/services/flutter-app-development/'];assert ws['pass'] and ws['bothFirstDocumentsProven'] and len(ws['actual']['rows'])==8 and all(x['ok'] for x in ws['actual']['rows']);assert cold['pass'] and len(cold['comparisons'])==7 and all(z['pass'] for z in cold['comparisons']);assert not iso['ok'] and not iso['guardrails']['noUnexpectedConsole'] and iso['scopedD1Verified'] and all(iso['proofChecks'].values()) and len(iso['cases'])==13 and all(z['status']=='pass' for z in iso['cases']) and iso['booking']['ok'] and iso['booking']['count']==7 and iso['persistedD1']['totals']=={'assistant_leads':1,'assistant_bookings':0,'assistant_notifications':0} and 'consent' not in iso['requested']
    rows={x['key']:x for x in comp['pairs']};counts=collections.Counter(x['outcome'] for x in rows.values());assert set(LABEL)==set(obs['routes']) and len(rows)==len(comp['pairs'])==69 and counts['observed-difference']==comp['counts']['observed-difference']==38 and counts['no-difference-detected']==31 and not comp['counts']['unmatched'] and all(not z.get('fieldDifferences') and not z['issues'] for z in rows.values()) and len(comp['sheets'])==18
    assert obj(OLD/'observations.json')['qualification']['revision']==OLDREV and obj(OLD/'comparison.json')['counts']=={'unmatched':0,'observed-difference':37,'no-difference-detected':32}
    raw={};embedded={};sources=[]
    for key,row in rows.items():
        for role,rel in zip(('reference','scratch'),row['shots'],strict=True):
            data,digest=select_image(VIS,obs['samples'][role][key],rel);assert rel.split('/')[0]==role+'-'+key.split('/')[0];raw[rel]=digest
            if key in KEYS:embedded[(key,role)]=data
    assert len(raw)==138
    css='*{box-sizing:border-box}html{scroll-behavior:auto}body{font:16px/1.55 system-ui,sans-serif;color:#161c2b;background:#fff;margin:0}main{max-width:1120px;margin:auto;padding:24px clamp(14px,4vw,48px) 50px}h1{line-height:1.12;font-size:clamp(30px,5vw,56px);margin:.32em 0}h2{font-size:1.55em;margin:1.35em 0 .3em}h3{font-size:1.17em;margin:1em 0 .2em}p{max-width:85ch;margin:.5em 0}a{color:#18399b}a:focus-visible,summary:focus-visible{outline:3px solid #364ffc;outline-offset:4px}nav{display:flex;gap:8px 18px;flex-wrap:wrap}nav a{padding:4px 2px}section{border-top:1px solid #c8cfdf;margin-top:1.2rem;padding-top:.15rem}.eyebrow{font-weight:650;color:#41506a;font-size:.9rem}.notice{background:#f4f6fc;padding:12px 16px;border-left:4px solid #384ac0}.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}figure{margin:8px 0}figcaption{font-size:.94rem;font-weight:650}img{width:100%;height:auto;display:block}.sheet{max-width:880px}summary{cursor:pointer;padding:8px 0;color:#1c367a;font-weight:650}details{margin:8px 0}code{overflow-wrap:anywhere;font-size:.9em}table{border-collapse:collapse;width:100%}td,th{text-align:left;vertical-align:top;padding:6px 12px 6px 0;border-bottom:1px solid #e2e6ee}footer{margin-top:2em;color:#424c60}@media(max-width:640px){.two{grid-template-columns:1fr}td,th{padding:4px;font-size:.9em}}@media print{details{display:block}nav{display:none}h2{break-after:avoid}}'
    parts=['<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>NasyrTech · Astro QA · 048d129</title><style>'+css+'</style></head><body><main id="top"><header><div class="eyebrow">NasyrTech · Local migration QA · November 28, 2026</div><h1>Astro migration: what matches, what is still open</h1><p class="notice"><strong>Release on hold.</strong> The corrected Astro package passed every canonical-page interaction and all seven first pricing choices. This is local QA evidence, not a speed result, a signed visual decision, or a deployment.</p></header>','<nav aria-label="Review sections"><a href="#proof">Test results</a><a href="#priority">Largest visual differences</a><a href="#sheets">All 18 comparison sheets</a><a href="#limits">Open decisions</a></nav>', '<section id="proof"><h2>Test results</h2><table><thead><tr><th>Check</th><th>What was observed</th></tr></thead><tbody>']
    checks=[('Cold pricing','All seven first category choices opened the same featured quote and price on the original and on Astro while the Astro pricing component was held back. Website Design → Complete was $2,499. The matrix followed actual links; it submitted no forms.'),('Conversion','In a separate run, the Toronto Website Design / Complete form returned HTTP 201 on one attempt. Readback from the fresh test database found exactly one matching lead, zero bookings and zero notifications. No live lead or revenue.'),('Worksheet','All eight real gestures passed. Ctrl-click and middle-click opened the correct first contact document and retained the edited note. The two previously failing same-URL replacement controls were rejected.'),('Routes and publication','178 canonical pages returned 200; 398 redirects and nine real 404 cases verified. Robots and three sitemaps were byte-exact. All 84 frozen pricing fragments and 575 protected files matched. The Astro browser test passed all 178 per-page cases. Of those primary documents, 177 went over browser HTTP; API Integrations used one independently GET-verified, byte-identical local document. The original full sweep had one Flutter button failure; a separate unchanged one-route replay passed.'),('Visitor suite','All 13 selected journeys and seven offline booking contract tests passed, but the overall suite exited 2. The strict console guard recorded 26 denied analytics-reader loads and three responses from intentionally disconnected booking endpoints. No uncaught page error. Affirmative analytics consent was not part of this run.'),('Visual comparison','Six representative routes, three viewports (390, 768, 1440 px), normal motion on. 69 of 69 reference/Astro pairs matched the requested observation state: 31 with no difference detected, 38 with some raster difference; no recorded field differences or missing pairs. Visual collection exited 1. Differences are retained, not waived.'),('Desktop service photo','The original full-frame capture differed. Two additional fresh, settled pairs had identical unregistered photo-region pixels (875 × 473) and the same measured edge and laptop-bezel positions. That resolves the repeatable settled-photo concern only; it does not certify the entire page.')]
    for name,text in checks:parts.append('<tr><th scope="row">'+esc(name)+'</th><td>'+esc(text)+'</td></tr>')
    parts.extend(['</tbody></table></section>','<section id="priority"><h2>Look here first</h2><p>These full-resolution pairs are copied from the original capture. The intro logo, work section and workflow ring are moving elements. A single frame does not establish that their timing is correct or incorrect. The desktop gallery pair below is the original trigger, not a substituted settled frame.</p>'])
    for key in KEYS:
        row=rows[key];parts.append('<details><summary>'+esc(key)+' — '+format(row['pixels']['pixelsOver16'],',')+' pixels over 16</summary><div class="two">')
        for role,caption in [('reference','Original'),('scratch','Astro')]:parts.append('<figure><figcaption>'+caption+'</figcaption>'+picture(embedded[(key,role)],'png',caption+' full capture: '+key,'loading="lazy"')+'</figure>')
        parts.append('</div></details>')
    parts.append('</section><section id="sheets"><h2>All comparison sheets</h2><p>Each row is one visitor state. Left: original. Middle: Astro. Right: amplified absolute pixel differences (not the website). Original screenshots were not shifted or resampled for the comparison.</p><nav aria-label="Route sheets">'+''.join('<a href="#r-'+k+'">'+esc(v)+'</a>' for k,v in LABEL.items())+'</nav>')
    for slug,title in LABEL.items():
        parts.append('<h3 id="r-'+slug+'">'+esc(title)+' · <code>'+esc(obs['routes'][slug])+'</code></h3>')
        for w in (390,768,1440):
            sheet=f'{w}-{slug}-sheet.jpg'; assert sheet in comp['sheets'];p=VIS/sheet;b=p.read_bytes();assert b.startswith(b'\xff\xd8\xff');m=[x for key,x in rows.items() if key.startswith(f'{w}/{slug}/')];num=sum(z['outcome']=='observed-difference' for z in m);sources.append((sheet,sha(b)));parts.append('<details><summary>'+str(w)+' px · '+str(len(m))+' states · '+str(num)+' with detected pixel differences</summary>'+picture(b,'jpeg',title+' at '+str(w)+' pixels: original, Astro and difference sheet','class="sheet" loading="lazy"')+'</details>')
    parts.append('</section><section id="limits"><h2>What still blocks delivery</h2><p>The console gate remains red. No affirmative analytics test was authorized; no equivalent result is inferred from the synthetic lead or an offline safety check. Visual acceptance and matched five-run mobile benchmarks are outstanding. A fresh independent installation, reproducible rebuild and restart/rollback are not yet certified; storage remains constrained. No GitHub push, public collection, deployment or change to the original site.</p><details><summary>Historical batch: preserve all three failures</summary><p>Earlier commit <code>6725852</code>, not these images: isolated journey process exited 2 despite 13 selected passes because of console errors. Worksheet wrapper exited 1: a lock banner preceded eight valid JSON rows, and that earlier verifier could mistake a replacement document for the first. Visual process exited 1: homepage height matched at three widths; 69 pairs, 37 differing, 32 with no difference detected, zero unmatched. The green component counts did not constitute approval.</p></details></section>')
    parts.append('<footer><p><strong>Identities:</strong> original <code>'+esc(ref['package']['sourceRevision'])+'</code><br>Astro <code>'+REV+'</code><br>Build <code>'+BID+'</code></p><p>Captured on loopback. All 18 sheets and eight full-size stills are embedded. This file has no scripts, forms, external fonts, network images, or tracking.</p><a href="#top">Back to top</a></footer></main></body></html>')
    report=''.join(parts);g=AssetGuard();g.feed(report);g.close();assert len(g.ids)==len(set(g.ids)) and set(g.links)<=set(g.ids) and collections.Counter(g.images)==collections.Counter([s for _,s in sources]+[sha(v) for v in embedded.values()])
    meta={'scope':'Corrected build; review material only, not signed acceptance.','revision':REV,'buildId':BID,'visualRun':VIS.name,'htmlSha256':sha(report.encode()),'pngCount':len(raw),'selectedPngs':raw,'sheets':dict(sources),'counts':comp['counts'],'independentSettledPhoto':ph['result'],'inputs':[{'path':v.relative_to(PROJECT).as_posix(),'sha256':sha(v.read_bytes())} for v in (VIS/'comparison.json',VIS/'observations.json',PHOTO,ROUTES,REF,FLUTTER,COLD,WS,ISO,PUB/'summary.json',PUB/'seo-discovery.json')]}
    if a.check:
        assert OUTPUT.read_bytes()==report.encode('utf8') and obj(MAN)==meta
    else:
        assert not OUTPUT.exists() and not MAN.exists();assert shutil.disk_usage(HERE).free-len(report.encode())-100000>1342177280
        with OUTPUT.open('x',encoding='utf8',newline='\n') as fp:fp.write(report)
        with MAN.open('x',encoding='utf8',newline='\n') as fp:json.dump(meta,fp,indent=2);fp.write('\n')
    print(('VERIFIED' if a.check else 'CREATED'),OUTPUT,'pairs:',len(rows),'pinned PNGs:',len(raw),'sheets:',len(sources),'embedded pictures:',len(g.images),'no external assets; bytes:',len(report.encode()),'SHA-256:',meta['htmlSha256'])
if __name__=='__main__':main()
