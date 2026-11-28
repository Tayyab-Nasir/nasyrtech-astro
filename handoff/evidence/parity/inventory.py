"""Human/reviewer inventories and source-only discrepancies. No fetches or program execution in site."""
import collections, csv, json, re, sys
from urllib.parse import urljoin,urlsplit,unquote
from pathlib import Path
from freeze import HERE,LEDGER,SITEMAPS,dump
from markup_snapshot import G,UNKNOWN,load,read_page
from parity import sig

ORIGIN='https://www.nasyrtech.com'; REALHOST={'www.nasyrtech.com','nasyrtech.com'}
def writecsv(p,rows,keys):
    with p.open('w',newline='',encoding='utf-8') as f:
        w=csv.DictWriter(f,fieldnames=keys);w.writeheader();w.writerows(rows)

def inventory():
    out=HERE/'inventory';out.mkdir(exist_ok=True);fr=load(G/'freeze.json');files=load(G/'build-files.json');idx=load(G/'pages-index.json');discovery=load(G/'discovery.json');css=load(G/'styles.json');rt=load(G/'runtime.json')
    with LEDGER.open(encoding='utf-8-sig',newline='') as f:ledger={urlsplit(x['url']).path:x for x in csv.DictReader(f)}
    recs=[];byref=collections.defaultdict(lambda:{'roles':set(),'routes':set(),'source_urls':set()});ext=collections.Counter();links=[];ids={};ld_bad=[];meta_bad=[];counts=collections.Counter();media_counts=collections.Counter();forms=collections.Counter();ld_extra=collections.Counter();alt_missing=[];blank_alt=0
    def issue_ref(route,text,role):
        if not text:return
        if text.startswith(('data:','blob:','#')):return
        parts=urlsplit(urljoin(ORIGIN+route,text))
        if parts.hostname not in REALHOST:
            if parts.hostname:ext[parts.hostname]+=1
            return
        rel=unquote(parts.path).lstrip('/');rec=byref[rel];rec['roles'].add(role);rec['routes'].add(route);rec['source_urls'].add(text)
    def srcset(route,string,role):
        if not string or string.startswith('data:'):return
        for entry in string.split(','):
            entry=entry.strip().split();
            if entry:issue_ref(route,entry[0],role)
    for r in sorted(idx):
        d=read_page(r,idx);counts.update({k:len(v) for k,v in d.items() if isinstance(v,list)});ids[r]=set(d['targets']);meta={v['key']:v['content'] for v in d['meta']};w=rt['observations'][r];h1=[a['name'] for a in d['headings'] if a['tag']=='h1'];ld=d['jsonld']
        if any(isinstance(obj,dict) and '!invalid_json_sha256' in obj for obj in ld):ld_bad.append(r)
        if r in ledger:
            old=ledger[r];checks={k:[a,b] for k,a,b in [('title',d['title'],[old['source_title']]),('description',meta.get('description',''),old['source_description']),('canonical',d['canonical'],[old['source_canonical']]),('robots',meta.get('robots',''),old['source_robots']),('og:image',meta.get('og:image',''),old['source_og_image'])] if a!=b}
            if checks:meta_bad.append({'route':r,'fields':checks})
            ld_extra[str(len(ld)-int(old['source_jsonld_blocks']))]+=1
        recs.append({'route':r,'category':fr['routes'].get(r,{}).get('category','unknown-404'),'file':fr['routes'].get(r,{}).get('file','404.html'),'status':w['status'],'sha256':w['sha256'],'title':' | '.join(d['title']),'description':meta.get('description'),'canonical':' | '.join(d['canonical']),'robots':meta.get('robots'),'h1':' | '.join(h1),'jsonld_blocks':len(ld),'jsonld_sha256':sig(ld),'copy_sha256':sig(d['copy']),'links':len(d['links']),'media':len(d['media']),'labels':len(d['labels']),'controls':len(d['controls'])})
        for x in d['links']:
            href=x['attrs']['href'];u=urlsplit(urljoin(ORIGIN+r,href))
            if u.hostname in REALHOST:
                if u.path.startswith('/downloads/') or 'download' in x['attrs']:issue_ref(r,href,'download-link')
                if u.fragment:links.append((r,href,u.path,unquote(u.fragment)))
        for x in d['media']:
            tag=x['tag'];a=x['attrs'];media_counts[tag]+=1
            if tag=='img' and 'alt' not in a:alt_missing.append({'route':r,'src':a.get('src')})
            if tag=='img' and a.get('alt')=='':blank_alt+=1
            for k in ('src','poster','href','xlink:href','data-src','data-poster'):issue_ref(r,a.get(k),tag+':'+k)
            for k in ('srcset','data-srcset'):srcset(r,a.get(k),tag+':'+k)
        for x in d['resources']+d['head_links']:
            rel=x.get('rel','');
            if rel not in ('canonical','alternate','preconnect','dns-prefetch'):issue_ref(r,x.get('href') or x.get('src'),x.get('tag','link')+':'+rel)
            srcset(r,x.get('imagesrcset'),'image-preload:srcset')
        for k in ('og:image','twitter:image'):issue_ref(r,meta.get(k),k)
        for x in d['controls']:forms[x['tag']]+=1
    for path,c in css.items():
        for url in c['urls']:issue_ref('/'+path,url.strip('"\''),'css:url')
    missing={k:{a:sorted(b) for a,b in v.items()} for k,v in byref.items() if k not in files}
    refout={k:{**{a:sorted(b) for a,b in v.items()},'in_build':k in files,'sha256':files.get(k,{}).get('sha256')} for k,v in byref.items()}
    fragment_missing=[{'from':src,'href':raw,'to':path,'fragment':frag} for src,raw,path,frag in links if path in ids and frag not in ids[path]]
    writecsv(out/'route-summary.csv',recs,list(recs[0]));dump(out/'asset-references.json',refout);dump(out/'unresolved-fragments.json',fragment_missing)
    downloads={k:v['sha256'] for k,v in files.items() if v['kind']=='download'};sm={k:{'entries':len(v),'unique':len({it['loc'] for it in v}),'sha256':files[k]['sha256']} for k,v in discovery['sitemaps'].items()}
    result={'source_commit':fr['commit'],'source_public_routes':len(ledger),'unknown_404':recs[[r['route'] for r in recs].index(UNKNOWN)],'build_files':fr['build_files'],'build_bytes':fr['build_bytes'],'build_classes':fr['build_classes'],'route_categories':dict(collections.Counter(x['category'] for x in ledger.values())),'source_hash_matches_preflight':fr['ledger_routes_sha_matched'],'preflight_metadata_mismatches':meta_bad,'full_document_minus_ledger_jsonld_blocks_route_counts':dict(ld_extra),'invalid_jsonld_routes':ld_bad,'all_source_markup_occurrences_including_404':dict(counts),'media_elements':dict(media_counts),'form_elements':dict(forms),'imgs_missing_alt':alt_missing,'imgs_empty_alt':blank_alt,'unique_internal_referenced_asset_paths':len(byref),'missing_internal_referenced_asset_paths':missing,'external_media_or_head_hosts_observed_not_fetched':dict(ext),'internal_fragment_link_occurrences':len(links),'unresolved_in_static_target_document_occurrences':len(fragment_missing),'unique_unresolved_static_target_fragments':len({(v['to'],v['fragment']) for v in fragment_missing}),'sitemaps':sm,'robots':discovery['robots'],'download_sha256':downloads,'css_files':len(css),'css_crop_rules':sum(len(x['crop_rules']) for x in css.values()),'golden_http_calls':len(rt['observations']),'golden_statuses':dict(collections.Counter(str(w['status']) for w in rt['observations'].values())),'rights_archived':fr['rights_archived'],'source_file_receipts':fr['source_receipts']}
    dump(out/'baseline-findings.json',result);print(json.dumps({k:result[k] for k in ('source_public_routes','preflight_metadata_mismatches','full_document_minus_ledger_jsonld_blocks_route_counts','invalid_jsonld_routes','unique_internal_referenced_asset_paths','unresolved_in_static_target_document_occurrences','unique_unresolved_static_target_fragments','media_elements','imgs_empty_alt','external_media_or_head_hosts_observed_not_fetched')},ensure_ascii=True));print('missing internal asset paths:',list(missing),'imgs missing alt:',len(alt_missing))
if __name__=='__main__':inventory()
