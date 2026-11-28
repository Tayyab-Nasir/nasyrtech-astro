"""Reproduce the matched long-window homepage protocol. No builds, installs, server starts or external traffic."""
import argparse, contextlib, json, msvcrt, os, shutil, subprocess, sys, threading, time
from pathlib import Path
sys.dont_write_bytecode=True
import capture as C
from report import build,load,slot_data,SLOTS
@contextlib.contextmanager
def variant_lease(root):
    root.mkdir(exist_ok=True);p=root/'cohort.lock'
    try:
        with p.open('xb') as f:f.write(b'\0')
    except FileExistsError:pass
    with p.open('r+b',buffering=0) as f:
        f.seek(0)
        try:msvcrt.locking(f.fileno(),msvcrt.LK_NBLCK,1)
        except OSError as e:raise RuntimeError('another writer owns this variant') from e
        try:yield
        finally:f.seek(0);msvcrt.locking(f.fileno(),msvcrt.LK_UNLCK,1)
def one(variant,slot,end,dist):
    root=C.H/variant;sd=root/'series'/slot
    for no in (1,2):
        d=sd/f'attempt-{no}'
        if not d.exists():
            if end-time.time()<75:raise TimeoutError('insufficient wall budget to begin next full visit')
            args=[sys.executable,'-B','-u',str(C.H/'capture.py'),variant,slot,str(no),'--end-epoch',str(end)];args+=['--dist',str(dist)] if dist else []
            subprocess.run(args,cwd=C.H,check=False,timeout=min(185,max(1,end-time.time())),env=dict(os.environ,PYTHONDONTWRITEBYTECODE='1',GIT_OPTIONAL_LOCKS='0'))
        cap=load(d/'capture.json',{'status':'interrupted','reason':'capture exited without a completeness receipt'});status=cap['status'];reason=cap.get('reason','');
        if status not in ('captured','contaminated'):
            if status=='stopped' or any(x in reason.lower() for x in ('frozen','drift','workerd','etag','homepage','build/listener','version/window')):raise RuntimeError(f'{slot}: {status}: {reason}')
            if no==1:continue
            return 'excluded-or-incomplete'
        if not (d/'metrics.json').exists() and not (d/'scoring-failure.json').exists():
            p=subprocess.run([shutil.which('node') or 'node',str(C.H/'score.mjs'),str(d),str(C.WINDOW)],capture_output=True,text=True,timeout=min(60,max(1,end-time.time())),cwd=C.H)
            if p.returncode:
                C.lab.save(d/'scoring-failure.json',{'exit':p.returncode,'reason':p.stderr[-3500:],'utc':C.lab.utc()});
            else:C.lab.save(d/'metrics.json',json.loads(p.stdout))
        if (d/'scoring-failure.json').is_file():
            if 'Network guard violation' in (d/'scoring-failure.json').read_text(encoding='utf8'):raise RuntimeError(f'Isolation failure at {slot}; stop the cohort')
            if no==1:continue
            return 'excluded-or-incomplete'
        if status=='contaminated':
            if no==1:continue
            return 'excluded-or-incomplete'
        m=load(d/'metrics.json');print(slot,'TBT:',m['tbtMs'],'TTI:',m['ttiMs'],'external CPU:',m['hostCPU']['persistentExternalProcessPercentOfMachine'],flush=True);return 'observed' if m['tbtMs'] is not None else 'censored'
    return 'excluded-or-incomplete'
def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('variant',choices=['original','candidate']);ap.add_argument('--dist',type=Path,help='packaged client on this machine');g=ap.add_mutually_exclusive_group();g.add_argument('--check-only',action='store_true',help='read-only build/listener preflight; no browser or evidence writes');g.add_argument('--report-only',action='store_true',help='offline; rebuild summary and raw SHA manifest, no navigation');ap.add_argument('--budget-seconds',type=int,default=900,help='1..900 wall-clock seconds');a=ap.parse_args()
    if not 1<=a.budget_seconds<=900:ap.error('budget must be 1..900');
    if a.dist and str(a.dist.resolve()).startswith('\\\\'):ap.error('network paths are not allowed')
    now=time.time();end=now+a.budget_seconds;wd=threading.Timer(a.budget_seconds,C.hard_end);wd.daemon=True;wd.start();C.check_pins(); root=C.H/a.variant
    if a.check_only:
        try:pr=C.proof(a.variant,a.dist);print(json.dumps(pr,indent=2));return 0
        except Exception as e:print('BLOCKED',type(e).__name__,str(e),file=sys.stderr);return 3
    with variant_lease(root):
        if a.report_only:build(a.variant);return 0
        state={'startedUTC':C.lab.utc(),'status':'pending','reason':'','maxWallSeconds':a.budget_seconds};code=0
        try:
            pr=C.proof(a.variant,a.dist);reg=root/'registered-server.json';prev=load(reg)
            if prev:
                for k in ('homeSha256','linkedLocalAssets','workerdPid','workerdCreateTime'):assert prev[k]==pr[k], 'build/listener changed; never mix cohorts'
            else:C.lab.save(reg,pr)
            conf={'protocol':C.P,'protocolSha256':C.digest((C.H/'protocol.json').read_bytes()),'captureScriptSha256':C.digest((C.H/'capture.py').read_bytes()),'scoreScriptSha256':C.digest((C.H/'score.mjs').read_bytes()),'r2ScriptPins':C.PINS,'frozenChrome':C.CHROME,'r2Settings':load(C.R/'original/settings.json'),'effectiveWindowMs':C.WINDOW,'note':'Unchanged R2 settings except its 18 s window is replaced by 45 s; home only.'};settings=root/'settings.json'
            if settings.exists(): assert load(settings)==conf,'configuration changed; cannot pool visits'
            else:C.lab.save(settings,conf)
            first=one(a.variant,'pilot',end,a.dist)
            if first!='observed':raise RuntimeError('excluded pilot '+first+'; five visits not started, as registered')
            for slot in SLOTS[1:]:one(a.variant,slot,end,a.dist)
            state.update(status='finished',reason='all prespecified numbered slots processed')
        except Exception as e:
            state.update(status='blocked-or-interrupted',reason=(str(e) or type(e).__name__));code=3; print('BLOCKED',state['reason'],file=sys.stderr,flush=True)
        state['finishedUTC']=C.lab.utc();state['elapsedSeconds']=round(time.time()-now,3);C.lab.save(root/'last-invocation.json',state);C.lab.save(root/'invocations'/str(time.time_ns()).__add__('.json'),state);summary=build(a.variant)
        return code or (0 if summary['tbtForAllFiveAvailable'] else 2)
if __name__=='__main__':sys.exit(main())
