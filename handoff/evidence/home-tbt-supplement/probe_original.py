"""Read-only identity probe. Never follows redirects. Writes receipts only in this supplement."""
import argparse, datetime as dt, hashlib, json, os, re, subprocess, time
from pathlib import Path
import capture as C

def inspect(cpu=True):
    C.check_pins();R=C.R;old=json.loads((R/'original/origin.json').read_bytes());root=C.lab.ORIGINAL;dist=root/'dist/client';origin='http://127.0.0.1:4870';env=dict(os.environ,GIT_OPTIONAL_LOCKS='0');git=lambda *args:subprocess.check_output(['git','--no-optional-locks','-C',str(root),*args],text=True,env=env).strip(); started=C.lab.utc(); port=4870
    listen=[c for c in C.psutil.net_connections('tcp4') if c.laddr.port==port and c.status=='LISTEN'];assert len(listen)==1 and listen[0].laddr.ip=='127.0.0.1'; proc=C.psutil.Process(listen[0].pid); ancestry=[]
    for p in [proc,*proc.parents()[:4]]:
        name=p.name();a=p.cmdline() if name.lower() in ('node.exe','workerd.exe') else [];ancestry.append({'pid':p.pid,'image':name,'wranglerLocal':name.lower()=='node.exe' and any('wrangler' in x.lower() for x in a) and 'dev' in a and '--local' in a and '--remote' not in a})
    code,headers,b=C.lab.fetch(origin,'/');home=old['routes']['home'];expected_hash=home['sha256'];now=C.digest(b);disk=(dist/'index.html');current_asset_links=re.findall(r'(?:src|href)=["\']([^"\']+?\.(?:m?js|css))["\']',b.decode()); expassets=old['sameOriginLinkedScriptStyleHashes']; newassets=[]
    for x in dict.fromkeys(current_asset_links):
        if not x.startswith('/') or not C.lab.allowed(origin,origin+x,'GET'):continue
        st,_,v=C.lab.fetch(origin,x);p=dist/x.lstrip('/'); newassets.append({'path':x,'code':st,'wireSha256':C.digest(v),'diskSha256':C.digest(p.read_bytes()) if p.is_file() else None,'knownFrozenPath':x in expassets,'knownFrozenSha256':expassets.get(x)})
    g=git('status','--porcelain=v1','--untracked-files=normal'); ref=git('rev-parse','HEAD'); known=[{'path':k,'archivedSha256':v,'presentInCurrentDist':(dist/k.lstrip('/')).is_file()} for k,v in expassets.items()]; d={'startedUTC':started,'finishedUTC':C.lab.utc(),'origin':origin,'route':'/','expectedCommit':C.lab.COMMIT,'observedHEAD':ref,'statusPorcelain':g.splitlines(),'worktreeClean':not g,'listenerPID':proc.pid,'listenerStartEpoch':proc.create_time(),'listenerImage':proc.name(),'localWrangler':any(x['wranglerLocal'] for x in ancestry),'ancestry':ancestry,'httpStatus':code,'observedBytes':len(b),'expectedBytes':home['bytes'],'expectedHomeSha256':expected_hash,'wireHomeSha256':now,'diskHomeSha256':C.digest(disk.read_bytes()),'diskLastWrittenUTC':dt.datetime.fromtimestamp(disk.stat().st_mtime,dt.timezone.utc).isoformat(),'wireETag':next((v for k,v in headers.items() if k.lower()=='etag'),None),'frozenETag':home['headers'].get('ETag'),'currentLinkedAssets':newassets,'frozenLinkedAssetListAcrossSixRoutes':known,'frozenHomeMatch':now==expected_hash,'approvedFrozenOriginal':not g and ref==C.lab.COMMIT and code==200 and now==expected_hash and all(a['knownFrozenSha256']==a['wireSha256']==a['diskSha256'] for a in newassets)}
    if cpu:
        a=C.isolation.cpu_snapshot();time.sleep(3);d['untimed3sCPUContext']=C.enriched_delta(a,C.isolation.cpu_snapshot());d['cpuContextNote']='Not a timed visit. Same boundary accounting, no causal attribution to a specific build.'
    return d
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('label',choices=['initial','recheck','final']);a=p.parse_args();d=inspect();target=C.H/'identity'/f'{a.label}.json'; assert not target.exists(),'refusing to overwrite an identity receipt';C.lab.save(target,d);print(json.dumps({k:d[k] for k in ('startedUTC','listenerPID','expectedHomeSha256','wireHomeSha256','worktreeClean','approvedFrozenOriginal')}));print('receipt:',target)
