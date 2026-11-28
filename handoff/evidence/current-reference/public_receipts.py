"""Cookie-free, GET-only public document/asset receipts. No response bodies/headers persisted."""
from __future__ import annotations
import datetime as dt, hashlib, json, re, subprocess, sys, time, urllib.parse, urllib.robotparser, xml.etree.ElementTree as ET
from pathlib import Path
from html.parser import HTMLParser

HERE=Path(__file__).resolve().parent
PUB='https://www.nasyrtech.com'
LOCAL='http://127.0.0.1:4873'
SEO=('/robots.txt','/sitemap.xml','/service-areas-sitemap.xml','/services-sitemap.xml')
MEDIA=('/favicon.svg','/images/nasyrtech-logo-ui.webp','/images/vora-audio.webp','/images/nasyrtech-locations.png','/images/markets/toronto-640.webp','/images/markets/toronto-1280.webp','/images/projects/boddle-hero-640.webp','/images/projects/boddle-world-1200.webp','/images/resources/sports-club-cover.webp','/downloads/sports-club-website-one-program-test.xlsx','/videos/ambient/hero-mobile.mp4','/videos/ambient/hero-desktop.mp4','/videos/ambient/footer-mobile.mp4','/videos/game-ui-ux-footbridge.vtt')
UA='NasyrTech-Reference-QA/1.0'
SHA=lambda b:hashlib.sha256(b).hexdigest()
NOW=lambda:dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
last_start=0.0

def allowed(path):
    q=urllib.parse.urlsplit(path)
    if (not path.startswith('/') or path.startswith('//') or q.scheme or q.netloc or q.query or q.fragment or '%' in path or '\\' in path or '..' in path or not re.fullmatch(r'/[A-Za-z0-9._/-]*',path) or path.startswith(('/api','/assistant-inbox','/cdn-cgi','/.'))): raise ValueError('outside public scope')

def get(base,path):
    global last_start
    if base!=LOCAL:raise RuntimeError('Public collection closed by founder; use retained receipts only. No public replay.')
    assert base in (PUB,LOCAL); allowed(path)
    if base==PUB:
        time.sleep(max(0,last_start+2.05-time.monotonic()));last_start=time.monotonic()
    cmd=['curl','-q','--silent','--show-error','--request','GET','--noproxy','*','--proto','=https' if base==PUB else '=http','--connect-timeout','6','--max-time','24','--user-agent',UA,'--compressed','--output','-','--write-out','\nREFQA_STATUS:%{http_code}',base+path]
    out=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
    if out.returncode: return 0,b'', NOW()
    b,_,s=out.stdout.rpartition(b'\nREFQA_STATUS:');return int(s),b,NOW()

class Doc(HTMLParser):
    def __init__(self): super().__init__(convert_charrefs=True);self.canon=[];self.protected={};self.assets=[]
    def handle_starttag(self,t,attrs):
        a=dict(attrs)
        if t=='link' and a.get('rel')=='canonical': self.canon.append(a.get('href',''))
        if t=='meta' and a.get('name','').lower() in ('google-site-verification','msvalidate.01'):
            v=a.get('content',''); self.protected.setdefault(a['name'].lower(),[]).append(SHA(v.encode()))
        for k in ('src','href'):
            v=a.get(k,'') or ''
            if v.startswith('/assets/') and re.fullmatch(r'/assets/[\w.-]+',v): self.assets.append(v)

# The only eligible removal is ONE terminal, inline Cloudflare JS-detection iframe script.
# Its fixed template hash is captured from the live homepage; only its documented
# ray and timestamp literals are variable. No other HTML or script is removed.
EDGE=re.compile(rb'''<script>\(function\(\)\{function c\(\)\{(?:(?!</script>)[\s\S]){200,3000}?\}\)\(\);</script>(?=</body>\s*</html>\s*\Z)''')
PARAM=re.compile(rb"(window\.__CF\$cv\$params=\{r:')[0-9a-f]{16}(',t:')[A-Za-z0-9+/=_-]{8,80}('\};)")

def doc_record(b,edge_template):
    d=Doc();d.feed(b.decode('utf-8'));hits=list(EDGE.finditer(b)); matched=False; skeleton=None; stripped=b
    if len(hits)==1:
        e=hits[0].group(); e2,n=PARAM.subn(rb'\1{RAY}\2{TIME}\3',e)
        ray=re.search(rb"window\.__CF\$cv\$params=\{r:'([0-9a-f]{16})'",e)
        if ray and e.count(ray[1])==2 and e.count(b'?ray='+ray[1]+b"'")==1:
            e2=e2.replace(b'?ray='+ray[1]+b"'",b"?ray={RAY}'")
        else:n=0
        if n==1 and b'/cdn-cgi/challenge-platform/scripts/jsd/main.js' in e and b"createElement('iframe')" in e and b'visibility=\'hidden\'' in e:
            skeleton=SHA(e2);matched=edge_template is None or skeleton==edge_template
            if matched:stripped=b[:hits[0].start()]+b[hits[0].end():]
    lf=lambda v:v.replace(b'\r\n',b'\n')
    return {'canon':d.canon,'protected_meta':d.protected,'linked_assets':sorted(set(d.assets)),'edge_script_count':len(hits),'edge_recognized':matched,'edge_template_sha256':skeleton,'without_edge_sha256':SHA(stripped),'without_edge_lf_sha256':SHA(lf(stripped)),'lf_sha256':SHA(lf(b))}

def rec(base,p,typ,edge_template=None):
    s,b,t=get(base,p);r={'path':p,'kind':typ,'status':s,'observed_utc':t,'bytes':len(b),'sha256':SHA(b)}
    if typ=='html' and s==200:r.update(doc_record(b,edge_template))
    if typ=='xml' and s==200:
        # Accept only a small first-party literal sitemap: no DTD/entities.
        if len(b)>2_000_000 or b'<!' in b:raise ValueError('invalid sitemap envelope')
        x=ET.fromstring(b);r['paths']=[]
        for loc in x.findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc'):
            u=urllib.parse.urlsplit(loc.text);p2=u.path
            if (u.scheme,u.netloc,u.query,u.fragment)!=('https','www.nasyrtech.com','',''):raise ValueError('unexpected sitemap destination')
            allowed(p2);r['paths'].append(p2)
        if len(r['paths'])!=len(set(r['paths'])):raise ValueError('duplicate sitemap loc')
    return r,b

def dump(f,obj):f.write(json.dumps(obj,sort_keys=True,separators=(',',':'))+'\n');f.flush()

def main():
    if len(sys.argv)!=2 or sys.argv[1]!='live':raise SystemExit('usage: python public_receipts.py live')
    run=HERE/'live.jsonl'; f=run.open('x',encoding='utf-8',newline='\n'); rules=urllib.robotparser.RobotFileParser(); main_paths=[]; anchor=None;linked=set()
    with f:
        for p in SEO:
            r,b=rec(PUB,p,'robots' if p==SEO[0] else 'xml');dump(f,r)
            assert r['status']==200,(p,r['status'])
            if p==SEO[0]: rules.parse(b.decode('utf-8').splitlines())
            if p=='/sitemap.xml':main_paths=r['paths']
        assert main_paths and '/' in main_paths
        for i,p in enumerate(['/',*sorted(set(main_paths)-{'/'})]):
            assert rules.can_fetch(UA,PUB+p),p
            r,b=rec(PUB,p,'html',anchor)
            if p=='/' and r.get('edge_recognized'):anchor=r['edge_template_sha256']
            dump(f,r);linked.update(r.get('linked_assets',[]))
            if r['status'] in (403,429):raise SystemExit(f'public access stopped: {r["status"]} {p}')
            if i%25==0:print('public canonical',i+1,'/',len(main_paths),'edge template',anchor or 'none',flush=True)
        for p in sorted(linked):
            assert rules.can_fetch(UA,PUB+p);r,_=rec(PUB,p,'asset');dump(f,r)
            if r['status'] in (403,429):raise SystemExit('public asset access stopped')
        for p in MEDIA:
            assert rules.can_fetch(UA,PUB+p);r,_=rec(PUB,p,'media');dump(f,r)
            if r['status'] in (403,429):raise SystemExit('public media access stopped')
    print('canonical rows',len(main_paths),'linked assets',len(linked),'finished',NOW(),flush=True)
if __name__=='__main__':raise SystemExit('Public collection closed. Use verify_reference.py for loopback-only verification.')
