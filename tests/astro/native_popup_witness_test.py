"""Offline adverse controls for a first HTTP document when a native tab attached late."""
import asyncio
import hashlib
import base64
import unittest
from typing import Any
from worksheet_witness_test import Context, BASE, URL, BODY
from worksheet_first_browser import NavigationBodies

TARGET = URL.partition('#')[0]

class Tab:
    def __init__(self, *, content=BODY, nav_type='navigate', history=None, redirects=0, worker=0, mime='text/html'):
        self.main_frame=object(); self.context=self; self.url=URL; self.content=content; self.offline=False; self.closed=False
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
        if command in ('Page.enable','Network.enable'): return {}
        if command=='Page.getFrameTree':return {'frameTree':{'frame':self.frame}}
        if command=='Page.getNavigationHistory':return {'entries':self.history,'currentIndex':len(self.history)-1}
        if command=='Network.emulateNetworkConditions':
            assert opts is not None
            self.offline=opts['offline'];return {}
        if command=='Page.getResourceContent':
            assert self.offline and opts=={'frameId':'main','url':TARGET},'must read only the disconnected loaded first main document'
            return {'base64Encoded':True,'content':base64.b64encode(self.content).decode()}
        raise AssertionError('unexpected browser/network operation: '+command)
    async def detach(self): self.closed=True

class NativeTabProof(unittest.IsolatedAsyncioTestCase):
    async def exercise(self, tab, intervening=None):
        ctx=Context(); test=NavigationBodies(ctx,BASE); mark=test.mark()
        if intervening:intervening(ctx,tab)
        return await test.require(tab,URL,BODY,mark,native_popup=True)
    async def test_bracketed_browser_cached_bytes_only(self):
        tab=Tab(); observed=await self.exercise(tab); self.assertEqual(observed['bytes'],len(BODY));self.assertEqual(observed['status'],200)
        self.assertTrue(tab.offline and tab.closed)
    async def test_wrong_bytes_navigation_history_or_mime_is_never_proof(self):
        bad_inputs:list[dict[str,Any]]=[{'content':b'X'+BODY[1:]},{'nav_type':'reload'},{'redirects':1},{'worker':1},{'mime':'text/plain'},{'history':[{'id':1,'url':BASE+'/elsewhere','transitionType':'link'},{'id':2,'url':URL,'transitionType':'link'}]}]
        for params in bad_inputs:
            with self.subTest(params=list(params)),self.assertRaises(AssertionError): await self.exercise(Tab(**params))
    async def test_bad_observed_response_wins_over_valid_cached_bytes(self):
        tab=Tab()
        with self.assertRaises(AssertionError): await self.exercise(tab, lambda ctx,p:ctx.send(p,body=b'wrong!'))
        self.assertFalse(tab.offline)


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
    async def test_first_response_is_authoritative_at_every_fallback_await(self):
        phases = [(name, 1) for name in ('opener', 'navigation', 'attach', 'Page.enable',
                  'Page.getFrameTree', 'Page.getNavigationHistory', 'Network.enable',
                  'Network.emulateNetworkConditions', 'Page.getResourceContent', 'count', 'detach')]
        phases += [('Page.getNavigationHistory', 2), ('Page.getFrameTree', 2)]
        for phase in phases:
            for opts, error in (({}, None), ({'body': b'X' + BODY[1:]}, 'bytes differ'),
                                ({'failure': True}, 'UNVERIFIED: first native response body unavailable')):
                with self.subTest(phase=phase, opts=opts):
                    ctx = Context(); witness = NavigationBodies(ctx, BASE); mark = witness.mark()
                    tab = TimedTab(phase, lambda p: ctx.send(p, **opts))
                    check = witness.require(tab, URL, BODY, mark, native_popup=True)
                    if error:
                        with self.assertRaisesRegex(AssertionError, error): await check
                    else:
                        self.assertEqual((await check)['witness'], 'browser-context response.body')
                    self.assertTrue(tab.fired)

    async def test_same_url_changed_or_missing_frame_loader_or_history_is_not_first_document(self):
        for key, value in (('loaderId', 'second'), ('id', 'new'), ('loaderId', ''), ('id', '')):
            with self.subTest(key=key, value=value):
                tab = TimedTab(('Page.getResourceContent', 1), lambda p: p.frame.update({key: value}))
                ctx = Context(); witness = NavigationBodies(ctx, BASE)
                with self.assertRaises(AssertionError): await witness.require(tab, URL, BODY, witness.mark(), native_popup=True)
                self.assertTrue(tab.fired)
        for key in ('loaderId', 'id'):
            with self.subTest(missing=key):
                tab = Tab(); del tab.frame[key]; ctx = Context(); witness = NavigationBodies(ctx, BASE)
                with self.assertRaises(AssertionError): await witness.require(tab, URL, BODY, witness.mark(), native_popup=True)
        tab = TimedTab(('Page.getResourceContent', 1), lambda p: p.history[0].update(id=3))
        ctx = Context(); witness = NavigationBodies(ctx, BASE)
        with self.assertRaises(AssertionError): await witness.require(tab, URL, BODY, witness.mark(), native_popup=True)

    async def test_no_second_navigation_or_unpaired_late_request(self):
        for kind in ('two pairs', 'duplicate request', 'duplicate response', 'different request', 'unpaired request'):
            with self.subTest(kind=kind):
                ctx = Context(); witness = NavigationBodies(ctx, BASE); mark = witness.mark()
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
                    ctx = Context(); witness = NavigationBodies(ctx, BASE); mark = witness.mark(); tab = Tab()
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
                    ctx.send(tab)
                    with self.assertRaises(AssertionError): await witness.require(tab, URL, BODY, mark, native_popup=native)

    async def test_protocol_navigation_cannot_hide_behind_one_late_playwright_pair(self):
        for event, payload in (
            ('Network.requestWillBeSent', {'frameId':'main', 'type':'Document', 'loaderId':'next', 'request':{'url':TARGET}}),
            ('Page.frameNavigated', {'frame':{'id':'main', 'loaderId':'next', 'url':URL}}),
        ):
            with self.subTest(event=event):
                ctx = Context(); witness = NavigationBodies(ctx, BASE); mark = witness.mark(); listeners = {}
                def late(p):
                    if event in listeners: listeners[event](payload)
                    ctx.send(p)  # An observed good body is not proof against a second navigation.
                tab = TimedTab(('detach', 1), late); tab.on = listeners.__setitem__
                with self.assertRaisesRegex(AssertionError, 'main.document navigation'):
                    await witness.require(tab, URL, BODY, mark, native_popup=True)

    async def test_main_frame_replaced_during_strict_body_is_not_the_same_tab_proof(self):
        ctx = Context(); witness = NavigationBodies(ctx, BASE); mark = witness.mark(); tab = Tab()
        record = ctx.handlers['response']
        def install(response):
            async def body():
                await asyncio.sleep(0)
                tab.main_frame = object()
                return BODY
            response.body = body
            record(response)
        ctx.handlers['response'] = install; ctx.send(tab)
        with self.assertRaisesRegex(AssertionError, 'main frame'):
            await witness.require(tab, URL, BODY, mark, native_popup=True)

    async def test_unrelated_tab_activity_cannot_supply_or_invalidate_cached_proof(self):
        ctx = Context(); witness = NavigationBodies(ctx, BASE); mark = witness.mark()
        tab = TimedTab(('Page.getResourceContent', 1), lambda p: ctx.send(Tab(), body=b'other'))
        result = await witness.require(tab, URL, BODY, mark, native_popup=True)
        self.assertTrue(tab.fired and tab.offline and tab.closed)
        self.assertEqual(result['witness'], 'Chrome first navigation + offline loaded document bytes')
        self.assertEqual(result['sha256'], hashlib.sha256(BODY).hexdigest())


if __name__=='__main__':unittest.main(verbosity=2)
