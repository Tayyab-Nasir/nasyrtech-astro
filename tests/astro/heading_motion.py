"""Observe the services title's actual first-visit glyph animation in Chrome."""
import argparse
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from review_browser_support import CHROME_ARGS, ROOT

FRAMES = """(() => {
  window.headingFrames = [];
  function frame(now) {
    const glyph = document.querySelector('h1 .roll-glyph');
    if (glyph) {
      const style = getComputedStyle(glyph);
      const y = style.transform === 'none' ? 0 : new DOMMatrix(style.transform).m42;
      const h = glyph.getBoundingClientRect().height;
      if (h) window.headingFrames.push([Math.round(now), Math.round(-2*y/h*1000)/1000]);
    }
    const frames = window.headingFrames;
    if (!frames.length || now-frames[0][0] < 2400) requestAnimationFrame(frame);
    else window.headingSampleComplete = true;
  }
  requestAnimationFrame(frame);
})()"""


def main(chrome,output):
    results = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome,args=CHROME_ARGS)
        for width,height in ((390,844),(768,1024),(1440,900)):
            for role,port in [('original',int(os.environ.get('REFERENCE_PORT','4873'))),('astro',int(os.environ.get('ASTRO_PORT','4871')))]:
                ctx = browser.new_context(viewport={'width':width,'height':height},
                                          is_mobile=width<1000,has_touch=width<1000,reduced_motion='no-preference')
                ctx.add_init_script(FRAMES)
                page = ctx.new_page()
                page.goto(f'http://127.0.0.1:{port}/services/')
                page.wait_for_function('window.headingSampleComplete')
                frames = page.evaluate('window.headingFrames')
                glyph = page.locator('h1 .roll-glyph').first
                css = glyph.evaluate("""e => {
                    const s=getComputedStyle(e);
                    return {duration:s.transitionDuration,delay:s.transitionDelay,easing:s.transitionTimingFunction};
                }""")
                moving = {y for _,y in frames if .02<y<.98}
                scroll = page.locator('h1').evaluate('e=>Math.round(e.getBoundingClientRect().height)')
                assert len(moving)>=3 and frames[-1][1]>=.98, (role,width,frames)
                results.append({'role':role,'width':width,'geometry':scroll,'css':css,
                                'sampledIntermediatePositions':len(moving),'firstSettledMs':next(t for t,y in frames if y>=.98)})
                ctx.close()
            assert results[-2]['css']==results[-1]['css'] and results[-2]['geometry']==results[-1]['geometry']
        browser.close()
    output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(json.dumps(results,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(results))


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chrome')
    parser.add_argument('--output',type=Path,default=ROOT/'.astro-evidence/heading-motion.json')
    args=parser.parse_args()
    main(args.chrome,args.output)
