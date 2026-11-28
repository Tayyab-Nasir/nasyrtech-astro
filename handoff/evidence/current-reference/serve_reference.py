"""Verify the frozen release, require an unoccupied IPv4 loopback port, then serve it in foreground."""
import datetime,json,shutil,socket,subprocess,sys
from pathlib import Path
from build_reference import E,ROOT,PRIVATE,cleanenv,space
from seal_package import check
from dependency_guard import quick

def main():
    info,dist=check();quick();space();node=shutil.which('node');assert node
    # Fail closed on port conflict; never stop or scan other listeners. The runtime
    # additionally checks its actual bound address/port after workerd startup.
    with socket.socket(socket.AF_INET,socket.SOCK_STREAM) as sock:
        if hasattr(socket,'SO_EXCLUSIVEADDRUSE'):sock.setsockopt(socket.SOL_SOCKET,socket.SO_EXCLUSIVEADDRUSE,1)
        sock.bind(('127.0.0.1',4873))
    print('Pre-bind check passed: 127.0.0.1:4873 was free',flush=True)
    state=PRIVATE/'d1-state';state.mkdir(exist_ok=True,parents=True)
    cwd=PRIVATE/'runtime';cwd.mkdir(exist_ok=True,parents=True)
    assert not any(x.name.startswith(('.dev.vars','.env')) for d in (cwd,dist,dist/'server') for x in d.iterdir())
    receipt={'at_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'probe':'exclusive bind then release before native runtime; no alternate port allowed','address':'127.0.0.1:4873','available':True,'package_sha256':info['package_sha256']}
    (E/'port-preflight.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
    run=subprocess.run([node,str(E/'serve-native.cjs'),str(ROOT),str(dist),str(state),str(E),info['package_sha256']],cwd=cwd,env=cleanenv());return run.returncode
if __name__=='__main__':sys.exit(main())
