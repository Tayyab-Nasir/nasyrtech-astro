"""Verify the delivered worksheet with its real native inputs and intercepted measurement transport."""
import argparse, json, os, re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from review_browser_support import CHROME_ARGS

def check(chrome, output):
    origin='http://127.0.0.1:'+os.environ.get('ASTRO_PORT','4871')
    rows=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=CHROME_ARGS)
        for choice in ('on','off'):
            ctx=browser.new_context(service_workers='block',reduced_motion='reduce',accept_downloads=True)
            events=[]; errors=[]
            ctx.add_init_script("localStorage.setItem('nasyrtech-optional-counts',"+json.dumps(choice)+")")
            def route(request):
                req=request.request
                if req.url==origin+'/api/site-count':
                    events.append(req.post_data_json['event'])
                    return request.fulfill(status=204,body='')
                if req.url.startswith(origin+'/') and req.method in ('GET','HEAD'):
                    return request.continue_()
                return request.abort()
            ctx.route('**/*',route)
            page=ctx.new_page();page.on('pageerror',lambda exc:errors.append(str(exc)))
            page.goto(origin+'/services/workflow-automation/#time-savings')
            worksheet=page.locator('[data-worksheet-native]')
            expect(worksheet).to_be_visible()
            assert worksheet.locator('xpath=ancestor::astro-island').count()==0
            worksheet.locator('.worksheet-fields input').nth(0).fill('50')
            expect(worksheet.locator('.worksheet-figure').first).to_contain_text('3 h 30 min')
            worksheet.get_by_role('button',name='Add a workflow').click()
            worksheet.locator('.worksheet-name input').fill('Regional enquiry routing')
            expect(worksheet.locator('.worksheet-result-name').last).to_contain_text('Regional enquiry routing')
            with page.expect_download() as downloaded:
                worksheet.locator('.worksheet-actions button').click()
            download=downloaded.value
            assert download.suggested_filename=='nasyrtech-workflow-worksheet.txt'
            assert 'Regional enquiry routing' in Path(download.path()).read_text(encoding='utf8')
            worksheet.locator('.worksheet-remove').click()
            assert worksheet.locator('.worksheet-result').count()==2
            worksheet.locator('.worksheet-actions a').click()
            expect(page.locator('#project-brief textarea[name=message]')).to_have_value(re.compile('3 h 30 min'))
            # Navigation may also start the contact page's independently permitted page_open.
            counts={k:events.count(k) for k in ('worksheet_open','worksheet_download','worksheet_brief_start')}
            assert all(n==(1 if choice=='on' else 0) for n in counts.values()),(choice,counts,events)
            assert not errors,errors
            rows.append(dict(choice=choice,worksheetEvents=counts,editedCalculation=True,downloadVerified=True,contactDraft=True))
            ctx.close()
        browser.close()
    output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(rows,indent=2)+'\n',encoding='utf8')
    print(json.dumps(rows))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--chrome');p.add_argument('--output',type=Path,required=True)
    args=p.parse_args();check(args.chrome,args.output)
