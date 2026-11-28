from pathlib import Path
import json,hashlib,subprocess,os,sys,shutil
O=Path(__file__).resolve().parent;D=O.parent;W=D.parents[2]/'motion-integration';R=D/'integration-r2/r3-pricing-work';M=O/'final/mini';pin='048d12980ee8e27a6464d7ff27761f911294d46f';sha=lambda b:hashlib.sha256(b).hexdigest();env=dict(os.environ,GIT_OPTIONAL_LOCKS='0',NODE_DISABLE_COMPILE_CACHE='1',ASTRO_TELEMETRY_DISABLED='1',CI='true',NPM_CONFIG_OFFLINE='true',R4_MODULES=(W/'node_modules').as_posix(),NODE_PATH=(W/'node_modules').as_posix(),NODE_OPTIONS='--require='+(W/'scripts/astro/loopback-only.cjs').as_posix()+' --require='+(O/'resolve.cjs').as_posix(),TMP=str(O/'temp'),TEMP=str(O/'temp'),TMPDIR=str(O/'temp'))
def call(args,cwd):return subprocess.run(args,cwd=cwd,env=env,check=True,stdout=subprocess.PIPE).stdout
assert sha((R/'pricing.patch').read_bytes())=='88d2403997f696721183baed3f36420be5d58304df813591185584aeb2812b8b';inc=(D/'review-b2/pricing/independent.inc').read_bytes();assert sha(inc)=='63e498be424f90a581e3deb493a2c38e11deaaba22b3cf9787f3c950b8e6d72e'
assert sha((O/'pricing.patch').read_bytes())=='27b8151e63a4dd46035d98a4b2e58ad36534da96c80e955c49bbabe2a4ba08f1';assert (M/'tests/astro/independent.test.mjs').read_bytes()==(R/'mini/tests/astro/independent.test.mjs').read_bytes()+(O/'parser-handoff.inc').read_bytes();assert (M/'tests/astro/pricing_cold.test.mjs').read_bytes()==(R/'mini/tests/astro/pricing_cold.test.mjs').read_bytes()+(O/'parser-handoff.inc').read_bytes()
# Read-only inverse check against the exact materialized slice; also apply forward from pinned blobs in a new private directory.
import tempfile
with tempfile.TemporaryDirectory(dir=O) as raw:
 fresh=Path(raw);paths=[x.relative_to(M).as_posix() for k in ['src','shared'] for x in (M/k).rglob('*') if x.is_file()]+['tsconfig.json','tests/astro/pricing_cold.test.mjs'];known=set(call(['git','ls-tree','-r','--name-only',pin],W).decode().splitlines());
 for f in paths:
  if f in known:
   p=fresh/f;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(call(['git','show',pin+':'+f],W))
 args=['git','-c','core.autocrlf=false','--no-optional-locks','apply','--no-index','--whitespace=error-all'];call(args+['--check',str(O/'pricing.patch')],fresh);call(args+[str(O/'pricing.patch')],fresh);assert all((fresh/f).read_bytes()==(M/f).read_bytes() for f in paths);print('git',pin,'patch',sha((O/'pricing.patch').read_bytes()),'applied; byte-identical source/fixture files',len(paths),'historical tests and independent assertions unchanged')
if '--run' in sys.argv:
 for args,cwd,rc in [(['node',str(O/'prefix.cjs'),str(R/'mini')],W,1),(['node',str(O/'prefix.cjs'),str(M)],W,0),(['node','--test','--test-reporter=spec','tests/astro/independent.test.mjs'],M,0),(['node','measure.mjs'],M,0),(['node',str(O/'typecheck.cjs'),str(M)],W,0)]:
  assert subprocess.run(args,cwd=cwd,env=env).returncode==rc
