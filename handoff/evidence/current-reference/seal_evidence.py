"""Hash the fixed evidence and fail closed on copied verification values or traffic credentials. No public traffic."""
import hashlib,json,re,sys
from html.parser import HTMLParser
from pathlib import Path
from build_reference import E,space
from seal_package import pkg
H=lambda b:hashlib.sha256(b).hexdigest()
VOLATILE={'runtime.json','port-preflight.json','evidence-seal.json'}
class Protected(HTMLParser):
    def __init__(self):super().__init__();self.private=[]
    def handle_starttag(self,name,attrs):
        a=dict(attrs)
        if name=='meta' and a.get('name','').lower() in ('google-site-verification','msvalidate.01'):self.private.append(a['content'].encode())
def calc():
    space(); info,d=pkg();p=Protected();p.feed((d/'client/index.html').read_text(encoding='utf8'));assert len(p.private)==2
    restricted=p.private+[t.stem.encode() for t in (d/'client').glob('*.txt') if re.fullmatch('[a-fA-F0-9]{24,}',t.stem)];rows=[]
    for f in sorted(E.rglob('*')):
        if not f.is_file() or '__pycache__' in f.parts:continue
        k=f.relative_to(E).as_posix()
        if k=='evidence-seal.json':continue
        assert f.suffix.lower() in {'.md','.json','.jsonl','.cmd','.cjs','.py'},'Unexpected evidence format'
        b=f.read_bytes();assert not any(x in b for x in restricted),f'Protected verification value appeared in {k}'
        if f.suffix in ('.json','.jsonl','.md'):
            assert not re.search(rb'(?im)^(?:set-cookie|cookie|authorization|proxy-authorization)\s*:',b),f'Raw HTTP credential field {k}'
            assert not re.search(rb'(?i)"(?:headers|cookies|set-cookie|authorization)"\s*:',b),f'Raw HTTP field capture {k}'
            assert not re.search(rb'\b(?:sk-proj-[A-Za-z0-9_-]{24,}|sk-or-v1-[0-9a-f]{64}|gsk_[A-Za-z0-9]{40,})\b',b),f'Credential-shaped material {k}'
        if k not in VOLATILE:rows.append({'path':k,'bytes':len(b),'sha256':H(b)})
    digest=H(''.join(f"{r['sha256']} {r['bytes']} {r['path']}\n" for r in rows).encode());return {'root_sha256':digest,'files':rows,'package_sha256':info['package_sha256'],'excluded_operational_files_that_change_on_restart':sorted(VOLATILE-{'evidence-seal.json'}),'protected_home_values_and_public_verification_filename_absent':True,'no_traffic_header_or_cookie_dump_detected':True}
if __name__=='__main__':
    r=calc();f=E/'evidence-seal.json'
    if sys.argv[1:]==['--record']:
        with f.open('x',encoding='utf8',newline='\n') as z:json.dump(r,z,indent=2);z.write('\n')
    elif sys.argv[1:]==['--check']:assert r==json.loads(f.read_bytes()),'Evidence seal drift'
    else:raise SystemExit('usage: --record|--check')
    print('Evidence privacy/identity gate passed',len(r['files']),'fixed artifacts',r['root_sha256'])
