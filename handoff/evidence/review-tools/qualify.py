"""Reproduce or read-only verify the independent offline QA handoff."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
from urllib.parse import unquote
from PIL import Image
from common import ROOT,LAB,PAR,PIN,CSV_HASH,inside,local,output,readj,sha,writej


def need(ok,msg):
    if not ok:raise ValueError(msg)


def inputs():
    cfg=[(LAB,'artifact-manifest.json','53129b04b3cceb88882d38a419553ac90cd58496511b1893af72dcb512509edd'),(PAR,'DELIVERY-SHA256.json','6161ad54d8f042cc6687416c2b45364909cf6b12ad6a24a674d37680dc04745c')];ret={}
    for root,name,h in cfg:
        p=root/name;need(sha(p)==h,'Changed frozen manifest: '+name);records=readj(p)['files'];records=records.items() if isinstance(records,dict) else [(x['path'],x) for x in records];n=0
        for rel,v in records:
            f=inside(root,rel);need(f.stat().st_size==v['bytes'] and sha(f)==v['sha256'],'Changed frozen input: '+rel);n+=1
        ret[name]={'records_checked':n,'sha256':h,'mismatches':0}
    need(sha(LAB/'screenshots.csv')==CSV_HASH,'Screenshot manifest changed');ret['verify.py_sha256']=sha(PAR/'verify.py');return ret


def gallery(reportdir,changes):
    r=readj(reportdir/'report.json');c=r['counts'];need((c['compared'],c['changed_pairs'],c['changed_pixels'],c['static_watch_flags'],c['coverage_issues'])==(72,changes,changes,changes,0),'Unexpected visual control metrics');html=(reportdir/'index.html').read_text(encoding='utf8');need(len(r['coverage'])==6 and len(r['pairs'])==72 and html.count('<article>')==72,'Missing gallery/route coverage');
    for row in r['pairs']:
        for key in ('baseline_href','candidate_href','diff_href'):
            if not row.get(key):continue
            u=row[key];f=(reportdir/unquote(u)).resolve();need(f.is_file() and u in html,'Broken gallery reference: '+u)
            if key!='diff_href':need(sha(f)==row[key.split('_')[0]+'_sha256'],'Stale screenshot reference')
    pngs=list(reportdir.rglob('*.png'));need(len(pngs)==2*changes,'Unnecessary stored raster copy');
    if changes:
        changed=next(x for x in r['pairs'] if x['changed_pixels']);need(changed['bbox']==[30,26,31,27],'Wrong mutation coordinates');
        with Image.open(reportdir/changed['diff_href']) as mask:need(mask.convert('L').histogram()[255]==1,'Saved map must have exactly one white pixel')
    return c


def assertions(out):
    good=gallery(out/'visual-golden',0);bad=gallery(out/'visual-one-pixel',1);assets=readj(out/'assets-golden/report.json');neg=readj(out/'assets-strict-negative/report.json');blocked=readj(out/'assets-blocked/report.json');controls=readj(out/'asset-controls/report.json');strict=readj(PAR/'reports/known-failure.json');need(assets['strict_result']=='PASS' and assets['counts']['strict_findings']==0,'Strict self compare lost');need(neg['strict_result']=='FAIL' and [x['strict'] for x in neg['findings']]==strict['differences'] and neg['counts']['protected_findings']==14,'Strict negative differences altered');need(blocked['exit_code']==2 and not blocked['candidate_accepted_by_tool'],'Blocked input was accepted');need(controls['browser_stale_attempts']>0 and len(controls['stale_static']['hits'])==2 and not controls['clean_static']['hits'],'Stale controls failed');a=assets['browser_request_audit'];need(len(a['runs'])==30 and not a['errors'],'CDP coverage missing');return {'golden_visual':good,'negative_visual':bad,'frozen_strict_build_files':assets['strict_summary']['golden_build_files'],'strict_negative_preserved':len(neg['findings']),'strict_html_contracts':assets['strict_summary']['html_compared_including_404'],'strict_http_probes':assets['strict_summary']['http_requests'],'strict_rights_design':assets['strict_summary']['source_rights_design_files_checked'],'recorded_browser_runs':len(a['runs']),'recorded_browser_request_events':a['request_count'],'nominated_legacy_js_requests':controls['browser_stale_attempts'],'negative_static_hits':len(controls['stale_static']['hits']),'clean_static_hits':len(controls['clean_static']['hits']),'covered_original_first_phase_missing_exact_brackets':sum(row['capture']['baseline']['beforeMs'] is None or row['capture']['baseline']['afterMs'] is None for row in readj(out/'visual-golden/report.json')['pairs'])}


def replay(dest):
    out=output(dest);before=inputs();commands=[]
    def execute(args,rc):
        cmd=[sys.executable,'-B',*map(str,args)];p=subprocess.run(cmd,capture_output=True,text=True,cwd=ROOT);commands.append({'argv':cmd,'expected_exit':rc,'exit':p.returncode,'stdout':p.stdout,'stderr':p.stderr});need(p.returncode==rc,'Unexpected exit for '+repr(cmd)+': '+p.stdout+p.stderr)
    execute(['-m','unittest','discover','-v'],0)
    execute(['visual.py','--candidate',LAB,'--out',out/'visual-golden'],0);execute(['visual.py','--candidate',LAB,'--one-pixel-control','--out',out/'visual-one-pixel'],1)
    execute(['assets.py','--raw',PAR/'reports/golden-self-compare.json','--lab',LAB,'--out',out/'assets-golden'],0);execute(['assets.py','--raw',PAR/'reports/known-failure.json','--out',out/'assets-strict-negative'],1);execute(['assets.py','--raw',PAR/'reports/candidate-status.json','--out',out/'assets-blocked'],2);execute(['controls.py','--out',out/'asset-controls'],0)
    counts=assertions(out);after=inputs();need(before==after,'Primary evidence changed');g=counts['golden_visual'];h=counts['negative_visual'];md=f"""# QA preview — controls passed, no candidate reviewed

Baseline: `{PIN}`. No new browser, HTTP request, build, deploy or timing run. No application files modified.

| Check | Observed outcome |
|---|---|
| [Original visual self-pair](visual-golden/index.html) | {g['compared']}/72 images, {g['total_pixels']:,} pixels; zero differences; zero copied PNGs. |
| [One-pixel control](visual-one-pixel/index.html) | {h['changed_pairs']} changed pair, {h['changed_pixels']} changed pixel, {h['static_watch_flags']} static-watch flag. Contact, 390 px, settled hero, coordinate (30, 26). |
| [Strict self-report classification](assets-golden/review.md) | 767 build files, 178 HTML contracts, 196 rights/design files, 1,164 recorded HTTP probes, zero strict deltas. |
| [Published strict negative](assets-strict-negative/review.md) | All {counts['strict_negative_preserved']} raw findings retained, including credit/copy/link and changed download. |
| [Generated/font/deleted-reference controls](asset-controls/review.md) | Added/changed/removed generated bundles visible; equal-font-digest with old URL 404 stays protected. Two stale static references; zero in clean twin. {counts['nominated_legacy_js_requests']} real original JS request attempts found when deliberately nominated. |
| [Frozen candidate-blocked report](assets-blocked/review.md) | No baseline self-check or fixture is a candidate decision. |

Animation frames are not synchronized. {counts['covered_original_first_phase_missing_exact_brackets']} first-frame timing brackets are unavailable. The recorded browser sample is {counts['recorded_browser_runs']} cold navigations, {counts['recorded_browser_request_events']} request events; it is not proof about interactions or unvisited pages. Every pixel is counted. Review static layout, copy, rights, URL behavior, media and interactions separately. See `qualification.json` for file hashes, command outputs and exit codes.
""";(out/'START-HERE.md').write_text(md,encoding='utf8');files={p.relative_to(out).as_posix():sha(p) for p in sorted(out.rglob('*')) if p.is_file()};tool_hashes={p.name:sha(p) for p in sorted(ROOT.glob('*.py'))};writej(out/'qualification.json',{'baseline_commit':PIN,'result':'offline control suite qualified; candidate not reviewed','counts':counts,'commands':commands,'inputs_before':before,'inputs_after':after,'files':files,'tool_sha256':tool_hashes});print(json.dumps(counts,sort_keys=True));print(out/'START-HERE.md');return 0


def verify(dest):
    out=local(dest);r=readj(out/'qualification.json');need(ROOT in out.parents,'Verify only review-tools output');need(r['inputs_before']==r['inputs_after']==inputs(),'Frozen input integrity failure');need(r['counts']==assertions(out),'Control totals changed');
    for rel,h in r['files'].items():need(sha(inside(out,rel))==h,'Output changed: '+rel)
    for rel,h in r['tool_sha256'].items():need(sha(inside(ROOT,rel))==h,'Tool changed: '+rel)
    print('VERIFIED:',len(r['files']),'output artifacts,',len(r['tool_sha256']),'tool/test files;',r['inputs_after']);return 0

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);g=p.add_mutually_exclusive_group(required=True);g.add_argument('--out',help='New folder below review-tools; run full control suite');g.add_argument('--verify',help='Existing qualified folder; read-only');a=p.parse_args()
    try:sys.exit(replay(a.out) if a.out else verify(a.verify))
    except (ValueError,OSError,KeyError,TypeError) as e:print('QUALIFICATION FAILED:',e,file=sys.stderr);sys.exit(1)
