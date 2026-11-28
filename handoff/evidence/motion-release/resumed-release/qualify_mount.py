"""Attest the actual local repair mount; not UI acceptance or affirmative consent."""
import argparse,json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'side-by-side'))
import replay,repair_pin as P
G=replay.G

def check():
    s=P.RESUMED
    a=argparse.Namespace(target='scratch',qualification=s.name,source=P.SOURCE,revision=s.rev,port=s.port,package=s.pkg,build_id=s.build,lock_wait=25)
    proof=P.check(a); art=P.disk_artifact(s.pkg)
    t=G.Target(a); mount=t.check_start; P.check_mount(proof,mount)
    if not any((s.pkg/'client'/'assets').glob('SiteAnalytics.*.js')): raise ValueError('packaged original consent sender absent')
    leaves={}
    for k,name in {'renderer':'surface-react','gallery':'ServicesGallery','atlas':'inner-area-atlas','assistant':'AssistantLauncher','reader':'analytics-choice','sender':'SiteAnalytics'}.items():
        paths=list((s.pkg/'client'/'assets').glob(name+'.*.js'))
        G.need(len(paths)==1,'not one production leaf: '+name); p=paths[0];leaves[k]=[p.name,G.dh(p)]
    stale=argparse.Namespace(**{**vars(a),'port':P.CASE_CHAT.port})
    try: P.check_files(stale)
    except ValueError as e: denied=str(e)
    else: raise AssertionError('stale port accepted')
    end=t.verify(); P.check_mount(proof,end)
    G.need(mount['listener']==end['listener'] and mount['matchedBytesSHA256']==end['matchedBytesSHA256'],'changed mount')
    return {'scope':'scratch mount only; not UI approval or benchmark','revision':s.rev,'gitTree':s.tree,'parent':s.parent,'buildId':s.build,'reviewId':s.review,'origin':s.origin,'package':str(s.pkg),'homeSha256':s.home,'buildReceiptSha256':s.br,'reviewReceiptSha256':s.rv,'workerSha256':art['workerSha256'],'workerdPid':mount['listener']['pid'],'clientTree':art['clientTree'],'caseLeaves':leaves},denied

if __name__=='__main__':
    obj,denied=check();out=HERE/'scratch-mount.json'
    if out.exists(): G.need(json.loads(out.read_bytes())==obj,'refuse to overwrite older mount identity')
    else:
        with out.open('x',encoding='utf-8') as f: json.dump(obj,f,indent=2); f.write('\n')
    print('VERIFIED:',out,'client:',obj['clientTree'],'PID',obj['workerdPid'],'adverse stale-port:',denied)
