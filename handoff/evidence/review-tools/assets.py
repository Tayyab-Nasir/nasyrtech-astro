"""Classify, never waive, the frozen strict verifier's raw JSON. Offline; no browser or HTTP."""
import argparse
from collections import Counter,defaultdict
import json
from pathlib import Path
import re
import sys
from common import PAR,PIN,SEAL,ishash,local,output,readj,relative_name,sha,writej
from requests_audit import browser_hits,page_url,scan_browser,scan_dist

FONT=('.woff2','.woff','.ttf','.otf','.eot')
GENERATED=re.compile(r'^(?:assets|_astro)/[^/]*(?:[.-][A-Za-z0-9_-]{6,})\.(?:m?js|css)(?:\.map)?$')
MEDIA=('.png','.jpg','.jpeg','.gif','.webp','.avif','.svg','.ico','.mp4','.webm','.vtt','.mp3','.ogg','.wav')
LIMIT='A classification or stated intention never changes strict evidence, approves a missing public URL, or establishes visual, interaction, legal or release parity. Browser evidence is bounded to recorded requests; computed URLs, later interactions and unvisited routes may remain unobserved.'


def catalog():
    g=PAR/'golden'; seal=readj(g/'seal.json')
    if sha(g/'seal.json')!=SEAL:raise ValueError('Frozen golden seal SHA-256 changed')
    def load(name):
        if sha(g/name)!=seal['files'][name]:raise ValueError('Bad sealed input: '+name)
        return readj(g/name)
    builds=load('build-files.json');sources=load('source-files.json');rights=load('rights-index.json');runtime=load('runtime.json')
    return builds,{x[7:] for x in sources if x.startswith('public/')},rights,runtime


def kind(path,builds,public):
    lo=path.lower();old=builds.get(path,{}).get('kind')
    if lo.endswith(FONT):return 'protected-font'
    if lo.startswith('downloads/') or old=='download':return 'protected-download'
    if lo.startswith('licenses/') or 'license' in lo or old=='rights-sidecar' or lo.endswith(('.md','.pdf')):return 'protected-rights/document'
    if old in ('image','video-or-captions') or lo.startswith(('images/','videos/')) or lo.endswith(MEDIA):return 'protected-public-media'
    if old=='html' or lo.endswith(('.htm','.html')):return 'protected-route-html'
    if path in public:return 'protected-published-file'
    if (old=='framework-bundle' or (not old and GENERATED.fullmatch(path))) and lo.endswith(('.js','.mjs','.css','.js.map','.mjs.map','.css.map')):return 'generated-implementation'
    return 'protected-other-public'


def validated(raw,builds,rights,runtime):
    s=raw['summary'];ds=raw['differences'];wire=raw['http_observations']
    if s['result'] not in ('PASS','FAIL') or s['golden_commit']!=PIN or s['golden_seal_sha256']!=SEAL or s['golden_build_files']!=len(builds):raise ValueError('Unrecognized strict result, baseline commit, seal or build coverage')
    if not isinstance(ds,list) or not isinstance(wire,dict):raise ValueError('Malformed strict findings/HTTP ledger')
    if len(ds)!=s['difference_count'] or (not ds)!=(s['result']=='PASS') or dict(Counter(d['group'] for d in ds))!=s['difference_groups']:raise ValueError('Strict result/difference counters disagree')
    for d in ds:
        if not {'target','group','field','expected','actual','first_difference'}<=d.keys():raise ValueError('Incomplete strict finding')
    if len(wire)!=s['http_requests'] or not runtime['specs'].keys()<=wire.keys():raise ValueError('Incomplete strict HTTP observations')
    if s['source_rights_design_files_checked']!=sum(not p.startswith('src/') for p in rights) or s['routes_in_ledger']!=177:raise ValueError('Incomplete source-rights or route audit')
    groups={}
    for k,count in [('missing_files','missing_count'),('extra_files','extra_count'),('changed_non_html','changed_non_html_count'),('html_changed_bytes_semantics_compared','html_byte_changes')]:
        paths=raw[k];clean={relative_name(p) for p in paths}
        if len(clean)!=len(paths) or len(clean)!=s[count]:raise ValueError('Strict inventory mismatch: '+k)
        groups[k]=clean
    miss,extra,changed,htmls=groups.values();base=set(builds)
    if (miss|changed|htmls)-base or extra&base or (miss&changed) or (htmls&(miss|changed)) or s['candidate_build_files']!=len(base-miss|extra):raise ValueError('Inconsistent strict inventory sets')
    if sum(r['kind']=='html' and p not in miss for p,r in builds.items())!=s['html_compared_including_404']:raise ValueError('Strict HTML coverage disagrees with missing files')
    fields={(d['target'],d['field'],d['group'].split(':')[0]) for d in ds}
    for p in miss|extra:
        if ('/'+p,'presence','inventory') not in fields:raise ValueError('No raw inventory finding for '+p)
    for p in changed:
        if ('/'+p,'sha256','asset-bytes') not in fields:raise ValueError('No raw byte finding for '+p)
    return s,ds,wire,miss,extra,changed,htmls


def availability(observation,expected):
    if observation is None:return {'state':'not observed','status':None,'serves_original_bytes':None}
    s=observation.get('status');h=observation.get('sha256');same=s==200 and h==expected
    return {'state':('old URL serves original bytes' if same else ('redirect; old bytes not demonstrated' if isinstance(s,int) and 300<=s<400 else ('unavailable or transport failure' if s!=200 else '200 with different/unverified bytes'))),'status':s,'location':observation.get('location'),'mime':observation.get('mime'),'served_sha256':h,'serves_original_bytes':same}


def evidence_category(d,builds,public):
    g=d['group'];target=d['target'];p=target[1:] if target.startswith('/') else target
    if g in ('inventory:framework-bundle','asset-bytes:framework-bundle') and kind(p,builds,public)=='generated-implementation':return 'generated-implementation-review'
    if g.startswith(('inventory:','asset-bytes:')):return kind(p,builds,public) if kind(p,builds,public)!='generated-implementation' else 'protected-unrecognized-strict-kind'
    if g=='source-markup':return 'protected-markup/semantics'
    if g=='source-rights-design':return 'protected-rights/document'
    if g in ('http-contract','wire-vs-dist','http-extra','http-transport','head-body'):return 'protected-http/URL/wire'
    return 'protected-strict-other'


def render(out,r):
    c=r.get('counts',{});md=['# Offline asset review',f"**{r['result']}** · Raw strict result: **{r['strict_result']}** · No acceptance issued.",'',r.get('notice',LIMIT),'',f"Raw source: `{r['raw_path']}`  ",f"SHA-256: `{r['raw_sha256']}`",'']
    if 'strict_summary' in r:
        s=r['strict_summary'];md += [f"{s['golden_build_files']} original / {s['candidate_build_files']} compared build files; {s['html_compared_including_404']} HTML contracts, {s['source_rights_design_files_checked']} rights/design files, {s['http_requests']} strict HTTP probes. Purpose: **{s['purpose']}**.",f"{c['generated_deltas']} generated file deltas; {c['protected_file_deltas']} protected file deltas; {c['protected_findings']} protected strict findings; {c['html_byte_changes']} changed HTML byte streams. The strict HTTP probes are not browser requests.",'']
    for issue in r.get('issues',[]):md.append('- **Evidence gap:** '+issue)
    md+=['','## Build changes (one row per path)','| Operation | File | Classification | Old → new SHA-256 | Intent (not approval) |','|---|---|---|---|---|']
    for d in r.get('file_deltas',[]):md.append(f"| {d['operation']} | `{d['path']}` | {d['category']} | `{d['before_sha256'] or '—'}` → `{d['after_sha256'] or '—'}` | {str(d['stated_intent'] or 'not supplied').replace('|','/')} |")
    if not r.get('file_deltas'):md.append('| — | No file deltas recorded | — | — | — |')
    md+=['','## Old font URLs (separate from byte identity)']
    for f in r.get('font_urls',[]):
        md.append(f"- `/{f['old_path']}`: **{f['old_url']['state']}** (HTTP {f['old_url']['status']}); equal-byte candidate paths: {', '.join('`/'+p+'`' for p in f['equal_digest_candidate_paths']) or 'none demonstrated'}. This does not waive the old URL or MIME contract.")
    if not r.get('font_urls'):md.append('No original font URL removed or changed in this report.')
    for key,title in [('html_reference_audit','Built HTML / JS / CSS'),('browser_request_audit','Captured browser requests')]:
        a=r.get(key,{});md+=['','## '+title,a.get('state','Not evaluated.'),f"HTML files: {a.get('html_files','—')}; JS/CSS files: {a.get('js_css_files','—')}; CDP recordings: {len(a.get('runs',[]))}; request events: {a.get('request_count','—')}; hit rows: {len(a.get('hits',[]))}."]
        for h in a.get('hits',[]):md.append('- `/'+h['deleted_file']+'` ← `'+h.get('source',h.get('recording',''))+'` · '+h.get('evidence','browser request attempt'))
    md+=['','## Strict findings (unaltered records in report.json)']
    for i,d in enumerate(r.get('findings',[]),1):
        v=d['strict'];md.append(f"{i}. `{v['target']}` · `{v['group']}` / `{v['field']}` · {d['category']}")
    if not r.get('findings'):md.append('None recorded'+(' in the completed strict report.' if r['strict_result']=='PASS' else '; an incomplete report is not a pass.'))
    md+=['','## Changed HTML bytes (semantics still governed by the strict report)']+['- `'+p+'`' for p in r.get('html_byte_paths',[])]
    if not r.get('html_byte_paths'):md.append('None reported.')
    (out/'review.md').write_text('\n'.join(md)+'\n',encoding='utf-8');writej(out/'report.json',r)


def run(args):
    path=local(args.raw);out=output(args.out,[path]+[v for v in (args.dist,args.lab,args.intent) if v]);
    try:return evaluate(args,path,out)
    except (OSError,ValueError,TypeError,KeyError,AttributeError) as err:
        r={'schema':1,'result':'BLOCKED — invalid or incomplete input','strict_result':'not validated','exit_code':2,'raw_path':str(path),'raw_sha256':sha(path) if path.is_file() else None,'issues':[str(err)],'candidate_accepted_by_tool':False,'notice':LIMIT};render(out,r);print('BLOCKED:',err,file=sys.stderr);return 2


def evaluate(args,path,out):
    raw=readj(path)
    r={'schema':1,'raw_path':str(path),'raw_sha256':sha(path),'candidate_accepted_by_tool':False,'notice':LIMIT,'issues':[]}
    if raw.get('synthetic_fixture') is True:
        if not getattr(args,'fixture_input',False):raise ValueError('Synthetic control input is not a strict receipt; explicit --fixture-input required')
        r['input_type']='SYNTHETIC CONTROL DATA — NOT A STRICT CHECKER RUN';r['notice']=r['input_type']+'. '+LIMIT
    elif getattr(args,'fixture_input',False):raise ValueError('Fixture mode requires an explicitly marked synthetic input')
    else:r['input_type']='supplied strict verifier receipt (hash linked, not a digital signature)'
    if raw.get('result')=='BLOCKED':
        r.update(result='BLOCKED — strict checker did not finish',strict_result='BLOCKED',issues=[str(raw.get('reason','incomplete strictly verified input'))],blocked_raw=raw,findings=[{'category':'protected/incomplete strict evidence','strict':d} for d in raw.get('disk_differences',[])],exit_code=2);render(out,r);print(r['result']);return 2
    builds,public,rights,runtime=catalog();s,ds,wire,miss,extra,changed,htmls=validated(raw,builds,rights,runtime)
    intended=readj(local(args.intent)) if args.intent else {};existing=set(builds)-miss|extra;origin=f"http://127.0.0.1:{s['port']}"
    if s['port'] not in (4870,4871):raise ValueError('Unrecognized strict loopback origin')
    path_to_url={spec['file']:url for url,spec in runtime['specs'].items() if spec.get('file') and spec['method']=='GET'}
    def url_for(p):return path_to_url.get(p,page_url(p))
    bytes_after={d['target'][1:]:d['actual'] for d in ds if d['group'].startswith('asset-bytes:') and d['field']=='sha256'}
    disk_expected={d['target']:d['expected'] for d in ds if d['group']=='wire-vs-dist' and d['field']=='sha256' and ishash(d['expected'])}
    def digest_for(p):
        if p not in existing:return None
        if p in bytes_after:return bytes_after[p]
        if p not in (extra|htmls):return builds[p]['sha256']
        u=url_for(p);o=wire.get(u,{});v=disk_expected.get(u) or (o.get('sha256') if o.get('status')==200 or (p=='404.html' and o.get('status')==404) else None);return v if ishash(v) else None
    deltas=[]
    for op,paths in [('removed',miss),('added',extra),('changed',changed)]:
        for p in sorted(paths):
            category=kind(p,builds,public);deltas.append({'operation':op,'path':p,'category':category,'before_sha256':builds.get(p,{}).get('sha256'),'after_sha256':digest_for(p),'strict_url_observation':wire.get(url_for(p)),'stated_intent':intended.get(op+':'+p)})
    if not isinstance(intended,dict) or set(intended)-{d['operation']+':'+d['path'] for d in deltas} or any(not isinstance(v,str) or not v.strip() for v in intended.values()):raise ValueError('Intent input must map exact operation:path keys to nonempty review notes')
    findings=[{'category':evidence_category(d,builds,public),'strict':d} for d in ds]
    fonts=defaultdict(list)
    for p in sorted(existing):
        if p.lower().endswith(FONT) and ishash(h:=digest_for(p)):fonts[h].append(p)
    font_urls=[]
    for p in sorted(miss|changed):
        if p.lower().endswith(FONT):
            h=builds[p]['sha256'];font_urls.append({'old_path':p,'old_sha256':h,'equal_digest_candidate_paths':fonts[h],'equal_digest_new_paths':sorted(set(fonts[h])&extra),'old_url':availability(wire.get('/'+p),h),'decision':'protected; no implicit fingerprint/URL allowance'})
    deleted={p for p in miss if builds[p]['kind'] not in ('html','serving-config')};errors=r['issues']
    no='Not applicable: no removed distributable asset paths.'
    static={'state':no if not deleted else 'incomplete: no candidate build supplied','hits':[],'errors':[]}
    browser={'state':no if not deleted else 'incomplete: no candidate CDP logs supplied','hits':[],'errors':[]}
    if args.dist:
        try:static=scan_dist(args.dist,s['dist'],existing,deleted,digest_for,origin)
        except (OSError,ValueError,TypeError,KeyError) as err:static={'state':'incomplete','errors':[str(err)],'hits':[]}
    elif deleted:errors.append('Provide --dist to inspect all compiled HTML, JS and CSS for deleted references.')
    if args.lab:
        try:
            browser,req=scan_browser(args.lab,origin,wire,s['dist']);browser['hits']=browser_hits(req,deleted);browser['state']='deleted assets requested' if browser['hits'] else ('incomplete' if browser['errors'] else ('no deleted requests in recorded scope' if deleted else no))
        except (OSError,ValueError,TypeError,KeyError) as err:browser={'state':'incomplete','errors':[str(err)],'hits':[]}
    elif deleted:errors.append('Provide --lab containing candidate (not baseline) requestWillBeSent recordings.')
    errors.extend(static['errors']+browser['errors']);generated=sum(d['category']=='generated-implementation' for d in deltas)
    for d in deltas:
        if d['operation']!='removed' and not ishash(d['after_sha256']):errors.append('No candidate SHA-256 demonstrated for '+d['path'])
    c={'generated_deltas':generated,'protected_file_deltas':len(deltas)-generated,'protected_findings':sum(d['category']!='generated-implementation-review' for d in findings),'strict_findings':len(findings),'html_byte_changes':len(htmls),'deleted_asset_paths':len(deleted),'static_hit_rows':len(static['hits']),'browser_hit_rows':len(browser['hits']),'old_font_urls':len(font_urls)}
    code=2 if errors else int(bool(ds or htmls or static['hits'] or browser['hits']));result='INCOMPLETE — retain raw strict result' if code==2 else ('REVIEW REQUIRED — no waiver' if code else 'NO REPORTED DELTAS — not candidate approval')
    r.update(result=result,exit_code=code,strict_result=s['result'],strict_summary=s,findings=findings,file_deltas=deltas,html_byte_paths=sorted(htmls),font_urls=font_urls,deleted_asset_paths=sorted(deleted),counts=c,html_reference_audit=static,browser_request_audit=browser,golden_inventory_by_strict_kind=dict(Counter(v['kind'] for v in builds.values())),intent_input_sha256=sha(local(args.intent)) if args.intent else None)
    render(out,r);print(result,'| strict:',s['result'],'|',json.dumps(c,sort_keys=True));print(out/'review.md');return code


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--raw',required=True,help='Unmodified strict verifier JSON');ap.add_argument('--out',required=True);ap.add_argument('--dist',help='Exact compiled root named in the strict report');ap.add_argument('--lab',help='Matching lab capture root, with origin.json and performance/*/run-*/devtoolslog.json.gz');ap.add_argument('--intent',help='Optional JSON {"removed:assets/file.js":"rationale"}; never a whitelist')
    ap.add_argument('--fixture-input',action='store_true',help='Test harness only; explicitly watermarks synthetic input, never a strict checker result')
    try:sys.exit(run(ap.parse_args()))
    except (OSError,ValueError,TypeError,KeyError,AttributeError) as e:print('BLOCKED:',e,file=sys.stderr);sys.exit(2)
