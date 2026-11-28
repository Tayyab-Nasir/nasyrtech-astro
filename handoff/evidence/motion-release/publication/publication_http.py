"""One fixed IPv4 loopback GET/HEAD at a time. No JS, proxies, redirect following or endpoint discovery."""
import argparse, datetime, http.client, json, re, shutil, sys, time
from collections import Counter
from pathlib import Path
from publication_gate import *
MAX_EVIDENCE=25*1024**2; MAX_BODY=64*1024**2
PIN_HEADERS=('x-robots-tag','content-disposition','content-security-policy','x-frame-options','x-content-type-options','referrer-policy')
MISSING={NF:'true-404','/__nasyrtech-migration-nonexistent-page__/':'historical-true-404','/assets/__publication-missing__.js':'missing-script','/images/__publication-missing__.webp':'missing-image','/downloads/__publication-missing__.xlsx':'missing-download','/first-workflow/not-a-real-channel/':'worker-alias-error','/game-brief/unmapped-control/':'unknown-alias-subpath'}
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def space():return {'diskFreeBytes':shutil.disk_usage(HERE).free,'ownedEvidenceBytes':sum(p.stat().st_size for p in HERE.rglob('*') if p.is_file()),'limitBytes':MAX_EVIDENCE}
def put(path,obj):
 need(path.absolute().is_relative_to(HERE) and not path.is_symlink(),'only owned evidence');data=json.dumps(obj,ensure_ascii=True,sort_keys=True,indent=1,allow_nan=False).encode()+b'\n';s=space();need(s['ownedEvidenceBytes']+len(data)<=MAX_EVIDENCE and s['diskFreeBytes']>len(data)+32*1024**2,'evidence/disk budget');path.parent.mkdir(parents=True,exist_ok=True)
 with path.open('xb') as f:f.write(data)
def run_dir(role):
 s=space();need(s['diskFreeBytes']>32*1024**2 and s['ownedEvidenceBytes']+1024**2<MAX_EVIDENCE,'space guard');p=HERE/'runs'/(role+'-'+datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'));p.mkdir(parents=True,exist_ok=False);return p
def aliases():
 gold=load(R2/'golden/runtime.json');archive=load(R2/'inventory/redirect-aliases.json');out={}
 for a in archive:
  t=a['target'];z=gold['specs'][t];v=gold['observations'][t];need(t not in out and z['kind']==a['kind'] and z['method']==a['method'] and z['expected_status']==a['status']==v['status'] and z['expected_location']==a['location']==v['location'],'historical redirect source mismatch');out[t]=(z['method'],z['expected_status'],z['expected_location'],z['kind'])
 need(len(out)==396,'historical alias count');
 for t in (ADD.rstrip('/'),ADD+'index.html'):
  need(t not in out,'new article aliases overlap');out[t]=('HEAD',307,ADD,'redirect:current-article')
 need(len(out)==398,'current alias count');return out
def spec(files):
 rs=route_list();exact_routes([x['path'] for x in load(ORIGPKG/'client/route-manifest.json')]);out={}
 def add(t,method,status,loc,kind,n=None):
  need(t not in out,'duplicate request '+red(t));safe_request(t,method);out[t]={'method':method,'status':status,'location':loc,'kind':kind,'diskFile':n}
 for t in rs:add(t,'GET',200,None,'canonical',htmlfile(t))
 for t,kind in MISSING.items():add(t,'GET',404,None,kind,'404.html')
 for t,(method,status,loc,kind) in aliases().items():add(t,method,status,loc,kind)
 add('/assistant-inbox/','HEAD',200,None,'public-shell-headers-only')
 for n in sorted(files):
  if n.endswith('.html'):continue
  if n in CONFIG:add('/'+n,'GET',404,None,'nonpublic-serving-config','404.html')
  else:add('/'+n,'GET',200,None, 'pricing-fragment' if n.startswith(PFX) else 'framework' if GEN.fullmatch(n) else 'protected-asset',n)
 return out
def wire(origin,port,target,s):
 safe_request(target,s['method']);c=http.client.HTTPConnection('127.0.0.1',port,timeout=8)
 try:
  c.request(s['method'],target,headers={'Accept-Encoding':'identity','User-Agent':'Local-Publication-Receipt/1','Connection':'close'});r=c.getresponse();headers={k.lower():v for k,v in r.getheaders()};need(headers.get('content-encoding','identity').lower()=='identity','unexpected encoded response');rawloc=headers.get('location');loc=rawloc
  if loc==origin or loc and loc.startswith(origin+'/'):loc='{ORIGIN}'+loc[len(origin):]
  if s['kind']=='nonpublic-serving-config':need(r.status==404,'nonpublic serving config unexpectedly readable; body not read')
  h=hashlib.sha256();n=0
  while b:=r.read(256*1024):
   n+=len(b);need(n<=MAX_BODY,'public payload over limit');h.update(b)
  stable={k:headers[k] for k in PIN_HEADERS if k in headers};
  if target.startswith('/assistant-inbox'):stable['cache-control']=headers.get('cache-control')
  return {'status':r.status,'location':loc if loc==s['location'] or loc is None else '<unexpected-location-sha256:'+sha(loc.encode())+'>','mime':headers.get('content-type','').split(';')[0].strip().lower(),'relevantHeaders':stable,'bytes':n,'bodySha256':h.hexdigest() if s['method']=='GET' else None}
 finally:c.close()
def capture(role,pkg,origin,files,identity,d):
 port=port_for(role,origin);before=listener(role,origin,pkg);specs=spec(files);gold=load(R2/'golden/runtime.json')['observations'];rows={};issues=[];start=now();s0=space();expected_historical={}
 if role=='original':
  for line in (REF/'visitor-requests.jsonl').read_bytes().splitlines():
   a=json.loads(line);need(a['visitor_equals_file'] and a['status']==200 and a['visitor_sha256']==a['sealed_file_sha256'],'prior original public receipt invalid');expected_historical[a['path']]=a['visitor_sha256']
 elif role=='interim':
  r=load(E/'integration/editorial-162a916/refreshed-preview.json');pr=Path(r['report']);need(pr.resolve().is_relative_to(ROOT/'site/.astro-evidence'),'unexpected prior interim report');a=load(pr);need(a['cleanBuild'] and all(a[k]==identity[k] for k in ('sourceRevision','buildId','workerSha256')) and set(a['pages'])==set(route_list())|{NF},'stale interim body receipt');expected_historical={k:z['sha256'] for k,z in a['pages'].items()}
 need(set(expected_historical)<=set(specs),'uncovered prior HTTP receipts');seen=set()
 for t,s in specs.items():
  expected=files.get(s['diskFile']);method=s['method'];q=red(t);z=wire(origin,port,t,s);bad=[]
  if t=='/':bind_body(z['bodySha256'],expected,'/')
  if z['status']!=s['status']:bad.append('status')
  if z['location']!=s['location']:bad.append('Location')
  if s['diskFile'] and (z['bodySha256']!=expected or not expected):bad.append('disk-vs-HTTP SHA256')
  if t in expected_historical:
   seen.add(t)
   if z['bodySha256']!=expected_historical[t]:bad.append('retained-HTTP-receipt SHA256')
  if method=='HEAD' and z['bytes']!=0:bad.append('HEAD-body')
  if s['diskFile'] and s['diskFile'].endswith('.html') and z['mime']!='text/html':bad.append('HTML MIME')
  if s['kind']=='pricing-fragment' and z['mime']!='application/json':bad.append('pricing JSON MIME')
  if s['kind']=='framework' and ((t.endswith('.css') and z['mime']!='text/css') or (t.endswith('.js') and z['mime'] not in ('text/javascript','application/javascript','application/ecmascript','text/ecmascript'))):bad.append('framework MIME')
  if t.split('?')[0] in ('/assistant-inbox','/assistant-inbox/','/assistant-inbox/index.html') and (method!='HEAD' or z['relevantHeaders']!=gold[t]['headers']):bad.append('public-shell privacy headers')
  if rstatus:=z['status']>=500:bad.append('Worker/server error')
  if bad:issues.append({'path':q,'differences':bad})
  rows[q]={'method':method,'kind':s['kind'],'expectedStatus':s['status'],'expectedLocation':s['location'],'diskFile':red(s['diskFile']) if s['diskFile'] else None,'diskSha256':expected,**z};time.sleep(.040)
 after=listener(role,origin,pkg);need(before==after,'listener/mount changed during sweep');need(len(rows)==len(specs) and seen==set(expected_historical),'HTTP coverage mismatch');counts=Counter(z['status'] for z in rows.values());out={'schema':1,'role':role,'checkedUTC':[start,now()],'budgetAtStart':s0,'origin':origin,'package':identity,'listenerBefore':before,'listenerAfter':after,'expectedRequests':len(specs),'requestCount':len(rows),'methods':dict(Counter(x['method'] for x in rows.values())),'statuses':dict(counts),'redirectCount':sum(x['kind'].startswith('redirect:') for x in rows.values()),'historicalActiveBodyReceiptsRechecked':len(seen),'worker5xxCount':sum(v for k,v in counts.items() if k>=500),'issues':issues,'rows':rows,'requestPolicy':'One in flight; fixed 40ms minimum pause; literal loopback; static manifest/fixture only; no redirects, cookies, JS, dynamic API, analytics, chat, consent or external request; inbox shell HEAD only.'};put(d/'http.json',out);return out
def validate_inventory(files,client):
 a=original();rs=route_list();need(files.get('route-manifest.json')==MANIFEST,'full route manifest bytes differ');exact_routes([x['path'] for x in load(client/'route-manifest.json')]);want={htmlfile(t) for t in [*rs,NF]};need(want=={n for n in a if n.endswith('.html')}=={n for n in files if n.endswith('.html')},'extra or missing canonical HTML/404');
 fixed={n:h for n,h in a.items() if not n.endswith('.html') and not GEN.fullmatch(n)};need(len(fixed)==575,'original protected file count');return fixed
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--record-controls',action='store_true',required=True);args=ap.parse_args();pins();fixture=pricing_fixture();fp=HERE/'pricing-fixture.json'
 if not fp.exists():put(fp,fixture)
 for role,root,origin in [('original',ORIGPKG,'http://127.0.0.1:4873'),('interim',INTPKG,'http://127.0.0.1:4871')]:
  d=run_dir(role);print('Capturing',d.name,flush=True);files,ident=package(role,root,origin);validate_inventory(files,root/'client');x=capture(role,root,origin,files,ident,d);print(role,x['requestCount'],'requests;',len(x['issues']),'issues',flush=True)
