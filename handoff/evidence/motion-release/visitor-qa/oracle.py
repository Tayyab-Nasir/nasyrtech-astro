"""GET-only browser behavior oracle. Every batch closes Chrome and releases R2's original byte lock."""
import argparse,sys,traceback
from qa_guard import *
from playwright.sync_api import expect
expect.set_options(timeout=2600)
class Visit:
 def __init__(self,t,b,out,rep):self.t=t;self.browser=b;self.out=out;self.rep=rep;self.ctx=None;self.page=None;self.case='';self.item=None
 def restore(self):
  if self.ctx:self.ctx.close();self.ctx=None
 def go(self,path,*,motion='no-preference',w=1280,h=800,nogl=False,dpr=1,mobile=False):
  self.restore();self.ctx=self.browser.new_context(viewport={'width':w,'height':h},screen={'width':w,'height':h},device_scale_factor=dpr,is_mobile=mobile,has_touch=mobile,locale='en-US',timezone_id='UTC',reduced_motion=motion,service_workers='block',accept_downloads=True);context_guard(self.ctx,self.t,self.t.base,self.rep);self.ctx.add_init_script(('window.__qaNoGL=true;' if nogl else '')+CANVAS);p=self.ctx.new_page();self.page=p;p.set_default_timeout(3200);p.set_default_navigation_timeout(15000);p.on('pageerror',lambda e:self.item.setdefault('pageErrors',[]).append(str(e)[:230]));p.on('console',lambda m:self.item.setdefault('consoleErrors',[]).append(m.text[:240]) if m.type=='error' and len(self.item.get('consoleErrors',[]))<12 else None);return self.navigate(path)
 def navigate(self,path):
  need(path.startswith('/') and not path.startswith('//'),'unsafe navigation');resp=self.page.goto(self.t.base+path,wait_until='domcontentloaded');self.item.setdefault('documents',[]).append(check_doc(self.t,resp,path));return self.page
 def shot(self,name):
  self.page.screenshot(path=self.out/(name+'.jpg'),type='jpeg',quality=66,timeout=9000);self.item.setdefault('images',[]).append(name+'.jpg')
 def check(self,key,ok,observed):self.item['checks'][key]={'pass':bool(ok),'observed':observed};return bool(ok)
 def special(self,key,state,obs):self.item['checks'][key]={'pass':False,'state':state,'observed':obs}
 def entry(self,p):
  d=p.get_by_role('dialog',name='Welcome to NasyrTech');
  try:d.wait_for(state='visible',timeout=1600)
  except Exception:return False
  d.get_by_role('button',name='Enter the studio').press('Enter');d.wait_for(state='detached',timeout=2600);return True
 def run(self,name,fn):
  self.case=name;self.item={'case':name,'checks':{},'started':utc()};self.rep['cases'].append(self.item)
  try:
   fn(self)
   if self.item.get('pageErrors'):self.check('no-unhandled-page-exceptions',False,self.item['pageErrors'])
   messages=self.item.get('consoleErrors',[]);forced3d=name=='no-webgl-brand' and self.item['checks'].get('three-scene-unavailable-visible-logo-fallback-only',{}).get('pass');renderNotes=[s for s in messages if forced3d and (s=='THREE.WebGLRenderer: Error creating WebGL context.' or (s.startswith('Error: Error creating WebGL context.\n') and self.t.base+'/assets/' in s))];
   if renderNotes:self.item['expectedRendererDiagnosticsUnderExplicitWebGLDenial']=renderNotes
   unexpected=[s for s in messages if s not in renderNotes and 'ERR_BLOCKED_BY_CLIENT' not in s and not ('404 (Not Found)' in s and any(d['status']==404 for d in self.item.get('documents',[])))];
   if unexpected:self.check('no-unexpected-console-errors',False,unexpected)
   if self.page and any(not z['pass'] and z.get('state')!='unavailable' for z in self.item['checks'].values()):self.shot(('route-'+name[5:].strip('/').replace('/','-') if name.startswith('path:') else name)+'-assertion-failure')
  except Exception as ex:
   self.item['error']=str(ex)[:1150];self.item['where']=traceback.format_exc().split('Traceback (most recent call last):')[-1][:1250];
   if self.page:
    try:self.shot(('route-'+name[5:].strip('/').replace('/','-') if name.startswith('path:') else name)+'-failure')
    except Exception:pass
  finally:self.restore();self.page=None
  self.item['status']='fail' if self.item.get('error') or not self.item['checks'] or any(not v['pass'] and v.get('state')!='unavailable' for v in self.item['checks'].values()) else 'partial' if any(not v['pass'] for v in self.item['checks'].values()) else 'pass';self.item['ended']=utc();print(name,self.item['status'],{k:v.get('state','FAIL') for k,v in self.item['checks'].items() if not v['pass']},self.item.get('error','')[:220],flush=True);save(self.out/'progress.json',self.rep)

def main():
 from probes_motion import CASES as M
 from probes_families import CASES as F
 from probes_routes import CASES as R,VISUAL,light
 cases={**M,**F,**R,**VISUAL};ap=argparse.ArgumentParser(description=__doc__);base_args(ap);ap.add_argument('--cases',nargs='+',choices=list(cases));group=ap.add_mutually_exclusive_group();group.add_argument('--paths',nargs='+',help='additional exact canonical paths: fresh visitor actions, not a static crawl');group.add_argument('--all-paths',action='store_true',help='optional exhaustive per-path action sweep, off by default');a=ap.parse_args();t=Target(a);tools();paths=list(t.routes) if a.all_paths else a.paths or [];need(len(set(paths))==len(paths) and all(path in t.routes for path in paths),'unknown or duplicate canonical');ids=a.cases or ([] if paths else list(M)+list(F)+list(R));cases.update({'path:'+path:(lambda v,path=path:light(v,path)) for path in paths});ids=ids+['path:'+path for path in paths];need(len(ids)==len(set(ids)),'duplicate cases');out=run_folder(t.role+'-visitor');rep={'mode':'static GET only, motion states sampled; no benchmark','start':t.check_start,'cases':[],'requested':ids};print('Evidence:',out,flush=True)
 try:
  for ix in range(0,len(ids),3):
   t.verify()
   with browser(t,t.base,rep,out,t.wait) as b:
    v=Visit(t,b,out,rep)
    for name in ids[ix:ix+3]:v.run(name,cases[name])
   save(out/'progress.json',rep)
  rep['end']=t.verify();need(t.check_start['listener']==rep['end']['listener'] and t.check_start['matchedBytesSHA256']==rep['end']['matchedBytesSHA256'],'mount drift');need(set(rep.get('allowedMethods',{}))=={'GET'} and not rep.get('privateAPIRequests') and len(rep['socketAudit'])==len(rep['locks']),'guard failure');rep['guardPassed']=True
 except Exception as e:rep['fatal']=str(e);print('FATAL:',str(e),flush=True)
 finally:
  rep['completed']=len(rep['cases'])==len(ids) and not rep.get('fatal');rep['allChecksPass']=rep['completed'] and all(r['status']=='pass' for r in rep['cases']);save(out/'result.json',rep);print('RESULT:',out/'result.json',flush=True)
 return 0 if rep['allChecksPass'] else 2
if __name__=='__main__':raise SystemExit(main())
