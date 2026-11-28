"""Re-exercise the immutable reference, expected failure, then clean reference again; capture real CLI output."""
from scope import HERE
import argparse,datetime,json,subprocess,sys
from pathlib import Path
from freeze import dump
from markup_snapshot import G

def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def run():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--fresh',action='store_true',help='requires a new empty proof directory, never overwrites a golden');args=ap.parse_args()
    if args.fresh and G.exists():raise SystemExit('Refusing to replace an existing golden. Use fresh_run.py --label <new-label>.')
    if not args.fresh and not (G/'seal.json').is_file():raise SystemExit('A sealed golden is required for replay')
    folder=HERE/'reports';folder.mkdir(exist_ok=True); start=now();steps=[]
    stage=[(['freeze.py'],0),(['local_http.py'],0),(['markup_snapshot.py'],0),(['verify.py','seal'],0)] if args.fresh else []
    stage+= [(['verify.py','self-test'],0),(['inventory.py'],0),(['qualify.py'],0),(['negative_control.py'],0),(['verify.py','golden-self-compare'],0)]
    for argv,expected in stage:
        when=now();p=subprocess.run([sys.executable,'-B',*argv],cwd=HERE,capture_output=True,encoding='utf8',errors='replace',env=__import__('os').environ|{'PYTHONIOENCODING':'utf-8','PYTHONDONTWRITEBYTECODE':'1'});steps.append({'argv':argv,'started_utc':when,'finished_utc':now(),'exit':p.returncode,'expected_exit':expected,'stdout':p.stdout,'stderr':p.stderr});dump(folder/'command-log.json',{'started_utc':start,'fresh_capture':args.fresh,'result':'RUNNING' if p.returncode==expected else 'FAIL','steps':steps});print(p.returncode,*argv,flush=True)
        if p.returncode!=expected:print(p.stdout,p.stderr,file=sys.stderr);return 1
    dump(folder/'command-log.json',{'started_utc':start,'finished_utc':now(),'fresh_capture':args.fresh,'result':'PASS','steps':steps});return 0
if __name__=='__main__':sys.exit(run())
