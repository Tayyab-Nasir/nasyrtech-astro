"""Run one narrow in-memory DOM check; stdout only; no receipt is overwritten."""
import os, shutil, subprocess, sys, tempfile
from pathlib import Path
O = Path(__file__).resolve().parent
D = O.parents[1]
W = D.parents[2] / 'motion-integration'
assert sys.argv[1:] in (['r4'], ['r5'])
node = shutil.which('node')
assert node
with tempfile.TemporaryDirectory(prefix='private-', dir=O) as top:
    h, t = Path(top) / 'home', Path(top) / 'temp'
    h.mkdir(); t.mkdir()
    e = {k:os.environ[k] for k in ('SystemRoot','WINDIR','COMSPEC','PATH','PATHEXT','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE') if k in os.environ}
    e.update({k:str(h) for k in ('HOME','USERPROFILE','APPDATA','LOCALAPPDATA','XDG_CACHE_HOME','XDG_CONFIG_HOME')})
    e.update({k:str(t) for k in ('TMP','TEMP','TMPDIR')})
    e.update(CI='true', ASTRO_TELEMETRY_DISABLED='1', NPM_CONFIG_OFFLINE='true', NODE_DISABLE_COMPILE_CACHE='1', DO_NOT_TRACK='1', NODE_PATH=(W/'node_modules').as_posix(), NODE_OPTIONS=' '.join('--require='+g.as_posix() for g in (W/'scripts/astro/loopback-only.cjs', D/'r4-parent/no-sockets.cjs')))
    r = subprocess.run([node, str(O/'reach.cjs'), sys.argv[1]], cwd=W, env=e, timeout=45)
sys.exit(r.returncode)
