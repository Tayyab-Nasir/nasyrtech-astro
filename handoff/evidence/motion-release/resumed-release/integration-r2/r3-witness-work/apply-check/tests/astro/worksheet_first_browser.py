"""Run against the parent's immutable loopback mount. No server, submissions, or remote requests."""
import argparse, asyncio, hashlib, json, re, base64
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qsl, urldefrag, urlsplit
from uuid import UUID
from playwright.async_api import async_playwright, expect
from native_popup_channel import NativeBodyChannel
from review_browser_support import browser_lock, CHROME_ARGS, origin

if not __debug__: raise RuntimeError('Run without -O: navigation and package assertions must be enabled')

PATH = '/services/workflow-automation/'
Q = '?utm_source=linkedin&utm_medium=organic_social&utm_campaign=first-workflow&market=toronto#time-savings'
KEY = 'nasyrtech-workflow-worksheet'
CASES = ('add','remove','download','cold','warm','new-tab','middle','video')
# Actual immutable original download after typing 50 cases, second row untouched.
ORIGINAL_FILE = (993, 'c48dd8117e8688cd1e9690bec724f4968c90ec4ad5078f874b575cdd92540ed3')
class Islands(HTMLParser):
    def __init__(self): super().__init__(); self.modules=[]
    def handle_starttag(self,tag,attrs):
        if tag=='astro-island': self.modules.append(dict(attrs).get('component-url',''))

def asset(client,path,name):
    data=(client/path.strip('/')/'index.html').read_bytes(); parser=Islands(); parser.feed(data.decode()); found=[u for u in parser.modules if name in u]; assert len(found)==1,(name,parser.modules); return data,urlsplit(found[0]).path

class PopupTrace:
    """Browser-wide recording starts before the native gesture, not on popup attachment."""
    NAMES = {'navigationStart', 'CommitLoad', 'ResourceSendRequest', 'ResourceReceiveResponse', 'ResourceFinish'}

    def __init__(self, cd):
        self.cd, self.events = cd, []
        self.complete = asyncio.get_running_loop().create_future()
        cd.on('Tracing.dataCollected', self._collect)
        cd.on('Tracing.tracingComplete', lambda e: self.complete.done() or self.complete.set_result(e))

    def _collect(self, batch):
        self.events.extend(e for e in batch['value'] if e.get('name') in self.NAMES)

    async def finish(self):
        cd, self.cd = self.cd, None
        if cd is None: return
        try:
            await cd.send('Tracing.end')
            result = await asyncio.wait_for(self.complete, 10)
            assert result.get('dataLossOccurred') is False, 'UNVERIFIED: incomplete browser trace'
        except Exception as ex:
            raise AssertionError('UNVERIFIED: incomplete browser trace: '+str(ex)) from ex
        finally: await cd.detach()

    def first_document(self, identity, target, size):
        frame, loader = identity
        def rows(name):
            category, phase = ('blink.user_timing','R') if name=='navigationStart' else ('devtools.timeline','X' if name=='CommitLoad' else 'I')
            for e in self.events:
                if e.get('name')!=name or category not in e.get('cat','').split(',') or e.get('ph')!=phase: continue
                args = e.get('args', {}); data = args.get('data', {})
                if name=='ResourceFinish':
                    if data.get('requestId')!=loader: continue
                elif (args if name=='navigationStart' else data).get('frame')!=frame: continue
                yield e, data
        def only(items, label):
            found = list(items)
            assert len(found)==1, f'UNVERIFIED: expected one {label} for the popup, saw {len(found)}'
            return found[0]
        # A new renderer may report an empty bootstrap navigation. Do not discard
        # a different HTTP URL, another same-URL commit, or a second document GET.
        start, nav = only(((e,d) for e,d in rows('navigationStart') if d.get('documentLoaderURL') not in ('','about:blank')), 'navigation start')
        commit, doc = only(((e,d) for e,d in rows('CommitLoad') if d.get('url')!='about:blank'), 'root commit')
        assert all(e['ts'] < commit['ts'] for e,d in rows('CommitLoad') if d.get('url')=='about:blank'), 'UNVERIFIED: later blank root commit'
        request, req = only(((e,d) for e,d in rows('ResourceSendRequest') if d.get('resourceType')=='Document'), 'document request')
        reply, res = only(((e,d) for e,d in rows('ResourceReceiveResponse') if d.get('requestId')==loader), 'document response')
        _, end = only(rows('ResourceFinish'), 'completed document body')
        assert nav.get('isOutermostMainFrame') is True and doc.get('isOutermostMainFrame') is True, 'UNVERIFIED: not a root document'
        assert nav.get('navigationId')==req.get('requestId')==loader and req.get('requestMethod')=='GET', 'UNVERIFIED: no matching first navigation loader/request'
        assert all(urldefrag(u).url==target for u in (nav.get('documentLoaderURL'),doc.get('url'),req.get('url'))), 'UNVERIFIED: wrong first trace destination'
        assert start['ts']<=commit['ts'] and request['ts']<=reply['ts'], 'UNVERIFIED: inconsistent browser chronology'
        assert res.get('statusCode')==200 and res.get('mimeType')=='text/html' and res.get('fromServiceWorker') is False and res.get('fromCache') is False, 'UNVERIFIED: not a direct HTTP 200 HTML response'
        assert end.get('didFail') is False and end.get('decodedBodyLength')==size, 'UNVERIFIED: missing complete first response'
        return {'frameId':frame,'loaderId':loader,'requestId':req['requestId'],'anchor':'pre-gesture Chrome navigationStart + CommitLoad'}

class NavigationBodies:
    """Record browser responses before the gesture; never fetch a missing body."""
    def __init__(self, ctx, base):
        self.base, self.requests, self.responses = base, [], []
        ctx.on('request', self._request)
        ctx.on('response', self._response)

    async def popup_mark(self, browser):
        cd = await browser.new_browser_cdp_session()
        self.trace = PopupTrace(cd)
        try:
            targets = (await cd.send('Target.getTargets'))['targetInfos']
            self.trace.existing = {t['targetId'] for t in targets}
            sources = [t for t in targets if t.get('type')=='page' and urldefrag(t.get('url','')).url==urldefrag(self.base+PATH+Q).url]
            assert len(sources)==1 and sources[0].get('browserContextId'), 'cannot identify isolated source context'
            network = await browser.new_browser_cdp_session()
            self.channel = NativeBodyChannel(network, self.trace.existing, sources[0]['browserContextId'])
            await network.send('Target.setDiscoverTargets', {'discover':True,'filter':[{'type':'page'},{'exclude':True}]})
            await cd.send('Tracing.start', {'categories':'-*,blink.user_timing,devtools.timeline', 'options':'record-until-full', 'transferMode':'ReportEvents'})
        except Exception as ex:
            self.trace = None
            await cd.detach()
            raise AssertionError('UNVERIFIED: cannot arm popup chronology') from ex

        return (len(self.requests), len(self.responses), self.trace)

    def mark(self): return len(self.requests), len(self.responses), None

    def _request(self, req):
        if req.is_navigation_request() and req.resource_type == 'document': self.requests.append(req)

    def _response(self, response):
        req = response.request
        if not req.is_navigation_request() or req.resource_type != 'document': return
        self.responses.append(response)

    async def _ordinary_body(self, response):
        url = urlsplit(response.url)
        req = response.request
        async def capture():
            try: return await asyncio.wait_for(response.body(), 10), None
            except Exception as ex: return None, str(ex)
        # Only collect bodies of the two authorized same-origin documents.
        allowed = url.scheme+'://'+url.netloc == self.base and url.path in (PATH, '/contact/') and req.method == 'GET'
        assert allowed, 'UNVERIFIED: no authorized first response body'
        return await capture()

    async def require(self, page, url, expected, mark, *, native_popup=False):
        target = urldefrag(url).url
        main_frame = page.main_frame
        def belongs(obj):
            try: return obj.frame is main_frame
            except Exception as ex: raise AssertionError('UNVERIFIED: navigation frame unavailable') from ex
        def observations():
            # Read from the gesture mark, never from a counter taken after an await.
            assert page.main_frame is main_frame, 'native main frame changed'
            reqs = [r for r in self.requests[mark[0]:] if belongs(r)]
            matches = [r for r in self.responses[mark[1]:] if belongs(r)]
            assert len(matches) <= 1, 'multiple main-document responses; cannot substitute a later navigation'
            assert len(reqs) <= 1, 'ambiguous or repeated native document navigation'
            if reqs and matches:
                assert reqs[0] is matches[0].request, 'response is not the observed main-document request'
            req = matches[0].request if matches else (reqs[0] if reqs else None)
            if req is not None:
                assert req.url == target and req.method == 'GET', 'wrong native document destination/method'
                assert req.redirected_from is None and req.redirected_to is None, 'redirected native document'
            return reqs, matches

        def receipt(body, witness):
            return {'verified':True,'witness':witness,'url':target,'status':200,'bytes':len(body),'sha256':hashlib.sha256(body).hexdigest()}

        def check_response(response):
            assert response.url==target, 'wrong native document destination'
            assert response.status==200 and not response.from_service_worker and response.headers.get('content-type','').split(';')[0].lower()=='text/html', 'not an unmodified HTTP 200 HTML document'

        async def actual(matches):
            response = matches[0]; check_response(response)
            body, error = await self._ordinary_body(response)
            observations()
            if body is None: raise AssertionError('UNVERIFIED: first native response body unavailable: '+str(error))
            assert body==expected, 'first native document bytes differ from the named package'
            return receipt(body, 'browser-context response.body')

        initial, matches = observations()
        if not native_popup:
            if not matches: raise AssertionError('UNVERIFIED: no first main-document browser response for this native tab')
            return await actual(matches)
        assert urlsplit(target).path == '/contact/' and self.base == urlsplit(target).scheme+'://'+urlsplit(target).netloc
        assert (await page.evaluate('window.opener === null')) and page.url == url
        nav = await page.evaluate("performance.getEntriesByType('navigation').map(n=>[n.name,n.type,n.redirectCount,n.responseStatus,n.workerStart,n.decodedBodySize])")
        assert len(nav)==1 and urldefrag(nav[0][0]).url==target and nav[0][1:5]==['navigate',0,200,0] and nav[0][5]==len(expected), nav
        cd = await page.context.new_cdp_session(page)

        # CDP can see a *new* navigation even when Playwright missed the first
        # request. Never mistake that later pair for delayed delivery of the first.
        commits, document_requests = [], []
        def committed(event):
            f = event['frame']
            if 'parentId' not in f: commits.append((f.get('id'), f.get('loaderId')))
        def requested(event):
            if event.get('type') == 'Document': document_requests.append(event.get('frameId'))
        cd.on('Page.frameNavigated', committed)
        cd.on('Network.requestWillBeSent', requested)

        async def document_identity():
            frame = (await cd.send('Page.getFrameTree'))['frameTree']['frame']
            assert not frame.get('unreachableUrl') and urldefrag(frame['url']).url==target and frame['mimeType']=='text/html' and 'parentId' not in frame
            assert frame.get('id') and frame.get('loaderId'), 'UNVERIFIED: missing main frame or document loader identity'
            return frame['id'], frame['loaderId']

        async def entry_id():
            history = await cd.send('Page.getNavigationHistory')
            actual = [x for x in history['entries'] if x['url'] != 'about:blank']
            assert len(actual)==1 and actual[0]['url']==url and actual[0]['transitionType']=='link' and history['entries'][history['currentIndex']]['id']==actual[0]['id'], history
            return actual[0]['id']

        try:
            await cd.send('Page.enable')
            await cd.send('Network.enable')
            identity = await document_identity()
            target_info = (await cd.send('Target.getTargetInfo'))['targetInfo']
            assert target_info.get('type')=='page' and target_info.get('targetId')==identity[0], 'UNVERIFIED: root frame is not the popup target'
            first_entry = await entry_id()
            def stable():
                reqs, pairs = observations()
                assert not reqs or pairs, 'UNVERIFIED: unpaired main-document request'
                if pairs: check_response(pairs[0])  # negative metadata only; never read its body
                assert all(c==identity for c in commits) and identity[0] not in document_requests and None not in document_requests, 'UNVERIFIED: ambiguous main-document navigation during observation'
                return reqs, pairs
            trace = mark[2]
            assert trace is not None and identity[0] not in trace.existing, 'UNVERIFIED: no pre-gesture chronology for a new page target'
            before = stable()
            await trace.finish()
            assert stable()==before, 'UNVERIFIED: new main-document evidence while closing trace'
            proof = trace.first_document(identity, target, len(expected))
            body = await self.channel.read(proof, target)
            assert await page.evaluate("performance.getEntriesByType('navigation').length") == 1
            assert await entry_id() == first_entry, 'first native history entry changed'
            assert await document_identity() == identity, 'UNVERIFIED: first native frame/loader changed'
        finally:
            await cd.detach()
        assert stable()==before and page.url==url, 'UNVERIFIED: main-document evidence changed during request-ID read'
        self.channel.check(proof, target)
        assert body == expected, 'first native document bytes differ from the named package'
        answer = receipt(body, 'Chrome Network.getResponseBody(requestId)')
        answer['firstDocument'] = {**proof,'targetId':target_info['targetId'],'bodyRequestId':proof['requestId'],'bodySessionId':self.channel.session,'wireStatus':200}
        return answer

async def cold_control(page, section, mode, gate, row):
    runs=section.get_by_role('spinbutton',name='Cases per week')
    await runs.focus();await runs.press('Control+a');await runs.press('5');await runs.press('0');await expect(runs).to_have_value('50')
    name={'add':'Add a workflow','remove':'Remove this workflow','download':'Download worksheet'}[mode]
    button=section.get_by_role('button',name=name,exact=True);await button.focus()
    await button.evaluate('''b=>{const s=b.closest('section');window.__sheetProof={events:[],input:s.querySelector('.worksheet-fields input'),video:s.querySelector('video'),track:s.querySelector('track')};document.addEventListener('click',e=>{if(e.target.closest('button')===b)__sheetProof.events.push(e.isTrusted)},true)}''')
    downloads=[];page.on('download', lambda item: downloads.append(item))
    if mode=='download':
        async with page.expect_download() as downloaded:await button.press('Enter')
        file=await downloaded.value;assert file.page is page and file.suggested_filename=='nasyrtech-workflow-worksheet.txt'
        path=await file.path();assert path is not None
        data=path.read_bytes();digest=hashlib.sha256(data).hexdigest();assert (len(data),digest)==ORIGINAL_FILE,'native download differs from immutable original'
        row['download']={'filename':file.suggested_filename,'bytes':len(data),'sha256':digest}
    else:await button.click()
    count,selected,value={'add':(3,'Workflow 3',''),'remove':(1,'Workflow 1','1'),'download':(2,'Workflow 1','50')}[mode]
    picker=section.locator('.worksheet-picker button[aria-pressed]')
    await expect(picker).to_have_count(count);await expect(section.get_by_role('button',name=selected,exact=True)).to_have_attribute('aria-pressed','true');await expect(runs).to_have_value(value)
    gate.set();await page.wait_for_function("document.querySelector('#time-savings').__ntWorksheet?.live===true")
    await expect(picker).to_have_count(count);await expect(section.locator('.worksheet-result')).to_have_count(count);await expect(runs).to_have_value(value)
    assert await section.evaluate("s=>__sheetProof.input===s.querySelector('.worksheet-fields input') && __sheetProof.video===s.querySelector('video') && __sheetProof.track===s.querySelector('track')")
    await section.locator('.worksheet-name input').fill('Post-release edit')
    await expect(section.locator('.worksheet-result-name strong').filter(has_text=re.compile('^Post-release edit$'))).to_have_count(1)
    assert await page.evaluate('__sheetProof.events')==[True] and len(downloads)==int(mode=='download'),'not exactly one trusted activation and its expected download count'
    row.update(trustedButtonClicks=1,rowsAfterRelease=count,selected=selected)

async def run(browser,base,client,mode):
    source,src=asset(client,PATH,'WorksheetIsland'); dest,dst=asset(client,'/contact/','ContactIsland'); source_gate=asyncio.Event(); contact_gate=asyncio.Event(); seen=set(); held=[]; errors=[]; blocked=[]
    if mode=='warm':source_gate.set();contact_gate.set()
    ctx=await browser.new_context(service_workers='block',reduced_motion='reduce');ctx.set_default_timeout(7500)
    native_document = None
    async def guard(r):
        u=urlsplit(r.request.url)
        if u.scheme+'://'+u.netloc!=base or r.request.method!='GET' or u.path.startswith(('/api/','/cdn-cgi/')):
            blocked.append([r.request.method,u.path]);return await r.abort()
        if native_document is not None and r.request.is_navigation_request() and r.request.resource_type=='document':
            # Already paused by the existing safety route: neither replace the GET
            # nor continue a potential redirect past admission. This is not a native sample.
            errors.append('UNVERIFIED: safety route intercepted the native document')
            return await r.abort()
        if u.path in (src,dst):
            gate=source_gate if u.path==src else contact_gate
            if not gate.is_set():held.append(u.path);await gate.wait()
        try:
            # Never forward redirects uninspected. Only exact-origin GET goes to the listener.
            resp=await r.fetch(max_redirects=0,timeout=10000)
            if 300<=resp.status<400: return await r.abort()
            if u.path in (PATH,'/contact/'):
                body=await resp.body();assert body==(source if u.path==PATH else dest),'document differs from named package';seen.add(u.path)
            await r.fulfill(response=resp)
        except Exception as e:
            if not ctx.browser or 'closed' in str(e).lower():return
            errors.append(str(e));await r.abort()
    await ctx.route('**/*',guard);await ctx.route_web_socket('**/*',lambda ws:ws.close());await ctx.add_init_script("if(location.origin==="+json.dumps(base)+")localStorage.setItem('nasyrtech-optional-counts','off')")
    witness=NavigationBodies(ctx,base);start=witness.mark();row={'case':mode,'documents':{'source':{'verified':False,'state':'UNVERIFIED'}}}
    ctx.on('page',lambda page:page.on('pageerror',lambda e:errors.append(str(e))))
    p=await ctx.new_page()
    try:
        await p.goto(base+PATH+Q,wait_until='commit');sec=p.locator('#time-savings');await sec.wait_for()
        row['documents']['source']=await witness.require(p,base+PATH+Q,source,start)
        if mode=='warm':await expect(p.locator('astro-island:not([ssr]) #time-savings')).to_be_visible()
        else:
            for _ in range(100):
                if src in held:break
                await asyncio.sleep(.025)
            assert src in held and await sec.evaluate("s=>s.closest('astro-island').hasAttribute('ssr')"),'worksheet hold did not attach'
        if mode in ('add','remove','download'):
            await cold_control(p,sec,mode,source_gate,row);assert seen=={PATH}
        elif mode=='video':
            await sec.locator('track').evaluate('t=>window.beforeCaptions=t')
            await sec.locator('.worksheet-film summary').press('Enter');v=sec.locator('video');await v.evaluate("v=>{window.beforeFilm=v;v.textTracks[0].mode='showing'}");await v.press('Space');await p.wait_for_function('!beforeFilm.paused && beforeFilm.currentTime>1.5 && beforeFilm.textTracks[0].cues?.length>0');row['timeBefore']=await v.evaluate('v=>v.currentTime');source_gate.set();await expect(p.locator('astro-island:not([ssr]) #time-savings')).to_be_visible();await p.wait_for_function("t=>beforeFilm===document.querySelector('.worksheet-film video') && !beforeFilm.paused && beforeFilm.currentTime>t+.4 && beforeFilm.textTracks[0].mode==='showing'",arg=row['timeBefore']);row['timeAfter']=await v.evaluate('v=>v.currentTime');assert seen=={PATH}
            assert await sec.locator('track').evaluate('t=>t===beforeCaptions'),'caption node replaced'
        else:
            runs=sec.get_by_role('spinbutton',name='Cases per week');await runs.focus();await runs.press('Control+a');await runs.press('5');await runs.press('0');await expect(runs).to_have_value('50');link=sec.get_by_role('link',name='Use in my project brief');await link.focus()
            # A safety check before an unintercepted first popup navigation, NOT its evidence.
            href=await link.get_attribute('href'); assert href and href.startswith('/contact/?') and not urlsplit(href).netloc
            assert await link.evaluate('a=>a.href')==base+href,'unsafe resolved contact origin'
            if mode in ('new-tab','middle'): native_document = urldefrag(base+href).url
            click_mark = await witness.popup_mark(browser) if mode in ('new-tab','middle') else witness.mark()
            row['documents']['contact']={'verified':False,'state':'UNVERIFIED'}
            if mode in ('new-tab','middle'):
                async with ctx.expect_page() as opened:
                    if mode=='middle':await link.click(button='middle')
                    else:await link.click(modifiers=['Control'])
                d=await opened.value;assert d is not p and set(ctx.pages)=={p,d} and p.url==base+PATH+Q,'wrong native tab'
            else:await link.press('Enter');d=p
            await d.wait_for_url('**/contact/**',wait_until='commit');assert d.url==base+href,'first destination differs from the native link'
            if d is not p:
                assert await d.evaluate('window.opener === null'),'expected an openerless new tab'
                cdp=await ctx.new_cdp_session(d)
                try: history=await cdp.send('Page.getNavigationHistory')
                finally: await cdp.detach()
                entries=[e['url'] for e in history['entries'] if urlsplit(e['url']).scheme in ('http','https')]
                assert entries==[d.url] and history['entries'][history['currentIndex']]['url']==d.url,'not the first HTTP history entry in the new tab'
            else:assert ctx.pages==[p],'ordinary navigation opened another tab'
            q=dict(parse_qsl(urlsplit(d.url).query));wid=q.pop('worksheet');assert UUID(wid).version==4 and q==dict(service='ai-automation',offering='workflow-automation',market='toronto',utm_source='linkedin',utm_medium='organic_social',utm_campaign='first-workflow') and urlsplit(d.url).fragment=='project-brief',q
            form=d.locator('#project-brief');note=form.locator('textarea[name=message]');await expect(note).to_have_value(re.compile(r'Route an enquiry\nCases per week = 50,[\s\S]*3 h 30 min released[\s\S]*Prepare a weekly report'))
            actual=await d.evaluate('(k)=>JSON.parse(sessionStorage.getItem(k))',KEY);assert actual['id']==wid and actual['note']==await note.input_value();row.update(worksheet=wid,noteSha256=hashlib.sha256(actual['note'].encode()).hexdigest());await note.fill('My editable enquiry')
            if mode!='warm':
                for _ in range(120):
                    if dst in held:break
                    await asyncio.sleep(.025)
                assert dst in held and await form.evaluate("s=>s.closest('astro-island').hasAttribute('ssr')")
            source_gate.set();contact_gate.set();await expect(form.locator('.brief-package-selection')).to_contain_text(re.compile('workflow automation',re.I));await expect(form.locator('.brief-market')).to_contain_text('Toronto, Canada');await expect(form.locator('[name=services]:checked')).to_have_count(1);await expect(form).to_contain_text('linkedin');await expect(note).to_have_value('My editable enquiry')
            assert await d.evaluate("performance.getEntriesByType('navigation').length===1 && performance.getEntriesByType('navigation')[0].type==='navigate' && performance.getEntriesByType('navigation')[0].redirectCount===0"),'not the first native navigation'
            row['handoff']={'tab':'same' if d is p else 'new','editedNoteRetained':True,'relativeLink':True}
            row['documents']['contact']=await witness.require(d,d.url,dest,click_mark,native_popup=d is not p)
            assert set(row['documents'])=={'source','contact'} and (seen=={PATH,'/contact/'} or (d is not p and seen=={PATH}))
        assert not errors,errors;assert not any(m=='POST' and path=='/api/assistant/leads' for m,path in blocked);row['ok']=True
    except Exception as ex:row.update(ok=False,error=(next((e for e in errors if e.startswith('UNVERIFIED:')),None) or repr(ex))[:900])
    finally:
        trace = getattr(witness, 'trace', None)
        if trace and trace.cd:
            try: await trace.finish()
            except Exception as ex: row.update(ok=False,error=repr(ex)[:900])
        if getattr(witness,'channel',None): await witness.channel.close()
        source_gate.set();contact_gate.set();row.update(held=held,errors=errors,blockedBeforeNetwork=blocked,interceptedExactDocuments=sorted(seen));await ctx.close()
    return row

async def main(a):
    base=origin(a.port);pkg=a.package.resolve(strict=True);review=json.loads((pkg.parent/'review.json').read_bytes());receipt=json.loads((pkg/'server/local-preview.json').read_bytes());assert review['url']==base and review['buildId']==receipt['buildId'];lock=(Path(__file__).resolve().parents[3]/'evidence/astra-r2/browser-lab.lock').resolve(strict=True)
    with browser_lock(lock):
        async with async_playwright() as pw:
            b=await pw.chromium.launch(args=CHROME_ARGS,executable_path=a.chrome);rows=[]
            try:
                for case in a.cases:rows.append(await run(b,base,pkg/'client',case))
            finally:await b.close()
    report={'buildId':receipt['buildId'],'revision':receipt['sourceRevision'],'rows':rows,'ok':all(r['ok'] for r in rows)};print(json.dumps(report,indent=2));return 0 if report['ok'] else 1
if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--package',type=Path,required=True);ap.add_argument('--port',type=int,required=True);ap.add_argument('--chrome',default='C:/Program Files/Google/Chrome/Application/chrome.exe');ap.add_argument('--cases',nargs='+',choices=CASES,default=CASES);raise SystemExit(asyncio.run(main(ap.parse_args())))
