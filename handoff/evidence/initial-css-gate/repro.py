"""Replay without changing a checkout. No installs, builds, HTTP or browser processes."""
import hashlib,json,os,shutil,subprocess,sys,tempfile,time
from pathlib import Path

E=Path(__file__).resolve().parent; BASE=E.parents[1]; SITE=BASE/'site'
SHA='162a9163f7181f2ea6a29932fec8a533fda6e2de'; PATH='scripts/verify-seo.mjs'
ORIG=json.loads((BASE/'evidence/current-reference/package.json').read_bytes()); assert ORIG['source_commit']=='92e33375410cece68bb5a7cb776e7bf1292bd0d8' and ORIG['package_sha256']=='71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5'
F=SITE/'.astro-local/656fd9cc-ab91-42aa-98fb-dfa07f65c707/package'; C=F/'client'; receipt=json.loads((F/'server/local-preview.json').read_bytes()); assert receipt['sourceRevision']==SHA and not receipt['sourceDirtyAtBuild'] and receipt['buildId']=='ee0fa7a8d2dd91c23850164f792c9f8e9758ce33cd40991f9155dba3950cf57a'
def git(*args):return subprocess.check_output(['git','--no-optional-locks','-C',str(SITE),*args]);
def blob(p):return git('cat-file','blob',SHA+':'+p)
def write(p,b):p.parent.mkdir(exist_ok=True,parents=True);p.write_bytes(b)
def main(mode):
    assert mode in ('legacy','unit-red','unit','broad','check'); orig=blob(PATH); assert git('rev-parse',SHA+':'+PATH).strip()==b'9d94fa615ea58a74666136be24941bbb27552bcf'
    start=time.monotonic();scratch=Path.home()/'AppData/Local/hermes/cache/scratch'
    with tempfile.TemporaryDirectory(prefix='nt-initial-css-',dir=scratch) as t:
        root=Path(t); tmp=root/'tmp';tmp.mkdir(); links=[];peak=0
        def link(p,d):
            p.parent.mkdir(parents=True,exist_ok=True);subprocess.run(['cmd','/d','/c','mklink','/J',str(p),str(d)],check=True,capture_output=True);assert p.resolve()==d.resolve();links.append(p)
        def owned_bytes(d):return sum((owned_bytes(p) if p.is_dir() else p.stat().st_size) for p in d.iterdir() if p not in links)
        try:
            write(root/PATH,orig)
            if mode in ('unit','broad','check'):
                patch=E/'initial-case-css.patch'; check=['git','--no-optional-locks','apply','--check','--whitespace=error-all',str(patch)];subprocess.run(check,cwd=root,check=True);subprocess.run(['git','--no-optional-locks','apply',str(patch)],cwd=root,check=True)
            if mode=='check':print('Patch applies to the exact input Git blob in a non-repository scratch folder.');return 0
            link(root/'dist',F)
            for mod in ['vite','postcss','parse5']:link(root/'node_modules'/mod,SITE/'node_modules'/mod)
            for p in ['src/pricing-data.ts','server/inbox-html.ts','assets/completed-projects/manifest.json',*[f'assets/project-captures/{n}/capture.json' for n in ('cybertruck','cdrc','fastestvpn','zoox')]]:write(root/p,blob(p))
            # No transports or listeners: the verifier only reads local files and in-process Vite transforms.
            guard=b"const net=require('node:net'),dgram=require('node:dgram');const deny=()=>{throw Error('Network forbidden in static QA')};net.Socket.prototype.connect=deny;net.Server.prototype.listen=deny;dgram.Socket.prototype.bind=deny;globalThis.fetch=deny;\n"; write(root/'no-network.cjs',guard)
            env={k:v for k,v in os.environ.items() if k.upper() in {'PATH','PATHEXT','SYSTEMROOT','WINDIR','SYSTEMDRIVE','COMSPEC','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'}}
            for k in ('USERPROFILE','HOME','APPDATA','LOCALAPPDATA','TEMP','TMP','TMPDIR'):env[k]=str(tmp)
            env.update(CI='true',NPM_CONFIG_OFFLINE='true',NO_UPDATE_NOTIFIER='1',ASTRO_TELEMETRY_DISABLED='1',WRANGLER_SEND_METRICS='false',NODE_OPTIONS='--require "'+(root/'no-network.cjs').as_posix()+'"')
            cmd=[shutil.which('node'),PATH]
            if mode in ('unit','unit-red'):
                write(root/'mutation-tests.mjs',(E/'mutation-tests.mjs').read_bytes()); cmd=[shutil.which('node'),'mutation-tests.mjs',ORIG['visitor_assets'],str(C),'legacy' if mode=='unit-red' else 'patched']
            peak=owned_bytes(root);proc=subprocess.run(cmd,cwd=root,env=env,stdin=subprocess.DEVNULL,capture_output=True,timeout=60);peak=max(peak,owned_bytes(root));out=proc.stdout.decode('utf8',errors='replace');err=proc.stderr.decode('utf8',errors='replace')
            result={'mode':mode,'command':cmd,'exit':proc.returncode,'source':SHA,'originalPackage':ORIG['package_sha256'],'candidatePackage':receipt['buildId'],'baseVerifierBlob':git('rev-parse',SHA+':'+PATH).decode().strip(),'elapsedSeconds':round(time.monotonic()-start,3),'scratchBytesExcludingReadOnlyJunctions':peak,'stdout':out,'stderr':err}
            if mode.startswith('unit'):result['matrix']=json.loads(out);del result['stdout']
            print(json.dumps(result,indent=2));return proc.returncode
        finally:
            for p in reversed(links):os.rmdir(p) # junction only, never traverse the original directories

if __name__=='__main__':sys.exit(main(sys.argv[1]))
