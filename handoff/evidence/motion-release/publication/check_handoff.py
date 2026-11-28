"""Stdlib-only, offline verification of the retained release-gate handoff and its control data."""
import argparse,datetime,hashlib,json,re,shutil,stat,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent
SPEC={'original':'original-20261128T075022614643Z','interim':'interim-20261128T075122491999Z','interimFreshCLI':'interim-20261128T075622206050Z','pricingDisk':'pricing-disk-20261128T075522489200Z','adverse':'adverse-controls-20261128T075717750554Z','rejectedOldAsFinal':'final-20261128T075719505006Z'}
def need(x,m):
 if not x:raise ValueError(m)
def path(n):
 need(isinstance(n,str) and re.fullmatch(r'[\w./-]+',n) and not n.startswith('/') and '..' not in n.split('/'),'unsafe relative evidence path');p=ROOT/n;need(p.resolve().is_relative_to(ROOT),'linked evidence outside root');return p
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read(p):return json.loads(p.read_bytes())
def register():
 f=ROOT/'HANDOFF.json';need(not f.exists(),'immutable handoff already exists');files=sorted([p for p in ROOT.iterdir() if p.is_file() and p!=f]+list((ROOT/'controls').glob('*.json'))+[p for tag in SPEC.values() for p in (ROOT/'runs'/tag).iterdir() if p.is_file()]);items={p.relative_to(ROOT).as_posix():sha(p) for p in files};summary={}
 for role,t in SPEC.items():
  d=ROOT/'runs'/t;p=d/('blocked.json' if role=='rejectedOldAsFinal' else 'summary.json');x=read(p);summary[role]={'result':x['result'],'path':p.relative_to(ROOT).as_posix(),'sha256':sha(p)}
 current={'schema':1,'owner':'NT-ASTRO-1128 / static publication','checkedUTC':datetime.datetime.now(datetime.timezone.utc).isoformat(),'finalPackageTested':False,'expenseExternalUSD':0,'diskFreeBytes':shutil.disk_usage(ROOT).free,'budgetBytes':25*1024**2,'bytesOfPinnedInputs':sum(p.stat().st_size for p in files),'currentOriginalRevision':'92e33375410cece68bb5a7cb776e7bf1292bd0d8','currentOriginalSeal':'71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5','summary':summary,'files':items,'scope':'Static publication, not delivery. Hashes detect changes against the handed-off bytes; not signatures.'}
 raw=(json.dumps(current,sort_keys=True,indent=2)+'\n').encode();need(current['bytesOfPinnedInputs']+len(raw)<=current['budgetBytes'],'evidence cap');
 with f.open('xb') as stream:stream.write(raw)
def verify():
 f=ROOT/'HANDOFF.json';x=read(f);need(not x['finalPackageTested'] and set(x['summary'])==set(SPEC),'wrong control scope');items=x['files'];
 for n,h in items.items():need(sha(path(n))==h,'hash mismatch '+n)
 for k,tag in SPEC.items():
  z=x['summary'][k];p=path(z['path']);need(p.parent==ROOT/'runs'/tag and z['sha256']==items[z['path']] and read(p)['result']==z['result'],'summary mismatch');
  if k=='rejectedOldAsFinal':need(z['result']=='BLOCKED' and not(p.parent/'http.json').exists(),'stale candidate allowed');continue
  sig=read(p.parent/'SHA256SUMS.json');need(set(sig)=={q.name for q in p.parent.iterdir() if q.name!='SHA256SUMS.json'} and all(items[(p.parent/n).relative_to(ROOT).as_posix()]==v for n,v in sig.items()),'run manifest coverage mismatch')
  if k in ('original','interim','interimFreshCLI'):
   s=read(p);need((s['result'],s['canonical200'],s['redirects'],s['semanticDocumentMatches'],s['protectedNameByteMatches'],s['actual404Status'],s['worker5xx'],s['issues'])==('PASS-CONTROL-NOT-DELIVERY',178,398,179,575,404,0,[]),'HTTP control verdict mismatch')
  elif k=='pricingDisk':
   s=read(p);need(s['result']=='PASS-DISK-CONTROL-NOT-DELIVERY' and s['pricingFragments']==84 and s['requests']==0 and not s['issues'],'pricing-only control mismatch')
  elif k=='adverse':
   s=read(p);need(len(s['controls'])==9 and all(c.get('rejected') for c in s['controls'].values()),'negative controls incomplete')
 size=sum(p.stat().st_size for p in ROOT.rglob('*') if p.is_file());print('VERIFIED',len(items),'SHA-256 paths;',len(SPEC),'control receipts;',size,'current evidence bytes;',shutil.disk_usage(ROOT).free,'free disk bytes; HANDOFF SHA256',sha(f));return 0
if __name__=='__main__':
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--register-initial-handoff',action='store_true',help=argparse.SUPPRESS);args=ap.parse_args()
 try:
  if args.register_initial_handoff:register()
  raise SystemExit(verify())
 except (ValueError,OSError,KeyError) as e:print('BLOCKED:',e,file=sys.stderr);raise SystemExit(2)
