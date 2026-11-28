"""Run the frozen local R2 cases in a NEW evidence dir. Not a build dependency.

The original suite waits for the assistant launcher as its hydration signal.
That unrelated Task 2 widget does not exist on this slice. Replace ONLY that
readiness signal; all case selectors, validation, request policy, real workerd,
D1 readback, receipts, and the shared cross-process browser lock stay intact.
"""
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

ROOT=Path(__file__).resolve().parents[2]
REF=ROOT.parent/'evidence/astra-r2/journeys'
# Keep workerd's 64-character SQLite filenames below Windows MAX_PATH.
REPORTS=ROOT/'.astro-evidence'
SCRIPTS=['run.py','journeys.py','r2_support.py','r2_cases.py','isolated-gateway.cjs','verify_run.py']


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--only',choices=['conversion','pricing-keyboard'],default='conversion')
    p.add_argument('--chrome',help='Optional installed local Chromium executable')
    a=p.parse_args()
    target=REPORTS/(datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')+'-'+a.only)
    target.mkdir(parents=True,exist_ok=False)
    for name in SCRIPTS:
        shutil.copyfile(REF/name,target/name)
    def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
    source_hashes={name:digest(REF/name) for name in SCRIPTS}
    assert source_hashes=={name:digest(target/name) for name in SCRIPTS}
    sys.dont_write_bytecode=True
    sys.path.insert(0,str(target))
    from importlib import import_module
    run=import_module('run')
    r2_support=import_module('r2_support')
    from playwright.sync_api import expect
    real_lock=r2_support.browser_lock
    setattr(r2_support,'browser_lock',lambda _,report,timeout:real_lock(REF.parent/'browser-lab.lock',report,timeout))
    def scoped_ready(h):
        path=urlsplit(h.page.url).path
        if path=='/service-areas/toronto/':
            expect(h.page.locator('#website a.market-offering-link').first).to_be_visible()
        elif path=='/pricing/':
            expect(h.page.locator('astro-island:not([ssr]) #packages')).to_be_visible()
        else:raise AssertionError('Unexpected slice readiness location: '+path)
    run.Harness.ready_ui=scoped_ready
    build=json.loads((ROOT/'dist/server/local-preview.json').read_bytes())
    assert digest(ROOT/'dist/server/index.js')==build['workerSha256']
    health=r2_support.static_health('http://127.0.0.1:4871')
    assert health['sha256']==digest(ROOT/'dist/client/index.html'), 'Preview is serving a different build; restart it'
    (target/'scope.json').write_text(json.dumps({'cases':[a.only],'copiedFrom':str(REF),'identicalScriptSHA256':source_hashes,'lock':str(REF.parent/'browser-lab.lock'),'readinessOnly':'real #website offering link or hydrated #packages instead of out-of-scope assistant launcher','sourceAndDependencies':str(ROOT),'buildId':build['buildId'],'workerSha256':build['workerSha256'],'servedHomeSha256':health['sha256']},indent=2),encoding='utf8')
    sys.argv=[str(target/'run.py'),'--base','http://127.0.0.1:4871','--source',str(ROOT),'--dependencies',str(ROOT),'--worker',str(ROOT/'dist/server/index.js'),'--only',a.only,'--lock-wait','240']+(['--chrome',a.chrome] if a.chrome else [])
    original_temp={name:os.environ.get(name) for name in ('TEMP','TMP','TMPDIR')}
    try:
        rc=run.main()
    finally:
        # The copied harness removes its owned temp dir on shutdown.
        for name,value in original_temp.items():
            if value is None:os.environ.pop(name,None)
            else:os.environ[name]=value
    results=list((target/'runs').glob('*/result.json'))
    assert len(results)==1,results
    uid=results[0].parent.name
    # A separate interpreter reopens persisted D1 in mode=ro, after workerd exits.
    check=subprocess.run([sys.executable,'-B',str(target/'verify_run.py'),uid],cwd=target,capture_output=True,text=True,check=False)
    (target/'independent-readback.json').write_text(check.stdout,encoding='utf8')
    print(check.stdout,check.stderr,flush=True)
    print('Evidence root:',target,flush=True)
    return rc or check.returncode

if __name__=='__main__':sys.exit(main())
