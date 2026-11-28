"""Parent only: python -B run.py --parent-browser. All static responses are in-memory; no route can continue."""
from contrast import *
from handler import dispatch
from lab import browser
from playwright.sync_api import expect
from journeys import CASES
from collections import Counter
import mimetypes
CHOICE='nasyrtech-optional-counts'; WATCH="""addEventListener('click',e=>{const b=e.target.closest?.('#analytics .counts-actions button');if(b&&e.isTrusted)window.__qaObservedChoice=b.textContent.trim()},true)"""
CSP="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; worker-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'"
class Harness:
 def __init__(self,b,files,rep,strict=False):self.b=b;self.files=files;self.r=rep;self.strict=strict;self.ctx=None;self.n=0;self.page=None;self.armed=False;self.off=False;self.current='';self.api=[]
 def context(self,signal=None,js=True):
  if self.ctx:self.settle();self.ctx.close()
  self.armed=False;self.off=False;self.signal=signal;self.js=js;self.current='';self.api=[];self.ctx=self.b.new_context(java_script_enabled=js,service_workers='block',accept_downloads=False,locale='en-US',timezone_id='UTC',viewport={'width':1280,'height':800},reduced_motion='reduce',extra_http_headers=({'Sec-GPC':'1'} if signal=='globalPrivacyControl' else {'DNT':'1'} if signal else {}));self.ctx.route('**/*',self.route);self.ctx.route_web_socket('**/*',lambda w:(self.r['violations'].append('WebSocket attempted'),w.close()));self.ctx.add_init_script(WATCH)
  if signal:self.ctx.add_init_script('Object.defineProperty(navigator,'+json.dumps(signal)+',{get:()=>'+('true' if signal=='globalPrivacyControl' else '"1"')+'});')
  self.page=self.ctx.new_page();self.page.set_default_timeout(6000);self.page.set_default_navigation_timeout(12000);self.page.on('pageerror',lambda e:self.r['violations'].append('page: '+str(e)[:250]));self.ctx.on('request',lambda q:self.api.append((q.method,urlsplit(q.url).path)) if '/api/' in q.url else None);return self.page
 def settle(self):
  if self.page and self.current:self.page.wait_for_load_state('load');self.page.wait_for_timeout(650)
 def go(self,path):
  need(path in DOCS or path=='/privacy-policy/#analytics','unauthorized navigation');self.settle();dest=urlsplit(path).path;obs=None
  if self.js and self.current and urlsplit(self.page.url).path=='/privacy-policy/':
   obs=self.page.evaluate("""()=>({click:window.__qaObservedChoice??null,stored:localStorage.getItem('nasyrtech-optional-counts'),on:document.querySelector('.counts-actions button')?.getAttribute('aria-pressed'),veto:navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'})""");self.r['choices'].append(obs)
   if obs['click']=='Turn counts off' and obs['stored']=='off' and obs['on']=='false':self.off=True
  self.armed=bool(dest=='/about/' and self.off and self.js and not self.signal and obs and obs['click']=='Turn counts on' and obs['stored']=='on' and obs['on']=='true' and not obs['veto']);self.current=('no-js' if not self.js else self.signal or ('strict-on' if self.strict and self.armed else 'on' if self.armed else 'off' if dest=='/about/' and self.off else 'legal'))+':'+dest
  resp=self.page.goto(ORIGIN+path,wait_until='domcontentloaded');need(resp and resp.status==200 and resp.body()==self.files[dest],'document bytes mismatch');self.r['documents'].append({'stage':self.current,'sha256':sha(resp.body())});return self.page
 def ready_ui(self):expect(self.page.locator('.nt-launcher')).to_be_visible()
 def route(self,rt):
  q=rt.request;p=urlsplit(q.url).path;local=q.url==ORIGIN+p;stage=self.current
  try:
   if local and p==API:
    self.r['attempts'].append({'stage':stage,'method':q.method});need(not self.strict and self.armed and not self.signal and q.frame==self.page.main_frame and q.frame.url==ORIGIN+'/about/' and self.n==0,'unauthorized/duplicate API attempt');h=q.all_headers();raw=q.post_data_buffer;self.r['observedCount']={'body':raw.decode() if raw else None,'origin':h.get('origin'),'secFetchSite':h.get('sec-fetch-site'),'contentType':h.get('content-type')};res=dispatch(q.method,h,raw,explicit=self.armed,used=self.n);self.n+=1;self.r['worker']=res;rt.fulfill(status=res['status'],headers=res['headers'],body=res['body']);return
   key=admit(q.url,q.method,q.resource_type,self.files,self.strict)
   if not key:
    self.r['blocked'].append({'stage':stage,'path':p if local else '<foreign>','method':q.method,'type':q.resource_type});rt.abort('blockedbyclient');return
   if key in (OPT,SENDER):need(self.armed and not self.signal and self.js,'optional dependency before affirmative On: '+stage)
   typ='text/html; charset=utf-8' if key in DOCS else 'text/javascript' if key.endswith('.js') else mimetypes.guess_type(key)[0];headers={'content-type':typ,'cache-control':'no-store'}
   if key in DOCS:headers['content-security-policy']=CSP
   self.r['static'].setdefault(stage,{}).update({key:sha(self.files[key])});rt.fulfill(status=200,headers=headers,body=self.files[key])
  except Exception as e:self.r['violations'].append(str(e)[:900]);rt.abort('blockedbyclient')

def cohort(b,files,strict,r):
 h=Harness(b,files,r,strict);p=None
 try:
  if not strict:
   try:r['frozenAssertions']=CASES['consent'](h)
   except Exception as e:
    r['violations'].append('frozen consent: '+(str(e) or type(e).__name__)[:260]);r['independentSignalControls']={}
    for s in ['globalPrivacyControl','doNotTrack']:
     p=h.context(signal=s);h.go('/privacy-policy/#analytics');expect(p.locator('.counts-settings [role=status]')).to_contain_text('privacy signal');expect(p.locator('.counts-actions')).to_have_count(0);h.go('/about/');h.ready_ui();h.settle();need(('POST',API) not in h.api,'signal emitted');r['independentSignalControls'][s]='no counts'
   p=h.context();h.go('/privacy-policy/#analytics');h.ready_ui();p.get_by_role('button',name='Turn counts on').click();expect(p.get_by_role('button',name='Turn counts on')).to_have_attribute('aria-pressed','true');h.go('/terms-and-conditions/');h.ready_ui();h.go('/privacy-policy/#analytics');h.ready_ui();expect(p.get_by_role('button',name='Turn counts on')).to_have_attribute('aria-pressed','true');p=h.context(js=False);h.go('/privacy-policy/#analytics');expect(p.get_by_role('button',name='Turn counts on')).to_be_disabled();expect(p.locator('.counts-settings')).to_contain_text('Optional analytics stay off');h.go('/about/');h.go('/terms-and-conditions/');h.settle();need(not h.api,'no-JS API request');need(len(r['attempts'])==1 and all(any(k in s for s in r['static'].values()) for k in [OPT,SENDER]),'positive transport not observed')
  else:
   p=h.context();h.go('/privacy-policy/#analytics');h.ready_ui();p.get_by_role('button',name='Turn counts off').click();h.go('/about/');h.ready_ui();h.go('/privacy-policy/#analytics');h.ready_ui();p.get_by_role('button',name='Turn counts on').click();h.go('/about/');h.ready_ui();h.settle();need(h.n==0 and not r['attempts'] and any(v['path']==OPT and v['stage']=='strict-on:/about/' for v in r['blocked']) and all(OPT not in s and SENDER not in s for s in r['static'].values()),'strict blocker not restored')
  for v in r['blocked']:need(strict and v['path']==OPT,'unexpected blocked request: '+str(v))
  need(not r['violations'],'violations: '+repr(r['violations']));r['ok']=True
 finally:
  if h.ctx:h.ctx.close()

def main():
 need(sys.argv[1:]==['--parent-browser'],'parent opt-in flag required');files,art=sealed();G.tools();out=HERE/'runs'/str(uuid.uuid4());out.mkdir(parents=True);report={'buildId':BUILD,'revision':REV,'origin':ORIGIN,'artifact':art,'strictOriginal':strict_record(),'ok':False};print('RUN',out,flush=True)
 try:
  with browser(out,report) as b:
   for key in ['positive','strict-restored']:
    report[key]=r={'attempts':[],'choices':[],'static':{},'documents':[],'blocked':[],'violations':[],'ok':False}
    try:cohort(b,files,key=='strict-restored',r)
    except Exception as e:r['error']=str(e)[:1500]
  report['ok']=all(report[k]['ok'] for k in ['positive','strict-restored']) and 'released' in report['browserLock'] and report['socketAudit']['noUpstream'];return 0 if report['ok'] else 2
 except Exception as e:report['fatal']=str(e);return 2
 finally:(out/'result.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8');print('RESULT',out/'result.json',report['ok'],flush=True)
if __name__=='__main__':raise SystemExit(main())
