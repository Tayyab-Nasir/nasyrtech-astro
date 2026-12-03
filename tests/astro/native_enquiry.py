"""Exercise the Astro form's request, retry and receipt without creating another database row."""
import argparse
import json
import os
from pathlib import Path
from uuid import UUID
from playwright.sync_api import sync_playwright,expect
from review_browser_support import CHROME_ARGS

def run(chrome,output):
    base='http://127.0.0.1:'+os.environ.get('ASTRO_PORT','4871')
    seen=[]; console=[];options=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=CHROME_ARGS)
        ctx=browser.new_context(service_workers='block',reduced_motion='reduce')
        def guard(route):
            req=route.request
            if not req.url.startswith(base+'/'):return route.abort()
            if req.method!='POST':
                if req.url==base+'/api/assistant/config':
                    response=route.fetch()
                    config=response.json()
                    config['emailConnected']=True
                    return route.fulfill(response=response,json=config)
                if '/assets/enquiry-options/' in req.url:options.append(req.url.split('/')[-1])
                return route.continue_()
            if req.url!=base+'/api/assistant/leads':return route.fulfill(status=204)
            data=req.post_data_json;seen.append(data)
            assert UUID(data['idempotencyKey']).version==4
            assert (data['offering'],data['plan'],data['consent'],data['emailConsent'],data['calendarConsent'])==('brand-strategy','Focused',True,False,False)
            assert data['teamEmailConsent'] is True
            assert req.headers.get('x-assistant-csrf')
            body={'message':'Test transport unavailable'} if len(seen)==1 else dict(status='received',message='Recorded test response',reference='NT-00000000-0000-4000-8000-000000000001')
            route.fulfill(status=503 if len(seen)==1 else 201,json=body)
        ctx.route('**/*',guard);page=ctx.new_page();page.on('pageerror',lambda e:console.append(str(e)))
        page.goto(base+'/pricing/?category=branding-design#packages')
        page.locator('#pricing-service-brand-strategy').click();page.get_by_role('link',name='Choose focused').click()
        form=page.locator('#project-brief')
        expect(form.locator('.brief-package-selection')).to_contain_text('Focused / $499 USD')
        assert form.locator('[data-service="branding-design"]').is_checked()
        expect(form.get_by_role('checkbox',name='Email me a confirmation of my enquiry (optional).')).not_to_be_checked()
        assert not form.locator('[name="emailConsent"]').evaluate('(box) => box.required')
        submit=form.get_by_role('button',name='Send my enquiry');submit.click();assert not seen
        for key,val in dict(firstName='Local',lastName='Review',email='local@example.invalid',phone='+1 202 555 0100',message='Review the approved brand strategy package.').items():
            form.locator('[name="'+key+'"]').fill(val)
        submit.click();assert not seen and not form.locator('[name="consent"]').is_checked()
        form.locator('[name="consent"]').check();submit.click();expect(form.get_by_role('alert')).to_contain_text('Test transport unavailable')
        form.locator('[name="firstName"]').fill('Changed');submit.click();expect(form.get_by_role('alert')).to_contain_text('Retry the same details')
        assert len(seen)==1
        form.locator('[name="firstName"]').fill('Local');submit.click()
        expect(form.locator('.form-status')).to_contain_text('NT-00000000-0000-4000-8000-000000000001')
        expect(form.get_by_role('button',name='Enquiry received')).to_be_disabled()
        assert len(seen)==2 and seen[0]==seen[1] and not console
        assert options==['brand-strategy.json'],options
        browser.close()
    data=dict(package='Focused',offering='brand-strategy',priceUSD=499,requiredFields=True,consent=True,requestedCatalogFiles=options,
              transport='intercepted locally',databaseWrites=0,retryUsedSameIdempotencyKey=True,changedPayloadWasBlocked=True,receiptRendered=True,browserErrors=console)
    output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(data,indent=2)+'\n');print(json.dumps(data))
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--chrome');parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args();run(args.chrome,args.output)
