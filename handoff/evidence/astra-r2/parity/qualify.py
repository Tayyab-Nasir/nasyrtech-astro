"""Fresh human-readable URL, SEO, rights and clickable-reference qualification using only sealed public evidence."""
from collections import Counter,defaultdict
import csv,datetime,json,re,sys
from urllib.parse import urljoin,urlsplit,unquote
from freeze import HERE,SOURCE,DIST,LEDGER,SITEMAPS,digest,dump,PIN
from markup_snapshot import G,UNKNOWN,load,read_page
from parity import sig
from ld_contract import fingerprint
from verify import check_seal

ORIGIN='https://www.nasyrtech.com';REAL={'nasyrtech.com','www.nasyrtech.com'}

def main():
    idx=check_seal();fr=load(G/'freeze.json');files=load(G/'build-files.json');disc=load(G/'discovery.json');rt=load(G/'runtime.json');rights=load(G/'rights-index.json');prev=load(LEDGER.with_name('production-source-receipt.json'));base=load(HERE/'inventory/baseline-findings.json');out=HERE/'inventory';out.mkdir(exist_ok=True);reports=HERE/'reports';reports.mkdir(exist_ok=True)
    with LEDGER.open(encoding='utf-8-sig',newline='') as f:ledger={urlsplit(x['url']).path:x for x in csv.DictReader(f)}
    seo={};credit={};caseclasses=Counter();metas=Counter();counters=Counter();issues=[];ids={};frags=[];bad=[];qnames=set();fnames=set();blockcount=Counter();ldscope=Counter();ldstat=Counter();preflight_body_extra=[];noindex=[];roll_bad=[]
    req=lambda ok,why:issues.append(why) if not ok else None
    with (out/'links.jsonl').open('w',encoding='utf8',newline='\n') as fl:
        for route in sorted(idx):
            d=read_page(route,idx);canonical=route in ledger;w=rt['observations'][route];m=defaultdict(list);cats='canonical' if canonical else '404';rel=fr['routes'][route]['file'] if canonical else '404.html';raw=(DIST/rel).read_text(encoding='utf8');head=raw.partition('</head>')[0];ldrx=r'<script\b[^>]*?\btype=[\'"]application/ld\+json[\'"][^>]*>'; nh=len(re.findall(ldrx,head,re.I));total=len(re.findall(ldrx,raw,re.I));nb=total-nh
            ldscope['head']+=nh;ldscope['body']+=nb;ldstat[cats]+=len(d['jsonld']);blockcount[cats]+=total;req(total==len(d['jsonld']),'JSON-LD parse/input count: '+route)
            for x in d['meta']:m[x['key']].append(x['content'])
            if canonical:
                for k in m:metas[k]+=1
                req(d['canonical']==[ORIGIN+route] and w['status']==200 and w['sha256']==ledger[route]['source_sha256'],'Canonical, wire or preflight mismatch: '+route)
                req(len(d['title'])==1 and bool(d['title'][0]) and len(m.get('description',[]))==1 and bool(m['description'][0]),'Title/description missing or duplicate: '+route)
                req(m.get('og:url')==[ORIGIN+route] and all(m.get(k) for k in ('og:title','og:description','og:image','twitter:card')),'Source social field missing or mismatched: '+route)
                if 'noindex' in (' '.join(m.get('robots',[]))+' '+w['headers'].get('x-robots-tag','')).lower():noindex.append(route)
                if int(ledger[route]['source_jsonld_blocks'])!=nh:preflight_body_extra.append(route)
            ids[route]=set(d['targets']);controls=d['controls'];credit[route]=d['credit_labels'];meta_parts=next((v['parts'] for v in d['credit_labels'] if v['kind']=='case-meta'),[])
            if canonical and ledger[route]['category']=='case-studies':
                req(len(meta_parts)>=2,'Case attribution missing: '+route)
                if len(meta_parts)>=2:caseclasses[meta_parts[1]]+=1
            if any(v['kind']=='attribution-link' and v['href']=='https://skiper-ui.com' and v['text']=='Motion inspiration: Skiper UI' for v in d['credit_labels']):counters['pages_with_skiper_credit']+=1
            for i,a in enumerate(d['animated_words']):
                counters['animated_groups']+=1
                if not(a['first_row']==a['second_row']==a['sr'] and a['sr_nodes']==a['decorative_aria_hidden_wrappers']==1 and set(a['glyph_row_counts'])=={'2'}):roll_bad.append([route,i])
            seo[route]={'class':ledger[route]['category'] if canonical else 'unknown-404','title':d['title'],'description':m.get('description',[]),'canonical':d['canonical'],'robots':m.get('robots',[]),'robots_header':w['headers'].get('x-robots-tag'),'social':{k:v for k,v in m.items() if k.startswith(('og:','twitter:','article:','fb:'))},'jsonld_blocks':total,'jsonld_head':nh,'jsonld_body':nb,'jsonld_semantic_sha256':sig(fingerprint(d['jsonld'])),'accessible_h1':[x for x in d['headings'] if x['tag']=='h1'],'initial_markup_visible_h1':[x for x in d['visible_headings'] if x['tag']=='h1'],'copy_hashes':{k:idx[route]['field_sha256'][k] for k in ('visible_copy','verbatim_body_text','copy','hidden_copy','screen_reader_copy')},'page_snapshot':idx[route]['snapshot'],'wire_status':w['status'],'wire_sha256':w['sha256']}
            for ix,l in enumerate(d['links']):
                href=l['attrs']['href'];u=urlsplit(urljoin(ORIGIN+route,href));internal=u.scheme in ('http','https') and u.hostname in REAL;kind='internal' if internal else (u.scheme or 'other');counters['link_occurrences']+=1;counters[kind+'_link_occurrences']+=1
                if u.query:counters['query_links']+=1;qnames.add(href)
                if u.fragment:counters['fragment_links']+=1;fnames.add(href)
                if u.query and u.fragment:counters['query_and_fragment']+=1
                relurl=unquote(u.path).lstrip('/');known=(u.path in ledger or relurl in files or u.path in rt['specs']) if internal else None
                if internal and not known:bad.append([route,href]);
                if internal and u.fragment:frags.append((route,href,u.path,unquote(u.fragment)))
                fl.write(json.dumps({'from':route,'order':ix,'href':href,'link_name':l['text'],'attrs':l['attrs'],'target_class':kind,'path':u.path,'query_verbatim':u.query,'fragment_verbatim':u.fragment,'known_internal_path':known},ensure_ascii=False,separators=(',',':'))+'\n')
    unresolved=[list(x) for x in frags if x[2] not in ids or x[3] not in ids[x[2]]];maps={}
    for name in SITEMAPS:
        members=[x['loc'] for x in disc['sitemaps'][name]];prefix={'sitemap.xml':'/','services-sitemap.xml':'/services/','service-areas-sitemap.xml':'/service-areas/'}[name];expected={ORIGIN+r for r in ledger if r.startswith(prefix)};got=set(members);wire=rt['observations']['/'+name];maps[name]={'entries':len(members),'unique':len(got),'expected':len(expected),'missing':sorted(expected-got),'extra':sorted(got-expected),'disk_sha256':files[name]['sha256'],'wire_sha256':wire['sha256'],'preflight_sha256':prev['sitemaps_and_robots'][name]['sha256'],'http_status':wire['status']};req(got==expected and len(got)==len(members) and wire['status']==200 and files[name]['sha256']==wire['sha256']==maps[name]['preflight_sha256'],'Sitemap membership/hash mismatch: '+name)
    robotslinks={s.partition(': ')[2] for s in disc['robots'] if s.startswith('Sitemap: ')};req(robotslinks=={ORIGIN+'/'+k for k in SITEMAPS},'Robots sitemap directives');req(files['robots.txt']['sha256']==prev['sitemaps_and_robots']['robots.txt']['sha256']==rt['observations']['/robots.txt']['sha256'],'Robots bytes mismatch')
    req(not (bad or unresolved or roll_bad or noindex or base['invalid_jsonld_routes'] or base['preflight_metadata_mismatches'] or base['missing_internal_referenced_asset_paths']),'Broken link/fragment, invalid JSON-LD, unintended noindex, simple metadata difference, or asset gap');req(counters['pages_with_skiper_credit']==len(idx),'Missing Skiper credit');req(not preflight_body_extra,'Historical JSON-LD count not explained by head-only scope');req(len(ledger)==177 and len(fr['routes'])==177 and len(idx)==178,'Incomplete route coverage');req(prev['verified_source']==PIN and prev['route_count']==177 and all(row['comparison']=='edge-script-only' for row in ledger.values()),'Preflight provenance mismatch')
    n=rt['observations'][UNKNOWN];req(n['status']==404 and n['sha256']==files['404.html']['sha256'] and n['sha256']!=files['index.html']['sha256'] and 'noindex' in ','.join(seo[UNKNOWN]['robots']),'Not a genuine noindex 404');req((G/'rights.zip').is_file() and 'DESIGN.md' in rights,'Design/license provenance missing')
    aliases=[{'target':t,'kind':s['kind'],'method':s['method'],'expected_status':s['expected_status'],'status':rt['observations'][t]['status'],'expected_location':s['expected_location'],'location':rt['observations'][t]['location']} for t,s in rt['specs'].items() if s['kind'].startswith('redirect:')];req(all(a['expected_status']==a['status'] and a['expected_location']==a['location'] for a in aliases),'Alias response mismatch')
    bycl=Counter(x['category'] for x in ledger.values());sumry={'result':'PASS' if not issues else 'FAIL','utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'commit':PIN,'issues':issues,'canonical':len(ledger),'classes':dict(bycl),'canonical_meta_presence':dict(metas),'canonical_noindex':noindex,'preflight_source_html_sha_matches':fr['ledger_routes_sha_matched'],'observed_sitemaps':maps,'robots_sitemap_directives':sorted(robotslinks),'jsonld_block_counts':dict(blockcount),'jsonld_document_regions':dict(ldscope),'jsonld_head_count_disagreement_with_preflight':preflight_body_extra,'visible_copy_method':'Initial public source text projection, not a computed CSS/viewport or hydration capture. Both roller glyph rows and the SR name are independently compared.','anchor_and_animation_counts':dict(counters),'unique_raw_query_hrefs':len(qnames),'unique_raw_fragment_hrefs':len(fnames),'unknown_internal_paths':bad,'unresolved_internal_fragments':unresolved,'animated_source_mismatches':roll_bad,'case_label_counts':dict(caseclasses),'rights_records':len(rights),'rights_archive_allowlisted':sum(x['archived'] for x in rights.values()),'fonts':sum(v['kind']=='font' for v in files.values()),'downloads':sum(v['kind']=='download' for v in files.values()),'css_files':base['css_files'],'crop_rules':base['css_crop_rules'],'redirect_probes':len(aliases),'redirect_kinds':dict(Counter(x['kind'] for x in aliases)),'true_404':{'path':UNKNOWN,'status':n['status'],'noindex':seo[UNKNOWN]['robots'],'sha256':n['sha256'],'not_homepage':n['sha256']!=files['index.html']['sha256']},'previous_live_evidence_only':{'receipt_sha256':digest(LEDGER.with_name('production-source-receipt.json')),'path':str(LEDGER.with_name('production-source-receipt.json')),'apex_redirect_was_not_reprobed_against_production':True},'external_requests':0}
    dump(out/'seo-social-copy.json',seo);dump(out/'credit-labels.json',credit);dump(out/'redirect-aliases.json',aliases);dump(out/'font-download-license-design.json',{'fonts_and_downloads':{p:v for p,v in files.items() if v['kind'] in ('font','download')},'design_and_license_files':{p:v for p,v in rights.items() if 'license' in p.lower() or p.lower().endswith(('ofl.txt','design.md','product.md'))},'all_rights_records':'../golden/rights-index.json'});dump(reports/'qualification.json',sumry);print(json.dumps({k:sumry[k] for k in ('result','issues','canonical','classes','jsonld_block_counts','jsonld_document_regions','anchor_and_animation_counts','case_label_counts','redirect_probes')},sort_keys=True));return 1 if issues else 0
if __name__=='__main__':sys.exit(main())
