"""Compare axe WCAG findings on the two locally rendered builds."""
import argparse
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from review_browser_support import ROOT, CHROME_ARGS

ROUTES=['/','/services/workflow-automation/','/pricing/','/contact/','/portfolio/',
        '/case-studies/cdrc/','/locations/','/service-areas/toronto/','/privacy-policy/']


def review(chrome, axe, output):
    rows=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=CHROME_ARGS)
        for width,paths in [(390,ROUTES),(1440,ROUTES[:4])]:
            for path in paths:
                results={}
                for role,port in [('original',int(os.environ.get('REFERENCE_PORT','4873'))),
                                  ('astro',int(os.environ.get('ASTRO_PORT','4871')))]:
                    assert 1024 < port < 65536
                    ctx=browser.new_context(viewport={'width':width,'height':844 if width==390 else 900},
                                            reduced_motion='reduce',service_workers='block')
                    page=ctx.new_page()
                    page.goto(f'http://127.0.0.1:{port}'+path,wait_until='load')
                    page.locator('.nt-launcher').wait_for()
                    page.evaluate('document.fonts.ready')
                    page.add_script_tag(path=str(axe))
                    results[role]=page.evaluate("""async () => {
                      const {violations,passes,testEngine} = await axe.run(document, {
                        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
                      });
                      return {version:testEngine.version,passed:passes.length,violations:violations.map(v=>({
                        rule:v.id,impact:v.impact,help:v.help,url:v.helpUrl,
                        targets:v.nodes.map(n=>({selector:n.target,html:n.html.slice(0,260)}))
                      }))};
                    }""")
                    ctx.close()
                counts=lambda side:{v['rule']:len(v['targets']) for v in results[side]['violations']}
                a,b=counts('original'),counts('astro')
                regressions={k:n-a.get(k,0) for k,n in b.items() if n>a.get(k,0)}
                rows.append(dict(path=path,width=width,results=results,increased=regressions))
                print(width,path,a,b,flush=True)
                output.parent.mkdir(parents=True,exist_ok=True)
                output.write_text(json.dumps(rows,indent=2)+'\n',encoding='utf-8')
        browser.close()
    assert all(not row['increased'] for row in rows), 'Additional axe findings in the migration'


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--chrome')
    p.add_argument('--axe',type=Path,required=True)
    p.add_argument('--output',type=Path,default=ROOT/'.astro-evidence/accessibility.json')
    args=p.parse_args()
    review(args.chrome,args.axe,args.output)
