"""Run the production verifier on two independent public temp files over a read-only original base."""
import datetime,json,os,shutil,subprocess,sys,tempfile
from pathlib import Path
from freeze import DIST,HERE,SOURCE,LEDGER,digest,dump,record,walk,git,PIN
from markup_snapshot import G,load
from parity import sig
from verify import check_seal

MUTABLE=('index.html','downloads/workflow-pilot-scorecard.csv')
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def main():
    start=now();idx=check_seal();files=load(G/'build-files.json');source=load(G/'source-files.json');rights=load(G/'rights-index.json');before={k:digest(DIST/k) for k in MUTABLE};seal_before=digest(G/'seal.json')
    if any(before[k]!=files[k]['sha256'] for k in MUTABLE):raise RuntimeError('Original already differs')
    with tempfile.TemporaryDirectory(prefix='negative-control-',dir=HERE) as td:
        fixture=Path(td)
        for rel in MUTABLE:
            dst=fixture/rel;dst.parent.mkdir(exist_ok=True,parents=True);shutil.copyfile(DIST/rel,dst)
            if os.path.samefile(dst,DIST/rel) or dst.stat().st_nlink!=1:raise RuntimeError('Linked fixture refused')
        home=fixture/MUTABLE[0];raw=home.read_bytes()
        for old,new in [(b'aria-label="Big ideas. Built to matter, inspire, connect and perform."',b'aria-label="AUDIT FIXTURE ONLY: changed accessible heading."'),(b'<span>T</span><span>T</span>',b'<span>X</span><span>T</span>'),(b'Motion inspiration: Skiper UI',b'Motion inspiration: AUDIT FIXTURE ONLY')]:
            if old not in raw:raise RuntimeError('Public mutation pattern missing')
            raw=raw.replace(old,new,1)
        home.write_bytes(raw)
        dl=fixture/MUTABLE[1];dl.write_bytes(dl.read_bytes()+b'\nASTRA-R2-CONTROL-ONLY\n');changed={rel:digest(fixture/rel) for rel in MUTABLE}
        # No fake responder: original still serves genuine bytes, independent of the isolated overlay.
        cmd=[sys.executable,'-B',str(HERE/'verify.py'),'compare','--dist',str(DIST),'--port','4870','--report','known-failure.json','--fixture-overlay',str(fixture)]
        p=subprocess.run(cmd,cwd=HERE,capture_output=True,text=True)
    if p.returncode!=1:raise RuntimeError('Expected verifier exit 1; '+p.stdout+' '+p.stderr)
    report=load(HERE/'reports/known-failure.json');ds=report['differences'];got={(d['group'],d['target'],d['field']) for d in ds}
    expected={('source-markup','/',field) for field in ('copy','headings','labels','animated_words','visible_copy','verbatim_body_text','credit_labels')}|{('asset-bytes:download','/'+MUTABLE[1],'sha256'),('wire-vs-dist','/','sha256'),('wire-vs-dist','/'+MUTABLE[1],'sha256')}
    if not expected<=got:raise RuntimeError('Expected differences missing: '+repr(expected-got))
    after={k:digest(DIST/k) for k in MUTABLE}; ref={k:v['sha256'] for k,v in files.items()};actual={r:digest(p) for r,p in walk(DIST)};src_m={r:digest(SOURCE/r) for r in source};rights_m={r:digest(SOURCE/r) for r in rights};srcref={r:v['sha256'] for r,v in source.items()};rightsref={r:v['sha256'] for r,v in rights.items()}
    check_seal(); clean=not git('status','--porcelain');head=git('rev-parse','HEAD');ledger_ok=digest(LEDGER)==load(G/'freeze.json')['ledger_sha256'];seal_after=digest(G/'seal.json')
    intact=before==after and actual==ref and src_m==srcref and rights_m==rightsref and seal_before==seal_after and head==PIN and clean and ledger_ok and not fixture.exists()
    integrity={'result':'PASS' if intact else 'FAIL','utc':now(),'before_source':'independent SHA-256 freeze before any mutations','build_files':len(ref),'build_before_index_sha256':sig(ref),'build_after_index_sha256':sig(actual),'build_mismatches':[x for x in sorted(set(actual)|set(ref)) if actual.get(x)!=ref.get(x)],'source_receipts':len(srcref),'source_before_index_sha256':sig(srcref),'source_after_index_sha256':sig(src_m),'rights_receipts':len(rightsref),'rights_before_index_sha256':sig(rightsref),'rights_after_index_sha256':sig(rights_m),'golden_seal_before':seal_before,'golden_seal_after':seal_after,'golden_pages_checked_after':len(idx),'preflight_ledger_unchanged':ledger_ok,'source_git_commit_after':head,'source_git_clean_after':clean,'changed_targets_before':before,'changed_targets_after':after}
    dump(HERE/'reports/source-integrity.json',integrity)
    evidence={'result':'PASS' if intact else 'FAIL','started_utc':start,'finished_utc':now(),'expected_cli_exit':1,'actual_cli_exit':p.returncode,'verifier_result':report['summary']['result'],'observed_difference_count':len(ds),'differences_by_group':report['summary']['difference_groups'],'required_detections':sorted(map(list,expected)),'independent_temp_copies':list(MUTABLE),'mutation_hashes':changed,'unchanged_original_hashes':after,'all_original_inputs_unchanged':intact,'fixture_removed':not fixture.exists(),'report':'known-failure.json','source_integrity':'source-integrity.json'}
    dump(HERE/'reports/negative-control-result.json',evidence);print(json.dumps(evidence,sort_keys=True));return 0 if intact else 1
if __name__=='__main__':sys.exit(main())
