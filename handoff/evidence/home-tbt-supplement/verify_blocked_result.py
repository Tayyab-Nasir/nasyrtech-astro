"""Verify the unchanged archived R2 raw input hashes, metric replay and the new exclusion receipt. All writes here."""
import gzip,hashlib,json,subprocess,sys
from pathlib import Path
sys.dont_write_bytecode=True
import capture as C
from report import load,stats
H=C.H; old=C.R/'original'; idx={x['path']:x for x in load(old/'artifact-manifest.json')['files']}; checks=[]; rows=[]
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
for i in range(1,6):
    d=old/'performance/home'/f'run-{i:02}';saved=load(d/'metrics.json');m=json.loads(subprocess.check_output(['node',str(H/'score.mjs'),str(d),'18000'],text=True));raws={}
    for name in ('raw.json','trace.json.gz','devtoolslog.json.gz','metrics.json'):
        p=d/name;k=p.relative_to(old).as_posix();v=idx[k];assert p.stat().st_size==v['bytes'] and sha(p)==v['sha256'],k;raws[name]={'path':'../astra-r2/lab/original/'+k,'bytes':v['bytes'],'sha256':v['sha256']}
    assert all(m[k]==saved[k] for k in ('tbtMs','ttiMs','fcpMs')),i;assert (m['metricFailures'].get('TBT') or {}).get('code')==(saved['metricFailures'].get('TBT') or {}).get('code');rows.append({'slot':i,'fcpMs':m['fcpMs'],'ttiMs':m['ttiMs'],'tbtMs':m['tbtMs'],'failure':m['metricFailures'].get('TBT'),'raw':raws})
checks.append('Five archived Chrome traces/CDP logs/raw snapshots/metrics matched their existing R2 SHA-256 manifest; all FCP, TTI and TBT values matched exactly, including genuine nulls.')
assert [x['slot'] for x in rows if x['tbtMs'] is None]==[4,5];oldq=stats([x['tbtMs'] for x in rows if x['tbtMs'] is not None]);m=json.loads(subprocess.check_output(['node',str(H/'score.mjs'),str(old/'performance/home/run-01'),'14000'],text=True));assert m['tbtMs'] is None and m['ttiMs'] is None;checks.append('On the real first R2 trace, the 14s negative-control cutoff removed its 18s TTI/TBT instead of using the trace tail.')
s=load(H/'original/summary.json');assert s['coverage']=={'observed':0,'censored':0,'excluded-or-incomplete':0,'not-run':5} and all(s['cohortTBT'][k] is None for k in ('minMs','medianMs','q1Ms','q3Ms','iqrMs','maxMs'));assert not list((H/'original/series').glob('*/attempt-*/trace.json.gz'));checks.append('All five proposed 45s rows are not-run, not right-censored and not zeros; every original long-window descriptive statistic is null.')
d=H/'identity/browser-rejection';x=load(d/'receipt.json');assert x['studySample'] is False and not x['frozenDigestMatched'] and x['tbtMs'] is None and x['ttiMs'] is None
with gzip.open(d/'trace.json.gz','rt',encoding='utf8') as f:assert len(json.load(f)['traceEvents'])==x['traceEvents']>0
with gzip.open(d/'devtoolslog.json.gz','rt',encoding='utf8') as f:assert len(json.load(f))==x['devtoolsEvents']>0
lk=load(next((d/'admission').glob('lock-*.json')));assert Path(lk['lock']).resolve()==C.isolation.LOCK.resolve() and lk['byteAtOffset']==0 and lk['byteCount']==1 and lk['acquiredUTC']<=x['startedUTC']<=x['capturedUTC']<=lk['releasedUTC'];assert x['allowedReplies'] and all(C.lab.allowed('http://127.0.0.1:4870',r['url'],r['method']) and r['remoteIP']=='127.0.0.1' for r in x['allowedReplies']);checks.append('Diagnostic trace/log are valid gzip JSON; actual document SHA failed, CDP replies were read-only loopback, and the shared byte-0 lock covered the rejection. This is not a 45s trace.')
for cmd,args,expected in [('replay-original.cmd',['--check-only'],3),('replay-candidate.cmd',['--check-only'],3)]:
    z=subprocess.run(['cmd','/d','/c',str(H/cmd),*args],capture_output=True,text=True,timeout=20);assert z.returncode==expected,(cmd,z.returncode,z.stderr);checks.append(f'{cmd} --check-only → {z.returncode}: '+z.stderr.strip())
receipts=[H/'identity/initial.json',H/'identity/recheck.json',d/'receipt.json',d/'trace.json.gz',d/'devtoolslog.json.gz',next((d/'admission').glob('lock-*.json'))];manifest={p.relative_to(H).as_posix():{'bytes':p.stat().st_size,'sha256':sha(p)} for p in receipts};C.lab.save(H/'verification.json',{'verifiedUTC':C.lab.utc(),'status':'passed verification of rejection and offline metric replay; no completed long-window original benchmark','checks':checks,'archived18sOnly':{'rows':rows,'n':oldq['n'],'conditionalTBTStatistics':oldq},'new45sOriginal':s['cohortTBT'],'identityRawManifest':manifest});print('\n'.join(checks));print('18s historical only:',oldq,'; new 45s original:',s['cohortTBT']);
