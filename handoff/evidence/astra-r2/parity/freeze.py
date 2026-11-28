"""Freeze source receipts locally. Will not replace an existing golden receipt."""
from pathlib import Path
from scope import HERE,PROJECT
import collections, csv, datetime, hashlib, json, os, re, subprocess, zipfile
from urllib.parse import urlsplit


SOURCE=Path('C:/Users/Asus/.codex/worktrees/nasyrtech-city-services/Brand Website')
DIST=SOURCE/'dist/client'
LEDGER=PROJECT/'preflight/production-source-routes.csv'
PIN='489e9e5a6b215e46681e12291896b157466498cf'
SITEMAPS=('sitemap.xml','services-sitemap.xml','service-areas-sitemap.xml')
PRIVATE_PATH=re.compile(r'(^|/)(?:\.env(?:\.|$)|\.dev\.vars|\.wrangler|\.git|\.ssh|secrets?|private|credentials?|db|api)(?:/|$)|\.(?:pem|key|pfx|sqlite3?|db|har|sql|log|bak)$',re.I)
SECRET_CONTENT=re.compile(rb'-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:x-amz-signature|x-goog-signature|access_token|client_secret|refresh_token|signature|key-pair-id)=[^\s&"<>]{6,}|\b(?:AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{25,}|sk-[A-Za-z0-9_-]{25,})')
def dump(path,obj):
    path.write_text(json.dumps(obj,ensure_ascii=False,sort_keys=True,indent=2)+'\n',encoding='utf8')
def digest(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda:f.read(1024*1024),b''):h.update(block)
    return h.hexdigest()
def record(path):return {'bytes':path.stat().st_size,'sha256':digest(path)}
def walk(root):
    if not root.is_dir():raise ValueError('Directory does not exist: '+str(root))
    public_shell={'assistant-inbox','assistant-inbox/inbox.css','assistant-inbox/inbox.js'}
    for directory,dirs,names in os.walk(root,topdown=True,followlinks=False):
        dirs.sort();names.sort()
        for name in [*dirs,*names]:
            f=Path(directory)/name;rel=f.relative_to(root).as_posix();parts=rel.lower().split('/')
            if f.is_symlink() or (hasattr(f,'is_junction') and f.is_junction()):raise ValueError('Refusing linked artifact: '+rel)
            if PRIVATE_PATH.search(rel) or any(p.startswith(('.env','.dev.vars')) or p in {'admin','inbox','inboxes','mailbox','mailboxes','session','sessions','keys','tokens','secrets','credentials','private'} for p in parts) or ('assistant-inbox' in parts and rel not in public_shell) or re.search(r'(?:service[-_]?account|credentials?|access[-_]?tokens?|inbox[-_](?:records|messages|export))\.(?:json|csv|txt|ya?ml)$',name,re.I):raise ValueError('Potentially private artifact name in public build; stop without reading: '+rel)
            if name in names:yield rel,f

def file_class(rel):
    if rel.endswith('.html'):return 'html'
    if rel in SITEMAPS:return 'sitemap'
    if rel=='robots.txt':return 'robots'
    if rel in ('_headers','_redirects','.assetsignore','_routes.json'):return 'serving-config'
    if rel=='route-manifest.json':return 'route-manifest'
    if rel.startswith(('assets/','_astro/')) and rel.endswith(('.js','.css','.map')):return 'framework-bundle'
    if rel.startswith('downloads/'):return 'download'
    if rel.startswith('licenses/') or 'license' in rel.lower() or (rel.endswith('.json') and rel.startswith(('images/','videos/'))):return 'rights-sidecar'
    if rel.startswith('assistant-inbox/'):return 'public-shell-static'
    if rel.endswith(('.woff','.woff2','.ttf','.otf')):return 'font'
    if rel.startswith('videos/'):return 'video-or-captions'
    if rel.startswith('images/') or rel.endswith('.svg'):return 'image'
    return 'other-public'

def git(*args):return subprocess.check_output(['git','--no-optional-locks','-C',str(SOURCE),*args]).decode('utf8').strip()
def freeze():
    g=HERE/'golden'; g.mkdir(exist_ok=True)
    for n in ('build-files.json','source-files.json','rights.zip','rights-index.json','freeze.json'):
        if (g/n).exists():raise SystemExit('Refusing to overwrite '+str(g/n))
    head=git('rev-parse','HEAD');state=git('status','--porcelain')
    if head!=PIN or state:raise SystemExit('Source is not clean at the pinned commit; abort')
    files={rel:{'kind':file_class(rel),**record(f)} for rel,f in walk(DIST)}
    with LEDGER.open(encoding='utf-8-sig',newline='') as f:rows=list(csv.DictReader(f))
    paths={urlsplit(r['url']).path:r for r in rows}
    if len(rows)!=177 or len(paths)!=len(rows):raise SystemExit('Unexpected preflight coverage')
    src_meta=json.loads((DIST/'route-manifest.json').read_text(encoding='utf8'))
    if len(src_meta)!=len(paths) or {d['path'] for d in src_meta}!=set(paths):raise SystemExit('Source route manifest and preflight disagree')
    for route,row in paths.items():
        if not route.startswith('/') or not route.endswith('/') or '..' in route or row['http_status']!='200':raise SystemExit('Unexpected ledger route')
        rel=route.lstrip('/')+'index.html'
        if files[rel]['sha256']!=row['source_sha256']:raise SystemExit('Source HTML hash differs from preflight: '+route)
    srcfiles={};rights=set()
    for rel in git('ls-files').splitlines():
        f=SOURCE/rel
        if not f.is_file() or PRIVATE_PATH.search(rel):continue
        if rel in {'DESIGN.md','PRODUCT.md','src/StudioFooter.tsx','src/ScrollSignature.tsx','src/signaturePath.ts','src/CaseStudies.tsx','src/content.ts','src/MotionExperience.tsx'}:rights.add(rel);srcfiles[rel]=record(f)
        if (rel.startswith(('src/','shared/','worker/','public/','motion/')) or (rel.startswith('assets/') and not rel.startswith('assets/qa/')) or rel in ('index.html','scripts/prerender.mjs','package.json','package-lock.json','vite.config.ts','wrangler.jsonc','wrangler.toml','docs/locations-photography.md','docs/locations-geography.md','MEDIA-SOURCES.md','catalog-image-sources.json','service-image-sources.json','.openai/asset-provenance.txt','docs/pricing-package-inventory.csv','server/inbox-html.ts')):srcfiles[rel]=record(f)
        if rel in ('MEDIA-SOURCES.md','catalog-image-sources.json','service-image-sources.json','.openai/asset-provenance.txt','docs/locations-photography.md','docs/locations-geography.md','src/market-photos.ts','src/completed-media.ts','src/expansion-media.ts','src/media-catalog.ts','src/completed-projects.ts','src/project-expansion.ts','scripts/vite/sites-vite-plugin.LICENSE','public/archivo-license.txt') or rel.startswith('public/licenses/') or rel.startswith(('public/images/','public/videos/')) and rel.endswith('.json') or rel.startswith('assets/') and not rel.startswith('assets/qa/') and f.suffix.lower() in {'.json','.txt','.md','.csv'}: rights.add(rel)
    for name in ('archivo','caveat'):
        r='node_modules/@fontsource-variable/'+name+'/LICENSE'
        if (SOURCE/r).is_file():rights.add(r)
    rightsidx={}
    with zipfile.ZipFile(g/'rights.zip','x',compression=zipfile.ZIP_DEFLATED) as z:
        for rel in sorted(rights):
            f=SOURCE/rel
            # Freeze the entire rights/provenance index by digest. Never copy catalogs, URL sidecars, source code, credentials or records into the evidence archive.
            legal=(rel in {'DESIGN.md','public/archivo-license.txt','public/licenses/vengeance-ui.txt','scripts/vite/sites-vite-plugin.LICENSE','node_modules/@fontsource-variable/archivo/LICENSE','node_modules/@fontsource-variable/caveat/LICENSE'})
            if legal:
                data=f.read_bytes()
                if SECRET_CONTENT.search(data):raise ValueError('Sensitive marker in allowlisted document; refused')
                info=zipfile.ZipInfo(rel,(1980,1,1,0,0,0)); info.compress_type=zipfile.ZIP_DEFLATED;z.writestr(info,data)
            rightsidx[rel]={**record(f),'archived':legal}
    # Output is hashes only for machine-readable delivery files, private services and source originals are never copied.
    dump(g/'build-files.json',files);dump(g/'source-files.json',srcfiles);dump(g/'rights-index.json',rightsidx)
    receipt={'commit':head,'clean':not state,'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'source':str(SOURCE),'client':str(DIST),'ledger_sha256':digest(LEDGER),'ledger_routes_sha_matched':len(rows),'html_files':sum(v['kind']=='html' for v in files.values()),'build_files':len(files),'build_bytes':sum(v['bytes'] for v in files.values()),'build_classes':dict(collections.Counter(v['kind'] for v in files.values())),'source_receipts':len(srcfiles),'rights_records':len(rightsidx),'rights_archived':sum(v['archived'] for v in rightsidx.values()),'routes':{d['path']:{'file':d['path'].lstrip('/')+'index.html','kind':d['kind'],'category':paths[d['path']]['category']} for d in src_meta},'sealed':{n:digest(g/n) for n in ('build-files.json','source-files.json','rights-index.json','rights.zip')}}
    dump(g/'freeze.json',receipt)
    print(json.dumps({k:v for k,v in receipt.items() if k not in ('routes','sealed')},sort_keys=True))
if __name__=='__main__':freeze()
