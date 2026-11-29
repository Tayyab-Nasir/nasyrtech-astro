"""Read back the real packaged localhost listener without submitting or following redirects."""
from datetime import datetime, timezone
from hashlib import sha256
from http.client import HTTPConnection
from pathlib import Path
import gzip
import json
import re
import sys
import psutil
from built_site import PUBLIC_PATHS

ROOT=Path(__file__).resolve().parents[2]
CLIENT=ROOT/'dist/client'
PORT=4871


def request(path, encoding='identity'):
    assert path.startswith('/') and not path.startswith('//')
    c=HTTPConnection('127.0.0.1',PORT,timeout=12)
    try:
        c.request('GET',path,headers={'Accept-Encoding':encoding})
        r=c.getresponse(); body=r.read(); enc=r.getheader('Content-Encoding','identity')
        assert enc in ('identity','gzip'),enc
        decoded=gzip.decompress(body) if enc=='gzip' else body
        return r.status,r.getheader('Location'),decoded,enc,len(body)
    finally:c.close()


def main():
    receipt=json.loads((ROOT/'dist/server/local-preview.json').read_bytes())
    listeners=[c for c in psutil.net_connections('tcp4') if c.status=='LISTEN' and getattr(c.laddr,'port',None)==PORT]
    assert len(listeners)==1 and getattr(listeners[0].laddr,'ip',None)=='127.0.0.1'
    assert listeners[0].pid is not None
    worker=psutil.Process(listeners[0].pid)
    assert worker.name().lower()=='workerd.exe'
    live=Path(worker.cwd()); assert live.is_relative_to(ROOT/'.astro-local')
    frozen=json.loads((live/'local-preview.json').read_bytes())
    assert frozen==receipt,'Mounted package and current dist differ'
    assert sha256((live/'index.js').read_bytes()).hexdigest()==receipt['workerSha256']
    ancestors=[p for p in worker.parents() if p.name().lower()=='node.exe' and 'dev' in p.cmdline() and '--local' in p.cmdline() and '--remote' not in p.cmdline()]
    assert ancestors and any('--no-live-reload' in p.cmdline() and '--no-tunnel' in p.cmdline() for p in ancestors)
    manifest=json.loads((CLIENT/'route-manifest.json').read_bytes())
    paths=[p['path'] for p in manifest]
    assert len(paths)==len(set(paths))==178 and paths==PUBLIC_PATHS,'Manifest differs from the independently verified publication fixture'
    docs={}; linked=set()
    for entry in manifest+[{'path':'/__astro-build-probe-not-found__/','kind':'not-found'}]:
        path,kind=entry['path'],entry['kind']; special=kind=='not-found'
        file=CLIENT/'404.html' if special else CLIENT/path.strip('/')/'index.html'
        code,loc,body,_,_=request(path);assert code==(404 if special else 200) and not loc,(path,code,loc)
        assert body==file.read_bytes(),('unexpected served document',path)
        assert not re.search(rb'/@vite/client|/src/main\.tsx|@react-refresh|__vite_ping|<script[^>]+src="/assets/(?:HomePage|InnerPages|index)-',body),path
        islands=re.findall(rb'<astro-island\b[^>]*>',body)
        assert len(islands)==int(kind=='pricing' or path=='/services/workflow-automation/'),(path,len(islands))
        resources=set(x.decode() for x in re.findall(rb'(?:src|href|component-url|renderer-url)="(/assets/[^"<>]+\.(?:js|css))"',body))
        linked.update(resources);docs[path]={'status':code,'sha256':sha256(body).hexdigest(),'bytes':len(body),'islands':len(islands)}
    assets={}
    for path in sorted(linked):
        code,_,body,enc,wire=request(path,'gzip');assert code==200 and body==(CLIENT/path.lstrip('/')).read_bytes(),path
        assets[path]={'sha256':sha256(body).hexdigest(),'encodedBytes':wire,'decodedBytes':len(body),'contentEncoding':enc}
    for name in ('sitemap.xml','service-areas-sitemap.xml','services-sitemap.xml','robots.txt','route-manifest.json'):
        code,_,body,_,_=request('/'+name);assert code==200 and body==(CLIENT/name).read_bytes(),name
    status,loc,_,_,_=request('/privacy');assert (status,loc)==(308,'http://127.0.0.1:4871/privacy-policy/'),(status,loc)
    code,_,body,_,_=request('/api/assistant/config');conf=json.loads(body);flags={k:conf[k] for k in ('leadCapture','aiAvailable','calendarConnected','emailConnected')}
    assert code==200 and flags=={'leadCapture':True,'aiAvailable':False,'calendarConnected':False,'emailConnected':False},flags
    overview={'buildId':receipt['buildId'],'sourceRevision':receipt['sourceRevision'],'cleanBuild':not receipt['sourceDirtyAtBuild'],'origin':'http://127.0.0.1:4871','workerdPid':worker.pid,'localWranglerPids':[p.pid for p in ancestors],'mountedPackage':str(live),'reviewId':live.parents[1].name,'workerSha256':receipt['workerSha256'],'documentsRead':len(docs),'linkedJSAndCSS':len(assets),'discoveryResourcesRead':5,'unknownStatus':404,'privacyAlias':{'status':status,'location':loc},'capabilities':flags,'method':'GET only; no redirects followed'}
    dest=ROOT/'.astro-evidence'/(datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')+'-http.json');dest.parent.mkdir(exist_ok=True)
    with dest.open('x',encoding='utf8') as f:json.dump({**overview,'pages':docs,'assets':assets},f,indent=2)
    print(json.dumps({**overview,'report':str(dest)},indent=2))

if __name__=='__main__':main()
