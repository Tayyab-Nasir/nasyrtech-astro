"""Rebuild the atlas component fixtures to memory. No servers, browser, dist, or index writes."""
import concurrent.futures, gzip, hashlib, json, os, subprocess, sys
from pathlib import Path

OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[2]/'motion-integration'
REF=OUT.parents[2]/'reference/92e3337'
BASE='06adced10e4757076c18c1a2188b5cf96fca56b5'
sys.dont_write_bytecode=True
sys.path.insert(0,str(OUT.parents[1]/'integration'))
from compare_current_packages import BASE_FIELDS,extract,norm

def cmd(argv, cwd=ROOT, extra=None):
    return subprocess.run(argv,cwd=cwd,env={**os.environ,'NODE_ENV':'production',**(extra or {})},stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
def text(p):return p.stdout.decode('utf-8',errors='replace')
def put(name, obj): (OUT/name).write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
def tests(tag):
    env={'ATLAS_COLD_REPORT':str(OUT/(tag+'-states.json')),'ATLAS_COLD_BASELINE':BASE if tag=='before' else ''}
    p=cmd(['node','--test','tests/astro/atlas_cold.test.mjs'],extra=env)
    (OUT/(tag+'.txt')).write_text(text(p),encoding='utf-8');return p.returncode
def fixture(tag):
    p=cmd(['node','tests/astro/atlas_first_fixture.mjs']+(['--baseline-06adced'] if tag=='before' else []));assert p.returncode==0,text(p)[:2000]
    obj=json.loads(p.stdout); body=obj['pages']['/service-areas/']; assert obj['leaf'] in obj['assets'] and 'entry.js' in obj['assets'];
    meta={k:len(obj[k]) for k in ['expected','pages','assets']};meta.update(leaf=obj['leaf'],ssrBytes=len(body.encode()),ssrGzipBytes=len(gzip.compress(body.encode(),mtime=0)),parserBytes=len(obj['prelude'].encode()),parserGzipBytes=len(gzip.compress(obj['prelude'].encode(),mtime=0)))
    return meta,extract('<!doctype html><html lang="en"><body><main>'+body+'</main></body></html>')

def main():
    with concurrent.futures.ThreadPoolExecutor(2) as jobs:
        results=dict(zip(['before','after'],jobs.map(tests,['before','after'])))
        ((bf,bs),(af,ass))=list(jobs.map(fixture,['before','after']))
    before=json.loads((OUT/'before-states.json').read_bytes());after=json.loads((OUT/'after-states.json').read_bytes());oracle=after['original']['cities'];assert oracle==before['original']['cities'] and len(oracle)==41
    counts={tag:{phase:sum(v==oracle[k] for k,v in rec['cold'].items()) for phase,rec in o['cities'].items()} for tag,o in [('before',before),('after',after)]}
    sem=[k for k in sorted(BASE_FIELDS) if bs[k]!=ass[k]];verb=norm(bs['verbatim_body_text'])==norm(ass['verbatim_body_text'])
    paths=['src/AtlasViewport.tsx','src/location-flat-map.ts','src/location-globe.ts'];renderers={p:{'sameBytes':(ROOT/p).read_bytes()==(REF/p).read_bytes(),'sha256':hashlib.sha256((ROOT/p).read_bytes()).hexdigest()} for p in paths}
    report={'fixture':'source components; not a built package or physical browser','base':BASE,'original':text(cmd(['git','rev-parse','HEAD'],REF)).strip(),'node':text(cmd(['node','--version'])).strip(),'exitCodes':results,'exactCityMatches':counts,'originalCities':len(oracle),'physicalFixtureCompiled':{'before':bf,'after':af},'semanticFieldsCompared':len(BASE_FIELDS),'semanticDifferences':sem,'normalizedVerbatimEqual':verb,'renderers':renderers}
    report['firstRenderCityModeAndFocusMatches']={tag:sum(r['first']==oracle[k] and r['focusRestored'] and r['mode']==('map' if i%3 else 'globe') for i,(k,r) in enumerate(o['firstByCity'].items())) for tag,o in [('before',before),('after',after)]}
    put('verification.json',report);print(json.dumps(report,ensure_ascii=True));assert results=={'before':1,'after':0} and all(n==41 for n in counts['after'].values()) and report['firstRenderCityModeAndFocusMatches']['after']==41 and not sem and verb and all(r['sameBytes'] for r in renderers.values())

if __name__=='__main__':main()
