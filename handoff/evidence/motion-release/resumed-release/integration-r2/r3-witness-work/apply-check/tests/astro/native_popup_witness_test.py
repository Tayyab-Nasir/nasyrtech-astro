"""Offline adverse controls for a first HTTP document when a native tab attached late."""
import asyncio
import json
import hashlib
import base64
import unittest
from typing import Any
from worksheet_witness_test import Context, BASE, URL, BODY
from worksheet_first_browser import NavigationBodies, PATH, Q

TARGET = URL.partition('#')[0]

class Tab:
    def __init__(self, *, content=BODY, nav_type='navigate', history=None, redirects=0, worker=0, mime='text/html'):
        self.main_frame=object(); self.context=self; self.url=URL; self.content=content; self.closed=False
        self.nav=[[TARGET, nav_type, redirects, 200, worker, len(BODY)]]
        self.frame={'id':'main','loaderId':'first','url':URL,'mimeType':mime}
        self.history=history if history is not None else [{'id':2,'url':URL,'transitionType':'link'}]
    def on(self, name, callback):
        if not hasattr(self, 'listeners'): self.listeners = {}
        self.listeners[name] = callback
    async def new_cdp_session(self, p):
        assert p is self
        return self
    async def evaluate(self, expression):
        if 'window.opener' in expression: return True
        return len(self.nav) if 'length' in expression else self.nav
    async def send(self, command, opts=None):
        if command=='Target.getTargetInfo':return {'targetInfo':{'type':'page','targetId':getattr(self,'target','main')}}
        if command in ('Page.enable','Network.enable'): return {}
        if command=='Page.getFrameTree':return {'frameTree':{'frame':self.frame}}
        if command=='Page.getNavigationHistory':return {'entries':self.history,'currentIndex':len(self.history)-1}
        raise AssertionError('unexpected browser/network operation: '+command)
    async def detach(self): self.closed=True

class MemoryNetwork:
    """Only the two permitted child commands exist; no URL-to-body lookup."""
    def __init__(self):
        self.listeners={}; self.rows=[]; self.bodies={}; self.reads=[]; self.on_read=None
        self.ready=False; self.target=None; self.created=False; self.session='network-session'
    def on(self, name, fn): self.listeners[name]=fn
    async def detach(self): pass
    def emit(self, m, sid=None):
        self.listeners['Target.receivedMessageFromTarget']({'sessionId':sid or self.session,'targetId':self.target,'message':json.dumps(m)})
    def notice(self, target, context='isolated'):
        self.listeners['Target.targetCreated']({'targetInfo':{'type':'page','targetId':target,'browserContextId':context}})
    def document(self, frame, loader, url, body, status=200):
        if not self.created:
            self.target=frame; self.created=True; self.notice(frame)
        q={'type':'Document','frameId':frame,'loaderId':loader,'requestId':loader}
        rows=[('Network.requestWillBeSent',{**q,'request':{'url':url,'method':'GET'}}),('Network.responseReceivedExtraInfo',{'requestId':loader,'statusCode':status}),('Network.responseReceived',{**q,'response':{'url':url,'status':status,'mimeType':'text/html'}})]
        self.bodies[loader]=body
        for method,params in rows:
            m={'method':method,'params':params}
            if self.ready: self.emit(m)
            else: self.rows.append(m)
    async def send(self, method, opt=None):
        if method=='Target.setDiscoverTargets':
            assert opt=={'discover':True,'filter':[{'type':'page'},{'exclude':True}]}; return {}
        if method=='Target.attachToTarget':
            assert opt=={'targetId':self.target,'flatten':False}; return {'sessionId':self.session}
        assert method=='Target.sendMessageToTarget' and opt['sessionId']==self.session, method
        m=json.loads(opt['message']); params=m['params']; reply={'id':m['id']}
        if m['method']=='Network.enable':
            assert params=={}; self.ready=True
            for row in self.rows: self.emit(row)
            self.rows.clear(); reply['result']={}
        else:
            assert m['method']=='Network.getResponseBody' and set(params)=={'requestId'}, m
            self.reads.append(params.copy()); rid=params['requestId']; body=self.bodies.get(rid)
            if self.on_read: self.on_read()
            if isinstance(body,str): reply['result']={'base64Encoded':False,'body':body}
            elif isinstance(body,Exception): reply['error']={'message':str(body)}
            elif body is None: reply['error']={'message':'no resource for request ID'}
            else: reply['result']={'base64Encoded':True,'body':base64.b64encode(body).decode()}
        self.emit(reply); return {}

class RecordingBrowser:
    """Replay the Chrome event shapes on the browser session, separate from the late tab CDP."""
    def __init__(self):
        self.listeners = {}; self.events = []; self.recording = False; self.loss = False

    async def new_browser_cdp_session(self):
        if hasattr(self,'network'): return self.network
        self.network=MemoryNetwork(); return self
    def on(self, name, callback): self.listeners[name] = callback
    async def detach(self): pass
    async def send(self, method, params=None):
        if method=='Target.getTargets':return {'targetInfos':[{'targetId':'source','type':'page','url':BASE+PATH+Q,'browserContextId':'isolated'}]+[{'targetId':x} for x in getattr(self,'existing',[])]}
        if method=='Tracing.start':
            assert not self.recording and params['transferMode']=='ReportEvents'
            self.recording = True
        elif method=='Tracing.end':
            assert self.recording; self.recording = False
            self.listeners['Tracing.dataCollected']({'value': self.events})
            self.listeners['Tracing.tracingComplete']({'dataLossOccurred': self.loss})
        else: raise AssertionError('unexpected browser operation: '+method)
        return {}

    def document(self, tab, *, status=200):
        assert self.recording, 'navigation must follow arming'
        frame, loader, url = (tab.frame[k] for k in ('id','loaderId','url'))
        if hasattr(self,'network'): self.network.document(frame,loader,url.partition('#')[0],tab.content,status)
        payloads = (
            ('navigationStart','R',{'frame':frame,'data':{'navigationId':loader,'documentLoaderURL':url,'isOutermostMainFrame':True}}),
            ('ResourceSendRequest','I',{'data':{'frame':frame,'requestId':loader,'resourceType':'Document','requestMethod':'GET','url':url}}),
            ('ResourceReceiveResponse','I',{'data':{'frame':frame,'requestId':loader,'statusCode':status,'mimeType':tab.frame['mimeType'],'fromCache':False,'fromServiceWorker':False}}),
            ('CommitLoad','X',{'data':{'frame':frame,'url':url,'isOutermostMainFrame':True}}),
            ('ResourceFinish','I',{'data':{'requestId':loader,'didFail':False,'decodedBodyLength':len(tab.content)}}),
        )
        for name, phase, args in payloads:
            self.events.append({'cat':'blink.user_timing' if name=='navigationStart' else 'devtools.timeline','name':name,'ph':phase,'ts':len(self.events),'args':args})


async def anchored(witness, tab=None, browser=None):
    browser = browser or RecordingBrowser()
    mark = await witness.popup_mark(browser)
    browser.document(tab or Tab())
    return mark


class NativeTabProof(unittest.IsolatedAsyncioTestCase):
    async def exercise(self, tab, intervening=None):
        ctx=Context(); test=NavigationBodies(ctx,BASE); mark=await anchored(test, tab)
        if intervening:intervening(ctx,tab)
        return await test.require(tab,URL,BODY,mark,native_popup=True)
    async def test_bracketed_request_bound_bytes_only(self):
        tab=Tab(); observed=await self.exercise(tab); self.assertEqual(observed['bytes'],len(BODY));self.assertEqual(observed['status'],200)
        self.assertTrue(tab.closed); self.assertEqual(observed['firstDocument']['bodyRequestId'],'first')
    async def test_wrong_bytes_navigation_history_or_mime_is_never_proof(self):
        bad_inputs:list[dict[str,Any]]=[{'content':b'X'+BODY[1:]},{'nav_type':'reload'},{'redirects':1},{'worker':1},{'mime':'text/plain'},{'history':[{'id':1,'url':BASE+'/elsewhere','transitionType':'link'},{'id':2,'url':URL,'transitionType':'link'}]}]
        for params in bad_inputs:
            with self.subTest(params=list(params)),self.assertRaises(AssertionError): await self.exercise(Tab(**params))
    async def test_unbound_generic_body_cannot_supply_the_first_bytes(self):
        tab=Tab(content=b'X'+BODY[1:])
        with self.assertRaisesRegex(AssertionError,'bytes differ'): await self.exercise(tab,lambda ctx,p:ctx.send(p))


# Deliver callbacks at actual suspension points, not just before require().
class TimedTab(Tab):
    def __init__(self, phase, fire, **opts):
        super().__init__(**opts)
        self.phase, self.fire, self.fired = phase, fire, False
        self.calls = {}

    async def tick(self, name):
        number = self.calls.get(name, 0) + 1
        self.calls[name] = number
        if (name, number) == self.phase:
            asyncio.get_running_loop().call_soon(self.fire, self)
            await asyncio.sleep(0)
            self.fired = True

    async def evaluate(self, expression):
        name = 'opener' if 'window.opener' in expression else ('count' if 'length' in expression else 'navigation')
        await self.tick(name)
        return await super().evaluate(expression)

    async def new_cdp_session(self, page):
        await self.tick('attach')
        return await super().new_cdp_session(page)

    async def send(self, command, opts=None):
        await self.tick(command)
        return await super().send(command, opts)

    async def detach(self):
        await self.tick('detach')
        await super().detach()


class LateNativeEvidence(unittest.IsolatedAsyncioTestCase):
    async def test_generic_body_never_runs_at_any_native_await(self):
        early=('opener','navigation','attach','Page.enable','Network.enable','Page.getFrameTree','Target.getTargetInfo','Page.getNavigationHistory')
        phases=[(n,1) for n in early+('count','detach')]+[('Page.getNavigationHistory',2),('Page.getFrameTree',2)]
        for phase in phases:
            with self.subTest(phase=phase):
                ctx=Context(); w=NavigationBodies(ctx,BASE); browser=RecordingBrowser(); reads=[]
                record=ctx.handlers['response']
                def trap(resp):
                    async def body(): reads.append('generic'); return BODY
                    resp.body=body; record(resp)
                ctx.handlers['response']=trap
                tab=TimedTab(phase,lambda p:ctx.send(p)); mark=await anchored(w,tab,browser)
                check=w.require(tab,URL,BODY,mark,native_popup=True)
                if phase[0] in early and phase[1]==1: self.assertEqual((await check)['firstDocument']['bodyRequestId'],'first')
                else:
                    with self.assertRaisesRegex(AssertionError,'UNVERIFIED'): await check
                await asyncio.sleep(0); self.assertTrue(tab.fired); self.assertEqual(reads,[])

    async def test_same_url_changed_or_missing_frame_loader_or_history_is_not_first_document(self):
        for key, value in (('loaderId', 'second'), ('id', 'new'), ('loaderId', ''), ('id', '')):
            with self.subTest(key=key, value=value):
                tab = TimedTab(('count', 1), lambda p: p.frame.update({key: value}))
                ctx = Context(); witness = NavigationBodies(ctx, BASE)
                with self.assertRaises(AssertionError): await witness.require(tab, URL, BODY, await anchored(witness), native_popup=True)
                self.assertTrue(tab.fired)
        for key in ('loaderId', 'id'):
            with self.subTest(missing=key):
                tab = Tab(); del tab.frame[key]; ctx = Context(); witness = NavigationBodies(ctx, BASE)
                with self.assertRaises(AssertionError): await witness.require(tab, URL, BODY, await anchored(witness), native_popup=True)
        tab = TimedTab(('count', 1), lambda p: p.history[0].update(id=3))
        ctx = Context(); witness = NavigationBodies(ctx, BASE)
        with self.assertRaises(AssertionError): await witness.require(tab, URL, BODY, await anchored(witness), native_popup=True)

    async def test_no_second_navigation_or_unpaired_late_request(self):
        for kind in ('two pairs', 'duplicate request', 'duplicate response', 'different request', 'unpaired request'):
            with self.subTest(kind=kind):
                ctx = Context(); witness = NavigationBodies(ctx, BASE); mark = await anchored(witness)
                def emit(p):
                    # Replay exactly the chosen subset of the prearmed context's callbacks.
                    events = {}; maker = Context()
                    maker.handlers = {k: (lambda obj, k=k: events.update({k: obj})) for k in ctx.handlers}
                    maker.send(p)
                    if kind == 'different request':
                        ctx.handlers['request'](events['request'])
                        maker.send(p)  # A fresh response/request pair; deliver only the response.
                        ctx.handlers['response'](events['response'])
                        return
                    if kind != 'unpaired request': ctx.send(p)
                    if kind in ('two pairs', 'duplicate request', 'unpaired request'): ctx.handlers['request'](events['request'])
                    if kind in ('two pairs', 'duplicate response'): ctx.handlers['response'](events['response'])
                tab = TimedTab(('detach', 1), emit)
                with self.assertRaises(AssertionError): await witness.require(tab, URL, BODY, mark, native_popup=True)
                self.assertTrue(tab.fired)

    async def test_main_navigation_during_strict_body_await_is_ambiguous(self):
        for native in (False, True):
            for part in ('request', 'response', 'both'):
                with self.subTest(native=native, part=part):
                    ctx = Context(); witness = NavigationBodies(ctx, BASE); tab = Tab(); browser=RecordingBrowser(); mark = await anchored(witness,tab,browser)
                    on_response = ctx.handlers['response']
                    def install(response):
                        async def body():
                            await asyncio.sleep(0)
                            ctx.handlers['response'] = on_response if part != 'request' else lambda r: None
                            if part == 'response': ctx.handlers['request'] = lambda r: None
                            ctx.send(tab)
                            return BODY
                        response.body = body
                        on_response(response)
                    ctx.handlers['response'] = install
                    if native:
                        def extra():
                            ctx.handlers['response'] = on_response if part != 'request' else lambda r: None
                            if part=='response': ctx.handlers['request']=lambda r:None
                            ctx.send(tab)
                        browser.network.on_read=extra
                    ctx.send(tab)
                    with self.assertRaises(AssertionError): await witness.require(tab, URL, BODY, mark, native_popup=native)

    async def test_protocol_navigation_cannot_hide_behind_one_late_playwright_pair(self):
        for event, payload in (
            ('Network.requestWillBeSent', {'frameId':'main', 'type':'Document', 'loaderId':'next', 'request':{'url':TARGET}}),
            ('Page.frameNavigated', {'frame':{'id':'main', 'loaderId':'next', 'url':URL}}),
        ):
            with self.subTest(event=event):
                ctx = Context(); witness = NavigationBodies(ctx, BASE); mark = await anchored(witness); listeners = {}
                def late(p):
                    if event in listeners: listeners[event](payload)
                    ctx.send(p)  # An observed good body is not proof against a second navigation.
                tab = TimedTab(('detach', 1), late); tab.on = listeners.__setitem__
                with self.assertRaisesRegex(AssertionError, 'main.document navigation'):
                    await witness.require(tab, URL, BODY, mark, native_popup=True)

    async def test_main_frame_replaced_during_strict_body_is_not_the_same_tab_proof(self):
        ctx = Context(); witness = NavigationBodies(ctx, BASE); tab = Tab(); browser=RecordingBrowser()
        mark=await anchored(witness,tab,browser); browser.network.on_read=lambda:setattr(tab,'main_frame',object())
        with self.assertRaisesRegex(AssertionError, 'main frame'):
            await witness.require(tab, URL, BODY, mark, native_popup=True)

    async def test_unrelated_tab_activity_cannot_supply_or_invalidate_cached_proof(self):
        ctx = Context(); witness = NavigationBodies(ctx, BASE); mark = await anchored(witness)
        tab = TimedTab(('count', 1), lambda p: ctx.send(Tab(), body=b'other'))
        result = await witness.require(tab, URL, BODY, mark, native_popup=True)
        self.assertTrue(tab.fired and tab.closed)
        self.assertEqual(result['witness'], 'Chrome Network.getResponseBody(requestId)')
        self.assertEqual(result['sha256'], hashlib.sha256(BODY).hexdigest())




class FirstCommitChronology(unittest.IsolatedAsyncioTestCase):
    async def test_trace_must_belong_to_a_new_native_page_target(self):
        for old, target in ((['main'],'main'), ([], 'other')):
            with self.subTest(old=old, target=target):
                ctx = Context(); w = NavigationBodies(ctx,BASE); browser = RecordingBrowser()
                browser.existing = old; tab = Tab(); tab.target = target
                mark = await anchored(w,tab,browser)
                with self.assertRaisesRegex(AssertionError, 'UNVERIFIED'):
                    await w.require(tab,URL,BODY,mark,native_popup=True)

    async def test_anchored_first_and_replacement_with_and_without_response(self):
        # The browser chronology predates any attachment/evaluation on the new tab.
        for phase in (('opener',1), ('Page.enable',1), ('Page.getFrameTree',1), ('Target.getTargetInfo',1), ('Page.getNavigationHistory',1), ('Page.getFrameTree',2), ('detach',1)):
            for pair in (False, True):
                for replacement in (False, True):
                    with self.subTest(phase=phase, pair=pair, replacement=replacement):
                        ctx = Context(); w = NavigationBodies(ctx, BASE); browser = RecordingBrowser()
                        def event(p):
                            if replacement:
                                p.frame['loaderId'] = 'second'; p.content = BODY
                                if browser.recording: browser.document(p)
                                else: browser.network.document('main','second',TARGET,BODY)
                            if 'Page.frameNavigated' in getattr(p, 'listeners', {}):
                                p.listeners['Page.frameNavigated']({'frame': dict(p.frame)})
                            if pair: ctx.send(p)
                        tab = TimedTab(phase, event, content=(b'X'+BODY[1:]) if replacement else BODY)
                        mark = await anchored(w, tab, browser)
                        proof = w.require(tab, URL, BODY, mark, native_popup=True)
                        if replacement or (pair and phase in (('Page.getFrameTree',2),('detach',1))):
                            with self.assertRaisesRegex(AssertionError, 'UNVERIFIED|frame/loader changed'): await proof
                        else:
                            result = await proof
                            self.assertEqual(result['firstDocument']['loaderId'], 'first')
                            self.assertEqual(result['sha256'], hashlib.sha256(BODY).hexdigest())
                            self.assertEqual(result['witness'],'Chrome Network.getResponseBody(requestId)')
                        self.assertTrue(tab.fired)

    async def test_preobservation_replacement_with_only_second_pair_already_delivered(self):
        ctx = Context(); w = NavigationBodies(ctx, BASE); browser = RecordingBrowser()
        tab = Tab(content=b'X'+BODY[1:]); mark = await anchored(w, tab, browser)
        tab.frame['loaderId'] = 'second'; tab.content = BODY; browser.document(tab); ctx.send(tab)
        with self.assertRaisesRegex(AssertionError, 'UNVERIFIED'):
            await w.require(tab, URL, BODY, mark, native_popup=True)

    async def test_incomplete_or_wrong_trace_never_confirms_good_bytes(self):
        for problem in ('no start','no commit','different loader','other frame','loss',304,302,500):
            with self.subTest(problem=problem):
                ctx = Context(); w = NavigationBodies(ctx, BASE); tab = Tab(); browser = RecordingBrowser()
                mark = await w.popup_mark(browser)
                browser.document(tab, status=problem if isinstance(problem,int) else 200)
                if problem=='loss': browser.loss=True
                if problem=='no start': del browser.events[0]
                if problem=='no commit': del browser.events[3]
                if problem=='different loader': browser.events[0]['args']['data']['navigationId']='earlier'
                if problem=='other frame': browser.events[0]['args']['frame']='other'
                with self.assertRaisesRegex(AssertionError, 'UNVERIFIED'):
                    await w.require(tab, URL, BODY, mark, native_popup=True)

    async def test_late_actual_redirect_304_or_error_wins_over_good_cache(self):
        for opts in ({'status':304}, {'status':502}, {'redirect':True}):
            with self.subTest(opts=opts):
                ctx = Context(); w = NavigationBodies(ctx, BASE)
                tab = TimedTab(('detach',1),lambda t:ctx.send(t,**opts)); mark = await anchored(w,tab)
                with self.assertRaisesRegex(AssertionError,'HTTP 200|redirected'):
                    await w.require(tab, URL, BODY, mark, native_popup=True)
                self.assertTrue(tab.fired)

    async def test_wrong_first_byte_replaced_before_first_loader_sample(self):
        for phase in (('Page.getFrameTree', 1), ('Page.getFrameTree', 2), ('attach', 1)):
            for pair in (False, True):
                with self.subTest(phase=phase, pair=pair):
                    ctx = Context(); witness = NavigationBodies(ctx, BASE); mark = witness.mark()
                    def replace(p):
                        p.frame['loaderId'] = 'second'; p.content = BODY
                        if 'Page.frameNavigated' in getattr(p, 'listeners', {}):
                            p.listeners['Page.frameNavigated']({'frame': dict(p.frame)})
                        if pair: ctx.send(p)
                    tab = TimedTab(phase, replace, content=b'X'+BODY[1:])
                    with self.assertRaisesRegex(AssertionError, 'UNVERIFIED|frame/loader changed'):
                        await witness.require(tab, URL, BODY, mark, native_popup=True)
                    # No pre-gesture mark: rejection may precede this late hook.

    async def test_lone_good_response_after_unobserved_replacement_is_not_proof(self):
        ctx = Context(); witness = NavigationBodies(ctx, BASE); mark = witness.mark()
        tab = Tab(content=b'X'+BODY[1:]); tab.frame['loaderId'] = 'second'; tab.content = BODY
        ctx.send(tab)
        with self.assertRaisesRegex(AssertionError, 'UNVERIFIED'):
            await witness.require(tab, URL, BODY, mark, native_popup=True)


class RequestBoundControls(unittest.IsolatedAsyncioTestCase):
    async def test_request_channel_cannot_substitute(self):
        for problem in ('valid','empty','evicted','missing','later response','later body','redirect','wire 304','missing wire','decoded text','wrong session','wrong target','duplicate target','missing trace','other context','bad equal length'):
            with self.subTest(problem=problem):
                ctx=Context(); w=NavigationBodies(ctx,BASE); b=RecordingBrowser(); tab=Tab(); mark=await anchored(w,tab,b)
                net=b.network
                if problem in ('empty','evicted','bad equal length'): net.bodies['first']={'empty':b'','evicted':RuntimeError('evicted'),'bad equal length':b'X'+BODY[1:]}[problem]
                if problem in ('missing','later body'): net.bodies.pop('first'); net.bodies['second']=BODY
                if problem=='later response': net.rows[-1]['params']['requestId']='second'
                if problem=='redirect': net.rows[0]['params']['redirectResponse']={'status':302}
                if problem=='wire 304': net.rows[1]['params']['statusCode']=304
                if problem=='missing wire': del net.rows[1]
                if problem=='decoded text': net.bodies['first']=BODY.decode()
                if problem=='wrong session':
                    events,net.rows=net.rows,[]; await w.channel.task
                    for m in events: net.emit(m,sid='unrelated-session')
                if problem=='wrong target': w.channel.target='other'
                if problem=='duplicate target': net.notice('another')
                if problem=='missing trace': b.events.clear()
                if problem=='other context': net.notice('sibling','separate')
                if problem in ('valid','other context'):
                    proof=await w.require(tab,URL,BODY,mark,native_popup=True)
                    self.assertEqual(proof['firstDocument']['bodyRequestId'],'first')
                    self.assertEqual(net.reads,[{'requestId':'first'}])
                else:
                    with self.assertRaisesRegex(AssertionError,'UNVERIFIED|bytes differ'): await w.require(tab,URL,BODY,mark,native_popup=True)
                    self.assertNotIn({'requestId':'second'},net.reads)
                await w.channel.close()

if __name__=='__main__':unittest.main(verbosity=2)
