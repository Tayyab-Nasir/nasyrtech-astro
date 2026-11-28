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
        self.origin,self.email,self.uid=ready['origin'],ready['email'],ready['uuid'];self.receipt=None;self.expected={};self.page=None;self.ctx=None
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
        self.page.on('console',lambda m:self.report['consoleErrors'].append({'path':urlsplit(self.page.url).path,'text':m.text[:420]}) if m.type=='error' else None)
        self.api=[];self.page.on('request',lambda r:self.api.append((r.method,urlsplit(r.url).path)) if '/api/' in r.url else None)
        return self.page
    def go(self,path):
        assert path.startswith('/') and not path.startswith('//');r=self.page.goto(self.origin+path,wait_until='domcontentloaded');assert r and r.status==200,(path,r and r.status);return self.page
    def q(self):return {k:v[0] for k,v in parse_qs(urlsplit(self.page.url).query).items()}
    def ready_ui(self):expect(self.page.locator('.nt-launcher')).to_be_visible()
    def check(self, name, fn):
        t=time.monotonic();item={'case':name};self.report['cases'].append(item)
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
    ap=argparse.ArgumentParser();ap.add_argument('--base',choices=['http://127.0.0.1:4870','http://127.0.0.1:4871'],required=True);ap.add_argument('--source',type=Path,default=ROOT,help='local dependency and migration root');ap.add_argument('--worker',type=Path,help='packaged self-contained worker entry; mandatory on candidate');ap.add_argument('--only',nargs='+',choices=list(CASES));ap.add_argument('--chrome',help='local Chromium executable (no downloads)');args=ap.parse_args()
    if args.base.endswith('4871') and not args.worker:ap.error('candidate must explicitly supply its own packaged --worker; do not silently substitute the baseline API')
    worker=(args.worker or args.source/'dist/server/index.js').resolve();assert worker.is_file();assert (args.source/'drizzle').is_dir()
    uid=str(uuid.uuid4());run=HERE/'runs'/uid;run.mkdir(parents=True);tmp=run/'tmp';tmp.mkdir()
    env={k:v for k,v in os.environ.items() if k.upper() in {'PATH','PATHEXT','SYSTEMROOT','WINDIR','COMSPEC','LOCALAPPDATA','PROGRAMFILES','PROGRAMFILES(X86)','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS','SYSTEMDRIVE','APPDATA'}}
    env.update(TEMP=str(tmp),TMP=str(tmp),TMPDIR=str(tmp),WRANGLER_SEND_METRICS='false',NO_COLOR='1');os.environ.update({k:env[k] for k in ['TEMP','TMP','TMPDIR']})
    report={'started':datetime.now(timezone.utc).isoformat(),'base':args.base,'source':str(args.source.resolve()),'worker':str(worker),'uuid':uid,'cases':[],'pageErrors':[],'consoleErrors':[],'blockedExternalBrowser':[],'tracing':False}
    tests=args.only or list(CASES);print('Evidence: '+str(run),flush=True)
    with (run/'gateway.stderr.log').open('w',encoding='utf8') as err:
        proc=subprocess.Popen(['node',str(HERE/'isolated-gateway.cjs'),str(args.source.resolve()),args.base,str(worker),str(run),uid],cwd=run,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=err,text=True,encoding='utf8',env=env)
        h=None
        try:
            line=proc.stdout.readline();assert line, 'Gateway did not start; see gateway.stderr.log';ready=json.loads(line);assert ready['ready'] and ready['uuid']==uid;report['gateway']=ready
            with sync_playwright() as pw:
                b=pw.chromium.launch(headless=True,env=env,downloads_path=str(tmp),**({'executable_path':args.chrome} if args.chrome else {}),args=['--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--disable-domain-reliability','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost','--no-proxy-server']);report['browser']=b.version;h=Harness(b,ready,run,report)
                for n in tests:h.check(n,CASES[n])
                if h.ctx:h.ctx.close();b.close()
        except Exception as e:report['fatal']=repr(e)
        finally:
            if proc.poll() is None:
                proc.stdin.write('finish\n');proc.stdin.flush();line=proc.stdout.readline()
                if line:report['database']=json.loads(line)
                try:proc.wait(timeout=8)
                except subprocess.TimeoutExpired:proc.kill();proc.wait();report['gatewayShutdown']='forced'
            report['gatewayExit']=proc.returncode
    db=report.get('database',{});rows=db.get('rows',[])
    if 'conversion' in tests:
        proof=bool(h and h.receipt and len(rows)==1 and db.get('scopedRowCount')==1 and db.get('leadAttempts')==1 and h.receipt=='NT-'+rows[0]['id'] and rows[0]['email']==h.email and rows[0]['offering']==h.expected.get('offering') and rows[0]['plan']=='Complete' and h.expected.get('family','??') in rows[0]['brief'] and 'Project market: Toronto, Canada' in rows[0]['brief'] and uid in rows[0]['brief'] and bool(rows[0]['consent_version']) and rows[0]['email_consent']==rows[0]['calendar_consent']==0 and rows[0]['status']=='received')
    else:proof=db.get('scopedRowCount')==0 and db.get('leadAttempts')==0
    report['scopedD1Verified']=proof;report['ok']=bool(not report.get('fatal') and report['gatewayExit']==0 and len(report['cases'])==len(tests) and all(c['status']=='pass' for c in report['cases']) and proof and not db.get('blocked') and not db.get('externalWorkerAttempts') and not report['blockedExternalBrowser'] and not report['pageErrors']);report['ended']=datetime.now(timezone.utc).isoformat()
    (run/'result.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf8');shutil.rmtree(tmp,ignore_errors=True)
    print(json.dumps({'result':str(run/'result.json'),'ok':report['ok'],'scopedD1Verified':proof,'rows':len(rows),'fatal':report.get('fatal'),'failed':[c['case'] for c in report['cases'] if c['status']!='pass']}),flush=True);return 0 if report['ok'] else 1
if __name__=='__main__':sys.exit(main())
