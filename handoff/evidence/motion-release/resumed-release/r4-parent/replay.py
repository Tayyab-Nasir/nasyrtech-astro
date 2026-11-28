"""Replay the two R4 handoffs on disk, offline. No app, browser, listener, install or benchmark."""
import collections, concurrent.futures, datetime, hashlib, json, os, re, shutil, subprocess, sys, tempfile, uuid
from pathlib import Path
O=Path(__file__).resolve().parent; D=O.parent; P=D.parents[2]; W=P/'motion-integration'; A=D/'r4-pricing'; M=A/'final/mini'; B=D/'r4-worksheet'; R=D/'integration-r2/r3-pricing-work'; REV='048d12980ee8e27a6464d7ff27761f911294d46f'
H=lambda b:hashlib.sha256(b).hexdigest(); utc=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
PP='27b8151e63a4dd46035d98a4b2e58ad36534da96c80e955c49bbabe2a4ba08f1'; SW='b327760b0179f4003ad55af58527ed5b6a033229d32269b53e77676e50ba9bbc'; CP='a8555514fdf5a345e2654ba03801927364ab96442af288f2b5b7a766926b2bd0'
assert __debug__ and sys.flags.isolated and sys.dont_write_bytecode and os.name=='nt'
assert shutil.disk_usage(O).free>1342177280+12*1024**2
run=O/'runs'/str(uuid.uuid4()); run.mkdir(parents=True,exist_ok=False); print('PARENT_R4',run,flush=True)
base={k:v for k,v in os.environ.items() if k.upper() in {'PATH','SYSTEMROOT','COMSPEC','WINDIR','PROCESSOR_ARCHITECTURE','PATHEXT','SYSTEMDRIVE','NUMBER_OF_PROCESSORS','PROGRAMFILES','PROGRAMFILES(X86)','COMMONPROGRAMFILES','COMMONPROGRAMFILES(X86)'}}
for n in ('home','tmp','appdata','localappdata'): (run/n).mkdir()
mods=(W/'node_modules').as_posix(); env=dict(base,HOME=str(run/'home'),USERPROFILE=str(run/'home'),APPDATA=str(run/'appdata'),LOCALAPPDATA=str(run/'localappdata'),TMP=str(run/'tmp'),TEMP=str(run/'tmp'),TMPDIR=str(run/'tmp'),GIT_OPTIONAL_LOCKS='0',GIT_TERMINAL_PROMPT='0',ASTRO_TELEMETRY_DISABLED='1',CI='true',NPM_CONFIG_OFFLINE='true',NO_UPDATE_NOTIFIER='1',WRANGLER_SEND_METRICS='false',CLOUDFLARE_CF_FETCH_ENABLED='false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV='false',PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD='1',NODE_PATH=mods,R4_MODULES=mods,NODE_DISABLE_COMPILE_CACHE='1',NODE_OPTIONS=f'--require={(W/"scripts/astro/loopback-only.cjs").as_posix()} --require={(O/"no-sockets.cjs").as_posix()} --require={(A/"resolve.cjs").as_posix()}')
def git(where,*args):return subprocess.run(['git','--no-optional-locks',*args],cwd=where,env=env,timeout=15,check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE).stdout
def mark(where):return (git(where,'rev-parse','--verify','HEAD').decode().strip(),git(where,'status','--porcelain=v1').decode().strip())
assert mark(W)==(REV,''); assert H((A/'pricing.patch').read_bytes())==PP and H((B/'stream_diagnostic.py').read_bytes())==SW and H((B/'parent_canary.py').read_bytes())==CP
pins={}; results={}; report={'scope':'parent offline replay only; no R4 app integration, browser, mounted test, physical canary or performance claim','startUTC':utc(),'revision':REV,'hashes':pins,'results':results,'qualifiedOfflineOnly':False}
for folder,names in [(A,['pricing.patch','prefix.cjs','parser-handoff.inc','resolve.cjs','bridge.mjs','typecheck.cjs','RESULT.md','final-combined.log','final-prefix.log','final-red-r3.log','final-bytes.log','types.log','verification.log']), (B,['SHA256SUMS.txt',*[line.split()[1] for line in (B/'SHA256SUMS.txt').read_text().splitlines()]])]:
 for name in names:pins[folder.name+'/'+name]=H((folder/name).read_bytes())
for line in (B/'SHA256SUMS.txt').read_text().splitlines(): digest,name=line.split(); assert pins[B.name+'/'+name]==digest

def call(key,args,cwd):
 r=subprocess.run(args,env=env,cwd=cwd,timeout=95,stdout=subprocess.PIPE,stderr=subprocess.STDOUT);raw=r.stdout; assert len(raw)<280000
 (run/(key+'.log')).write_bytes(raw);text=raw.decode('utf8',errors='replace');data=dict(exit=r.returncode,outputSha256=H(raw));results[key]=data;return text,data

def pricing():
 paths=sorted(f.relative_to(M).as_posix() for d in ('src','shared') for f in (M/d).rglob('*') if f.is_file())+['tsconfig.json','tests/astro/pricing_cold.test.mjs'];tracked=set(git(W,'ls-tree','-r','--name-only',REV).decode().splitlines()); exp='63e498be424f90a581e3deb493a2c38e11deaaba22b3cf9787f3c950b8e6d72e';ind=(D/'review-b2/pricing/independent.inc').read_bytes();assert H(ind)==exp
 with tempfile.TemporaryDirectory(dir=run) as space:
  fresh=Path(space)
  for f in paths:
   if f in tracked:
    q=fresh/f;q.parent.mkdir(parents=True,exist_ok=True);q.write_bytes(git(W,'show',REV+':'+f))
  args=['-c','core.autocrlf=false','apply','--no-index','--whitespace=error-all'];git(fresh,*args,'--check',str(A/'pricing.patch'));git(fresh,*args,str(A/'pricing.patch'))
  assert all((fresh/f).read_bytes()==(M/f).read_bytes() for f in paths)
 for n in ('independent.test.mjs','pricing_cold.test.mjs'):assert (M/'tests/astro'/n).read_bytes()==(R/'mini/tests/astro'/n).read_bytes()+(A/'parser-handoff.inc').read_bytes()
 assert ind in (M/'tests/astro/independent.test.mjs').read_bytes();report['sourceFilesFromGitOrPatch']=len(paths)
 for name,m,rc,n in [('prefix-r3',R/'mini',1,2),('prefix-r4',M,0,10)]:
  t,row=call(name,['node',str(A/'prefix.cjs'),str(m)],W);good=re.findall(r'^PASS (.+)$',t,re.M);bad=re.findall(r'^FAIL ([^\r\n]+)',t,re.M);row.update(passed=len(good),failed=len(bad));assert row['exit']==rc and len(good)==n and len(good)+len(bad)==10,(name,row)
 t,row=call('pricing-combined',['node','--test','--test-reporter=spec','tests/astro/independent.test.mjs'],M)
 for k in ('tests','pass','fail','skipped'):
  count=re.search(r'\b'+k+r' (\d+)\s*$',t,re.M);assert count,(k,t[-700:]);row[k]=int(count[1])
 assert (row['exit'],row['tests'],row['pass'],row['fail'],row['skipped'])==(0,53,53,0,0); assert '84' in t
 t,row=call('pricing-bytes',['node','measure.mjs'],M);assert row['exit']==0
 for k in ('before','after'):row[k]=json.loads(re.search(r'^'+k+' (\{.*\})',t,re.M)[1]);
 row['wrapperDelta']=list(map(lambda pair:pair[1]-pair[0],zip(row['before']['pricingWrapper'],row['after']['pricingWrapper'])));assert row['wrapperDelta']==[195964,30432,23232]
 t,row=call('pricing-typecheck',['node',str(A/'typecheck.cjs'),str(M)],W);assert row['exit']==0 and 'targeted 4 []' in t and 'config overlaid: 0' in t

def worksheet():
 t,row=call('worksheet-matrix',[sys.executable,'-I','-B',str(B/'qualify_offline.py')],B);assert row['exit']==0;t=json.loads(t);rows=t['integrated']; states={k:v['state'] for k,v in rows.items()}; retained=json.loads((B/'green.json').read_bytes());assert states=={k:v['state'] for k,v in retained['integrated'].items()};assert t['tests']==28 and t['skipped']==0 and len(rows)==19
 for k,v in rows.items():
  diag=v['diagnostic'];assert diag['bodySha256'] is None if v['state']=='UNVERIFIED' else bool(diag['bodySha256']);assert all(c[0] in ('Network.enable','Network.streamResourceContent') for c in v['commands'])
 assert set(k for k,s in states.items() if s=='VERIFIED')=={'partial','ordinary'} and states['wrong']=='MISMATCH' and states['bad first good later']=='UNVERIFIED'
 row.update(tests=t['tests'],skips=t['skipped'],cases=len(rows),states=dict(collections.Counter(states.values())))
 t,row=call('worksheet-offline-wrapper',[sys.executable,'-I','-B',str(B/'parent_canary.py'),'--offline-check'],B);assert row['exit']==0 and 'browser path NOT invoked' in t
 old=D/'r3-release-review/parent-validation/native-runs/b2f817cf-bbf0-4bbb-b003-72b900f55a51/receipt.json';raw=old.read_bytes();j=json.loads(raw);report['priorPhysicalOnly']={'sha256':H(raw),'rows':[{k:v[k] for k in ('case','noteEditObserved','firstResponseVerified','sha256')} for v in j['cases']]};assert len(j['cases'])==2 and all(v['noteEditObserved'] and not v['firstResponseVerified'] and v['sha256'] is None for v in j['cases']);assert j['revision']==REV

try:
 with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
  fs=[pool.submit(pricing),pool.submit(worksheet)]; failures=[]
  for f in fs:
   try:f.result()
   except Exception as exc: failures.append(repr(exc))
 assert not failures,failures;assert mark(W)==(REV,'');assert not git(W,'remote').strip();report['qualifiedOfflineOnly']=True
except Exception as exc:report['error']=repr(exc)
finally:
 report.update(finishedUTC=utc(),physicalCanaryRan=False,sharedAppChanged=False if mark(W)==(REV,'') else None);(run/'receipt.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf8');print(json.dumps({k:report[k] for k in ('qualifiedOfflineOnly','results','finishedUTC')}),report.get('error',''),flush=True)
sys.exit(0 if report['qualifiedOfflineOnly'] else 2)
