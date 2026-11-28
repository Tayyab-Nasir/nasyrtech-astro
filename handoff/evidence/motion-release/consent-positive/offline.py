"""NT-ASTRO-1128. Read-only archive/byte qualification. NO execution/approval mode, endpoint or browser.
Run: python -I -B evidence/motion-release/consent-positive/offline.py
"""
import hashlib
import json
import os
from pathlib import Path
import re
import sqlite3
import stat
import sys
import tempfile

ROOT=Path('C:/Users/Asus/NasyrTech/Astro-Migration')
R='evidence/motion-release/'
HERE=ROOT/(R+'consent-positive')
REVIEW='fb5048d8-74b8-4a38-80c5-c60488a936b1'
STRICT='350fb00a-5025-45d8-bd64-950d83bd3c6e'
ORIGINAL='b90aa6fb-a6d9-483c-9a5e-29619d60c36c'
REV='be024942aa141f687fb58a009dd363ff05c3a5de'
BUILD='06c99d24dded96b8c0f1c8b4d92790d744851f364b6488f59247dd568e3100bd'
WORKER='49a0fc1b01eb64b058c21dbadb22382a3b3bb5c9a2ae40dc926aa4eddcfe54ce'
PK='motion-integration/.astro-local/'+REVIEW+'/package/'
V=R+'visitor-qa/isolated-runs/'
C=R+'consent-contrast/'
MAN='ee24801b5f6e5597aa91c924635d48eaf5df4a7d82819a552d583732d737e997'
SR='221e70353d3562d3f7c2a53b493f3093fb50423387f4a5d422f61fa598a4f29c'
REF='c32ffca6478383b30159399c5344cb79199012c318bdf11bef0926c1c2b64d34'
OPT='/assets/analytics-choice.z_NPeNQQ.js'; SENDER='/assets/SiteAnalytics.CbMQUqRK.js'
ENTRY='/assets/Site.astro_astro_type_script_index_0_lang.DFSBIpJ_.js'
MODULES={OPT,SENDER,*('/assets/'+s for s in ('index.Dxc6DlyU.js','jsx-runtime.u17CrQMm.js','workflow-campaign.nLVQhSUJ.js','worksheet-events.D0mA_XD7.js'))}
DOCS={'/about/','/privacy-policy/'}
PINS={**{V+u+'/result.json':h for u,h in ((STRICT,SR),(ORIGINAL,REF))},
 V+STRICT+'/private-plan.json':'c6c69fa50514b0c53f23be84898359ce5370dff08a558acfa07c351ff307fc18',
 PK[:-len('package/')]+'review.json':'794528613b07e3d7bb0eff2d8253fc4d7d32e23cbff2ca9ef74465d2be60b794',
 PK+'server/local-preview.json':'1645d51cb42cd58fe16f27665c850f1ccfd2a0a7a2d075e1e2e51de2e750c210',
 C+'manifest.json':MAN,C+'qualification.json':'83c21bd4d78eb30b2c501cd4177bca4ece94708a73231521b2f075829f353700',
 'evidence/current-pair/admission.py':'f5292120f2eab28698549cce6e621a015b19bc0028614f0d4791a47b760d6150',
 R+'visitor-qa/isolated.py':'9f7bf291265681cfc29db2ef35e9aa5321635df7b1a5491076bf21ce70e00fc9',
 'evidence/astra-r2/journeys/journeys.py':'97695821b145851d7572e42f9f48a42801e40ef9cefe88512debf83d527cbb14'}
BODY={'event':'page_open','page':'/about/','channel':'untagged'}
API='/api/site-count'
ORIGIN='https://consent-contrast.invalid'  # identity string in archive; never resolved
BUSINESS=('assistant_leads','assistant_bookings','assistant_notifications')
ZERO={**dict.fromkeys(BUSINESS,0),'counts':[]}
JOBS={'actualPackagedGET':('6384da0e-2ecc-4b9b-bab3-dd54b56d37f7','b944f79dce82db2a2199b6b57ce9c5f3f737eab2529571bce7bd8d2bb5fc4bd6','b74ba12d8a18e2a01a486dd9255e7622b8601a844eef9421c981cea5b09e178b',405),
 'actualPackagedGPC':('633f730a-43a6-496d-856f-366065bc1d5e','c9f5a32221e1883c1a60e4081589491fa1aea7e3c8ab72e9e6e369ce08f695ed','8d1007ed0be738d782851f3e9213d937d6c1d1de6c0dc83f9aaaeee797b54ab3',204)}
DBTAIL='d1/consent-contrast-memory/7cc02b664fe49b121e4cec9df3a35c204d3c22348a86abecf67fe47411c64dad.sqlite'


def need(value,why):
    if not value: raise ValueError(why)


def sha(b):return hashlib.sha256(b).hexdigest()


def strict_json(data):
    def keys(pairs):
        obj={}
        for k,v in pairs:
            need(k not in obj,'duplicate JSON key');obj[k]=v
        return obj
    return json.loads(data,object_pairs_hook=keys)


def owned(rel):
    need(type(rel) is str and re.fullmatch(r'[A-Za-z0-9_./-]+',rel),'non-literal path')
    parts=rel.split('/')
    need(all(p not in ('','.','..') and not p.endswith('.') and not re.fullmatch(r'(?i:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?',p) for p in parts),'unsafe path')
    target=ROOT.joinpath(*parts)
    for p in (*reversed(target.parents),target):
        st=p.lstat();need(not stat.S_ISLNK(st.st_mode) and not getattr(st,'st_file_attributes',0)&0x400,'linked/reparse path')
        if p!=target:need(stat.S_ISDIR(st.st_mode),'not a directory')
    need(stat.S_ISREG(st.st_mode) and st.st_nlink==1,'not a single-owned regular file')
    return target,st


def read_pin(rel,h):
    need(re.fullmatch('[a-f0-9]{64}',h) is not None,'invalid digest')
    target,st=owned(rel);need(st.st_size<=2*1024**2,'unbounded evidence input')
    with target.open('rb') as fp:
        need(os.path.samestat(st,os.fstat(fp.fileno())),'file changed on open'); b=fp.read(st.st_size+1)
    need(len(b)==st.st_size and sha(b)==h,'digest/size mismatch: '+rel)
    return b


def check_archive_owner(result,uid,role):
    need(result['uuid']==result['gateway']['uuid']==uid and result['target']==role,'run identity/role differs')
    need(result['gateway']['d1Persist']==str(ROOT/(V+uid+'/d1')),'D1 owner mismatch')
    need(result['start']['identity']==result['end']['identity'] and result['start']['listener']==result['end']['listener'],'archive changed mount')


def check_db_owner(row,label):
    # Different jobs' empty DBs have IDENTICAL hashes: the path and job log are both mandatory.
    expected='jobs/'+JOBS[label][0]+'/dispatch/'+DBTAIL
    need(row['databaseFile']==expected.replace('/','\\'),'wrong job-owned store')
    return C+expected


def snap_archived_file(rel):
    # These two historical control stores have no WAL. Never silently read a WAL-less snapshot of a WAL database.
    f,st=owned(rel)
    for suffix in ('-wal','-journal','-shm'):need(not os.path.lexists(str(f)+suffix),'sidecar present; require separate snapshot procedure')
    read_pin(rel,'4dd5d5e0ea75c7e578d481dfeef5088ec196ea205acec3f0a1c92e0e339ae8d2')
    conn=sqlite3.connect(f.as_uri()+'?mode=ro&immutable=1',uri=True)
    try:
        conn.execute('PRAGMA query_only=ON');conn.execute('PRAGMA trusted_schema=OFF')
        result={t:conn.execute('SELECT COUNT(*) FROM '+t).fetchone()[0] for t in BUSINESS}
        conn.row_factory=sqlite3.Row
        result['counts']=[dict(r) for r in conn.execute('SELECT day,page,event,channel,total FROM site_daily_counts ORDER BY day,page,event,channel')]
    finally:conn.close()
    need(os.path.samestat(st,f.lstat()),'store replaced');return result


def verify_assets(manifest,plan):
    rows={}
    for name in sorted(DOCS|MODULES|{ENTRY}):
        need(name in manifest and (name==OPT or name in plan['staticPaths']),'not pinned to this case')
        relative=name[1:]+('index.html' if name in DOCS else '');raw=read_pin(PK+'client/'+relative,manifest[name]);rows[name]={'sha256':sha(raw),'bytes':len(raw)}
        if name==SENDER:need(('./'+OPT.rsplit('/',1)[1]).encode() in raw and API.encode() in raw,'sender not tied to reader/target')
        if name==ENTRY:need(all(x.rsplit('/',1)[1].encode() in raw for x in (OPT,SENDER)),'entry not tied to optional modules')
    return rows


def original_final(ref):
    rel='d1/d1/miniflare-D1DatabaseObject/df1485c9d4cbd50148c4b50184a74df0fbe84539f404789cc92128a32c210035.sqlite'
    need(ref['persistedD1']['file']==rel.replace('/','\\'),'original database owner mismatch')
    path=V+ORIGINAL+'/'+rel
    # Preserve original WAL; SQLite builds its own SHM only in this private temporary copy.
    main=read_pin(path,'eb823c9a81042c8a0652c01cfb31192b51cbf368d58a223e2081b986e151c0d0')
    wal=read_pin(path+'-wal','fda0cf79f98a933eb6b9448dc0b77ce7a058209f195be49b462d2f145c9989f0')
    owned(R+'consent-positive/offline.py')
    with tempfile.TemporaryDirectory(dir=HERE,prefix='reference-snapshot-') as tmp:
        target=Path(tmp)/'snapshot.sqlite';target.write_bytes(main);Path(str(target)+'-wal').write_bytes(wal)
        conn=sqlite3.connect(target.as_uri()+'?mode=ro',uri=True)
        try:
            conn.execute('PRAGMA query_only=ON');conn.execute('PRAGMA trusted_schema=OFF');conn.row_factory=sqlite3.Row
            rows=[dict(v) for v in conn.execute('SELECT day,page,event,channel,total FROM site_daily_counts ORDER BY day,page,event,channel')]
        finally:conn.close()
    need(rows==[dict(BODY,day='2026-11-28',total=1)],'unexpected original aggregate')
    return {**ref['cases'][[c['case'] for c in ref['cases']].index('consent')]['detail'],'sampledPreOptInAggregate':None,'persistedCountsAfter':rows}


def qualify():
    need(Path(__file__).absolute().as_posix()==(HERE/'offline.py').as_posix(),'unexpected checker location')
    data={p:read_pin(p,h) for p,h in PINS.items()}; obj=lambda p:strict_json(data[p]);
    cand=obj(V+STRICT+'/result.json');ref=obj(V+ORIGINAL+'/result.json');plan=obj(V+STRICT+'/private-plan.json');meta=obj(PK+'server/local-preview.json');review=obj(PK[:-len('package/')]+'review.json')
    check_archive_owner(cand,STRICT,'scratch');check_archive_owner(ref,ORIGINAL,'reference');identity={'sourceRevision':REV,'buildId':BUILD,'workerSha256':WORKER}
    need(all(review[k]==meta[k]==cand['start']['identity'][k]==v for k,v in identity.items()) and meta['sourceDirtyAtBuild'] is False,'package identity drift')
    need(cand['start']['listener']['mountedRoot']==str(ROOT/PK) and review['disposableD1']==str((ROOT/PK).parent/'d1') and review['url']==plan['base']==cand['start']['origin'],'package receipt owner mismatch')
    need(plan['worker']==str(ROOT/(PK+'server/index.js')) and plan['schema']==str(ROOT/(PK+'server/drizzle')) and plan['modules']==[{'file':'index.js','sha256':WORKER}],'wrong Worker/schema owner')
    read_pin(PK+'server/index.js',WORKER)
    scm=plan['schemaHashes'];need(scm==cand['start']['migrations'] and len(scm)==11,'mismatched schema')
    for k,h in scm.items():
        need(re.fullmatch(r'[0-9]{4}_[a-z0-9_]+\.sql',k),'unexpected migration path'); read_pin(PK+'server/drizzle/'+k,h)
    art={k:meta[k] for k in ('clientTree','workerSha256','migrations','wranglerSha256')};need(sha(json.dumps(art,separators=(',',':')).encode())==BUILD,'incorrect artifact digest')
    read_pin(PK+'server/wrangler.json',art['wranglerSha256']); manifest=obj(C+'manifest.json'); assets=verify_assets(manifest,plan)
    by=lambda r,n:next(c for c in r['cases'] if c['case']==n)
    cc=by(cand,'consent');cr=by(ref,'consent');post='POST '+API
    need(len(cand['cases'])==len({v['case'] for v in cand['cases']})==14 and sum(v['status']=='pass' for v in cand['cases'])==12 and cc['status']=='fail' and cc['exception']=='TimeoutError' and cc['url']=='/about/','not the strict failure')
    need(OPT not in plan['staticPaths'] and SENDER in plan['staticPaths'] and post in plan['api'] and cand['blocked']['GET '+OPT+' [script]']==27,'changed strict policy/result')
    need(cand['database']['siteCounts']==[] and post not in cand['privateAPIRequests'] and not any(v['path']==API for v in cand['database']['api']),'unaccounted candidate count')
    need(ref['start']['identity']['sourceRevision']=='92e33375410cece68bb5a7cb776e7bf1292bd0d8' and cr['status']=='pass' and cr['detail']=={'offPersists':True,'optInStatus':204,'globalPrivacyControl':'no counts','doNotTrack':'no counts'},'not the original consent result')
    need(ref['database']['siteCounts']==[BODY] and [v for v in ref['database']['api'] if v['path']==API]==[{'method':'POST','path':API,'status':204}],'original count transport mismatch')
    qual=obj(C+'qualification.json');need(qual['buildId']==BUILD and qual['artifact']==art,'wrong control package')
    controls={}
    for name,(uid,loghash,inputhash,status) in JOBS.items():
        r=qual[name];d=C+'jobs/'+uid+'/dispatch/'; rel=check_db_owner(r,name); inp=strict_json(read_pin(d+'input.json',inputhash))
        need(inp['url']==ORIGIN+API and (inp['method']=='GET' and inp['body'] is None and inp['headers']=={} if status==405 else inp['method']=='POST' and inp['headers']=={'origin':ORIGIN,'content-type':'application/json','sec-gpc':'1'} and strict_json(inp['body'])==BODY),'not the claimed negative request')
        log=read_pin(d+'worker.log',loghash).decode();actual=[strict_json(v[10:]) for v in log.splitlines() if v.startswith('NT_RESULT ')];need(len(actual)==1 and '[ PASS ] suite' in log and 'NT_EGRESS_DENIED' not in log,'job did not finish')
        need(all(r[k]==v for k,v in actual[0].items()) and r['workerSha256']==WORKER and r['status']==status and r['body']=='' and r['externalWorkerAttempts']==0,'control response mismatch')
        after=snap_archived_file(rel);need(r['before']==r['after']==after==ZERO,'negative state changed')
        controls[name]={'job':uid,'status':status,'before':r['before'],'after':after,'reopenedReadOnly':True}
    return {'mode':'offline archive and sealed input validation only','executionAuthorizedByThisReport':False,'candidateOptInHTTP':None,'candidatePositiveD1BeforeAfter':None,'qualificationPassed':True,'review':REVIEW,'identity':identity,'artifactMetadata':art,'pinnedInputDigests':PINS,'verifiedCaseInputBytes':assets,'verifiedMigrationFiles':scm,'referenceOnly':original_final(ref),'strictCandidate':{'run':STRICT,'freeze':'12/14','readerDenialsAllCases':27,'countPosts':0,'error':cc['error']},'negativeWorkerControls':controls}

if __name__=='__main__':
    if sys.argv[1:]:raise SystemExit('No arguments accepted. This checker cannot launch or authorize a case.')
    print(json.dumps(qualify(),indent=2))
