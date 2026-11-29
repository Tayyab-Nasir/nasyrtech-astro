"""Reopen the original isolated receipt and repeat its package selection without a new submission."""
import argparse, hashlib, json, sqlite3
from pathlib import Path
from urllib.request import urlopen
from playwright.sync_api import sync_playwright, expect
from review_browser_support import CHROME_ARGS, ROOT

BASE='http://127.0.0.1:4871'
CONTACT='/contact/?service=branding-design&offering=brand-strategy&package=Focused#project-brief'
TABLES=('assistant_leads','assistant_bookings','assistant_notifications')

def counts(state, receipt):
    for file in state.rglob('*.sqlite'):
        with sqlite3.connect(file.as_uri()+'?mode=ro',uri=True,timeout=10) as db:
            if not db.execute("select 1 from sqlite_master where type='table' and name='assistant_leads'").fetchone(): continue
            totals={table:db.execute('select count(*) from '+table).fetchone()[0] for table in TABLES}
            row=db.execute('select offering,plan,brief,consent_version from assistant_leads where id=?',(receipt.removeprefix('NT-'),)).fetchone()
            assert row and row[:2]==('brand-strategy','Focused') and row[3]
            assert 'Branding & design' in row[2] and totals==dict(zip(TABLES,(1,0,0)))
            return totals
    raise ValueError('No local lead database')

def check(chrome, output):
    expected=json.loads((ROOT/'qa/astro-v94/focused.json').read_bytes())
    build=json.loads((ROOT/'dist/server/local-preview.json').read_bytes())
    reviews=sorted((ROOT/'.astro-local').glob('*/review.json'),key=lambda p:p.stat().st_mtime,reverse=True)
    review=next(r for p in reviews if (r:=json.loads(p.read_bytes()))['url']==BASE and r['buildId']==build['buildId'])
    state=Path(review['disposableD1']).resolve()
    assert state.is_relative_to((ROOT/'.astro-local').resolve()) and state.name=='d1' and not build['sourceDirtyAtBuild']
    same={}
    for path in ('index.html','pricing/index.html','contact/index.html'):
        address='/'+path.removesuffix('index.html')
        live=urlopen(BASE+address,timeout=15).read()
        assert live==(ROOT/'dist/client'/path).read_bytes()
        same[address]=hashlib.sha256(live).hexdigest()
    before=counts(state,expected['receipt']);posts=[];errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=CHROME_ARGS)
        ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block')
        def guard(route):
            req=route.request
            if req.url==BASE+'/api/assistant/leads' and req.method=='POST': posts.append(req.method)
            if req.url.startswith(BASE+'/') and req.method in ('GET','HEAD'):return route.continue_()
            if req.url.endswith('/api/site-count'):return route.fulfill(status=204,body='')
            return route.abort()
        ctx.route('**/*',guard)
        page=ctx.new_page();page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.goto(BASE+'/pricing/?category=branding-design#packages')
        page.locator('#pricing-service-brand-strategy').click()
        quote=page.get_by_role('link',name='Choose focused')
        expect(quote).to_have_attribute('href',CONTACT);quote.click()
        expect(page).to_have_url(BASE+CONTACT)
        form=page.locator('#project-brief')
        expect(form.locator('.brief-package-selection')).to_contain_text('Focused / $499 USD')
        expect(form.locator('[name=services]:checked')).to_have_count(1)
        browser.close()
    after=counts(state,expected['receipt']);assert before==after and not posts and not errors
    cfg=json.load(urlopen(BASE+'/api/assistant/config'))
    caps={k:cfg[k] for k in ('leadCapture','calendarConnected','emailConnected','aiAvailable')}
    assert caps==dict(leadCapture=True,calendarConnected=False,emailConnected=False,aiAvailable=False)
    report=dict(origin=BASE,buildId=build['buildId'],sourceRevision=build['sourceRevision'],review=Path(next(p for p in reviews if json.loads(p.read_bytes())==review)).parent.name,
                servedDocumentsSHA256=same,focusedLink=CONTACT,priceUSD=499,existingReceipt=expected['receipt'],originalResponse=expected['http'],
                originalPosts=expected['posts'],newLeadRequests=len(posts),countsBefore=before,countsAfter=after,browserDiagnostics=errors,isolatedCapabilities=caps)
    output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(report,indent=2)+'\n',encoding='utf8');print(json.dumps(report))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--chrome');p.add_argument('--output',type=Path,required=True)
    args=p.parse_args();check(args.chrome,args.output)
