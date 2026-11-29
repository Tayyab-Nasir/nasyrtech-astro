"""Read every published page with JavaScript disabled and evaluate the shipped robots policy."""
import argparse,json,os,subprocess
from pathlib import Path
from urllib.request import urlopen
from playwright.sync_api import sync_playwright
from review_browser_support import CHROME_ARGS, ROOT

def check(chrome,output):
    local='http://127.0.0.1:'+os.environ.get('ASTRO_PORT','4871')
    public='https://www.nasyrtech.com'
    paths=(ROOT/'tests/astro/publication-2026-11-28.txt').read_text().splitlines()
    agents=['Googlebot','bingbot','OAI-SearchBot','GPTBot','PerplexityBot']
    rules=json.loads(subprocess.check_output(['node',str(ROOT/'tests/astro/robots_review.mjs')],
        input=json.dumps(dict(origin=public,text=urlopen(local+'/robots.txt').read().decode(),agents=agents,paths=paths)).encode()))
    for name,policy in rules['agents'].items():
        assert policy['allowed']==paths and policy['inboxExcluded'] and policy['apiExcluded'],name
    results=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=CHROME_ARGS)
        ctx=browser.new_context(java_script_enabled=False,service_workers='block')
        ctx.route('**/*',lambda route: route.continue_() if route.request.url.startswith(local+'/') and route.request.resource_type in ['document','stylesheet','font'] else route.abort())
        page=ctx.new_page()
        for path in paths:
            response=page.goto(local+path,wait_until='domcontentloaded')
            assert response.status==200,path
            heading=page.locator('main h1');assert heading.count()==1 and heading.is_visible(),path
            assert page.title().strip() and page.locator('meta[name=description]').get_attribute('content').strip(),path
            assert page.locator('link[rel=canonical]').get_attribute('href')==public+path,path
            assert all('noindex' not in t.lower() for t in page.locator('meta[name=robots]').evaluate_all('(es)=>es.map(e=>e.content)')),path
            results.append({'path':path,'status':response.status,'title':page.title(),'mainLinks':page.locator('main a[href]').count()})
        browser.close()
    data=dict(javascript=False,canonicalPages=len(results),agentsAllowedByPublishedRobots=agents,privateRoutesExcluded=True,threeSitemaps=rules['sitemaps'],pages=results)
    output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print(len(results),'public pages rendered with disabled JavaScript')
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--chrome');parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args();check(args.chrome,args.output)
