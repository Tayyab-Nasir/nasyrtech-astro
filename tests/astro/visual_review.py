"""Responsive screen pairs from both real Workers with normal and reduced motion."""
import argparse
import html
import io
import json
import os
import sys
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

from review_browser_support import ROOT, CHROME_ARGS
sys.path.insert(0, str(ROOT/'handoff/evidence/motion-release/side-by-side'))
from visual_pair import pixels

PAGES = {
    'home':'/', 'about':'/about/', 'services':'/services/', 'service':'/services/branding-design/',
    'offering':'/services/brand-strategy/', 'workflow':'/services/workflow-automation/',
    'pricing':'/pricing/', 'contact':'/contact/', 'portfolio':'/portfolio/', 'cases':'/case-studies/',
    'case':'/case-studies/cdrc/', 'film':'/case-studies/animation-philips/', 'locations':'/locations/',
    'regions':'/service-areas/', 'regional':'/service-areas/toronto/', 'resources':'/resources/',
    'article':'/resources/sports-club-website-redesign/', 'privacy':'/privacy-policy/',
    'terms':'/terms-and-conditions/', '404':'/__astro-build-probe-not-found__/',
}
DETAILS = {'workflow':('.use-case-stage','orbit'), 'pricing':('#packages','packages'),
           'contact':('#project-brief','enquiry'), 'home':('.service-scroll-sequence','panels')}
STILL = {'home','workflow','pricing','contact','case','regional'}
SIZES = {390:844,768:1024,1440:900}
ENGINES = {'original':int(os.environ.get('REFERENCE_PORT','4873')),'astro':int(os.environ.get('ASTRO_PORT','4871'))}
assert all(1024 < port < 65536 for port in ENGINES.values())


def capture(page, prefix, state, rows):
    image = Image.open(io.BytesIO(page.screenshot(timeout=15000))).convert('RGB')
    geometry = page.evaluate("""() => {
      const h = document.querySelector('h1').getBoundingClientRect();
      return {title:document.title, h1:[h.x,h.width,h.height].map(Math.round),
        width:document.documentElement.scrollWidth, height:document.documentElement.scrollHeight,
        motion:document.querySelector('[data-motion]')?.dataset.motion};
    }""")
    rows[state] = (image, geometry)


def gallery(out, rows):
    cards = []
    for row in rows:
        label = html.escape(f"{row['width']} px · {row['page']} · {row['state']} · {row['motion']}")
        stats = f"{row['fractionOver16']:.2%} of pixels differ by more than 16/255 in any RGB channel."
        cards.append(f'<figure><figcaption>{label}</figcaption><a href="{row["image"]}"><img loading="lazy" src="{row["image"]}" alt="Original and Astro {label}"></a><small>{stats}</small></figure>')
    (out/'index.html').write_text('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NasyrTech migration comparisons</title><style>body{font:16px system-ui;background:#fafafa;color:#171717;max-width:1320px;margin:auto;padding:1.5rem}figure{margin:1.5rem 0}figcaption{font-weight:650}img{display:block;width:100%;height:auto;border:1px solid #ddd;margin:.5rem 0}small{color:#444}</style><main><h1>Original and Astro</h1><p>Left shows Sites v94. Right shows the Astro build. Open a pair for the original resolution. Normal-motion frames are sampled from independent visits. Reduced-motion pairs capture the supported still layout.</p>'+''.join(cards)+'</main></html>',encoding='utf-8')


def main(chrome, out):
    out.mkdir(parents=True, exist_ok=True)
    summary, errors = [], []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=CHROME_ARGS+['--enable-unsafe-swiftshader'])
        for width,height in SIZES.items():
            for motion in ('no-preference','reduce'):
                contexts = {name:browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,
                                 is_mobile=width<769, has_touch=width<769, reduced_motion=motion,
                                 service_workers='block') for name in ENGINES}
                for slug,path in PAGES.items():
                    if motion=='reduce' and slug not in STILL: continue
                    pairs = {}
                    for role,port in ENGINES.items():
                        page = contexts[role].new_page()
                        page.on('pageerror',lambda e:errors.append([role,path,str(e)]))
                        page.on('console',lambda message:errors.append([role,path,message.text[:220]])
                                if message.type=='error' and not (slug=='404' and '404' in message.text) else None)
                        response = page.goto(f'http://127.0.0.1:{port}{path}',wait_until='load',timeout=25000)
                        assert response.status == (404 if slug=='404' else 200)
                        page.evaluate('document.fonts.ready')
                        rows = {}
                        if slug=='home' and motion=='no-preference':
                            intro = page.get_by_role('dialog',name='Welcome to NasyrTech')
                            intro.wait_for(timeout=8500)
                            page.wait_for_timeout(200)
                            capture(page,out,'intro',rows)
                            page.keyboard.press('Escape')
                            intro.wait_for(state='detached')
                        page.wait_for_timeout(800 if slug=='home' else 420)
                        capture(page,out,'top',rows)
                        if slug in DETAILS:
                            selector,state=DETAILS[slug]
                            page.locator(selector).first.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
                            page.wait_for_timeout(850)
                            capture(page,out,state,rows)
                        pairs[role]=rows
                        page.close()
                    for state in pairs['original']:
                        a, ag = pairs['original'][state]
                        b, bg = pairs['astro'][state]
                        delta = pixels(a,b)
                        sheet=Image.new('RGB',(2*width+2,height),'#555')
                        sheet.paste(a,(0,0));sheet.paste(b,(width+2,0))
                        name=f'{width}-{motion}-{slug}-{state}.webp'
                        sheet.save(out/name,quality=88,method=3)
                        summary.append(dict(width=width,page=slug,path=path,state=state,motion=motion,image=name,
                                            original=ag,astro=bg,**delta))
                    print(width,motion,slug,round(100*summary[-1]['fractionOver16'],2),flush=True)
                for context in contexts.values(): context.close()
                (out/'comparisons.json').write_text(json.dumps({'ports':ENGINES,'pairs':summary,'console':errors},indent=2)+'\n')
                gallery(out,summary)
        browser.close()
    print(len(summary),'pairs;',len(errors),'browser diagnostics',flush=True)
    assert not errors, errors[:4]


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--chrome')
    p.add_argument('--output',type=Path,default=ROOT/'.astro-evidence/visuals')
    args=p.parse_args()
    main(args.chrome,args.output)
