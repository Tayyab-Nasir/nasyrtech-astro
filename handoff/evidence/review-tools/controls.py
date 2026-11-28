"""Deterministic offline negative controls; synthetic data is never labeled as a candidate or strict run."""
import argparse
from collections import Counter
import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile
from common import ROOT,LAB,PAR,output,readj,sha,writej
from requests_audit import scan_dist,scan_browser,browser_hits

OLD_JS='assets/index-Duf16p08.js'; OLD_CSS='assets/index-DCHmJTcb.css'; OLD_FONT='assets/archivo-latin-ext-wght-normal-C4zznr8T.woff2'; NEW_FONT='_astro/archivo.FixtureA1.woff2'; NEW_JS='_astro/shell.FixtureA1.js'; NEW_CSS='_astro/shell.FixtureA1.css'

def require(ok,message):
    if not ok:raise ValueError(message)


def make_raw():
    r=readj(PAR/'reports/golden-self-compare.json');s=r['summary'];wire=r['http_observations'];r['synthetic_fixture']=True
    s.update(purpose='synthetic-unit-control; NOT a verifier execution or a real build',result='FAIL',candidate_accepted=False,fixture_overlay=True)
    r['missing_files']=[OLD_JS,OLD_FONT];r['extra_files']=[NEW_JS,NEW_FONT];r['changed_non_html']=[OLD_CSS];original=readj(PAR/'golden/build-files.json');nr=hashlib.sha256(b'/* fixture only */').hexdigest()
    d=[]
    for p in r['missing_files']+r['extra_files']:
        k='font' if p.endswith('.woff2') else 'framework-bundle';removed=p in r['missing_files'];d.append({'group':'inventory:'+k,'target':'/'+p,'field':'presence','first_difference':'','expected':removed,'actual':not removed})
    d.append({'group':'asset-bytes:framework-bundle','target':'/'+OLD_CSS,'field':'sha256','first_difference':'','expected':original[OLD_CSS]['sha256'],'actual':nr});wire['/'+OLD_CSS]=dict(wire['/'+OLD_CSS],sha256=nr)
    for old,new in ((OLD_JS,NEW_JS),(OLD_FONT,NEW_FONT)):
        wire['/'+new]=dict(wire['/'+old]);wire['/'+old]=dict(wire['/__nasyrtech-migration-nonexistent-page__/']);d.append({'group':'http-contract','target':'/'+old,'field':'status','first_difference':'','expected':200,'actual':404})
    r['differences']=d;s.update(missing_count=2,extra_count=2,changed_non_html_count=1,http_requests=len(wire),difference_count=len(d),difference_groups=dict(Counter(v['group'] for v in d)),status_counts=dict(Counter(str(o.get('status','error')) for o in wire.values())))
    return r


def scan_tiny(out,stale):
    out.mkdir();(out/'_astro').mkdir();(out/'_astro/shell.FixtureA1.js').write_text('console.log("QA fixture");',encoding='utf8');(out/NEW_CSS).write_text('@font-face{src:url("/'+(OLD_FONT if stale else NEW_FONT)+'")}',encoding='utf8');(out/NEW_FONT).write_bytes(b'not a real font; offline parser test only');(out/'contact').mkdir();(out/'contact/index.html').write_text('<!doctype html><base href="/"><script src="'+(OLD_JS if stale else NEW_JS)+'?v=2"></script><link rel="stylesheet" href="'+NEW_CSS+'">',encoding='utf8');tree={p.relative_to(out).as_posix():sha(p) for p in out.rglob('*') if p.is_file()};return scan_dist(out,out,set(tree),{OLD_JS,OLD_FONT},tree.get,'http://127.0.0.1:4870')


def run(dest):
    out=output(dest);stale=scan_tiny(out/'stale-fixture',True);clean=scan_tiny(out/'clean-fixture',False)
    require({h['deleted_file'] for h in stale['hits']}=={OLD_JS,OLD_FONT} and not stale['errors'],'Missed a stale HTML/CSS reference');require(not clean['hits'] and not clean['errors'],'Clean fixture did not clear the reference scan')
    raw=readj(PAR/'reports/golden-self-compare.json');a,req=scan_browser(LAB,'http://127.0.0.1:4870',raw['http_observations'],raw['summary']['dist']);hits=browser_hits(req,{OLD_JS});n=sum(h['count'] for h in hits);require(n>0 and len(a['runs'])==30 and not a['errors'],'Real CDP positive control not detected')
    with tempfile.TemporaryDirectory(dir=out) as t:
        tmp=Path(t);fixture=tmp/'SYNTHETIC-NOT-STRICT.json';writej(fixture,make_raw());intent=tmp/'intent.json';writej(intent,{'removed:'+OLD_JS:'Fixture rationale, never an approval'});result=tmp/'accounting';cmd=[sys.executable,'-B',str(ROOT/'assets.py'),'--raw',str(fixture),'--out',str(result),'--intent',str(intent),'--fixture-input'];proc=subprocess.run(cmd,capture_output=True,text=True);require(proc.returncode==2,'Missing request proof must exit 2: '+proc.stderr);r=readj(result/'report.json');require(r['strict_result']=='FAIL' and r['counts']['generated_deltas']==3,'Lost a generated addition, change, removal or strict failure');require({d['operation'] for d in r['file_deltas'] if d['category']=='generated-implementation'}=={'added','changed','removed'},'Missing generated operation');f=r['font_urls'][0];require(f['equal_digest_new_paths']==[NEW_FONT] and f['old_url']['status']==404 and f['old_url']['serves_original_bytes'] is False,'An equal-byte font waived its old URL');require(any(d['stated_intent'] for d in r['file_deltas']) and not r['candidate_accepted_by_tool'],'Intent was hidden or treated as waiver')
        r={k:r[k] for k in ('input_type','strict_result','counts','file_deltas','font_urls','issues','candidate_accepted_by_tool','findings')}
    report={'fixture_only':True,'result':'CONTROL ASSERTIONS PASSED; deliberately stale references and URL loss detected','note':'Tiny HTML/CSS builds and accounting input are synthetic; no candidate or HTTP run. The CDP counts alone are real frozen original data, queried using a deliberately nominated legacy JS name, not evidence of a baseline defect.','stale_static':stale,'clean_static':clean,'browser_stale_attempts':n,'browser_hits':hits,'browser_recordings':len(a['runs']),'browser_requests_seen':a['request_count'],'without_request_proof_exit':proc.returncode,'generated_accounting':r};writej(out/'report.json',report)
    (out/'review.md').write_text(f"# Independent negative controls — not a candidate\n\n{report['note']}\n\n- Stale tiny build: {len(stale['hits'])} findings. Clean twin: {len(clean['hits'])}. Both scanned a real HTML file and its JS/CSS.\n- Existing original recordings: {n} actual request attempts for `/{OLD_JS}` across {len(a['runs'])} recorded navigations. No new browser was opened.\n- Marked synthetic accounting: three generated deltas (added JS, removed JS, changed CSS); the supplied reason remained visible, with no waiver.\n- Fingerprint-only font move: new path has the same digest, but the simulated old URL returns HTTP 404. This remains a protected failure.\n- Omitting candidate static/browser proof with deletions returned {proc.returncode} (incomplete), not a pass.\n",encoding='utf8');print(report['result']);print(f"stale static={len(stale['hits'])}, clean static={len(clean['hits'])}, real browser request hits={n}, generated deltas={r['counts']['generated_deltas']}, old font status={f['old_url']['status']}");return 0

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--out',required=True)
    try:sys.exit(run(p.parse_args().out))
    except (ValueError,OSError,KeyError,TypeError) as e:print('CONTROL FAILED:',e,file=sys.stderr);sys.exit(1)
