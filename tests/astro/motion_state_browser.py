"""Check the visitor's actual motion choice, not the initial SSR attribute or a library name.
Only local packaged static responses; no Worker requests, credentials or production traffic.
"""
import argparse, asyncio, hashlib, json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from review_browser_support import browser_lock, CHROME_ARGS

async def check(url, client, chrome=None):
    origin=urlsplit(url); assert origin.scheme=='http' and origin.hostname=='127.0.0.1' and not origin.username and not origin.query and origin.path in ('','/')
    path='/resources/sports-club-website-redesign/'
    expected=hashlib.sha256((client/path.strip('/')/'index.html').read_bytes()).hexdigest()
    rows=[]
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(headless=True,args=CHROME_ARGS,**({'executable_path':chrome} if chrome else {}))
        try:
            for os_pref,saved,want in [('no-preference',None,'on'),('reduce',None,'off'),('reduce','on','on'),('no-preference','off','off')]:
                ctx=await browser.new_context(reduced_motion=os_pref,service_workers='block',locale='en-US',viewport={'width':1024,'height':768})
                async def safe(route):
                    u=urlsplit(route.request.url)
                    if (u.scheme,u.netloc)!=(origin.scheme,origin.netloc) or u.path.startswith(('/api/','/cdn-cgi/')) or route.request.method not in ('GET','HEAD'): return await route.abort()
                    await route.continue_()
                await ctx.route('**/*',safe); await ctx.route_web_socket('**/*',lambda ws:ws.close());page=await ctx.new_page()
                if saved: await page.add_init_script(f'localStorage.setItem("nasyrtech-motion",{json.dumps(saved)});')
                try:
                    res=await page.goto(url.rstrip('/')+path,wait_until='domcontentloaded'); assert res and res.status==200
                    actual_digest=hashlib.sha256(await res.body()).hexdigest(); assert actual_digest==expected,'mounted original/preview differs from supplied client'
                    state=page.locator('#root [data-motion]').first
                    try: await page.wait_for_function('(val)=>document.querySelector("#root [data-motion]")?.dataset.motion===val',arg=want,timeout=3300)
                    except Exception: pass
                    actual=await state.get_attribute('data-motion');rows.append({'os':os_pref,'stored':saved,'expected':want,'actual':actual,'documentSHA256':actual_digest,'pass':actual==want})
                finally: await ctx.close()
        finally: await browser.close()
    return rows

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--url',required=True);ap.add_argument('--client',type=Path,required=True);ap.add_argument('--lock',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--chrome'); args=ap.parse_args()
    with browser_lock(args.lock): result=asyncio.run(check(args.url,args.client.resolve(),args.chrome))
    args.out.parent.mkdir(parents=True,exist_ok=True);args.out.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8');print(json.dumps(result)); raise SystemExit(not all(r['pass'] for r in result))
