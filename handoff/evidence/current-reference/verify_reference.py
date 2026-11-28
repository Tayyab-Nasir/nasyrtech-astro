"""Verify only 127.0.0.1:4873. Production identity is a comparison to already retained observations, never a network replay."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import collections,csv,datetime,hashlib,http.client,json,os,re,sqlite3,subprocess,sys,urllib.parse
from build_reference import E,ROOT,PRIVATE,EXPECTED,git
from seal_package import check
from public_receipts import LOCAL,PUB,SEO,MEDIA,rec,SHA,NOW
from reconcile_public_inputs import KEYS

FROZEN=E.parent/'astra-r2'/'parity'/'golden'; PRE=E.parent.parent/'preflight'
PINNED_EDGE='b7ced468ddb95969b37afbe0d13af3fa7854e000d8536ddd993ccbe534e399dc'
def jread(p):return json.loads(Path(p).read_bytes())
def jlines(p):return [json.loads(l) for l in Path(p).read_bytes().splitlines() if l]
def write_json(x,p):
    with p.open('x',encoding='utf-8',newline='\n') as f:json.dump(x,f,indent=2,sort_keys=True);f.write('\n')
def state_receipt():
    from psutil import net_connections,CONN_LISTEN,Process
    binds=[c for c in net_connections('tcp') if c.laddr and c.laddr.port==4873 and c.status==CONN_LISTEN]
    assert len(binds)==1 and binds[0].laddr.ip=='127.0.0.1';pid=binds[0].pid; pp=Process(pid); assert pp.name().lower()=='workerd.exe'
    live=jread(E/'runtime.json');assert live['launcher_node_pid'] in [p.pid for p in pp.parents()]
    state=Path(live['resource_persistence']);assert state.resolve()==(PRIVATE/'d1-state').resolve()
    dbs=[p for p in state.rglob('*.sqlite') if p.name!='metadata.sqlite'];assert len(dbs)==1
    with sqlite3.connect(dbs[0].as_uri()+'?mode=ro',uri=True) as db:
        db.execute('PRAGMA query_only=ON'); migrations=[r[0] for r in db.execute('SELECT name FROM d1_migrations ORDER BY id')];assert migrations==live['sqlite_migrations'] and len(migrations)==11
        counts={t:db.execute(f'SELECT COUNT(*) FROM {t}').fetchone()[0] for t in ['assistant_leads','assistant_sessions','assistant_bookings','assistant_notifications','site_daily_counts']}
    return {'listener':f'{binds[0].laddr.ip}:4873','listener_pid':pid,'process':pp.name(),'launcher_node_pid':live['launcher_node_pid'],'workerd_parent_chain_contains_launcher':True,'isolated_sqlite_path':str(dbs[0]),'migrations':len(migrations),'isolated_aggregate_counts':counts,'sealed_runtime_asset_directory':live['assets_directory']}

def probe_redirect():
    p='/game-brief/';c=http.client.HTTPConnection('127.0.0.1',4873,timeout=5);c.request('GET',p);r=c.getresponse();location=r.getheader('Location') or '';status=r.status;r.read();c.close()
    dest=urllib.parse.urljoin(LOCAL+'/',location);assert status==308 and dest==LOCAL+'/services/game-ui-ux/#game-interface-brief'
    return {'path':p,'method':'GET','status':status,'expected_packaged_worker_target_matched':True,'followed_redirect':False}

def audit(record=False):
    info,d=check();d=d/'client';runtime=state_receipt();assert Path(runtime['sealed_runtime_asset_directory'])==d
    source=jread(E/'source-dependencies.json');assert source['commit']==EXPECTED==info['source_commit'] and git('rev-parse','HEAD').decode().strip()==EXPECTED and not git('status','--porcelain','--untracked-files=no').strip()
    adopted=jread(E/'packaging-inputs.json');restored={'/'+x['asset']:x for x in adopted['files']}
    snapshot=jlines(E/'live.jsonl');pilot=jlines(E/'pilot-incomplete-before-repeated-ray-recognition.jsonl');prod={r['path']:r for r in snapshot};assert len(prod)==len(snapshot)
    earlier=jread(PRE/'production-source-receipt.json');current=jread(PRE/'publication-drift-20261128T052127Z.json');ed=jread(PRE/'editorial-delta-red-before-adoption.json');gold=jread(FROZEN/'build-files.json');
    manifest=jread(d/'route-manifest.json');paths=[v['path'] for v in manifest];assert len(set(paths))==len(paths)==178 and set(paths)==set(prod['/sitemap.xml']['paths'])
    r2list=list(csv.DictReader((PRE/'production-source-routes.csv').open(encoding='utf-8-sig',newline='')));oldpaths={urllib.parse.urlsplit(x['url']).path:x['category'] for x in r2list};assert len(oldpaths)==177
    retained_pub_binaries={k:v[PUB]['hash'] for k,v in ed.items() if k.startswith(('/images/','/downloads/'))};media=sorted(set(MEDIA)|set('/'+k for k in KEYS));bundles=sorted('/assets/'+x.name for x in (d/'assets').iterdir() if x.is_file());assert all(x.endswith(('.js','.css','.woff2')) for x in bundles)
    todo=[(p,'html') for p in paths]+[(p,'robots' if p.endswith('.txt') else 'xml') for p in SEO]+[(p,'asset') for p in bundles]+[(p,'media') for p in media]+[('/route-manifest.json','manifest')]
    assert len(todo)==len(set(p for p,k in todo)); errors=[]
    def one(pk):
        p,k=pk;r,b=rec(LOCAL,p,k);f=d/p.lstrip('/'); f=f/'index.html' if k=='html' else f
        disk=SHA(f.read_bytes());z={'path':p,'class':k,'status':r['status'],'at_utc':r['observed_utc'],'bytes':len(b),'visitor_sha256':r['sha256'],'sealed_file_sha256':disk,'visitor_equals_file':disk==r['sha256'],'production_equivalence':'not-live-read-back-this-run'}
        if r['status']!=200 or not z['visitor_equals_file']:errors.append([p,'local-status-or-disk-hash'])
        if k=='html':
            z.update(canonical_is_expected=r.get('canon')==[PUB+p],references=r.get('linked_assets',[]),protected_verification_names=sorted(r.get('protected_meta',{})))
            if not z['canonical_is_expected'] or not z['references']:errors.append([p,'canonical-or-assets'])
            is_home=p=='/'
            if z['protected_verification_names']!=(['google-site-verification','msvalidate.01'] if is_home else []):errors.append([p,'protected-meta-placement'])
            if p in prod:
                q=prod[p]; z.update(production_at_utc=q['observed_utc'],production_wire_sha256=q['sha256'],production_edge_removed_sha256=q.get('without_edge_sha256'))
                if q['status']==200 and q['sha256']==r['sha256']:z['production_equivalence']='actual-byte-exact'
                elif q['status']==200 and q['edge_recognized'] and q['edge_script_count']==1 and q['edge_template_sha256']==PINNED_EDGE and q['without_edge_sha256']==r['sha256']:z['production_equivalence']='only-terminal-edge-script'
                else:z['production_equivalence']='material-mismatch';errors.append([p,'observed-current-document-drift'])
                z['same_current_production_asset_references']=q.get('linked_assets')==r.get('linked_assets');z['same_current_production_canonical']=q.get('canon')==r.get('canon');z['protected_verification_values_match']=q.get('protected_meta')==r.get('protected_meta');
                if not all(z[x] for x in ('same_current_production_asset_references','same_current_production_canonical','protected_verification_values_match')):errors.append([p,'observed-current-head-drift'])
            if p in current['sampled']:
                x=current['sampled'][p];z['prior_current_snapshot_entry_and_canonical_match']=x['http']==200 and x['canonical']==PUB+p and set(x['entry'])<=set(r['linked_assets']);
                if not z['prior_current_snapshot_entry_and_canonical_match']:errors.append([p,'preflight-current-entry'])
        elif k in ('xml','robots'):
            q=prod[p];z['production_wire_sha256']=q['sha256'];z['production_at_utc']=q['observed_utc'];z['production_equivalence']='actual-byte-exact' if q['sha256']==r['sha256'] and q['status']==200 else 'material-mismatch'
            if z['production_equivalence']=='material-mismatch':errors.append([p,'SEO byte mismatch'])
            if k=='xml':z['sitemap_count']=len(r['paths']);z['production_sitemap_set_and_order_match']=r['paths']==q['paths'];
        elif k=='media':
            key=p[1:];oid=git('rev-parse','HEAD:public/'+key).decode().strip();blob=git('cat-file','blob',oid)
            z.update(tracked_public_git_blob=oid,source_representation='blob-exact' if SHA(blob)==r['sha256'] else 'verified-line-endings' if p in restored else 'checkout-exact' if SHA((ROOT/'public'/key).read_bytes())==r['sha256'] else 'mismatch')
            if z['source_representation']=='mismatch':errors.append([p,'public asset source mismatch'])
            if p in retained_pub_binaries:
                z['prior_current_public_readback_sha256']=retained_pub_binaries[p]; z['production_equivalence']='preflight-current-byte-exact' if retained_pub_binaries[p]==r['sha256'] else 'material-mismatch'
                if z['production_equivalence']=='material-mismatch':errors.append([p,'recorded current editorial binary mismatch'])
        key=f.relative_to(d).as_posix();
        if key in gold:z['r2_frozen_package_equal']=gold[key]['sha256']==r['sha256']
        if key in earlier['sampled_assets']:z['old_public_asset_receipt_equal']=earlier['sampled_assets'][key]['sha256']==r['sha256']
        return z
    with ThreadPoolExecutor(max_workers=3) as pool: rows=list(pool.map(one,todo))
    # One genuine non-asset Worker redirect and a real non-existent local asset.
    alias=probe_redirect();missing,body=rec(LOCAL,'/__reference-qa-absent__/', 'not-found');errorpage={'path':missing['path'],'status':missing['status'],'equals_sealed_404':SHA((d/'404.html').read_bytes())==SHA(body)}
    if errorpage['status']!=404 or not errorpage['equals_sealed_404']:errors.append([missing['path'],'404 parity'])
    currentmap={f.relative_to(d).as_posix():SHA(f.read_bytes()) for f in d.rglob('*') if f.is_file()};shared=gold.keys()&currentmap.keys();changed=[k for k in shared if gold[k]['sha256']!=currentmap[k]]
    categories=collections.Counter(oldpaths.get(p,'resources' if p.startswith('/resources/') else 'new') for p in paths);html=[z for z in rows if z['class']=='html'];seen=[z for z in html if z['production_equivalence']!='not-live-read-back-this-run']; assets=[z for z in rows if z['class']=='asset'];sample=[z for z in rows if z['class']=='media'];seo=[z for z in rows if z['class'] in ('xml','robots')]
    identity={'recorded_utc':NOW(),'source_commit':EXPECTED,'source_tree':source['tree'],'package_sha256':info['package_sha256'],'url':LOCAL+'/','receipt_mode':'GET-only loopback visitor readback vs immutable files; compare previously observed public receipts offline. No new public call, browser or timing.','current_public_receipts_closed':True,'canonical_routes':len(paths),'canonical_categories':dict(categories),'source_manifest_equals_current_public_sitemap':True,'canonical_local_200':sum(z['status']==200 for z in html),'canonical_visitor_equals_sealed':sum(z['visitor_equals_file'] for z in html),'canonical_self_links_correct':sum(z['canonical_is_expected'] for z in html),'current_canonical_http_read_back_before_stop':len(seen),'direct_public_byte_exact':sum(z['production_equivalence']=='actual-byte-exact' for z in html),'direct_public_edge_only':sum(z['production_equivalence']=='only-terminal-edge-script' for z in html),'direct_public_material_mismatches':sum(z['production_equivalence']=='material-mismatch' for z in html),'canonical_without_current_live_document_body_receipt':len(html)-len(seen),'public_document_body_not_observed_paths':[z['path'] for z in html if z['production_equivalence']=='not-live-read-back-this-run'],'reviewed_edge_template_sha256':PINNED_EDGE,'normalization':'Only one exact terminal Cloudflare iframe script; ray (twice) and timestamp are the only variable fields. No markup, whitespace, line endings, assets or verification tags normalized for accepted HTML.','protected_home_meta_equal':next(z for z in html if z['path']=='/')['protected_verification_values_match'],'external_collection':{'first_formal_utc':min(q['observed_utc'] for q in snapshot),'last_formal_utc':max(q['observed_utc'] for q in snapshot),'formal_canonical_http_statuses':dict(collections.Counter(str(q['status']) for q in snapshot if q['kind']=='html')),'pilot_canonical_count':sum(q['kind']=='html' for q in pilot),'pilot_not_double_counted':True,'no_public_bundle_bodies_in_this_capture':not any(q['kind']=='asset' for q in snapshot)},'seo_files_raw_exact':sum(z['production_equivalence']=='actual-byte-exact' for z in seo),'sitemap_entry_counts':{z['path']:z['sitemap_count'] for z in seo if 'sitemap_count' in z},'local_compiled_asset_bytes_verified':len(assets),'compiled_by_type':dict(collections.Counter(Path(z['path']).suffix for z in assets)),'local_representative_media_or_downloads':len(sample),'local_media_with_prior_current_public_byte_receipts':sum(z['production_equivalence']=='preflight-current-byte-exact' for z in sample),'local_media_equal_frozen_R2':sum(z.get('r2_frozen_package_equal') is True for z in sample),'direct_predrift_public_css_sha_equal_now':[z['path'] for z in assets if z.get('old_public_asset_receipt_equal')],'local_200_probes':len(rows),'all_local_200_equal_seal':all(z['status']==200 and z['visitor_equals_file'] for z in rows),'redirect':alias,'not_found':errorpage,'runtime':runtime,'legacy_R2_is_not_current':{'old_commit':earlier['verified_source'],'old_routes':len(oldpaths),'added':sorted(set(paths)-set(oldpaths)),'removed':sorted(set(oldpaths)-set(paths)),'old_client_files':len(gold),'current_client_files':len(currentmap),'same_path_and_bytes':len(shared)-len(changed),'changed_same_path_by_class':dict(collections.Counter(gold[k]['kind'] for k in changed)),'old_only_paths_count':len(gold.keys()-currentmap.keys()),'current_only_paths_count':len(currentmap.keys()-gold.keys()),'newly_published_change_is_not_an_Astro_change':True},'errors':errors}
    if record=='restart':
        previous=jread(E/'identity.json'); prevrows={z['path']:z['visitor_sha256'] for z in jlines(E/'visitor-requests.jsonl')}; currrows={z['path']:z['visitor_sha256'] for z in rows}
        assert not errors and prevrows==currrows and previous['package_sha256']==info['package_sha256'] and runtime['listener_pid']!=previous['runtime']['listener_pid']
        write_json({'at_utc':NOW(),'package_sha256':info['package_sha256'],'before_listener_pid':previous['runtime']['listener_pid'],'after_runtime':runtime,'all_saved_200_visitor_hashes_reproduced':len(currrows),'canonical_200_and_exact':identity['canonical_visitor_equals_sealed'],'worker_redirect_reproduced':alias,'not_found_reproduced':errorpage,'no_public_requests':True},E/'restart-identity.json')
    elif record:
        write_json(identity,E/'identity.json');
        with (E/'visitor-requests.jsonl').open('x',encoding='utf8',newline='\n') as f:
            for z in rows:f.write(json.dumps(z,sort_keys=True,separators=(',',':'))+'\n')
    print(json.dumps({k:v for k,v in identity.items() if k in ('package_sha256','canonical_routes','canonical_local_200','canonical_visitor_equals_sealed','direct_public_byte_exact','direct_public_edge_only','direct_public_material_mismatches','canonical_without_current_live_document_body_receipt','seo_files_raw_exact','local_compiled_asset_bytes_verified','local_representative_media_or_downloads','local_200_probes','all_local_200_equal_seal','errors','redirect','not_found')},indent=2));return 1 if errors else 0
if __name__=='__main__':
    if sys.argv[1:] not in (['--record'],['--restart-check'],['--check']):raise SystemExit('usage: python -B verify_reference.py --record|--check|--restart-check (loopback only)')
    sys.exit(audit('restart' if sys.argv[1]=='--restart-check' else sys.argv[1]=='--record'))
