"""Read-only frontend replay + genuine offline Worker/D1. See README.md. No installs/traces/remote requests."""
import argparse, json, os, re, shutil, subprocess, sys, time, uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import sync_playwright, expect
from journeys import CASES

HERE=Path(__file__).resolve().parent
ROOT=Path('C:/Users/Asus/.codex/worktrees/nasyrtech-city-services/Brand Website')
class Harness:
    def __init__(self, browser, ready, run, report):
        self.browser,self.ready,self.run,self.report=browser,ready,run,report
        self.origin,self.email,self.uid=ready['origin'],ready['email'],ready['uuid'];self.receipt=None;self.key=None;self.expected={};self.page=None;self.ctx=None
    def context(self, width=1280,height=800,motion='reduce',signal=None):
        if self.ctx:self.ctx.close()
        self.ctx=self.browser.new_context(viewport={'width':width,'height':height},locale='en-US',timezone_id='UTC',reduced_motion=motion,service_workers='block',accept_downloads=True)
        def guard(route):
            u=urlsplit(route.request.url)
            if u.scheme in ('data','blob','about') or (u.scheme+'://'+u.netloc==self.origin):route.continue_()
            else:
                self.report['blockedExternalBrowser'].append({'host':u.hostname,'type':route.request.resource_type});route.abort()
        self.ctx.route('**/*',guard)
        if hasattr(self.ctx,'route_web_socket'):self.ctx.route_web_socket('**/*',lambda ws: ws.close())
        if signal:self.ctx.add_init_script(f'Object.defineProperty(navigator,{json.dumps(signal)},{{get:()=>'+('true' if signal=='globalPrivacyControl' else '"1"')+'});')
        self.page=self.ctx.new_page();self.page.set_default_timeout(5500);self.page.set_default_navigation_timeout(15000)
        self.page.on('pageerror',lambda e:self.report['pageErrors'].append({'path':urlsplit(self.page.url).path,'error':str(e)}))
        self.page.on('console',lambda m:self.report['consoleErrors'].append({'path':urlsplit(self.page.url).path,'text':m.text[:420],'sourcePath':urlsplit(m.location.get('url','')).path,'case':self.current}) if m.type=='error' else None)
        self.api=[];self.page.on('request',lambda r:self.api.append((r.method,urlsplit(r.url).path)) if '/api/' in r.url else None)
        return self.page
    def go(self,path):
        assert path.startswith('/') and not path.startswith('//');r=self.page.goto(self.origin+path,wait_until='domcontentloaded');assert r and r.status==200,(path,r and r.status);return self.page
    def q(self):return {k:v[0] for k,v in parse_qs(urlsplit(self.page.url).query).items()}
    def ready_ui(self):expect(self.page.locator('.nt-launcher')).to_be_visible()
    def check(self, name, fn):
        self.current=name;t=time.monotonic();item={'case':name,'testId':f'ASTRA-R2-{list(CASES).index(name)+1:02d}-{self.uid[:8]}'};self.report['cases'].append(item)
        try:
            result=fn(self);item.update(status='pass',detail=result)
        except Exception as e:
            item.update(status='fail',error=str(e)[:4200],exception=type(e).__name__,url=urlsplit(self.page.url).path if self.page else None)
            if self.page:
                try:self.page.screenshot(path=self.run/(name+'.png'),timeout=2300);item['screenshot']=name+'.png'
                except Exception:pass
        item['seconds']=round(time.monotonic()-t,2);print(json.dumps(item,ensure_ascii=True),flush=True)
        (self.run/'progress.json').write_text(json.dumps(self.report,indent=2),encoding='utf8')

def main():
    from r2_support import browser_lock,git_snapshot,line,persist_check,proof,stamp,static_health
    from http.client import HTTPException
    ap=argparse.ArgumentParser(description='R2 offline interaction acceptance; never POST to --base')
    ap.add_argument('--base',choices=['http://127.0.0.1:4870','http://127.0.0.1:4871'],required=True);ap.add_argument('--source',type=Path,help='input checkout with drizzle migrations');ap.add_argument('--dependencies',type=Path,help='local checkout with already installed Miniflare');ap.add_argument('--worker',type=Path,help='self-contained packaged Worker entry; mandatory on candidate');ap.add_argument('--only',nargs='+',choices=list(CASES));ap.add_argument('--chrome',help='local Chromium binary; never download');ap.add_argument('--lock-wait',type=int,default=840);args=ap.parse_args()
    candidate=args.base.endswith('4871');explicit_source=args.source
    if candidate and (not explicit_source or not args.worker):ap.error('candidate must explicitly supply its source and packaged worker; the baseline API cannot substitute')
    src=(args.source or ROOT).resolve();deps=(args.dependencies or src).resolve();worker=(args.worker or src/'dist/server/index.js').resolve()
    if candidate and (src==ROOT.resolve() or worker==(ROOT/'dist/server/index.js').resolve()):ap.error('candidate cannot use reference source or reference Worker as its implementation')
    if not worker.is_file() or not (src/'drizzle').is_dir() or not (deps/'node_modules/miniflare').is_dir():ap.error('Need built local Worker, source/drizzle migrations and offline Miniflare dependency')
    if not 0<=args.lock_wait<=1200:ap.error('lock wait must be 0..1200 sec')
    uid=str(uuid.uuid4());run=HERE/'runs'/uid;run.mkdir(parents=True);tmp=HERE/'temp'/uid[:10];tmp.mkdir(parents=True,exist_ok=False);tests=args.only or list(CASES)
    keep={'PATH','PATHEXT','SYSTEMROOT','WINDIR','COMSPEC','LOCALAPPDATA','PROGRAMFILES','PROGRAMFILES(X86)','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS','SYSTEMDRIVE','APPDATA'}
    env={k:v for k,v in os.environ.items() if k.upper() in keep};env.update(TEMP=str(tmp),TMP=str(tmp),TMPDIR=str(tmp),WRANGLER_SEND_METRICS='false',CLOUDFLARE_CF_FETCH_ENABLED='false',NODE_ENV='test',NO_COLOR='1');os.environ.update({k:env[k] for k in ['TEMP','TMP','TMPDIR']})
    report={'suite':'NT-ASTRO-1128 / ASTRA-R2','label':'candidate' if candidate else 'reference','started':stamp(),'base':args.base,'source':str(src),'dependencies':str(deps),'worker':str(worker),'uuid':uid,'requested':tests,'cases':[],'pageErrors':[],'consoleErrors':[],'blockedExternalBrowser':[],'tracing':False};h=None;proc=None
    print('Evidence: '+str(run),flush=True)
    try:
        report['staticHealth']=static_health(args.base);report['gitBefore']=git_snapshot(src)
        if not candidate and src==ROOT.resolve():assert report['gitBefore']['commit']=='489e9e5a6b215e46681e12291896b157466498cf' and not report['gitBefore']['status'],report['gitBefore']
        with (run/'gateway.stderr.log').open('w',encoding='utf8') as err:
            proc=subprocess.Popen(['node',str(HERE/'isolated-gateway.cjs'),str(src),args.base,str(worker),str(run),uid,str(deps)],cwd=run,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=err,text=True,encoding='utf8',env=env)
            try:
                ready=line(proc,45);assert ready['ready'] and ready['uuid']==uid;report['gateway']=ready
                with browser_lock(HERE.parent/'browser-lab.lock',report,args.lock_wait),sync_playwright() as pw:
                    b=pw.chromium.launch(headless=True,timeout=30000,env=env,downloads_path=str(tmp),**({'executable_path':args.chrome} if args.chrome else {}),args=['--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--disable-domain-reliability','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost','--no-proxy-server']);report['browser']=b.version;h=Harness(b,ready,run,report)
                    try:
                        for n in tests:h.check(n,CASES[n])
                    finally:
                        if h.ctx:h.ctx.close()
                        b.close()
            finally:
                if proc.poll() is None:
                    try:proc.stdin.write('finish\n');proc.stdin.flush();report['database']=line(proc,15);proc.wait(timeout=14)
                    except Exception as e:report['gatewayShutdown']=repr(e);proc.kill();proc.wait(timeout=5)
                report['gatewayExit']=proc.returncode
        if 'database' in report:report['persistedD1']=persist_check(run,report['database']['idempotencyKey'],report['gateway']['email'])
    except Exception as e:report['fatal']=repr(e)
    report['gitAfter']=git_snapshot(src);db=report.get('database',{});report['proofChecks']=proof(report,h,tests);report['scopedD1Verified']=all(report['proofChecks'].values());report['unexpectedConsole']=[x for x in report['consoleErrors'] if not(x['case']=='offline-booking' and x['sourcePath'] in ['/api/assistant/slots','/api/assistant/book','/api/assistant/booking-status'] and '503' in x['text'])]
    report['guardrails']={'noExternalBrowser':not report['blockedExternalBrowser'],'noWorkerEgress':db.get('externalWorkerAttempts')==[],'nothingDenied':db.get('blocked')==[],'upstreamReadOnly':bool(db.get('upstream',{}).get('methods')) and set(db['upstream']['methods'])<={'GET','HEAD'} and db['upstream']['api']==[],'sourceUnchanged':report.get('gitBefore')==report['gitAfter'],'noBrowserErrors':not report['pageErrors'] and not report['unexpectedConsole'],'lockReleased':'released' in report.get('browserLock',{})}
    report['ok']=bool(not report.get('fatal') and report.get('gatewayExit')==0 and len(report['cases'])==len(tests) and all(c['status']=='pass' for c in report['cases']) and report['scopedD1Verified'] and all(report['guardrails'].values()));report['ended']=stamp()
    (run/'result.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf8');shutil.rmtree(tmp,ignore_errors=True)
    print(json.dumps({'result':str(run/'result.json'),'ok':report['ok'],'scopedD1Verified':report['scopedD1Verified'],'rows':db.get('scopedRowCount'),'fatal':report.get('fatal'),'failed':[c['case'] for c in report['cases'] if c['status']!='pass'],'guards':report['guardrails']}),flush=True);return 0 if report['ok'] else 1
if __name__=='__main__':sys.exit(main())
