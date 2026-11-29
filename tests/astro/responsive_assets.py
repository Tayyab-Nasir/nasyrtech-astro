"""Compare the served specialty artwork and footer glyphs in two local Chrome sessions."""
import argparse
import io
import json
import math
import os
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

from review_browser_support import CHROME_ARGS

DRAW = """async () => {
  const samples = [...document.querySelectorAll('.handwritten')].map(el => ({
    text:el.textContent, font:[getComputedStyle(el).fontWeight,getComputedStyle(el).fontSize,getComputedStyle(el).fontFamily].join(' '), face:getComputedStyle(el).fontFamily
  }));
  samples.push({...samples[0], text:'Q'});
  const output = [];
  for (const {text,font,face} of samples) {
    const loaded=await document.fonts.load(font,text);
    if (!loaded.length) throw Error('Missing font for '+text);
    const canvas=document.createElement('canvas');
    canvas.width=1024; canvas.height=128;
    const ctx=canvas.getContext('2d');
    ctx.scale(2,2); ctx.font=font;
    if (!ctx.font.includes('Caveat')) throw Error('Canvas font unavailable');
    ctx.fillText(text,8,44);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',pixels));
    output.push({text,face,width:ctx.measureText(text).width,digest:Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')});
  }
  return output;
}"""


def capture(browser, port, width, scale):
    origin = f'http://127.0.0.1:{port}'
    context = browser.new_context(viewport={'width':width, 'height':900}, device_scale_factor=scale, reduced_motion='reduce')
    try:
        context.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin+'/') and route.request.method in ('GET','HEAD') else route.abort())
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(origin+'/services/workflow-automation/', wait_until='networkidle')
        page.evaluate('document.fonts.ready')
        picture = page.locator('.specialty-cover img')
        picture.evaluate('img=>img.decode()')
        urls = picture.evaluate('e=>({source:e.currentSrc, candidates:e.srcset.split(",").map(s=>new URL(s.trim().split(" ")[0],location.href).href)})')
        requests = page.evaluate("""() => performance.getEntriesByType('resource').map(r=>({url:r.name,body:r.encodedBodySize}))""")
        hero = [r for r in requests if r['url'] in urls['candidates']]
        assert len(hero) == 1 and hero[0]['url'] == urls['source'], hero
        font = [r for r in requests if '/caveat-' in r['url']]
        assert len(font) == 1 and font[0]['body'] > 0, font
        with urlopen(urls['source']) as source:
            encoded = source.read()
        pixels = Image.open(io.BytesIO(encoded)).size
        box = picture.bounding_box()
        assert pixels[0] >= math.floor(box['width']*scale) and pixels[1] >= math.floor(box['height']*scale)
        screenshot = Image.open(io.BytesIO(picture.screenshot(animations='disabled', scale='css'))).convert('RGB')
        glyphs = page.evaluate(DRAW)
        assert not errors, errors
        return dict(image=urlsplit(urls['source']).path, imageBytes=len(encoded), pixels=pixels, box=box,
                    font=urlsplit(font[0]['url']).path, fontBytes=font[0]['body'], glyphs=glyphs), screenshot
    finally:
        context.close()


def main(chrome, out):
    out.mkdir(parents=True, exist_ok=True)
    before, after = (int(os.environ[key]) for key in ('REFERENCE_PORT','ASTRO_PORT'))
    results = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=CHROME_ARGS)
        for width, scale in [(390,2),(412,1.75),(768,2),(1440,1)]:
            old, a = capture(browser, before, width, scale)
            new, b = capture(browser, after, width, scale)
            assert old['box'] == new['box'] and old['glyphs'] == new['glyphs']
            assert new['fontBytes'] < old['fontBytes'] and a.size == b.size
            if width in (390,412):
                assert new['pixels'][0] == 960 and new['imageBytes'] < old['imageBytes']
            delta = ImageChops.difference(a,b)
            row = dict(width=width, deviceScale=scale, before=old, after=new,
                       meanAbsoluteChannelDifference=sum(ImageStat.Stat(delta).mean)/3)
            if width == 412:
                side = Image.new('RGB',(a.width*2,a.height))
                side.paste(a); side.paste(b,(a.width,0))
                side.save(out/'workflow-cover.webp',lossless=True)
            results.append(row)
            print(width, old['imageBytes'], new['imageBytes'], 'glyphs and layout match', flush=True)
        browser.close()
    (out/'responsive-assets.json').write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chrome', required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    main(args.chrome,args.output)
