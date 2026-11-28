"""Pin this corrective scratch mount only, not release or privacy authorization."""
import argparse, json, sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parents[1]/'side-by-side'))
import replay, repair_pin as P
G=replay.G

def qualify():
    s=P.CORRECTED
    a=argparse.Namespace(target='scratch',qualification=s.name,source=P.SOURCE,revision=s.rev,port=s.port,package=s.pkg,build_id=s.build,lock_wait=45)
    proof=P.check(a); art=P.disk_artifact(s.pkg); t=G.Target(a); start=t.check_start; P.check_mount(proof,start)
    try: P.check_files(argparse.Namespace(**{**vars(a),'port':P.RESUMED.port}))
    except ValueError as exc: rejected=str(exc)
    else: raise AssertionError('older port was admitted')
    end=t.verify(); P.check_mount(proof,end)
    G.need(start['listener']==end['listener'] and start['matchedBytesSHA256']==end['matchedBytesSHA256'],'mount changed')
    result={**proof,'scope':'scratch identity only; not release, privacy approval or benchmark','clientTree':art['clientTree'],'workerdPid':start['listener']['pid'],'stalePortRefused':rejected}
    out=HERE/'scratch-mount.json'
    if out.exists(): G.need(G.load(out)==result,'different prior mount; keep historical receipt')
    else:
        with out.open('x',encoding='utf8') as f: json.dump(result,f,indent=2);f.write('\n')
    return result
if __name__=='__main__':
    x=qualify(); print('VERIFIED scratch',x['revision'],x['origin'],x['clientTree'],x['stalePortRefused'])
