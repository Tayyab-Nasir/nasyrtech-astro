"""Verify the immutable delivery files; optional new local reports/replay subfolders are not covered."""
import argparse,datetime,sys
from scope import HERE
from freeze import digest,dump,record
from markup_snapshot import load

def items():
    for p in sorted(HERE.rglob('*')):
        k=p.relative_to(HERE).as_posix()
        if k=='DELIVERY-SHA256.json' or k.startswith(('reruns/','__pycache__/','negative-control-')) or '__pycache__' in p.parts:continue
        if p.is_symlink() or (hasattr(p,'is_junction') and p.is_junction()):raise ValueError('Linked path in delivery refused: '+k)
        if p.is_file():yield k,p

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--seal',action='store_true',help='only once, after generating all delivery artifacts');a=ap.parse_args();p=HERE/'DELIVERY-SHA256.json'
    if a.seal:
        if p.exists():raise SystemExit('Refusing to replace a sealed handoff')
        rows={k:record(f) for k,f in items()};dump(p,{'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'algorithm':'SHA-256','files':rows});print('Sealed delivery files:',len(rows))
    ref=load(p)['files'];current={k:f for k,f in items()};bad=[k for k,v in ref.items() if k not in current or record(current[k])!=v];print('Delivery records:',len(ref),'changed/missing:',len(bad),'manifest SHA-256:',digest(p));print('Changed/missing:',bad) if bad else None;return int(bool(bad))
if __name__=='__main__':sys.exit(main())
