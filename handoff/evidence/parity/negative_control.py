"""Known-failure end-to-end run. Mutates independent copies only, never the source, never a server."""
import json, os, shutil, subprocess,sys,tempfile
from pathlib import Path
from freeze import DIST,HERE,digest,dump
from markup_snapshot import G,load

def main():
    mutable={'index.html','downloads/workflow-pilot-scorecard.csv'};files=load(G/'build-files.json')
    def copy(src,dst):
        src=Path(src);rel=src.relative_to(DIST).as_posix()
        # No hardlinks: all test files are independent, including the unmodified archives.
        return shutil.copyfile(src,dst)
    with tempfile.TemporaryDirectory(prefix='negative-control-',dir=HERE) as td:
        work=Path(td)/'client';shutil.copytree(DIST,work,copy_function=copy)
        for rel in mutable:
            if os.path.samefile(work/rel,DIST/rel):raise RuntimeError('Refusing to edit linked fixture')
        page=work/'index.html';raw=page.read_bytes();before=b'Big ideas. Built to matter, inspire, connect and perform.';after=b'Parity negative control: changed accessible heading.'
        if before not in raw:raise RuntimeError('Negative fixture source marker absent')
        page.write_bytes(raw.replace(before,after,1))
        file=work/'downloads/workflow-pilot-scorecard.csv';file.write_bytes(file.read_bytes()+b'\nNEGATIVE-CONTROL\n')
        # Intentionally point wire checks at unchanged 4870: independently exercises wire-vs-disk detection.
        p=subprocess.run([sys.executable,'-B',str(HERE/'verify.py'),'compare','--dist',str(work),'--port','4870','--report','known-failure.json'],capture_output=True,text=True)
    if p.returncode!=1:raise RuntimeError('Expected actual CLI exit 1: '+p.stdout+' '+p.stderr)
    out=load(HERE/'reports/known-failure.json');ds=out['differences'];got={(d['group'],d['target'],d['field']) for d in ds}
    required={('source-markup','/','headings'),('source-markup','/','labels'),('source-markup','/','copy'),('asset-bytes:download','/downloads/workflow-pilot-scorecard.csv','sha256'),('wire-vs-dist','/','sha256'),('wire-vs-dist','/downloads/workflow-pilot-scorecard.csv','sha256')}
    if not required<=got:raise RuntimeError('Missing expected mismatch(es): '+str(required-got))
    if any(digest(DIST/r)!=files[r]['sha256'] for r in mutable):raise RuntimeError('Immutable source changed')
    evidence={'result':'PASS','expected_verifier_exit':1,'actual_verifier_exit':p.returncode,'required_detections':sorted([list(x) for x in required]),'observed_difference_count':len(ds),'source_hashes_unchanged':True,'temporary_candidate_removed':not work.exists(),'report':'known-failure.json'}
    dump(HERE/'reports/negative-control-result.json',evidence);print(json.dumps(evidence))
if __name__=='__main__':main()
