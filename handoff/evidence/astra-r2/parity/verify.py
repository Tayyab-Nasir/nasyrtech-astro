"""NasyrTech public parity gate. Exit 0 exact gate, 1 differences, 2 blocked. Python 3.9+."""
import argparse, collections, concurrent.futures as cf, datetime, gzip, json, os, re, sys
from pathlib import Path
from freeze import HERE,DIST,SOURCE,PROJECT,digest,dump,file_class,record,walk,SITEMAPS,SECRET_CONTENT
from markup_snapshot import G,UNKNOWN,load,read_page,xml_data
from local_http import observe,safe_target,probes
from parity import extract,sig
CANDIDATE=PROJECT/'site/dist/client'
ABSENT=object()

def brief(v):
    if v is ABSENT:return '<missing>'
    if isinstance(v,(dict,list)):return {'length':len(v),'sha256':sig(v)}
    if isinstance(v,str) and len(v)>200:return v[:200]+'…'
    return v

def first(a,b,path=''):
    if isinstance(a,dict) and isinstance(b,dict):
        for k in sorted(set(a)|set(b)):
            x=a.get(k,ABSENT);y=b.get(k,ABSENT)
            if x!=y:return first(x,y,path+'/'+k)
    if isinstance(a,list) and isinstance(b,list):
        for i,(x,y) in enumerate(zip(a,b)):
            if x!=y:return first(x,y,path+'/'+str(i))
        i=min(len(a),len(b));return path+'/'+str(i),brief(a[i] if i<len(a) else ABSENT),brief(b[i] if i<len(b) else ABSENT)
    if isinstance(a,str) and isinstance(b,str) and max(len(a),len(b))>200:
        i=next((j for j,(x,y) in enumerate(zip(a,b)) if x!=y),min(len(a),len(b)));return path+'@char'+str(i),a[max(0,i-45):i+90],b[max(0,i-45):i+90]
    return path,brief(a),brief(b)

def fields_diff(target,a,b):
    ds=[]
    for k in sorted(set(a)|set(b)):
        x=a.get(k,ABSENT);y=b.get(k,ABSENT)
        if k=='jsonld' and isinstance(x,list) and isinstance(y,list):
            from ld_contract import fingerprint
            # JSON serialization distinguishes true from 1; reordered keys, independent blocks, top-level anonymous graphs and RDF value-set ordering are not copy changes.
            if x==y and sig(x)==sig(y):continue
            x,y=fingerprint(x),fingerprint(y)
        if x!=y:
            ptr,before,after=first(x,y);d={'target':target,'field':k,'first_difference':ptr,'expected':before,'actual':after}
            if isinstance(x,(dict,list,str)) and isinstance(y,(dict,list,str)):d['lengths']=[len(x),len(y)]
            ds.append(d)
    return ds

def tag(ds,group):return [dict(d,group=group) for d in ds]

def check_page(arg):
    route,path,idx=arg;expected=read_page(route,{route:idx});raw=path.read_bytes()
    if SECRET_CONTENT.search(raw):raise ValueError('Potentially sensitive public HTML; no content recorded: '+route)
    actual=extract(raw.decode('utf8'))
    return route,tag(fields_diff(route,expected,actual),'source-markup')

def gc_files():
    fixed=['freeze.json','build-files.json','source-files.json','rights-index.json','rights.zip','pages-index.json','styles.json','discovery.json','runtime.json']
    return {n:digest(G/n) for n in fixed}

def seal():
    if (G/'seal.json').exists():raise ValueError('Cannot replace sealed receipt')
    freeze=load(G/'freeze.json');idx=load(G/'pages-index.json');runtime=load(G/'runtime.json')
    for n,h in freeze['sealed'].items():
        if digest(G/n)!=h:raise ValueError('Changed source receipt: '+n)
    for v in idx.values():
        if digest(G/v['snapshot'])!=v['snapshot_sha256']:raise ValueError('Changed semantic receipt')
    if len(idx)!=len(freeze['routes'])+1 or not runtime['observations']:raise ValueError('Incomplete source capture')
    hashes=gc_files();dump(G/'seal.json',{'files':hashes,'index_digest_algorithm':'sha256','pages_verified':len(idx),'utc':datetime.datetime.now(datetime.timezone.utc).isoformat()});print('Golden receipt sealed:',digest(G/'seal.json'))

def check_seal():
    se=load(G/'seal.json');actual=gc_files()
    if se['files']!=actual:raise ValueError('Sealed golden metadata changed')
    idx=load(G/'pages-index.json')
    for route,entry in idx.items():
        if digest(G/entry['snapshot'])!=entry['snapshot_sha256']:raise ValueError('Sealed page changed: '+route)
    return idx

def gate(dist,port,report,overlay=None):
    dist=Path(dist).resolve();idx=check_seal();fr=load(G/'freeze.json');files=load(G/'build-files.json');base=load(G/'runtime.json');discovery=load(G/'discovery.json')
    report=Path(report)
    # Output files can only live directly in this evidence run directory, never in either source.
    if report.name!=str(report) or not re.fullmatch(r'[\w.-]+\.json',report.name):raise ValueError('Report must be a plain .json basename')
    if (dist,port) not in {(DIST.resolve(),4870),(CANDIDATE.resolve(),4871)}:raise ValueError('Dist/port pair is not an approved original or candidate')
    if dist not in {DIST,CANDIDATE}:raise ValueError('Linked target root refused')
    if dist==CANDIDATE and not re.fullmatch(r'candidate(?:[-.][\w.-]+)?\.json',report.name):raise ValueError('Candidate report must be candidate.json or candidate-<label>.json')
    if dist==DIST and ((overlay is None and report.name!='golden-self-compare.json') or (overlay is not None and report.name!='known-failure.json')):raise ValueError('Original must not be labeled as a candidate')
    reports=HERE/'reports';reports.mkdir(exist_ok=True);rd=reports/report
    if not dist.is_dir():
        import socket
        try:
            with socket.create_connection(('127.0.0.1',port),timeout=2):listens=True
        except OSError:listens=False
        dump(rd,{'result':'BLOCKED','reason':'Candidate dist/client is not built','dist':str(dist),'port':port,'listening':listens,'candidate_accepted':False,'utc':datetime.datetime.now(datetime.timezone.utc).isoformat()});print('BLOCKED: candidate dist/client absent;',rd);return 2
    routes={r:v['file'] for r,v in fr['routes'].items()};routes[UNKNOWN]='404.html'
    pathmap=dict(walk(dist))
    if overlay is not None:
        overlay=Path(overlay).resolve()
        if dist!=DIST.resolve() or report.name!='known-failure.json' or overlay.parent!=HERE or not overlay.name.startswith('negative-control-'):raise ValueError('Overlay is allowed only for a confined original-build negative control')
        overridden=dict(walk(overlay)); allowed={'index.html','downloads/workflow-pilot-scorecard.csv'}
        if set(overridden)!=allowed or any(os.path.samefile(p,pathmap[r]) or p.stat().st_nlink!=1 for r,p in overridden.items()):raise ValueError('Fixture must contain independent copies of the two approved public files')
        pathmap.update(overridden)
    actual={rel:{'kind':file_class(rel),**record(p)} for rel,p in pathmap.items()}
    ds=[];html_change=[];page_jobs=[];missing=[];extra=[];changed=[]
    rights=load(G/'rights-index.json');protected=0;srcroot=dist.parent.parent
    for rel,expected in rights.items():
        if rel.startswith('src/'):continue # Source implementation provenance only. Rendered labels/credits are separately hard-gated.
        protected+=1;p=(srcroot/rel).resolve()
        if srcroot not in p.parents:raise ValueError('Rights input escapes source root')
        observed=digest(p) if p.is_file() else None
        if expected['sha256']!=observed:ds+=tag(fields_diff(rel,{'sha256':expected['sha256']},{'sha256':observed}),'source-rights-design')
    for rel in sorted(files.keys()|actual.keys()):
        golden=files.get(rel);candidate=actual.get(rel);k=(golden or candidate)['kind']
        if not golden or not candidate:
            (extra if not golden else missing).append(rel);ds+=tag(fields_diff('/'+rel,{'presence':bool(golden)},{'presence':bool(candidate)}),'inventory:'+k);continue
        if golden['sha256']!=candidate['sha256']:
            if k=='html':html_change.append(rel) # HTML byte changes are reported; the DOM and served candidate bytes are the gates.
            else:
                changed.append(rel);ds+=tag(fields_diff('/'+rel,{'sha256':golden['sha256']},{'sha256':candidate['sha256']}),'asset-bytes:'+k)
    for route,rel in routes.items():
        if rel in actual:page_jobs.append((route,pathmap[rel],idx[route]))
    for name in SITEMAPS:
        if name in actual:
            try:observed=xml_data(dist/name)
            except Exception as e:observed={'parse_error':type(e).__name__}
            ds+=tag(fields_diff('/'+name,{'entries':discovery['sitemaps'][name]},{'entries':observed}),'sitemap-semantics')
    if 'robots.txt' in actual:ds+=tag(fields_diff('/robots.txt',{'lines':discovery['robots']},{'lines':(dist/'robots.txt').read_text(encoding='utf8').splitlines()}),'robots-directives')
    # A different HTML implementation is allowed if its actual semantic invariants remain identical.
    for _,errors in map(check_page,page_jobs):ds.extend(errors)
    required=base['specs']; specs=dict(required)
    # Probe new distributables as well, including unexpected generated routes; never read administrative APIs.
    for rel in extra:
        kind=actual[rel]['kind']
        if kind=='html':
            if rel.endswith('/index.html'):target='/'+rel[:-len('index.html')]
            else:target='/'+rel
            safe_target(target);specs.setdefault(target,{'kind':'extra-html','expected_status':200,'file':rel,'expected_location':None,'method':'GET'})
        else:
            generated=probes({rel:actual[rel]},{});m=[(t,s) for t,s in generated.items() if s['file']==rel or s['kind']=='not-public-config'];specs.update(m)
    try:obs=observe(specs,port)
    except OSError as e:
        dump(rd,{'result':'BLOCKED','reason':str(e),'dist':str(dist),'port':port,'disk_differences':ds,'http_not_run':True});print('BLOCKED: no loopback responder;',rd);return 2
    for t,s in specs.items():
        w=obs[t]
        if 'error' in w:ds+=tag(fields_diff(t,{'transport':'ok'},{'transport':w['error']}),'http-transport');continue
        baseline=base['observations'].get(t)
        if baseline:
            keys=['status','location','mime','headers']
            ds+=tag(fields_diff(t,{k:baseline[k] for k in keys},{k:w.get(k) for k in keys}),'http-contract')
        else:ds+=tag(fields_diff(t,{'status':s['expected_status']},{'status':w['status']}),'http-extra')
        rel=s['file'];expected_hash=None
        if rel and rel in actual:expected_hash=actual[rel]['sha256']
        elif s['kind']=='not-public-config' and '404.html' in actual:expected_hash=actual['404.html']['sha256']
        elif not rel and s['method']=='GET' and baseline:expected_hash=baseline['sha256']
        if expected_hash is not None:ds+=tag(fields_diff(t,{'sha256':expected_hash},{'sha256':w.get('sha256')}),'wire-vs-dist')
        if s['method']=='HEAD':ds+=tag(fields_diff(t,{'bytes':0},{'bytes':w['bytes']}),'head-body')
    summary={'result':'FAIL' if ds else 'PASS','golden_commit':fr['commit'],'golden_seal_sha256':digest(G/'seal.json'),'dist':str(dist),'port':port,'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'routes_in_ledger':len(fr['routes']),'html_compared_including_404':len(page_jobs),'golden_build_files':len(files),'candidate_build_files':len(actual),'source_non_html_files':sum(v['kind']!='html' for v in files.values()),'http_requests':len(obs),'status_counts':dict(collections.Counter(str(x.get('status','error')) for x in obs.values())),'difference_count':len(ds),'difference_groups':dict(collections.Counter(d['group'] for d in ds)),'html_byte_changes':len(html_change),'missing_count':len(missing),'extra_count':len(extra),'changed_non_html_count':len(changed)}
    summary.update(source_rights_design_files_checked=protected,source_implementation_provenance_only=len(rights)-protected,simultaneous_http=1,markup_workers=1,fixture_overlay=bool(overlay),purpose='isolated-negative-control' if overlay else ('original-self-compare' if dist==DIST else 'candidate'),candidate_accepted=(dist==CANDIDATE and not ds))
    dump(rd,{'summary':summary,'differences':ds,'html_changed_bytes_semantics_compared':html_change,'missing_files':missing,'extra_files':extra,'changed_non_html':changed,'http_observations':obs});print(json.dumps(summary,ensure_ascii=True,sort_keys=True));print('Report:',rd)
    return 1 if ds else 0

def entry():
    p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(dest='command',required=True)
    sub.add_parser('seal');sub.add_parser('self-test');sub.add_parser('golden-self-compare');q=sub.add_parser('compare');q.add_argument('--dist',type=Path,default=CANDIDATE);q.add_argument('--port',type=int,default=4871);q.add_argument('--report',default='candidate.json')
    q.add_argument('--fixture-overlay',type=Path,default=None,help=argparse.SUPPRESS)
    a=p.parse_args()
    if a.command=='seal':seal();return 0
    if a.command=='self-test':
        import unittest
        suite=unittest.defaultTestLoader.discover(str(HERE),pattern='test_*.py');return 0 if unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful() else 1
    if a.command=='golden-self-compare':return gate(DIST,4870,'golden-self-compare.json')
    return gate(a.dist,a.port,a.report,a.fixture_overlay)
if __name__=='__main__':
    try:sys.exit(entry())
    except (OSError,ValueError,KeyError) as e:print('BLOCKED:',str(e),file=sys.stderr);sys.exit(2)
