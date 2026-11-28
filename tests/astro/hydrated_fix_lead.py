"""Own one high-port preview, run the first-action probes, and submit one synthetic enquiry."""
import argparse, asyncio, hashlib, json, shutil, subprocess, sys, time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from uuid import UUID, uuid4
import psutil
from playwright.async_api import async_playwright, expect
from review_browser_support import ROOT, CHROME_ARGS, origin, browser_lock, guard
from verify_fix_lead import inspect


def owned_listener(parent,port):
    listeners=[c for c in psutil.net_connections('tcp4') if c.status=='LISTEN' and getattr(c.laddr,'port',None)==port]
    if not listeners:return None
    assert len(listeners)==1 and listeners[0].pid and getattr(listeners[0].laddr,'ip',None)=='127.0.0.1'
    worker=psutil.Process(listeners[0].pid);assert parent.pid in [p.pid for p in worker.parents()]
    assert worker.name().lower() in ('workerd','workerd.exe');server=Path(worker.cwd()).resolve()
    assert server.is_relative_to((ROOT/'.astro-local').resolve()) and server.parts[-2:]==('package','server')
    ancestors=[p.cmdline() for p in worker.parents() if p.name().lower() in ('node','node.exe')]
    assert any({'--local','--no-bundle','--no-tunnel','--no-live-reload'}<=set(args) and '--remote' not in args for args in ancestors)
    return server,worker.pid

async def lead(base,report):
    blocked=[];errors=[];posts=[];state=report['state'];email=report['email']
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=CHROME_ARGS);ctx=await b.new_context(service_workers='block',reduced_motion='reduce')
        async def permit(route):
            if route.request.method!='POST':return False
            path=urlsplit(route.request.url).path
            if path!='/api/assistant/leads' or posts:return False
            payload=route.request.post_data_json;key=payload['idempotencyKey']
            assert UUID(key).version==4 and payload['email']==email and payload['consent'] is True
            assert payload['offering']=='website-design' and payload['plan']=='Complete' and not payload['calendarConsent'] and not payload['emailConsent']
            assert 'Project market: Toronto, Canada' in payload['brief']
            report['beforeExactPost']=inspect(state,email,key);assert not any(report['beforeExactPost']['counts'].values())
            posts.append(key);await route.continue_();return True
        await guard(ctx,base,blocked,permit);p=await ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
        await p.goto(base+'/service-areas/toronto/',wait_until='domcontentloaded')
        await p.locator('a.market-offering-link[href="/services/website-design/?market=toronto"]').click()
        await p.locator('.offering-hero-bottom').get_by_role('link',name='Explore packages').click()
        await expect(p.locator('astro-island:not([ssr]) #pricing-service-website-design')).to_have_attribute('aria-selected','true')
        compare=p.locator('.pricing-compare-toggle');await compare.click();await expect(compare).to_have_attribute('aria-expanded','true')
        complete=p.get_by_role('link',name='Choose complete');await expect(complete).to_have_attribute('href','/contact/?service=websites-ecommerce&offering=website-design&package=Complete&market=toronto#project-brief');await complete.click()
        f=p.locator('astro-island:not([ssr]) #project-brief');await expect(f.locator('.brief-market')).to_contain_text('Toronto, Canada');await expect(f.locator('.brief-package-selection')).to_contain_text('Complete / $2,499 USD');await expect(f.locator('[name=emailConsent]')).to_have_count(0)
        for name,text in {'firstName':'Synthetic','lastName':'Pricing Review','email':email,'phone':'+1 202 555 0146','message':'Local synthetic review of the Toronto website design package.'}.items():await f.locator('[name='+name+']').fill(text)
        submit=f.locator('button[type=submit]');await expect(submit).to_be_enabled();await submit.click();assert not posts and await f.locator('[name=consent]').evaluate('n=>!n.validity.valid')
        await f.locator('[name=consent]').check();family=f.locator('input[name=services][value="Websites & e-commerce"]');await family.uncheck();await submit.click();await expect(f.get_by_role('alert')).to_contain_text('Choose at least one service');assert not posts
        await family.check();await expect(f.locator('.brief-package-selection')).to_contain_text('Complete / $2,499 USD')
        async with p.expect_response(lambda r:r.url==base+'/api/assistant/leads' and r.request.method=='POST') as saved:await submit.click()
        resp=await saved.value;assert resp.status==201;body=await resp.json();receipt=body['reference'];await expect(f.locator('.form-status')).to_contain_text(receipt);await expect(submit).to_be_disabled()
        assert len(posts)==1 and not blocked and not errors
        report.update(status=resp.status,receipt=receipt,submissionId=posts[0],attempts=len(posts),blocked=blocked,pageErrors=errors)
        # Only report public capability flags, never session cookies/CSRF values.
        report['capabilities']=await p.evaluate('''async()=>{const c=await(await fetch('/api/assistant/config')).json();return Object.fromEntries(['leadCapture','aiAvailable','calendarConnected','emailConnected'].map(k=>[k,c[k]]))}''')
        await ctx.close();await b.close()

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--port',type=int,required=True);ap.add_argument('--lock',type=Path,required=True);a=ap.parse_args();base=origin(a.port);lock=a.lock.resolve(strict=True)
    # Do not connect to or commandeer an existing listener, including another worker's.
    assert not any(c.status=='LISTEN' and getattr(c.laddr,'port',None)==a.port for c in psutil.net_connections('tcp4'))
    output=ROOT/'.astro-evidence'/('round1-review-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'));output.mkdir(parents=True);print(output,flush=True)
    expected=json.loads((ROOT/'dist/server/local-preview.json').read_bytes());revision=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip();assert expected['sourceRevision']==revision and expected['sourceDirtyAtBuild'] is False
    report={'origin':base,'buildId':expected['buildId'],'sourceRevision':revision,'email':f'astro-round1-{uuid4()}@example.invalid'}
    with (output/'preview.log').open('wb') as log:
        child=subprocess.Popen([shutil.which('node') or 'node',str(ROOT/'scripts/astro/preview.mjs'),'--port',str(a.port)],cwd=ROOT,stdout=log,stderr=subprocess.STDOUT)
        owner=psutil.Process(child.pid)
        try:
            deadline=time.monotonic()+100
            while True:
                assert child.poll() is None,'Preview exited; see preview.log'
                listener=owned_listener(owner,a.port)
                if listener:break
                if time.monotonic()>deadline:raise TimeoutError('No owned listener')
                time.sleep(.4)
            server,pid=listener;run=server.parents[1];review=json.loads((run/'review.json').read_bytes());assert review['url']==base
            assert json.loads((server/'local-preview.json').read_bytes())==expected
            assert hashlib.sha256((server/'index.js').read_bytes()).hexdigest()==expected['workerSha256']
            assert (server/'wrangler.json').read_bytes()==(ROOT/'dist/server/wrangler.json').read_bytes()
            state=Path(review['disposableD1']).resolve();assert state==run/'d1' and not any(inspect(state,report['email'])['counts'].values())
            report.update(workerPid=pid,reviewId=run.name,state=str(state),workerSHA256=expected['workerSha256'])
            with (output/'first-action.log').open('w',encoding='utf8') as f:subprocess.run([sys.executable,'-B',str(ROOT/'tests/astro/pricing_first_action.py'),'--port',str(a.port),'--lock',str(lock)],cwd=ROOT,stdout=f,stderr=subprocess.STDOUT,check=True,timeout=250)
            with browser_lock(lock):asyncio.run(lead(base,report))
        finally:
            # Only children of the exact preview we created, never lookup-by-name kills.
            procs=[owner,*owner.children(recursive=True)] if owner.is_running() else []
            for proc in reversed(procs):
                try:proc.kill()
                except psutil.NoSuchProcess:pass
            _,alive=psutil.wait_procs(procs,timeout=8);assert not alive
            child.wait(timeout=5);assert not any(c.status=='LISTEN' and getattr(c.laddr,'port',None)==a.port for c in psutil.net_connections('tcp4'))
            (output/'browser.json').write_text(json.dumps(report,indent=2),encoding='utf8')
    verified=subprocess.run([sys.executable,'-B',str(ROOT/'tests/astro/verify_fix_lead.py'),str(output)],capture_output=True,text=True,check=True)
    (output/'independent-readback.json').write_text(verified.stdout,encoding='utf8');print(verified.stdout,flush=True)
