"""Read-only editorial proof. No public requests, submissions, DB migrations or provider bindings.
Run with: python -B ../evidence/editorial-sync/prove_editorial.py (after npm run build).
"""
import contextlib
import datetime
import difflib
import functools
import hashlib
import http.client
import http.server
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import xml.etree.ElementTree as ET
from pathlib import Path

import psutil

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
BASE = HERE.parents[1]
SITE = BASE/'site'
GOLD = BASE/'evidence/astra-r2/parity/golden'
REFERENCE = BASE/'reference/92e3337'
OLD = SITE/'.astro-local/6ace1e5d-d3fe-49b6-9dee-453554e79259/package'
ORIGINAL = '92e33375410cece68bb5a7cb776e7bf1292bd0d8'
ORIGINAL_PACKAGE = '71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5'
OLD_ORIGINAL = '489e9e5a6b215e46681e12291896b157466498cf'
START = '4ca40cc900064cb37c0099019a4a0911023de3d6'
COMMIT = '162a9163f7181f2ea6a29932fec8a533fda6e2de'
ORIGIN = 'https://www.nasyrtech.com'
HOST, PORT = '127.0.0.1', 4874
HUB, GUIDE = '/resources/', '/resources/sports-club-website-redesign/'
COVER, BOOK = '/images/resources/sports-club-cover.webp', '/downloads/sports-club-website-one-program-test.xlsx'
DISCOVERY = ['/sitemap.xml', '/services-sitemap.xml', '/service-areas-sitemap.xml', '/robots.txt', '/route-manifest.json']
PATHS = [HUB, GUIDE, COVER, BOOK, *DISCOVERY]
BLOBS = ['public'+COVER, 'public'+BOOK, 'scripts/verify-seo.mjs', 'src/InnerPages.tsx', 'src/ResourcesPage.tsx', 'src/SportsClubWebsiteArticle.tsx', 'src/routes.ts']
sys.path.insert(0, str(GOLD.parent))
import parity  # read-only original QA extractor; never a build input


def sha(b): return hashlib.sha256(b).hexdigest()
def load(p): return json.loads(p.read_bytes())
def git(root, *args): return subprocess.check_output(['git','--no-optional-locks','-C',str(root),*args])
def file_at(root, path): return root/path.lstrip('/')/ 'index.html' if path.endswith('/') else root/path.lstrip('/')
def listener(): return [c for c in psutil.net_connections('tcp4') if c.status=='LISTEN' and c.laddr.port==PORT]


def get(path):
    assert path in PATHS
    c = http.client.HTTPConnection(HOST, PORT, timeout=12)
    try:
        c.request('GET', path, headers={'Accept-Encoding':'identity'})
        r = c.getresponse(); b = r.read()
        assert r.status==200 and not r.getheader('Location'), (path,r.status)
        assert r.getheader('Content-Encoding','identity')=='identity'
        return b
    finally: c.close()


def fetch(root):
    out = {p:get(p) for p in PATHS}
    for p,b in out.items(): assert b==file_at(root,p).read_bytes(), ('HTTP != packaged bytes',p)
    return out


class PublicFiles(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        if self.path not in PATHS: return self.send_error(404)
        return super().do_GET()


@contextlib.contextmanager
def reference_server(client, handler=PublicFiles):
    assert not listener(), 'Do not take an occupied port'
    with http.server.HTTPServer((HOST,PORT),functools.partial(handler,directory=str(client))) as server:
        t = threading.Thread(target=server.serve_forever,daemon=True); t.start()
        try: yield
        finally: server.shutdown(); t.join()


@contextlib.contextmanager
def astro_worker(client, receipt):
    assert not listener(), 'Do not take an occupied port'
    server = client.parent/'server'
    # No package duplication: same Worker bytes and exact built client directory;
    # only the port and asset-directory relocation differ in the scratch config.
    scratch = Path.home()/'AppData/Local/hermes/cache/scratch'
    with tempfile.TemporaryDirectory(prefix='nt-editorial-', dir=scratch) as temp:
        td = Path(temp); controller = td/'server'; controller.mkdir(); cfg = load(server/'wrangler.json')
        assert cfg['workers_dev'] is False and cfg['preview_urls'] is False
        assert cfg['dev']['ip']==HOST and cfg['dev']['port']==4871 and cfg['assets']['directory']=='../client'
        assert all(x.get('remote') is False for x in cfg['d1_databases']) and not cfg.get('services')
        assert not any(k in cfg for k in ('routes','account_id','r2_buckets'))
        cfg['assets']['directory'] = str(client); cfg['dev']['port'] = PORT
        (controller/'wrangler.json').write_text(json.dumps(cfg), encoding='utf8'); shutil.copyfile(server/'index.js',controller/'index.js')
        assert sha((controller/'index.js').read_bytes())==receipt['workerSha256']
        env = {k:v for k,v in os.environ.items() if k.upper() in {'PATH','PATHEXT','SYSTEMROOT','WINDIR','SYSTEMDRIVE','COMSPEC','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'}}
        home, tmp = td/'home', td/'temp'; home.mkdir(); tmp.mkdir()
        env.update({k:str(home) for k in ['HOME','USERPROFILE','LOCALAPPDATA','APPDATA','XDG_CONFIG_HOME','XDG_CACHE_HOME']})
        env.update({k:str(tmp) for k in ['TMP','TEMP','TMPDIR']})
        env.update(CI='true',NO_COLOR='1',NO_UPDATE_NOTIFIER='1',WRANGLER_SEND_METRICS='false',CLOUDFLARE_CF_FETCH_ENABLED='false',CLOUDFLARE_INCLUDE_PROCESS_ENV='false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV='false',NODE_OPTIONS='--require "'+(SITE/'scripts/astro/loopback-only.cjs').as_posix()+'"')
        cmd=[shutil.which('node'),str(SITE/'node_modules/wrangler/bin/wrangler.js'),'dev','--local','--config',str(controller/'wrangler.json'),'--persist-to',str(td/'state'),'--ip',HOST,'--port',str(PORT),'--inspector-ip',HOST,'--inspector-port','0','--no-tunnel','--no-live-reload','--no-show-interactive-dev-session','--no-bundle']
        with (td/'worker.log').open('wb') as log:
            # Scratch HOME, runtime state and the log MUST sit outside the watched project.
            child=subprocess.Popen(cmd,cwd=controller,env=env,stdin=subprocess.DEVNULL,stdout=log,stderr=log)
            parent=psutil.Process(child.pid)
            try:
                deadline=time.monotonic()+45
                while time.monotonic()<deadline:
                    if child.poll() is not None: raise RuntimeError((td/'worker.log').read_text(encoding='utf8',errors='replace')[-2400:])
                    sockets=listener()
                    logbytes=(td/'worker.log').read_bytes()
                    if sockets and (b'Ready on ' in logbytes or b'Local server updated and ready' in logbytes):
                        assert len(sockets)==1 and sockets[0].laddr.ip==HOST
                        worker=psutil.Process(sockets[0].pid); assert worker.name().lower()=='workerd.exe' and worker in parent.children(recursive=True)
                        break
                    time.sleep(.2)
                else: raise TimeoutError('Our packaged Worker did not become ready')
                yield {'workerdPid':worker.pid,'launcherPid':child.pid,'localOnly':True,'noTunnel':True,'noLiveReload':True,'requests':'GET only'}
            except Exception:
                print((td/'worker.log').read_text(encoding='utf8',errors='replace')[-3500:].encode('ascii','backslashreplace').decode(),file=sys.stderr)
                raise
            finally:
                owned=parent.children(recursive=True)+[parent] if parent.is_running() else []
                for p in reversed(owned):
                    with contextlib.suppress(psutil.NoSuchProcess): p.terminate()
                _, remaining=psutil.wait_procs(owned,timeout=7)
                for p in remaining:
                    with contextlib.suppress(psutil.NoSuchProcess): p.kill()
                psutil.wait_procs(remaining,timeout=4); child.wait(timeout=4)
    assert not listener(), 'The temporary listener did not release :4874'


def main():
    assert git(SITE,'rev-parse','HEAD').decode().strip()==COMMIT and git(SITE,'rev-parse','HEAD^').decode().strip()==START
    assert git(REFERENCE,'rev-parse','HEAD').decode().strip()==ORIGINAL
    assert not git(REFERENCE,'status','--porcelain','--untracked-files=no')
    reference_receipt=load(BASE/'evidence/current-reference/package.json'); assert (reference_receipt['source_commit'],reference_receipt['package_sha256'])==(ORIGINAL,ORIGINAL_PACKAGE)
    original_client=Path(reference_receipt['visitor_assets']); candidate_client=SITE/'dist/client'
    assert original_client==(REFERENCE/'.sites-runtime/reference-qa/stash'/ORIGINAL_PACKAGE/'dist/client')
    built=load(SITE/'dist/server/local-preview.json'); assert built['sourceDirtyAtBuild'] is False and built['sourceRevision']==COMMIT
    old=load(OLD/'server/local-preview.json'); assert old['buildId']=='932a241173b8026f7dac9577f9415b5f979073be67785c1e4bdb10d2e3ff28f8'
    witness=load(BASE/'preflight/editorial-source-live-witness.json'); assert (witness['source'],witness['previous'])==(ORIGINAL,OLD_ORIGINAL)
    blob_ids={f:git(REFERENCE,'rev-parse',ORIGINAL+':'+f).decode().strip() for f in BLOBS}
    assert all(git(SITE,'rev-parse',COMMIT+':'+f).decode().strip()==v for f,v in blob_ids.items())
    prerender=git(SITE,'show',COMMIT+':scripts/prerender.mjs'); row=b"  ['/resources/sports-club-website-redesign/', '2026-11-28'],\n"
    assert prerender.count(row)==1 and prerender.replace(row,b'')==git(SITE,'show',START+':scripts/prerender.mjs')
    with reference_server(original_client): ref=fetch(original_client)
    with astro_worker(candidate_client,built) as backend: new=fetch(candidate_client)
    for p in [COVER,BOOK,*DISCOVERY]: assert ref[p]==new[p], ('must be byte-identical',p)
    for p in (COVER,BOOK): assert (len(new[p]),sha(new[p]))==(witness['assetEquality'][p]['bytes'],witness['assetEquality'][p]['sha256'])
    fixture=(SITE/'tests/astro/publication-2026-11-28.txt').read_text(encoding='ascii').splitlines()
    sealed=(GOLD/'discovery.json').read_bytes(); assert sha(sealed)==load(GOLD/'seal.json')['files']['discovery.json']
    previous=[v['loc'].removeprefix(ORIGIN) for v in json.loads(sealed)['sitemaps']['sitemap.xml']]
    assert len(set(fixture))==len(fixture)==178 and len(previous)==len(set(previous))==177 and [p for p in fixture if p!=GUIDE]==previous
    assert [v['path'] for v in json.loads(new['/route-manifest.json'])]==fixture
    # The bytes came from the two verified local packages; no external XML is accepted.
    xml=ET.fromstring(new['/sitemap.xml']).findall('{*}url')
    assert [v.findtext('{*}loc') for v in xml]==[ORIGIN+p for p in fixture]
    assert [v.findtext('{*}lastmod') for v in xml if v.findtext('{*}loc')==ORIGIN+GUIDE]==['2026-11-28']
    assert sha(new['/sitemap.xml'])==load(BASE/'preflight/publication-drift-20261128T052127Z.json')['sitemap_sha256']
    semantics={}
    for path in (HUB,GUIDE):
        a,b=[parity.extract(x[path].decode('utf8')) for x in (ref,new)]; assert a.keys()==b.keys()
        keys=sorted(set(a)-{'resources','inline_css','verbatim_body_text'})
        different=[k for k in keys if a[k]!=b[k]]; assert not different,(path,different)
        assert parity.norm(a['verbatim_body_text'])==parity.norm(b['verbatim_body_text'])
        hints=lambda doc:[x for x in doc['resources'] if x.get('as') in ('font','image')]
        assert hints(a)==hints(b)
        semantics[path]={'matchingFields':keys,'matchingSHA256ByField':{k:parity.sig(a[k]) for k in keys},'normalizedVerbatimTextEqual':True,'fontAndImageHintsEqual':True,'title':b['title'],'canonical':b['canonical'],'h1':[v['visible'] for v in b['visible_headings'] if v['tag']=='h1']}
        if path==HUB: semantics[path]['listing']=[x for x in b['links'] if x['attrs'].get('href')==GUIDE]
        else:
            fragments=[re.findall(rb'<article\b[^>]*>.*?</article>',x[path],re.S) for x in (ref,new)]
            assert len(fragments[0])==1 and fragments[0]==fragments[1]
            f=fragments[0][0]; guide=ET.fromstring(f); schemas=[s['mainEntity'] for s in b['jsonld'] if s.get('mainEntity',{}).get('@type')=='Article']
            assert len(schemas)==1
            semantics[path].update(articleBytes=len(f),articleSha256=sha(f),allArticleTextNodesSha256=parity.sig(list(guide.itertext())),textNodes=len(list(guide.itertext())),articleSchema=schemas[0],date={'attribute':guide.find('.//time').get('dateTime'),'display':guide.findtext('.//time')},articleLinks=[{'href':e.get('href'),'label':''.join(e.itertext()),'download':'download' in e.attrib} for e in guide.iter('a')],cover=guide.find('.//img').attrib)
    # Exactly which pre-existing Astro files changed? Compare every byte, not only the editor's targets.
    tree=lambda p:{f.relative_to(p).as_posix() for f in p.rglob('*') if f.is_file()}
    prior=OLD/'client'; x,y=tree(prior),tree(candidate_client)
    delta={'added':sorted(y-x),'removed':sorted(x-y),'modified':sorted(p for p in x&y if (prior/p).read_bytes()!=(candidate_client/p).read_bytes())}
    assert set(delta['added'])=={BOOK.lstrip('/'),COVER.lstrip('/'),GUIDE.lstrip('/')+'index.html'} and not delta['removed'] and delta['modified']==['resources/index.html','route-manifest.json','sitemap.xml'],delta
    before=(OLD/'server/index.js').read_text(encoding='utf8').splitlines(); after=(SITE/'dist/server/index.js').read_text(encoding='utf8').splitlines()
    worker_diff=[s for s in difflib.ndiff(before,after) if s.startswith(('+ ','- '))]; assert len(worker_diff)==1 and worker_diff[0].startswith('+ ') and GUIDE in worker_diff[0]
    report={'ok':True,'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'Editorial + publication only; not a full migration, interaction, visual or cutover gate. No public GET/POST or protected listener used.','commit':COMMIT,'parent':START,'source':ORIGINAL,'sealedOriginalPackage':reference_receipt['package_sha256'],'oldAstroBuild':old['buildId'],'astroBuild':built['buildId'],'astroClientTree':built['clientTree'],'cleanBuild':True,'matchedGitBlobIds':blob_ids,'astroPrerenderOnlyOneLastmodRow':True,'loopback':{'address':f'{HOST}:{PORT}','original':'Read-only HTTP server for sealed current-original public files','candidate':'Packaged local Wrangler/workerd, isolated scratch state and HOME',**backend,'closed':not listener()},'HTTP200':{p:{'originalBytes':len(ref[p]),'astroBytes':len(new[p]),'originalSHA256':sha(ref[p]),'astroSHA256':sha(new[p]),'byteEqual':ref[p]==new[p]} for p in PATHS},'semantics':semantics,'fixture':{'old':len(previous),'new':len(fixture),'added':[GUIDE],'removed':[],'priorOrderPreserved':True,'allPublicationFilesByteEqual':True,'articleLastmod':'2026-11-28'},'priorAstroClient':{'fromCount':len(x),'toCount':len(y),'unchangedExistingBytes':len(x&y)-len(delta['modified']),**delta},'worker':{'trackedEntryUnchanged':built['sourceSha256']==old['sourceSha256'],'packagedSha256':built['workerSha256'],'onlyBundleDelta':'One sports-club row from the shared route table.'}}
    assert report['worker']['trackedEntryUnchanged']
    print(json.dumps(report,indent=2,ensure_ascii=True))

if __name__=='__main__': main()
