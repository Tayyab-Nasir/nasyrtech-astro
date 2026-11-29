"""Skip the actual opening during a pending GPU compile, release it, then replay the logo."""
import argparse,json,os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from review_browser_support import CHROME_ARGS

HOLD="""(() => {
  const read=WebGL2RenderingContext.prototype.getProgramParameter;
  const pending=new WeakSet();
  window.studioCompile={polls:0,released:false,lost:false};
  WebGL2RenderingContext.prototype.getProgramParameter=function(program,parameter) {
    const state=window.studioCompile;
    if (parameter===0x91B1 && !state.released && (pending.has(this)||this.canvas.closest('.brand-intro'))) {
      if(!pending.has(this)) {
        pending.add(this);
        this.canvas.addEventListener('webglcontextlost',()=>{state.lost=true;},{once:true});
      }
      state.polls++; return false;
    }
    return read.apply(this,arguments);
  };
})()"""

def check(chrome,output):
    origin='http://127.0.0.1:'+os.environ.get('ASTRO_PORT','4871')
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=CHROME_ARGS+['--enable-unsafe-swiftshader'])
        ctx=browser.new_context(service_workers='block',reduced_motion='no-preference')
        ctx.add_init_script(HOLD)
        page=ctx.new_page();page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.goto(origin,wait_until='domcontentloaded')
        page.wait_for_function('window.studioCompile.polls>0',timeout=15000)
        page.keyboard.press('Escape')
        page.locator('.brand-intro').wait_for(state='detached',timeout=4000)
        expect(page.locator('.site-header .wordmark').first).to_be_focused()
        held=page.evaluate('window.studioCompile');assert not held['lost']
        page.evaluate('window.studioCompile.released=true')
        page.wait_for_function('window.studioCompile.lost',timeout=5000)
        page.get_by_role('button',name='Replay intro').click()
        expect(page.locator('.brand-intro .brand-object-control')).to_have_attribute('data-ready','true',timeout=15000)
        page.keyboard.press('Escape')
        page.locator('.brand-intro').wait_for(state='detached')
        assert not errors,errors
        browser.close()
    result=dict(pendingShaderPolls=held['polls'],skippedBeforeReady=True,focusRestored=True,detachedContextReleased=True,replayPainted=True,browserErrors=errors)
    output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(result,indent=2)+'\n',encoding='utf8')
    print(json.dumps(result))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--chrome');p.add_argument('--output',type=Path,required=True)
    args=p.parse_args();check(args.chrome,args.output)
