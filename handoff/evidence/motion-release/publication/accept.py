"""NT-ASTRO-1128: read-only static publication gate. This program never promotes or starts a preview."""
import argparse,collections,json,re,sys
from pathlib import Path
import publication_gate as g
import publication_http as w
import publication_semantic as s
H=g.HERE;R=g.ROOT
ARCH={'original':('original-20261128T075022614643Z','6428eafb3c5969df1d960b13fbb2e5f5324a98e1e565e4956cc1d8282f4a9a64','3692af1e010ad0f6fca19a3bda1c3460e38297e6392be434b2a8d9e4a1b37938'),'interim':('interim-20261128T075122491999Z','8ed47dab972658668bff1856096d83b6d7407c8202ce546f08b3c05c8b21fb9f','7d599311e2ff5f7e53269021e3b1e785a814a50602b57f58582e46fe40471fe2')}
LIMIT='Static local publication only. Not a release decision, browser/JS or motion check, interaction/consent/provider test, load measurement, production crawl, deployment, or permission to promote.'
def arch(role):
 n,wire,docs=ARCH[role];wp=H/'runs'/n/'http.json';sp=H/'controls'/(role+'-projection.json');g.need(g.dh(wp)==wire and g.dh(sp)==docs,'qualified control changed: '+role);return wp,sp

def verify_run(d):
 d=Path(d).resolve(strict=True);g.need(d.is_relative_to(H/'runs') and d.parent==H/'runs','not an owned run directory');m=g.load(d/'SHA256SUMS.json');g.need(set(m)=={p.name for p in d.iterdir() if p.name!='SHA256SUMS.json'} and all(re.fullmatch(r'[A-Za-z0-9_.-]+\.json',n) and g.dh(d/n)==h for n,h in m.items()),'report hash/file-set verification failed');return m
def seal(d):
 files=sorted(p for p in d.iterdir() if p.is_file());w.put(d/'SHA256SUMS.json',{p.name:g.dh(p) for p in files});return verify_run(d)
def out(d,name,x):w.put(d/(name+'.json'),x)

def wire_check(role,files,identity,d,wire,origwire):
 specs=w.spec(files);rows=wire['rows'];exp={g.red(k):v for k,v in specs.items()};g.need(wire['package']==identity and wire['role']==role and wire['listenerBefore']==wire['listenerAfter'] and set(rows)==set(exp) and len(rows)==wire['requestCount']==wire['expectedRequests'],'wrong/stale HTTP coverage, process or identity');diff=[];orig=origwire['rows'];scope=[]
 for u,x in exp.items():
  a=rows[u];n=x['diskFile'];c=[]
  for k,v in [('status',x['status']),('expectedStatus',x['status']),('location',x['location']),('expectedLocation',x['location']),('method',x['method']),('kind',x['kind'])]:
   if a[k]!=v:c.append(k)
  if n and (files.get(n)!=a['diskSha256'] or files.get(n)!=a['bodySha256']):c.append('disk/body SHA256')
  if x['method']=='HEAD' and (a['bytes'] or a['bodySha256'] is not None):c.append('HEAD body')
  if x['kind'] not in ('framework','pricing-fragment'):
   if u not in orig:c.append('missing current original receipt')
   else:
    for k in ('method','status','location','mime','relevantHeaders'):
     if orig[u][k]!=a[k]:c.append('vs current original '+k)
  if c:diff.append({'path':u,'differences':c})
  if x['status']==404:scope.append({'path':u,'purpose':x['kind'],'status':a['status'],'sha256':a['bodySha256'],'matchesStandalone404':a['bodySha256']==files['404.html'],'differsFromHome':a['bodySha256']!=files['index.html']})
 g.need(len(scope)==9,'missing error/404 cases');return {'drift':diff,'captureIssues':wire['issues'],'server5xx':wire['worker5xxCount'],'404Cases':scope,'headOnlyPublicInbox':rows['/assistant-inbox/'],'statuses':wire['statuses'],'countsByMethod':wire['methods'],'requests':len(rows),'priorBodyReceiptCount':wire['historicalActiveBodyReceiptsRechecked']}

def inventory_pair(ref,files):
 f1=s.protected(ref);f2=s.protected(files);g.need(len(f1)==575,'wrong protected baseline');d=s.old.differences(f1,f2);m={g.red(n):{'original':f1.get(n),'candidate':f2.get(n),'servedAs':('not public: HTTP 404 required' if n in g.CONFIG else 'same public URL, HTTP 200 and exact body required')} for n in sorted(set(f1)|set(f2))};return {'originalCount':len(f1),'candidateCount':len(f2),'byteAndNameMatches':sum(f2.get(k)==v for k,v in f1.items()),'diff':{k:[g.red(n) for n in v] for k,v in d.items()},'files':m}

def qualified(args):
 role=args.control or 'final';pkg=Path(args.package).absolute() if args.package else {'original':g.ORIGPKG,'interim':g.INTPKG,'pricing-disk':g.FIXPKG}.get(role);origin=args.origin or {'original':'http://127.0.0.1:4873','interim':'http://127.0.0.1:4871'}.get(role);g.need(pkg is not None and (origin is not None or role=='pricing-disk'),'both --origin and --package are required for final');
 if role!='pricing-disk':g.port_for(role,origin)
 else:g.need(not origin,'disk control accepts no origin')
 g.need(not args.assemble_recorded or role in ARCH,'archived readback forbidden for final');d=H/'runs'/ARCH[role][0] if args.assemble_recorded else w.run_dir(role);g.need(not (d/'summary.json').exists(),'refusing to overwrite a completed run');print('Evidence:',d,flush=True)
 try:
  g.pins();ref=g.original();files,i=g.package(role,pkg,origin);client=pkg/'client';w.validate_inventory(files,client)
  for k,v in [('sourceRevision',args.expect_revision),('buildId',args.expect_build)]:
   if v:g.need(re.fullmatch('[0-9a-f]{'+str(40 if k=='sourceRevision' else 64)+'}',v) and i.get(k)==v,'operator pin mismatch: '+k)
  inv=inventory_pair(ref,files);out(d,'protected-assets',inv);native=g.pricing(client,files,role in ('final','pricing-disk'));native['files']={n:{'sha256':h,'sri':'sha256-'+g.base64.b64encode(bytes.fromhex(h)).decode()} for n,h in files.items() if n.startswith(g.PFX)};out(d,'generated-pricing-fragments',native);issue=[]
  if any(inv['diff'].values()):issue.append('protected-public-file names/bytes')
  neg=s.negative(client,files);out(d,'negative-controls',neg)
  if role=='pricing-disk':
   price=s.extract((client/'pricing/index.html').read_text(encoding='utf8'));base=s.extract((g.ORIGPKG/'client/pricing/index.html').read_text(encoding='utf8'));drift=s.old.compare_doc(base,price)
   if drift:issue.append('pricing 23-field document drift');
   result={'role':role,'result':'FAIL' if issue else 'PASS-DISK-CONTROL-NOT-DELIVERY','scope':'Known independently reviewed pricing-only WIP; exact names/bytes and SRI, 3 real native plan links per fragment and 1 pricing document; NO HTTP or visitor/motion claim.','package':i,'protectedNameByteMatches':inv['byteAndNameMatches'],'pricingPageFieldsCompared':len(s.FIELDS),'pricingPageDifferences':drift,'pricingFragments':native['count'],'requests':0,'issues':issue,'checkedUTC':w.now()};out(d,'summary',result);seal(d);return result
  refhttp,refdoc=arch('original');originalwire=g.load(refhttp);a=g.load(refdoc);g.need(a['identity']['packageSha256']==g.SEAL and originalwire['package']['packageSha256']==g.SEAL,'invalid original control')
  if args.assemble_recorded:
   wirepath,docpath=arch(role);wire=g.load(wirepath);b=g.load(docpath);g.need(b['identity']==i,'stale disk projection');g.need(g.listener(role,origin,pkg)==wire['listenerAfter'],'retained control no longer mounted')
  else:
   wire=w.capture(role,pkg,origin,files,i,d);b=s.analyze_client(client,files);b['identity']=i;out(d,'document-projection',b)
  g.need(all(y['fileSha256']==files[g.htmlfile(t)] for t,y in b['records'].items()) and all(y['fileSha256']==ref[g.htmlfile(t)] for t,y in a['records'].items()),'stale semantic document projection');http=wire_check(role,files,i,d,wire,originalwire);out(d,'worker-and-http',http)
  redirects={t:{'method':m,'expectedStatus':status,'expectedLocation':loc,'observedStatus':wire['rows'][t]['status'],'observedLocation':wire['rows'][t]['location'],'class':kind} for t,(m,status,loc,kind) in w.aliases().items()};out(d,'redirects',{'historical':396,'newArticle':2,'followed':0,'list':redirects});routes=[{'path':t,'expectedStatus':200,'observedStatus':wire['rows'][t]['status'],'originalBodySha256':a['records'][t]['fileSha256'],'candidateBodySha256':wire['rows'][t]['bodySha256'],'originalSemanticsSha256':a['records'][t]['semanticSHA256'],'candidateSemanticsSha256':b['records'][t]['semanticSHA256']} for t in g.route_list()];out(d,'routes',{'manifestOriginalSha256':g.MANIFEST,'manifestCandidateSha256':files['route-manifest.json'],'orderedCanonicals':routes,'standalone404':http['404Cases']});
  sem,imp,styles,hints=s.compare_docs(a,b);sem.update(originalFieldProjection={'path':refdoc.relative_to(H).as_posix(),'sha256':g.dh(refdoc)},candidateFieldProjection=({'path':docpath.relative_to(H).as_posix(),'sha256':g.dh(docpath)} if args.assemble_recorded else {'path':(d/'document-projection.json').relative_to(H).as_posix(),'sha256':g.dh(d/'document-projection.json')}));out(d,'semantic-diff',sem);seo=s.discovery(client,files);out(d,'seo-discovery',seo)
  ga={n:v for n,v in ref.items() if g.GEN.fullmatch(n)};gb={n:v for n,v in files.items() if g.GEN.fullmatch(n)};framework={'originalCount':len(ga),'candidateCount':len(gb),'originalFiles':ga,'candidateFiles':gb,'fileDifferences':s.old.differences(ga,gb),'perRouteResourceOrStyleChanges':styles,'otherImplementationDifferences':imp,'note':'JS/CSS deltas isolated, not equivalence claims. Changed URLs are not a protected asset waiver. Active candidate framework files are all HTTP-hash checked; old absent URLs are not independently requested.'};out(d,'framework-differences',framework);out(d,'loading-hint-differences',{'affectedDocuments':len(hints),'byDocument':hints,'fontImagePreloadIsGating':True,'preconnectAndOtherHintChangesAreReportedNotMeasured':True});
  refs={k:b[k] for k in ('missingReferencedLocalAssets','unresolvedInternalPages','unresolvedLocalFragments','uniqueReferencedLocalAssets','assetCoverage','externalResourceHostsNotFetched','mediaTagCounts')};out(d,'media-and-references',refs)
  if http['drift'] or http['captureIssues'] or http['server5xx'] or any(not (x['matchesStandalone404'] and x['differsFromHome']) for x in http['404Cases']):issue.append('HTTP body/status/header/404 or Worker errors')
  if sem['differences'] or sem['candidateIndependentSeoErrors'] or sem['originalIndependentSeoErrors']:issue.append('semantic/SEO contract')
  if not (seo['robots']['byteExact'] and all(v['byteExact'] for v in seo['sitemaps'].values())):issue.append('SEO file bytes')
  if refs['missingReferencedLocalAssets'] or refs['unresolvedInternalPages'] or refs['unresolvedLocalFragments']:issue.append('missing local asset, page or fragment')
  files2,i2=g.package(role,pkg,origin);g.need(i==i2 and files==files2 and g.listener(role,origin,pkg)==wire['listenerAfter'],'package or live listener changed by end of gate');status='FAIL' if issue else ('PASS-STATIC-ONLY' if role=='final' else 'PASS-CONTROL-NOT-DELIVERY');result={'result':status,'role':role,'scope':LIMIT,'package':i,'origin':origin,'checkedUTC':w.now(),'sourceOfHttp':'fresh complete sweep' if not args.assemble_recorded else 'qualified immutable real capture from this control session; process/manifest revalidated','httpReceiptSha256':g.dh(d/'http.json'),'reference':{'revision':g.REV,'seal':g.SEAL,'HTTPReceiptSha256':g.dh(refhttp),'recheckedHistoricalCurrentBodies':originalwire['historicalActiveBodyReceiptsRechecked']},'canonical200':sum(r['observedStatus']==200 for r in routes),'actual404Status':wire['rows'][g.NF]['status'],'standalone404AndErrorCases':len(http['404Cases']),'redirects':len(redirects),'requests':http['requests'],'worker5xx':http['server5xx'],'semanticFields':len(s.FIELDS),'semanticDocuments':sem['comparedDocuments'],'semanticDocumentMatches':sem['semanticMatches'],'protectedNameByteMatches':inv['byteAndNameMatches'],'protectedFiles':inv['originalCount'],'protectedServed200':sum(r['kind']=='protected-asset' and r['status']==200 for r in wire['rows'].values()),'nonPublicServingConfigs404':sum(r['kind']=='nonpublic-serving-config' and r['status']==404 for r in wire['rows'].values()),'expectedPricingFragments':native['count'],'frameworkFiles':[len(ga),len(gb)],'loadingHintChangedDocuments':len(hints),'negativeControls':list(neg),'staticMarkupTotals':b['counts'],'missingReferencedLocalAssets':len(refs['missingReferencedLocalAssets']),'captureIntervalUTC':wire['checkedUTC'],'issues':issue,'budget':w.space()};out(d,'summary',result);seal(d);return result
 except Exception as exc:
  if not(d/'blocked.json').exists():out(d,'blocked',{'result':'BLOCKED','role':role,'error':str(exc),'noDeliveryClaim':True,'atUTC':w.now()})
  raise

def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--origin',help='http://127.0.0.1:4871 or an approved 49152–65535 port');ap.add_argument('--package',help='absolute immutable .astro-local/<review UUID>/package');ap.add_argument('--expect-revision');ap.add_argument('--expect-build');ap.add_argument('--control',choices=['original','interim','pricing-disk'],help='never accepted as delivery');ap.add_argument('--verify',metavar='OWNED_RUN_DIRECTORY',help='offline independent file-set/SHA256 verification');ap.add_argument('--assemble-recorded',action='store_true',help=argparse.SUPPRESS);args=ap.parse_args()
 try:
  if args.verify:
   m=verify_run(Path(args.verify));print('VERIFIED',len(m),'evidence files');return 0
  x=qualified(args);print(x['result'],json.dumps({k:x[k] for k in ('role','canonical200','redirects','requests','semanticDocumentMatches','protectedNameByteMatches','expectedPricingFragments','issues') if k in x}),flush=True);return int(bool(x['issues']))
 except (ValueError,KeyError,TypeError,OSError,RuntimeError,AssertionError,UnicodeError) as e:print('BLOCKED:',e,file=sys.stderr);return 2
if __name__=='__main__':raise SystemExit(main())
