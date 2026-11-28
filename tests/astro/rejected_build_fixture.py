"""Opt-in: run a real failing build using only a NEW harmless canary in this worktree.

Requires an otherwise dedicated local worktree. Leaves the build unready (no
receipt); run a fresh clean build afterwards. Never uses an existing .env file.
"""
import json, os, shutil, subprocess, sys
from pathlib import Path
from uuid import uuid4
from review_browser_support import ROOT

if __name__=='__main__':
    assert '--isolated-worktree' in sys.argv
    assert (ROOT/'.git').is_file(), 'Only run in a dedicated linked worktree'
    marker=ROOT/'public'/('.env.harmless-preflight-'+str(uuid4()))
    output=ROOT/'.astro-evidence'/('rejected-build-'+str(uuid4())); output.mkdir(parents=True)
    npm=shutil.which('npm.cmd' if os.name=='nt' else 'npm');assert npm
    try:
        with marker.open('x',encoding='utf8') as f:f.write('Harmless local test marker. Contains no credentials.\n')
        with (output/'build.log').open('wb') as f:build=subprocess.run([npm,'run','build'],cwd=ROOT,stdout=f,stderr=subprocess.STDOUT,timeout=150)
        log=(output/'build.log').read_text(encoding='utf8');assert build.returncode!=0 and 'Build output contains local environment files:' in log and marker.name in log
        assert not (ROOT/'dist/server/local-preview.json').exists(),'Rejected build published a ready receipt'
        # Check the actual standalone entry too. It must fail on the scan itself,
        # before a port probe, even if no receipt exists. No network is needed.
        preview=subprocess.run([shutil.which('node') or 'node','scripts/astro/preview.mjs','--port','49985'],cwd=ROOT,capture_output=True,text=True,timeout=12)
        assert preview.returncode!=0 and 'Build output contains local environment files:' in preview.stderr and marker.name in preview.stderr
        assert 'Wrangler' not in preview.stdout
        result={'buildRejected':True,'previewRejected':True,'readyReceiptExists':False,'marker':'new harmless filename only','buildExit':build.returncode,'previewExit':preview.returncode};(output/'result.json').write_text(json.dumps(result,indent=2),encoding='utf8');print(output,result)
    finally:marker.unlink(missing_ok=True)
