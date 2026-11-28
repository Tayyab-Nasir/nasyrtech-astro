"""Replay harmless adverse cases without touching a review, contacting an API or starting a listener."""
import argparse,contextlib,io,os,subprocess,sys,tempfile
from pathlib import Path
import publication_gate as g,publication_http as w
import accept

def rejection(fn,substr):
 try:fn()
 except ValueError as e:
  g.need(substr.lower() in str(e).lower(),'unexpected rejection reason: '+str(e));return {'rejected':True,'reason':str(e)}
 raise ValueError('negative control incorrectly accepted')
def main():
 g.pins();out=w.run_dir('adverse-controls');a=g.original();roles={'original':(g.ORIGPKG,'http://127.0.0.1:4873'),'interim':(g.INTPKG,'http://127.0.0.1:4871')};evidence={};homes={}
 for role,(root,origin) in roles.items():
  files,identity=g.package(role,root,origin);owner=g.listener(role,origin,root);z=w.wire(origin,g.port_for(role,origin),'/',{'method':'GET','kind':'canonical','location':None});g.need(z['status']==200 and z['mime']=='text/html','live control unavailable');g.bind_body(z['bodySha256'],files['index.html'],'/');g.need(g.listener(role,origin,root)==owner,'listener changed within live control');homes[role]=z['bodySha256'];evidence[role]={'process':owner,'actualHTTPHome':z['bodySha256'],'sealedHome':files['index.html'],'revision':identity['sourceRevision']}
 wrong_body=rejection(lambda:g.bind_body(homes['original'],homes['interim'],'/'),'HTTP body digest mismatch');wrong_mount=rejection(lambda:g.listener('final','http://127.0.0.1:4871',g.FIXPKG),'wrong live workerd mount');
 # Use benign local names and bytes in an owned disposable tree. Neither is fetched.
 with tempfile.TemporaryDirectory(dir=g.HERE) as t:
  p=Path(t)/'.env.fixture';p.write_bytes(b'Harmless synthetic marker, not a secret.');private=rejection(lambda:g.public_names(Path(t),{p.name}),'private filename');private['fileWasInSuppliedManifest']=True;private['harmlessFixtureBytesSha256']=g.dh(p)
 with tempfile.TemporaryDirectory(dir=g.HERE) as t:
  r=Path(t)/'.astro-local'/'4d9f6331-2f6a-438e-8b52-718aeea82659'/'package';(r/'client').mkdir(parents=True);(r/'server').mkdir();(r.parent/'review.json').write_text('{}',encoding='utf8');(r/'server/not-for-the-package.log').write_text('harmless test fixture',encoding='utf8');server=rejection(lambda:g.package('final',r,'http://127.0.0.1:4871'),'private/unknown server file')
 ph=dict(g.pricing_fixture());bad=dict(ph);key=next(iter(bad));bad['same-count-substitution.json']=bad.pop(key);tampered=dict(ph);tampered[key]=g.sha((g.FIXPKG/'client'/g.PFX/key).read_bytes()+b'\0');routes=g.route_list();counts={'pricingSameCountSubstitution':rejection(lambda:g.pin_fragment_map(bad),'substitution'),'pricingWrongBytes':rejection(lambda:g.pin_fragment_map(tampered),'substitution'),'routeSameCountSubstitution':rejection(lambda:g.exact_routes([*routes[:-1],'/wrong-route/']),'ordered canonical')}
 proc=subprocess.run([sys.executable,'-B',str(g.HERE/'accept.py'),'--origin','http://127.0.0.1:4871','--package',str(g.INTPKG)],capture_output=True,text=True,timeout=90);g.need(proc.returncode==2 and 'never a delivery build' in proc.stderr,'interim was not refused by production invocation');newdir=Path(proc.stdout.split('Evidence: ',1)[1].splitlines()[0]);g.need(newdir.is_relative_to(g.HERE/'runs') and (newdir/'blocked.json').is_file() and not(newdir/'http.json').exists(),'default gate did not refuse prior to HTTP');
 checks={'wrongRealHTTPBody':wrong_body,'rightPortWrongRealPackage':wrong_mount,'syntheticPrivateClientFile':private,'syntheticPrivateServerSidecar':server,**counts,'interimThroughUnmodifiedFinalCLI':{'rejected':True,'exit':proc.returncode,'reason':proc.stderr.strip(),'blockedReceipt':(newdir/'blocked.json').relative_to(g.HERE).as_posix(),'blockedSha256':g.dh(newdir/'blocked.json')},'pricingOnlyIsNotFinal':rejection(lambda:g.delivery_identity(g.FIX),'never a delivery build')};report={'role':'actual-controls','checkedUTC':w.now(),'result':'PASS-EXPECTED-REJECTIONS','controls':checks,'correctlyBoundPositiveControls':evidence,'liveHTTPGETs':2,'mutatedPackageFiles':0,'scope':'Two fresh known visitor homepages, actual process/mount observation, offline harmless marker files, hash-only mutations. No endpoint discovered/followed.'};w.put(out/'summary.json',report);accept.seal(out);print(report['result'],len(checks),'checks;',out);return 0
if __name__=='__main__':raise SystemExit(main())
