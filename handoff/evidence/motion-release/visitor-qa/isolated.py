"""Reuse frozen R2 cases verbatim, writing private sibling output; never send an API to the frontend.
Run with -B. --booking runs 7 source/SQLite/calendar-double contracts; --only limits the 14 browser contracts.
"""
import argparse, contextlib, importlib.util, json, os, re, shutil, subprocess, sys, uuid
from urllib.parse import urlsplit
from qa_guard import *
from r2_support import line,persist_check,proof
from playwright.sync_api import expect
from journeys import CASES
spec=importlib.util.spec_from_file_location('frozen_r2_harness',R2/'run.py');old=importlib.util.module_from_spec(spec);spec.loader.exec_module(old)

def gateway(target,out,uid,selection):
 # Copy only to the new run; exact counted substitutions on SHA-pinned R2 test code, never legacy outputs.
 text=(R2/'isolated-gateway.cjs').read_text(encoding='utf8')
 def edit(before,after):
  nonlocal text
  need(text.count(before)==1,'pinned gateway shape changed: '+before[:50]);text=text.replace(before,after)
 edit("parent=path.resolve(__dirname,'runs')","parent=path.resolve(__dirname,'..'), plan=JSON.parse(fs.readFileSync(path.join(__dirname,'private-plan.json'),'utf8'))")
 edit("!['http://127.0.0.1:4870','http://127.0.0.1:4871'].includes(base)","base!==plan.base||!/^http:\\/\\/127\\.0\\.0\\.1:[0-9]+$/.test(base)||new URL(base).port==='4870'||path.resolve(runDir)!==__dirname||path.basename(parent)!=='isolated-runs'||path.basename(path.dirname(parent))!=='visitor-qa'||worker!==plan.worker||path.resolve(root,'drizzle')!==plan.schema")
 edit("const {Miniflare,convertV4MiniflareOptions}=createRequire(path.join(deps,'package.json'))('miniflare');","const depRequire=createRequire(path.join(deps,'package.json')), wrRequire=createRequire(depRequire.resolve('wrangler/package.json')), {Miniflare,convertV4MiniflareOptions}=wrRequire('miniflare'); const assert=require('node:assert/strict'); assert.equal(wrRequire('miniflare/package.json').version,plan.miniflare); assert.equal(process.env.CLOUDFLARE_CF_FETCH_ENABLED,'false');assert.equal(process.env.WRANGLER_SEND_METRICS,'false');const permitted=new Set(plan.staticPaths),permitAPI=new Set(plan.api);")
 edit('const mf=new Miniflare(convertV4MiniflareOptions({modules:true,modulesRoot:path.dirname(worker),scriptPath:worker,',"assert.equal(workerHash,plan.workerHash); const modules=plan.modules.map(m=>{const f=path.resolve(path.dirname(worker),m.file);const content=fs.readFileSync(f);assert.equal(createHash('sha256').update(content).digest('hex'),m.sha256);return {type:'ESModule',path:f,contents:content.toString('utf8')}});const opt=convertV4MiniflareOptions({modules,modulesRoot:path.dirname(worker),")
 edit("return new Response('External traffic disabled',{status:503});}}));","return new Response('External traffic disabled',{status:503});}});assert.equal(opt.host,'127.0.0.1');assert.equal(opt.port,0);assert.equal(opt.cf,false);assert.equal(opt.resourcePersistencePath,dir);assert.equal(opt.workers.length,1);assert.equal(opt.workers[0].dev.outboundService.type,'fetcher');assert.deepEqual(Object.keys(opt.workers[0].config.env).sort(),['DB',...Object.keys(flags)].sort());const mf=new Miniflare(opt);")
 edit("if(!['GET /api/assistant/config'","if(!permitAPI.has(id)||!['GET /api/assistant/config'")
 edit("if(!['GET','HEAD'].includes(m))","if(m!=='GET'||!permitted.has(p)||url.search&&(!plan.canonicals.includes(p)||url.search.length>6001||[...url.searchParams.keys()].some(k=>!plan.query.includes(k))))")
 edit("try { await listen(4872); }catch(e){if(e.code!=='EADDRINUSE')throw e;await listen(0);}","await listen(0);")
 edit("if(!migrations.length)throw Error('No migrations');","assert.deepEqual(Object.fromEntries(migrations.map(x=>[x.file,x.sha256])),plan.schemaHashes);")
 edit("origin,uuid,email,workerHash,migrations,d1Persist:dir,initial,flags,scopeSQL:keySQL","origin,uuid,email,workerHash,migrations,d1Persist:dir,initial,flags,scopeSQL:keySQL,offlineEngine:plan.miniflare,cfEnabled:opt.cf,workerOutbound:'deny',privateBindings:Object.keys(opt.workers[0].config.env),modules:plan.modules")
 edit("const r=await mf.dispatchFetch", "if(m==='POST'&&p.endsWith('/chat')&&(!capabilities||capabilities.aiAvailable!==false||!Array.isArray(payload?.messages)||payload.messages.length>15)){denied.push('unsafe chat');res.writeHead(403).end();return;}const r=await mf.dispatchFetch")
 script=out/'isolated-gateway.cjs';script.write_text(text,encoding='utf8');api=['GET /api/assistant/config'];
 if 'assistant' in selection:api+=['POST /api/assistant/chat']
 if 'conversion' in selection:api+=['POST /api/assistant/leads']
 if 'offline-booking' in selection:api+=['POST /api/assistant/'+k for k in ['slots','book','booking-status']]
 if 'consent' in selection:api+=['POST /api/site-count']
 deps=REF if target.role!='scratch' else target.src;version=load((deps/'node_modules/wrangler/node_modules/miniflare/package.json'))['version'];need(version=='5.20261023.1-beta','unexpected offline Miniflare');modules=[{'file':p.relative_to(target.worker.parent).as_posix(),'sha256':dh(p)} for p in [target.worker,*sorted(p for p in target.worker.parent.rglob('*.js') if p!=target.worker)]];need(modules and modules[0]['file']=='index.js','packaged index must be the first Miniflare module');plan={'base':target.base,'worker':str(target.worker),'workerHash':target.id['workerSha256'],'schema':str(target.schema),'schemaHashes':target.schemaHashes,'modules':modules,'miniflare':version,'staticPaths':sorted(target.allowed),'canonicals':sorted(target.routes),'query':sorted(QUERY),'api':api};save(out/'private-plan.json',plan);return script,deps,set(api)

class Harness(old.Harness):
 def __init__(self,b,ready,run,rep,t,api):super().__init__(b,ready,run,rep);self.target=t;self.apis=api
 def context(self,width=1280,height=800,motion='reduce',signal=None):
  p=super().context(width,height,motion,signal);self.ctx.unroute('**/*');allow={'GET /api/assistant/config'}|({'POST /api/assistant/chat'} if self.current=='assistant' else set())|({'POST /api/assistant/leads'} if self.current=='conversion' else set())|({'POST /api/site-count'} if self.current=='consent' else set())|({'POST /api/assistant/'+k for k in ('book','slots','booking-status')} if self.current=='offline-booking' else set());context_guard(self.ctx,self.target,self.origin,self.report,allow&self.apis);return p
 def go(self,path):
  need(path.startswith('/') and not path.startswith('//'),'nonlocal navigation');resp=self.page.goto(self.origin+path,wait_until='domcontentloaded');d=check_doc(self.target,resp,path);self.report.setdefault('gatewayVisitorDocuments',[]).append(d);return self.page

def assistant_extra(h):
 original=CASES['assistant'](h);out={'innerOriginalContract':original};p=h.context(width=390,height=844);h.go('/');h.ready_ui();op=p.locator('.nt-launcher');op.click();dlg=p.get_by_role('dialog',name='NasyrTech studio assistant');expect(dlg).to_be_visible();expect(op).to_have_attribute('aria-expanded','true');expect(dlg.locator('.nt-setup-notice')).to_contain_text('guided service');starter=dlg.locator('.nt-starters button').first;prompt=starter.inner_text().strip();
 with p.expect_response(lambda r:urlsplit(r.url).path=='/api/assistant/chat' and r.request.method=='POST') as rr:starter.click()
 resp=rr.value;need(resp.status==200,'private guide HTTP failed');data=resp.json();expect(dlg.locator('.nt-message-assistant p').first).to_have_text(data['reply']);need(data['mode']=='guide' and len(data['reply'])>15 and len([x for x in h.api if x==('POST','/api/assistant/chat')])==1,'expected exactly one local guide reply');expect(dlg.locator('.nt-message-user p')).to_have_text(prompt);p.screenshot(path=h.run/'home-guide-reply.jpg',type='jpeg',quality=67);dlg.locator('.nt-handoff-bar').get_by_role('button',name='Start a project').click();title=dlg.locator('.nt-form-intro h2');expect(title).to_be_focused();consent=dlg.locator('input[name=consent]');expect(consent).not_to_be_checked();req=consent.evaluate('e=>e.required');p.screenshot(path=h.run/'home-project-consent.jpg',type='jpeg',quality=67);dlg.get_by_role('button',name='Back to conversation').click();expect(dlg.locator('.nt-message-assistant p').first).to_have_text(data['reply']);dlg.get_by_role('button',name='Minimize assistant',exact=True).click();expect(op).to_be_focused();op.press('Enter');expect(dlg).to_be_visible();dlg.get_by_role('button',name='Minimize assistant',exact=True).focus();p.keyboard.press('Escape');expect(dlg).to_be_hidden();expect(op).to_be_focused();need(req and not any(m=='POST' and '/leads' in x for m,x in h.api),'unconsented submit');out['home']={'oneOpen':True,'firstStarter':prompt,'mode':data['mode'],'status':resp.status,'visibleReply':data['reply'],'suggestions':len(data.get('suggestions',[])),'offerings':len(data.get('offerings',[])),'projectFormFocus':True,'requiredUncheckedConsent':req,'backKeptReply':True,'minimizeEscReturnFocus':True,'noLead':True};return out

def booking(t,out):
 need(t.role!='interim','source-contract execution not admitted on a different checkout HEAD');need(A.git(t.src,'rev-parse','HEAD').decode().strip()==t.id['sourceRevision'],'booking source mismatch');need(migration_hashes(t.src/'drizzle')==t.schemaHashes,'booking source schema != packaged schema');node=shutil.which('node');uid=str(uuid.uuid4());dest=out/'booking';dest.mkdir();loader=t.src/'tests/assistant/register-types.mjs';logic=t.src/'server/booking.ts';args=[node,'--experimental-transform-types','--import',loader.as_uri(),str(R2/'booking-contracts.mjs'),str(t.src),uid];r=subprocess.run(args,cwd=dest,env=cleanenv(dest),capture_output=True,text=True,encoding='utf8',timeout=30);(dest/'stderr.log').write_text(r.stderr,encoding='utf8');res=json.loads(r.stdout);res.update(exitCode=r.returncode,sourceRevision=t.id['sourceRevision'],bookingSourceHash=dh(logic),loaderHash=dh(loader));save(dest/'result.json',res);need(r.returncode==0 and res.get('ok') and len(res['cases'])==len({x['testId'] for x in res['cases']})==7 and res['calls']['network']==0,'booking fixtures failed');return {'ok':True,'count':7,'script':str(R2/'booking-contracts.mjs'),'result':'booking/result.json','calls':res['calls']}

def main():
 ap=argparse.ArgumentParser(description=__doc__);base_args(ap);ap.add_argument('--only',nargs='+',choices=list(CASES));ap.add_argument('--booking',action='store_true');ap.add_argument('--booking-only',action='store_true');a=ap.parse_args();tools();t=Target(a);cases=[] if a.booking_only else a.only or list(CASES);need(not (a.booking_only and a.only) and len(cases)==len(set(cases)),'invalid selection');uid=str(uuid.uuid4());out=HERE/'isolated-runs'/uid;out.mkdir(parents=True);g=None;h=None;rep={'uuid':uid,'target':t.role,'start':t.check_start,'requested':cases,'frozenCaseCount':len(CASES),'cases':[],'pageErrors':[],'consoleErrors':[],'blockedExternalBrowser':[],'locks':[]};print('ISOLATED:',out,flush=True)
 try:
  if a.booking or a.booking_only:rep['booking']=booking(t,out)
  if cases:
   script,deps,api=gateway(t,out,uid,cases);tmp=out/'.node-tmp';tmp.mkdir();env=cleanenv(tmp);env.update({k:str(tmp) for k in ('HOME','USERPROFILE','APPDATA','LOCALAPPDATA','XDG_CONFIG_HOME','WRANGLER_HOME')});workerlog=(out/'gateway.stderr.log').open('w',encoding='utf8');g=subprocess.Popen([shutil.which('node'),str(script),str(t.schema.parent),t.base,str(t.worker),str(out),uid,str(deps)],cwd=out,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=workerlog,text=True,encoding='utf8',env=env)
   try:
    ready=line(g,38);rep['gateway']=ready;need(ready['ready'] and ready['uuid']==uid and ready['workerHash']==t.id['workerSha256'] and Path(ready['d1Persist']).resolve()==out/'d1' and dict((m['file'],m['sha256']) for m in ready['migrations'])==t.schemaHashes,'bad isolated ready proof');u=urlsplit(ready['origin']);need(ready['origin']==safe_origin(u.port) and u.port!=t.port and u.port not in (4870,4871,4872,4873),'gateway is not private/ephemeral');need(any(x.status=='LISTEN' and x.laddr.ip=='127.0.0.1' and x.laddr.port==u.port and x.pid==g.pid for x in psutil.net_connections('tcp')),'wrong gateway owner');last=None
    for ix in range(0,len(cases),3):
     t.verify()
     with browser(t,ready['origin'],rep,out,t.wait) as b:
      nxt=Harness(b,ready,out,rep,t,api)
      if h:nxt.expected=h.expected;nxt.receipt=h.receipt;nxt.key=h.key
      h=nxt
      try:
       for n in cases[ix:ix+3]:h.check(n,assistant_extra if n=='assistant' else CASES[n])
      finally:
       if h.ctx:h.ctx.close();h.ctx=None
     save(out/'progress.json',rep)
   finally:
    if g.poll() is None:
     try:g.stdin.write('finish\n');g.stdin.flush();rep['database']=line(g,15);g.wait(timeout=15)
     except Exception as e:rep['shutdownIssue']=str(e);g.kill();g.wait(timeout=8)
    rep['gatewayExit']=g.returncode;workerlog.close();shutil.rmtree(tmp,ignore_errors=True)
   db=rep['database'];rep['persistedD1']=persist_check(out,db['idempotencyKey'],ready['email']);rep['proofChecks']=proof(rep,h,cases);rep['guardrails']={'packagedApiAndSchema':ready['workerHash']==t.id['workerSha256'],'gatewayExit0':g.returncode==0,'noExternalWorker':db['externalWorkerAttempts']==[],'noDeniedUpstreamRequest':db['blocked']==[],'sharedStaticGETOnly':set(db['upstream']['methods'])=={'GET'} and db['upstream']['api']==[],'locksReleased':all('released' in slot['browserLock'] for slot in rep['locks']),'networkAudited':len(rep['locks'])==len(rep.get('socketAudit',[])),'noPageErrors':not rep['pageErrors'],'noUnexpectedConsole':all(('ERR_BLOCKED_BY_CLIENT' in row['text'] and ('/api/' in row.get('sourcePath','') or not row.get('sourcePath'))) or (row['case']=='offline-booking' and row['sourcePath'] in ['/api/assistant/slots','/api/assistant/book','/api/assistant/booking-status'] and '503' in row['text']) for row in rep['consoleErrors'])};rep['scopedD1Verified']=all(rep['proofChecks'].values())
  rep['end']=t.verify();need(rep['start']['listener']==rep['end']['listener'] and rep['start']['matchedBytesSHA256']==rep['end']['matchedBytesSHA256'],'mount drift');rep['ok']=([c['case'] for c in rep['cases']]==cases and all(c['status']=='pass' for c in rep['cases']) and all(rep.get('guardrails',{}).values()) and all(rep.get('proofChecks',{}).values()))
 except Exception as e:rep['fatal']=str(e);rep['ok']=False;print('FATAL',repr(e),flush=True)
 finally:save(out/'result.json',rep);print(json.dumps({'path':str(out/'result.json'),'ok':rep['ok'],'cases':[(c['case'],c['status']) for c in rep['cases']],'booking':rep.get('booking',{}).get('count'),'guardrails':rep.get('guardrails')}),flush=True)
 return 0 if rep['ok'] else 2
if __name__=='__main__':raise SystemExit(main())
