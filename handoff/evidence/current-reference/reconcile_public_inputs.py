"""Recover seven unchanged static release text inputs using ONLY tracked blobs and the frozen SHA-256 ledger."""
import hashlib,itertools,json,os,re,sys
from pathlib import Path
from build_reference import ROOT,E,DEP,EXPECTED,git,preflight
from seal_package import pkg,check,RECEIPT,MANIFEST
OLD='489e9e5a6b215e46681e12291896b157466498cf'
KEYS=('downloads/game-ui-ux-screen-brief.txt','downloads/toronto-reconciliation-production-brief.txt','downloads/website-redesign-brief.txt','downloads/website-redesign-url-map.csv','videos/first-workflow.vtt','videos/game-ui-ux-footbridge.vtt','videos/toronto-reconciliation.vtt')
H=lambda b:hashlib.sha256(b).hexdigest()

def representations():
    ledger_path=E.parent/'astra-r2'/'parity'/'golden'/'build-files.json'; old=json.loads(ledger_path.read_bytes()); out={}; proof=[]
    for k in KEYS:
        tracked='public/'+k;oid=git('rev-parse','HEAD:'+tracked).decode().strip();assert oid==git('rev-parse',OLD+':'+tracked,cwd=DEP).decode().strip()
        blob=git('cat-file','blob',oid); assert b'\r' not in blob
        n=old[k]['bytes']-len(blob); assert 0<=n<=2; expected=old[k]['sha256'];lines=blob.split(b'\n'); choices=[]
        for pos in itertools.combinations(range(len(lines)-1),n):
            candidata=b'\n'.join(x+(b'\r' if i in pos else b'') for i,x in enumerate(lines));
            if H(candidata)==expected:choices.append((pos,candidata))
        assert len(choices)==1; idx,res=choices[0]; assert res.replace(b'\r\n',b'\n')==blob
        out[k]=res
        proof.append({'asset':k,'identical_git_blob_in_both_revisions':oid,'git_blob_sha256':H(blob),'windows_checkout_sha256':H((ROOT/tracked).read_bytes()),'release_representation_sha256':expected,'bytes':len(res),'crlf_line_numbers_one_based':[i+1 for i in idx],'sha_matches_frozen_asset_ledger':True})
    return out,{'reason':'fresh Windows Git checkout CRLF differs from documented release representation for seven tracked, unchanged plaintext downloads/captions; use only current Git blobs and frozen per-file SHA/byte size. No public request or other checkout output. Everything except line endings is identical. No code, HTML, JS, CSS, SEO or image modifications.','frozen_source':OLD,'target_source':EXPECTED,'ledger_sha256':H(ledger_path.read_bytes()),'files':proof}

def stage(correct= False):
    preflight(); out,receipt=representations(); d=ROOT/'dist'; archive=E/'build-attempts'/'fresh-checkout-eol';
    if correct:
        info,previous=check();assert not d.exists() and not archive.exists();archive.mkdir(parents=True)
        # Hardlink sealed, unchanged files instead of duplicating the 193 MB package.
        # The seven replacements are new inodes, never edits to sealed predecessors.
        d.mkdir();
        for f in previous.rglob('*'):
            dest=d/f.relative_to(previous)
            if f.is_dir():dest.mkdir(exist_ok=True,parents=True);continue
            dest.parent.mkdir(exist_ok=True,parents=True);k=f.relative_to(previous).as_posix()
            if k.startswith('client/') and k[7:] in out:dest.write_bytes(out[k[7:]])
            else:os.link(f,dest)
        RECEIPT.rename(archive/RECEIPT.name);MANIFEST.rename(archive/MANIFEST.name)
    else:
        assert (d/'client/route-manifest.json').is_file()
        for k,body in out.items():
            f=d/'client'/k;assert f.is_file() and not f.is_symlink();f.write_bytes(body)
    for k,v in out.items():assert (d/'client'/k).read_bytes()==v
    (E/'packaging-inputs.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8');print('7 static text release representations pinned to original tracked source + frozen SHA; no HTTP.',flush=True)
if __name__=='__main__':
    if sys.argv[1:]==['correct-initial-checkout-seal']:stage(True)
    elif sys.argv[1:]==['stage-after-build']:stage(False)
    else:raise SystemExit('usage: stage-after-build|correct-initial-checkout-seal')
