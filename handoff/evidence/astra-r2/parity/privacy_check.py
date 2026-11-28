"""Check shipped public evidence for high-confidence secret markers without printing matching text."""
import base64,datetime,gzip,json,re,sys,zipfile
from collections import Counter
from freeze import HERE,SECRET_CONTENT,dump
from local_http import HEAD_ONLY,ALLOW_INBOX,safe_target
from markup_snapshot import G,load

def main():
    patterns=[SECRET_CONTENT,re.compile(rb'\bBearer\s+[A-Za-z0-9_.~-]{18,}|\beyJ[A-Za-z0-9_-]{12,}\.eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{10,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bAIza[0-9A-Za-z_-]{35}\b',re.I)]
    scanned=Counter();flagged=[];rt=load(G/'runtime.json');spec=rt['specs'];obs=rt['observations'];issues=[]
    def scan(path,data,kind):
        scanned[kind]+=1
        if any(rx.search(data) for rx in patterns):flagged.append(path)
    for top in [G,HERE/'inventory',HERE/'reports']:
        for p in sorted(top.rglob('*')):
            if not p.is_file() or p.name=='privacy-scope.json':continue
            rel=p.relative_to(HERE).as_posix()
            if p.suffix=='.gz':scan(rel,gzip.decompress(p.read_bytes()),'decompressed_pages')
            elif p.suffix=='.zip':
                with zipfile.ZipFile(p) as z:
                    for n in z.namelist():scan(rel+'::'+n,z.read(n),'allowlisted_archived_docs')
            else:scan(rel,p.read_bytes(),'text_metadata_inventories_reports')
    for t,s in spec.items():
        safe_target(t);w=obs[t]
        if s['method'] not in {'GET','HEAD'} or (t in HEAD_ONLY and (s['method']!='HEAD' or w['bytes']!=0)):issues.append(t)
    if set(spec)!=set(obs):issues.append('coverage mismatch')
    info={'result':'PASS' if not flagged and not issues else 'FAIL','utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scanned_types':dict(scanned),'flagged_files_only':flagged,'scope_violations':issues,'protected_document_methods':{t:{'method':spec[t]['method'],'received_bytes':obs[t]['bytes'],'status':obs[t]['status']} for t in sorted(HEAD_ONLY)},'public_shell_assets_hashed_not_archived':sorted((ALLOW_INBOX-HEAD_ONLY)&set(spec)),'wire_methods':dict(Counter(s['method'] for s in spec.values())),'observations':len(obs),'policy':'Only unauthenticated loopback reads; credential-like strings are searched without storing matches. No DB, runtime records, cookies, secret stores or private API reads. Pattern check is additional evidence, not a universal secret classifier.'};dump(HERE/'reports/privacy-scope.json',info);print(json.dumps(info,sort_keys=True));return int(info['result']!='PASS')
if __name__=='__main__':sys.exit(main())
