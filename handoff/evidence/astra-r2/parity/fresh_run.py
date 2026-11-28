"""Recreate an independent evidence set in a new child of this run. Never copy any prior report or source build."""
import argparse,datetime,os,re,shutil,subprocess,sys,tempfile
from scope import HERE,ENCLAVE
from freeze import digest,dump
from pathlib import Path
TOOLS='scope.py freeze.py markup_snapshot.py local_http.py parity.py representations.py ld_contract.py verify.py inventory.py qualify.py test_mutations.py test_parity.py test_r2.py negative_control.py run_audit.py'.split()
def main():
    p=argparse.ArgumentParser(description=__doc__);mux=p.add_mutually_exclusive_group(required=True);mux.add_argument('--label',help='new lowercase evidence directory under reruns/');mux.add_argument('--smoke',action='store_true',help='exercise the isolated launcher and tests without an extra full crawl');args=p.parse_args()
    if HERE!=ENCLAVE:raise ValueError('Launch fresh runs from the evidence root')
    folder=HERE/'reruns';folder.mkdir(exist_ok=True)
    def launch(dst,cmd):
        for t in TOOLS:
            src=HERE/t
            if not src.is_file() or src.is_symlink():raise ValueError('Missing or linked auditor tool: '+t)
            shutil.copyfile(src,dst/t)
        assert all(digest(HERE/t)==digest(dst/t) for t in TOOLS)
        return subprocess.run([sys.executable,'-B',*cmd],cwd=dst,env=os.environ|{'PYTHONIOENCODING':'utf-8','PYTHONDONTWRITEBYTECODE':'1'},text=True,encoding='utf8',errors='replace',capture_output=True)
    if args.smoke:
        # TemporaryDirectory's default random labels may contain underscore, so request an explicit fresh numeric label.
        import uuid
        dst=folder/('smoke-'+uuid.uuid4().hex[:12]);dst.mkdir(exist_ok=False)
        try:q=launch(dst,['verify.py','self-test'])
        finally:shutil.rmtree(dst)
        dump(HERE/'reports/fresh-launcher-smoke.json',{'result':'PASS' if q.returncode==0 else 'FAIL','exit':q.returncode,'copied_only_audit_scripts':TOOLS,'fixture_removed':not dst.exists(),'stdout':q.stdout,'stderr':q.stderr,'utc':datetime.datetime.now(datetime.timezone.utc).isoformat()});print('Isolated launcher test:',q.returncode);return q.returncode
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,39}',args.label):raise ValueError('Invalid run label')
    dst=folder/args.label;dst.mkdir(exist_ok=False);q=launch(dst,['run_audit.py','--fresh']);print(q.stdout,q.stderr,'Evidence:',dst);return q.returncode
if __name__=='__main__':sys.exit(main())
