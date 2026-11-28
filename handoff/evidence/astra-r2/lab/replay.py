"""Restartable ASTRA-R2 recorder: preflight, browser capture, score, validate and report. No installs or server startup."""
import argparse, collections, datetime, importlib.metadata, json, os, platform, shutil, subprocess, sys, time
from pathlib import Path
HERE=Path(__file__).resolve().parent
S=HERE/'scripts'
sys.path.insert(0,str(S)); sys.dont_write_bytecode=True
from lab import ORIGINAL, COMMIT, ROUTES, utc, save
from isolation import legacy_jobs


def run(argv,until,env,ok=(0,)):
    rem=until-time.monotonic()
    if rem<=0: raise TimeoutError('30-minute invocation budget exhausted')
    print('+',subprocess.list2cmdline([str(x) for x in argv]),flush=True)
    proc=subprocess.Popen([str(x) for x in argv],cwd=HERE,env=env)
    try: code=proc.wait(timeout=rem)
    except subprocess.TimeoutExpired:
        # Terminate our own directly launched process only; no system-wide Chrome/process kill.
        proc.terminate(); proc.wait(timeout=6); raise TimeoutError('30-minute invocation budget exhausted; known captures remain restartable')
    if code not in ok: raise RuntimeError('subcommand exited '+str(code)+': '+str(argv[1:3]))
    return code

def main():
    ap=argparse.ArgumentParser(description=__doc__,epilog='Default candidate: independent site/dist/client served by its packaged local Worker on 127.0.0.1:4871. Never starts a server or substitutes :4870.')
    ap.add_argument('variant',choices=['original','candidate']); ap.add_argument('--dist',type=Path,help='candidate packaged client directory; original is fixed'); sel=ap.add_mutually_exclusive_group(); sel.add_argument('--check-only',action='store_true',help='verify build and loopback listener without launching Chrome'); sel.add_argument('--finish-only',action='store_true',help='score captured files and produce reports; no new browser loads or repairs'); ap.add_argument('--budget-seconds',type=int,default=1800,help='hard upper bound per invocation (maximum 1800)'); a=ap.parse_args()
    if not 1<=a.budget_seconds<=1800: ap.error('--budget-seconds must be 1..1800')
    until=time.monotonic()+a.budget_seconds; standard=ORIGINAL/'dist/client'; expected=HERE.parents[2]/'site/dist/client'; dist=(a.dist or (standard if a.variant=='original' else expected)).resolve()
    if a.variant=='original' and dist!=standard.resolve():ap.error('original directory is fixed')
    if a.variant=='candidate' and dist==standard.resolve():ap.error('never score the original client as the candidate')
    if not a.finish_only and not (dist/'index.html').is_file(): ap.error('packaged client not ready: '+str(dist)+' (no browser or network attempt)')
    py=[sys.executable,'-B','-u']; node=shutil.which('node'); assert node, 'installed local node is required; no downloads'; root=HERE/a.variant; localenv=dict(os.environ,PYTHONDONTWRITEBYTECODE='1',GIT_OPTIONAL_LOCKS='0',PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD='1'); base=[*py,S/'lab.py',a.variant,'--dist',dist,'--server-model','wrangler-local'];
    def reports():
        rc=run([*py,S/'report.py',a.variant],until,localenv,ok=(0,2)); vc=run([*py,S/'verify_evidence.py',a.variant],until,localenv,ok=(0,2)); code=max(rc,vc); checks=json.loads((root/'summary.json').read_bytes())['checks']; label=('verified, all observed metrics' if checks.get('strictTraceMetricAndVisualCoverageComplete') else 'verified with disclosed fixed-window proxy; see strict coverage in summary.json') if code==0 else 'incomplete; see errors.json and verification.json'; print('Result:',root/'summary.md','('+label+')'); return code
    if a.finish_only:
        if not all((root/p).is_file() for p in ('origin.json','settings.json','server-proof.json')): ap.error('no existing capture for offline processing')
        run([node,str(S/'score.mjs'),a.variant],until,localenv,ok=(0,2)); return reports()
    rev=subprocess.run(['git','-C',str(ORIGINAL),'rev-parse','HEAD'],env=localenv,text=True,capture_output=True,check=True).stdout.strip(); assert rev==COMMIT,rev
    status=subprocess.run(['git','-C',str(ORIGINAL),'status','--porcelain'],env=localenv,text=True,capture_output=True,check=True).stdout.strip(); assert not status,'reference checkout not clean; do not label as a frozen reference'
    stale=legacy_jobs(); assert not stale,'superseded runner is active: '+str(stale)
    run([*base,'--mode','verify'],until,localenv); origin=json.loads((root/'origin.json').read_bytes())
    if a.variant=='candidate' and (HERE/'original/origin.json').is_file():
        orig=json.loads((HERE/'original/origin.json').read_bytes())
        same=orig['sameOriginLinkedScriptStyleHashes']==origin['sameOriginLinkedScriptStyleHashes'] and all(origin['routes'][s]['sha256']==orig['routes'][s]['sha256'] for s in ROUTES)
        if same: raise RuntimeError('candidate is byte-identical to the old package across all six pages and linked assets; do not treat this as an Astro result')
    if not (root/'server-proof.json').exists(): run([*py,S/'server_proof.py',a.variant],until,localenv)
    else:
        from server_proof import make
        current=make(a.variant); assert current['origin']==origin['origin']; save(root/'server-recheck.json',current)
    if a.check_only: print('Preflight verified; browser was not launched.'); return 0
    if not a.finish_only: run([*base,'--mode','all'],until,localenv,ok=(0,1))
    if a.variant=='original' and any(not (p.parent/'phases.json').exists() and '01-first-visit' in json.loads(p.read_bytes()).get('error','') for p in (root/'visual').glob('*/*/failure-2.json')):
        run([*py,S/'complete_visual_phases.py'],until,localenv,ok=(0,1))
    score=[node,str(S/'score.mjs'),a.variant]; sc=run(score,until,localenv,ok=(0,2));
    if sc==2 and not a.finish_only:
        # A genuine metrics failure can replace that sample once, but never a third browser attempt.
        for slug in ROUTES:
            for i in range(1,6):
                d=root/'performance'/slug/f'run-{i:02}'; mpath=d/'metrics.json';
                if not mpath.is_file(): continue
                m=json.loads(mpath.read_bytes());
                if m.get('completeMetrics') or (d/'failure-1.json').exists() or (d/'lock-2.json').exists(): continue
                detail={'at':utc(),'mode':'perf','slug':slug,'number':i,'error':'scoring completeness check failed; preserving and replacing once','metricFailures':m['metricFailures'],'unfinishedJS':m['unfinishedJS'],'localFailedOrUnfinishedScriptRequests':m['localFailedOrUnfinishedScriptRequests']}; save(d/'failure-1.json',detail); archive=d/'scoring-attempt-1'; archive.mkdir(exist_ok=False)
                for f in ('raw.json','trace.json.gz','devtoolslog.json.gz','metrics.json'):(d/f).replace(archive/f)
                run([*base,'--mode','perf','--slug',slug,'--run',str(i)],until,localenv,ok=(0,1)); run([*score,slug,str(i)],until,localenv,ok=(0,2))
    return reports()
if __name__=='__main__':
    try: sys.exit(main())
    except (AssertionError,RuntimeError,TimeoutError,OSError) as e: print('STOP:',e,file=sys.stderr); sys.exit(1)
