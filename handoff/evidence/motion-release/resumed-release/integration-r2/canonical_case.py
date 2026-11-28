"""Reuse the audited add-on unchanged for this ONE new scratch artifact; no new admission."""
import argparse,hashlib,json,sys
from pathlib import Path
from qualify import qualify
HERE=Path(__file__).resolve().parent
OLD=HERE.parent/'canonical-doc'
for name,digest in [('canonical.py','1968f46c3b4b497a8b3df1f5eda34a29a07a27605ba77f514dbbffafe099e983'),('run.py','565dcb25a7c2733cfae40de9747c530e2d7598c1dbb680dd7805a5c65d3c05f6')]:
    if hashlib.sha256((OLD/name).read_bytes()).hexdigest()!=digest: raise ValueError('unreviewed original add-on')
sys.path.insert(0,str(OLD))
import canonical as C
import run as operator

def main():
    ap=argparse.ArgumentParser(description=__doc__);m=ap.add_mutually_exclusive_group(required=True);m.add_argument('--all-paths',action='store_true');m.add_argument('--canonical-only',action='store_true');args=ap.parse_args()
    pin=qualify(); spec=C.ROLES['scratch'].copy(); original=spec.copy(); old_review=C.REVIEW
    C.REVIEW=pin['reviewId']; C.HERE=HERE/'canonical-doc'
    spec.update(port=52987,origin=pin['origin'],rev=pin['revision'],identity=pin['buildId'],package=Path(pin['package']))
    # An identical public document at the prior origin is NOT interchangeable.
    C.need(old_review!=C.REVIEW and original['port']!=spec['port'] and original['identity']!=spec['identity'],'not a new independent target')
    C.ROLES['scratch']=spec
    _,_,paths,body=C.disk_inputs('scratch');C.need(len(paths)==178,'wrong inventory')
    old=OLD/'runs/scratch-e29cc02d-4faf-4046-8a5c-f89ea20f3c03/static.json'
    stale=json.loads(old.read_bytes());C.need(stale['wire']['bodySha256']==C.sha(body),'not same-byte adverse control')
    try:C.validate_receipt('scratch',stale,body)
    except ValueError as exc:C.need(str(exc)=='wrong static receipt identity or target','different rejection')
    else:raise AssertionError('stale receipt admitted')
    sys.argv=[sys.argv[0],'--target','scratch','--all-paths' if args.all_paths else '--canonical-only','--lock-wait','80']
    C.HERE.mkdir(exist_ok=True);C.need(C.HERE.resolve()==C.HERE and not C.HERE.is_symlink(),'unexpected evidence directory')
    return operator.main()
if __name__=='__main__':raise SystemExit(main())
