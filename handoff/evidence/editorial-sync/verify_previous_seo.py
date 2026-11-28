"""Reproduce the original SEO check on the immutable pre-editorial Astro package (no build, installs or public requests)."""
from pathlib import Path
import hashlib,json,os,re,shutil,subprocess,tempfile

base=Path(__file__).resolve().parents[2]; site=base/'site'; old=site/'.astro-local/6ace1e5d-d3fe-49b6-9dee-453554e79259/package'
revision='4ca40cc900064cb37c0099019a4a0911023de3d6'
script=subprocess.check_output(['git','--no-optional-locks','-C',str(site),'show',revision+':scripts/verify-seo.mjs'])
line=next(l.strip() for l in script.splitlines() if b'media layout must be styled before hydration' in l)
assert line in (site/'scripts/verify-seo.mjs').read_bytes()
with tempfile.TemporaryDirectory(prefix='nt-editorial-old-seo-',dir=Path.home()/'AppData/Local/hermes/cache/scratch') as tmp:
    root=Path(tmp); env=dict(os.environ)
    for k in list(env):
        if k.upper() not in {'PATH','PATHEXT','SYSTEMROOT','WINDIR','SYSTEMDRIVE','COMSPEC','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'}: del env[k]
    env.update(CI='true',NPM_CONFIG_OFFLINE='true',ASTRO_TELEMETRY_DISABLED='1',WRANGLER_SEND_METRICS='false',NODE_OPTIONS='--require "'+(site/'scripts/astro/loopback-only.cjs').as_posix()+'"')
    for k in ['HOME','USERPROFILE','APPDATA','LOCALAPPDATA','TMP','TEMP','TMPDIR']: env[k]=str(root)
    # Expose only the original immutable public package and the static capture inputs, read-only to this verifier.
    for name,target in [('dist',old),('assets',site/'assets')]:
        dest=root/name; subprocess.run(['cmd.exe','/d','/c','mklink','/J',str(dest),str(target)],check=True,capture_output=True); assert dest.resolve()==target.resolve()
    try:
        src=b'process.chdir('+json.dumps(str(root)).encode()+b');\n'+script
        r=subprocess.run([shutil.which('node'),'--input-type=module','-'],input=src,cwd=site,env=env,capture_output=True)
    finally:
        for name in ['dist','assets']: os.rmdir(root/name)  # remove junctions, never traverse their targets
out=(r.stdout+r.stderr).decode('utf8',errors='replace')
assert r.returncode==1 and '177 unique documents' in out and 'whatsapp-workflow: media layout must be styled before hydration' in out,out[-2000:]
page=Path('case-studies/whatsapp-workflow/index.html'); a=(old/'client'/page).read_bytes(); b=(site/'dist/client'/page).read_bytes(); assert a==b
styles=[p.decode().lstrip('/') for p in re.findall(rb'<link rel="stylesheet" href="([^"]+)">',a)]; assert styles
sha=lambda x:hashlib.sha256(x).hexdigest(); css={p:sha((old/'client'/p).read_bytes()) for p in styles}; assert all(sha((site/'dist/client'/p).read_bytes())==h for p,h in css.items())
print(json.dumps({'oldVerifierExit':r.returncode,'oldVerifierGitRevision':revision,'oldAstroBuild':json.loads((old/'server/local-preview.json').read_bytes())['buildId'],'oldVerifierBlobSHA256':sha(script),'oldAndNewAssertionIdentical':True,'oldAndNewCaseHTMLIdenticalSHA256':sha(a),'oldAndNewHeadStylesheetSHA256':css,'identicalPreExistingGate':'whatsapp-workflow: media layout must be styled before hydration','oldVerifierOutput':out},indent=2))
