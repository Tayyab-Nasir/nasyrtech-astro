"""Offline, reversible comparison to the previously verified production source -- never a fresh live claim."""
import csv,json,re,subprocess,urllib.parse
from pathlib import Path
from build_reference import E,ROOT,EXPECTED,DEP,git,H
from seal_package import pkg
from public_receipts import PUB
from reconcile_public_inputs import OLD

def main():
    info,d=pkg();d=d/'client'; f=E.parent/'astra-r2'/'parity'/'golden'/'build-files.json';g=json.loads(f.read_bytes());oldroutes=list(csv.DictReader((E.parent.parent/'preflight'/'production-source-routes.csv').open(encoding='utf8',newline=''))); observed={x['path'] for x in (json.loads(s) for s in (E/'live.jsonl').read_bytes().splitlines()) if x['kind']=='html'}
    def by_key(names):
        out={}
        for n in names:
            m=re.fullmatch(r'assets/(.+)-[A-Za-z0-9_-]{8}\.(js|css|woff2)',n)
            if m:
                key=(m[1],m[2]);assert key not in out;out[key]=n
        return out
    a=by_key(g);b=by_key(x.relative_to(d).as_posix() for x in (d/'assets').iterdir());assert set(a)==set(b)
    mp={('/'+b[key]).encode():('/'+a[key]).encode() for key in a if a[key]!=b[key]}; assert len(mp)>0
    # Only exact external script/link URL attributes of the current prerendered document.
    tags=re.compile(rb'<(?:script|link)\b[^>]*>',re.I)
    attr=re.compile(rb'\b(?:href|src)="(/assets/[\w.-]+)"'); rows=[]
    for z in oldroutes:
        path=urllib.parse.urlsplit(z['url']).path;key=path.strip('/')+'/index.html' if path!='/' else 'index.html';before=(d/key).read_bytes(); n=0
        def tag(m):
            def replace(t):
                nonlocal n
                if t[1] not in mp:return t[0]
                n+=1;return t[0].replace(t[1],mp[t[1]])
            return attr.sub(replace,m[0])
        after=tags.sub(tag,before);h=H(after);assert g[key]['sha256']==z['source_sha256'] and z['http_status']=='200'; rows.append({'path':path,'renamed_script_or_link_url_attributes':n,'renamed_copy_sha256':h,'prior_approved_document_sha256':z['source_sha256'],'matches_older_production_source_after_only_link_substitution':h==z['source_sha256'],'has_separate_current_live_receipt':path in observed})
    changed=git('diff','--name-status',OLD,EXPECTED,cwd=DEP).decode().splitlines()
    o={'purpose':'Historical triangulation only. Substitute only exact build-fingerprinted script/link src/href URLs in a private in-memory copy; do not alter any package, current comparison or public data. Does not prove a current live readback for an unsampled route.','previous_source':OLD,'current_source':EXPECTED,'verified_current_tree_count':len(git('ls-tree','-r','--name-only','HEAD').splitlines()),'current_commit_tree':git('rev-parse','HEAD^{tree}').decode().strip(),'upstream_revision_exists_and_same_tree':git('rev-parse',EXPECTED+'^{tree}',cwd=DEP)==git('rev-parse','HEAD^{tree}'),'tracked_revision_delta':changed,'build_asset_url_map':{k.decode():v.decode() for k,v in mp.items()},'matched_previous_after_only_asset_url_substitution':sum(x['matches_older_production_source_after_only_link_substitution'] for x in rows),'old_canonicals':len(rows),'matched_previous_without_current_live_readback':sum(x['matches_older_production_source_after_only_link_substitution'] and not x['has_separate_current_live_receipt'] for x in rows),'previous_documents_with_other_changes':[x['path'] for x in rows if not x['matches_older_production_source_after_only_link_substitution']],'rows':rows}
    with (E/'historical-triangulation.json').open('x',encoding='utf-8',newline='\n') as fp:json.dump(o,fp,indent=2);fp.write('\n')
    print('Historical comparison',o['matched_previous_after_only_asset_url_substitution'],'/',len(rows),'prior identical beyond asset URLs;',o['matched_previous_without_current_live_readback'],'not current-body observed; additional changes',o['previous_documents_with_other_changes']);print('tracked paths',o['verified_current_tree_count'])
if __name__=='__main__':main()
