"""Seal or check a built private package. Never uses a sibling build or Git worktree as an asset source."""
import hashlib,json,os,re,stat,sys
from pathlib import Path
from build_reference import E,ROOT,PRIVATE,EXPECTED,space,preflight

sha=lambda b:hashlib.sha256(b).hexdigest()
STASH=PRIVATE/'stash'
RECEIPT=E/'package.json';MANIFEST=E/'package-files.json'
def enumerate_package(root):
    rows=[]
    for p in root.rglob('*'):
        st=p.lstat()
        if p.is_symlink() or getattr(st,'st_file_attributes',0)&getattr(stat,'FILE_ATTRIBUTE_REPARSE_POINT',0):raise ValueError('reparse point in package')
        if p.is_dir():continue
        rel=p.relative_to(root).as_posix()
        if any(x.startswith(('.env','.dev.vars')) for x in p.relative_to(root).parts):raise ValueError('environment file in output')
        if not p.is_file():raise ValueError('unexpected special file')
        ph=sha(rel.encode('utf-8'))
        shown='client/<public-verification-filename-redacted>.txt' if re.fullmatch(r'client/[0-9A-Fa-f-]{20,}\.txt',rel) else rel
        with p.open('rb') as f: h=hashlib.file_digest(f,'sha256').hexdigest()
        rows.append({'path':shown,'path_sha256':ph,'bytes':st.st_size,'sha256':h})
    rows.sort(key=lambda x:x['path_sha256']);return rows

def digest(rows):return sha(''.join(f"{r['path_sha256']} {r['bytes']} {r['sha256']}\n" for r in rows).encode('ascii'))
def save(p,o):
    with p.open('x',encoding='utf-8',newline='\n') as f:json.dump(o,f,indent=2,sort_keys=True);f.write('\n')
def pkg():
    info=json.loads(RECEIPT.read_bytes());h=info['package_sha256'];assert re.fullmatch('[0-9a-f]{64}',h)
    root=STASH/h/'dist';assert root.is_dir() and str(root)==info['stash_dist'];return info,root

def check():
    info,root=pkg();rows=enumerate_package(root)
    assert digest(rows)==info['package_sha256'] and rows==json.loads(MANIFEST.read_bytes()),'package manifest mismatch'
    assert all((p.stat().st_mode & stat.S_IWRITE)==0 for p in root.rglob('*') if p.is_file()),'sealed file is writable'
    print('SEALED',info['package_sha256'],len(rows),'files',sum(r['bytes'] for r in rows),'bytes',flush=True);return info,root

def create():
    preflight();space();assert not RECEIPT.exists() and not MANIFEST.exists()
    staging=ROOT/'dist';assert (staging/'client/route-manifest.json').is_file() and (staging/'server/index.js').is_file()
    pages=json.loads((staging/'client/route-manifest.json').read_bytes());assert len(pages)==len(set(p['path'] for p in pages))
    cfg=json.loads((staging/'server/wrangler.json').read_bytes());assert cfg['main']=='index.js' and cfg['assets']['directory']=='../client' and cfg['assets']['binding']=='ASSETS' and not cfg['vars']
    assert len(cfg['d1_databases'])==1 and cfg['d1_databases'][0]['database_id']=='00000000-0000-4000-8000-000000000000' and cfg['d1_databases'][0]['binding']=='DB'
    assert not cfg.get('routes') and not cfg.get('account_id') and not cfg.get('r2_buckets') and not cfg.get('services')
    rows=enumerate_package(staging);h=digest(rows);dest=STASH/h/'dist';dest.parent.mkdir(exist_ok=False,parents=True);staging.rename(dest)
    for p in dest.rglob('*'):
        if p.is_file():p.chmod(stat.S_IREAD)
    save(MANIFEST,rows)
    save(RECEIPT,{'package_sha256':h,'identity_algorithm':'SHA-256 of ASCII lines path_sha256 SP decimal_file_size SP file_sha256 LF, sorted lexicographically by path_sha256; paths UTF-8 with / relative to dist; all regular files incl private server and release metadata, no symlinks','source_commit':EXPECTED,'stash_dist':str(dest),'visitor_assets':str(dest/'client'),'file_count':len(rows),'bytes':sum(r['bytes'] for r in rows),'canonical_pages':len(pages),'client_html_files':len(list((dest/'client').rglob('*.html'))),'client_file_count':sum(r['path'].startswith('client/') for r in rows),'server_file_count':sum(r['path'].startswith('server/') for r in rows),'dependency_receipt':'source-dependencies.json','all_files_os_read_only':True,'private_server_entry_sha256':sha((dest/'server/index.js').read_bytes()),'config_sha256':sha((dest/'server/wrangler.json').read_bytes()),'homepage_sha256':sha((dest/'client/index.html').read_bytes()),'no_build_stubs':True,'free_bytes_after_seal':space()})
    check()
if __name__=='__main__':
    if sys.argv[1:]==['seal']:create()
    elif sys.argv[1:]==['verify']:check()
    else:raise SystemExit('usage: python seal_package.py seal|verify')
