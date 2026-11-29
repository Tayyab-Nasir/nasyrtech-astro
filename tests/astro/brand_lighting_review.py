"""Compare the settled, interactive brand scene and decode the delivered light map in Chrome."""
import argparse, io, json, os, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright, expect
from review_browser_support import CHROME_ARGS, ROOT
sys.path.insert(0,str(ROOT/'handoff/evidence/motion-release/side-by-side'))
from visual_pair import pixels

def review(chrome,output):
    ports={'original':os.environ.get('REFERENCE_PORT','4873'),'astro':os.environ.get('ASTRO_PORT','4871')}
    shots={}; info={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=CHROME_ARGS+['--enable-unsafe-swiftshader'])
        for role,port in ports.items():
            ctx=browser.new_context(viewport={'width':1040,'height':880},device_scale_factor=1,reduced_motion='no-preference')
            page=ctx.new_page();page.goto('http://127.0.0.1:'+port+'/about/',wait_until='load')
            root=page.locator('.brand-signature .brand-object').first
            root.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
            btn=root.locator('button.brand-object-control')
            expect(btn).to_have_attribute('data-ready','true',timeout=20000)
            page.wait_for_timeout(2400)
            canvas=root.locator('canvas')
            assert canvas.is_visible()
            shots[role]=Image.open(io.BytesIO(canvas.screenshot())).convert('RGB')
            btn.focus();btn.press('ArrowRight');page.wait_for_timeout(900)
            turned=Image.open(io.BytesIO(canvas.screenshot())).convert('RGB')
            diff=pixels(shots[role],turned)
            assert diff['fractionOver16']>.001,(role,diff)
            info[role]={'canvasSize':shots[role].size,'keyboardTurnFractionOver16':diff['fractionOver16']}
            if role=='astro':
                module,=(ROOT/'dist/client/assets').glob('brand-light-map.*.js')
                actual=page.evaluate("""async path=>{
                  const mod=await import(path),load=Object.values(mod).find(x=>typeof x==='function');
                  const data=await load(),gray=new Uint16Array(data.length/4);
                  for(let i=0;i<gray.length;i++) {
                    const r=data[i*4];
                    if(r!==data[i*4+1]||r!==data[i*4+2]||data[i*4+3]!==0x3c00)throw Error('Non-neutral texel');
                    gray[i]=r;
                  }
                  const sha=await crypto.subtle.digest('SHA-256',gray.buffer);
                  return {texels:gray.length,sha256:Array.from(new Uint8Array(sha),v=>v.toString(16).padStart(2,'0')).join('')};
                }""",'/assets/'+module.name)
                expected=json.loads((ROOT/'qa/astro-site/brand-lighting.json').read_bytes())
                assert actual['sha256']==expected['linearChannelSHA256'] and actual['texels']==expected['neutralTexels']
                info['decodedInBrowser']=actual
            ctx.close()
        browser.close()
    a,b=shots['original'],shots['astro'];assert a.size==b.size
    info['settledPixels']=pixels(a,b)
    combined=Image.new('RGB',(2*a.width+2,a.height),'#555');combined.paste(a);combined.paste(b,(a.width+2,0))
    output.parent.mkdir(parents=True,exist_ok=True);combined.save(output.with_suffix('.webp'),lossless=True)
    output.write_text(json.dumps(info,indent=2)+'\n',encoding='utf8');print(json.dumps(info))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--chrome');p.add_argument('--output',type=Path,required=True)
    args=p.parse_args();review(args.chrome,args.output)
