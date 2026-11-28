"""Offline controls for first browser-response evidence; no browser or listener."""
import hashlib, unittest
from typing import Any
from types import SimpleNamespace as NS
import worksheet_first_browser as verifier

BASE = 'http://127.0.0.1:50020'
URL = BASE + '/contact/?worksheet=example#project-brief'
BODY = b'<!doctype html>\r\n<p>caf\xc3\xa9</p>'

class Context:
    def __init__(self): self.handlers = {}
    def on(self, name, fn): self.handlers[name] = fn
    def send(self, page, body=BODY, url=URL, method='GET', status=200, redirect=False, failure=False, nav=True):
        url = url.partition('#')[0]
        req = NS(url=url, frame=page.main_frame, method=method, resource_type='document', redirected_from=object() if redirect else None, redirected_to=None, is_navigation_request=lambda:nav)
        async def read():
            if failure: raise RuntimeError('first payload evicted')
            return body
        response = NS(url=url, request=req, frame=req.frame, status=status, from_service_worker=False, headers={'content-type':'text/html; charset=utf-8'}, body=read)
        self.handlers['request'](req); self.handlers['response'](response)

def page(): return NS(main_frame=object())

class FirstDocument(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.assertTrue(hasattr(verifier,'NavigationBodies'),'missing pre-armed actual browser-response witness; route fetch alone misses the native tab')
        self.ctx=Context(); self.w=verifier.NavigationBodies(self.ctx,BASE); self.tab=page(); self.source=page(); self.start=self.w.mark()
    async def verify(self): return await self.w.require(self.tab,URL,BODY,self.start)
    async def test_native_response_without_a_route_callback(self):
        self.ctx.send(self.tab); receipt=await self.verify()
        self.assertEqual(receipt['sha256'],hashlib.sha256(BODY).hexdigest());self.assertEqual(receipt['bytes'],len(BODY));self.assertEqual(receipt['status'],200)
    async def test_missing_actual_first_body_is_unverified(self):
        with self.assertRaisesRegex(AssertionError,'UNVERIFIED'): await self.verify()
    async def test_response_from_wrong_native_tab_is_not_evidence(self):
        self.ctx.send(self.source)
        with self.assertRaisesRegex(AssertionError,'UNVERIFIED'): await self.verify()
    async def test_body_unavailable_never_falls_back_to_disk(self):
        self.ctx.send(self.tab,failure=True)
        with self.assertRaisesRegex(AssertionError,'UNVERIFIED'): await self.verify()
    async def test_one_changed_byte_fails(self):
        self.ctx.send(self.tab,body=BODY+b' ')
        with self.assertRaisesRegex(AssertionError,'bytes'): await self.verify()
    async def test_later_correct_navigation_does_not_rescue_the_first(self):
        self.ctx.send(self.tab,body=b'wrong');self.ctx.send(self.tab)
        with self.assertRaises(AssertionError): await self.verify()
    async def test_a_response_before_the_click_is_not_evidence(self):
        self.ctx.send(self.tab);self.start=self.w.mark()
        with self.assertRaisesRegex(AssertionError,'UNVERIFIED'): await self.verify()
    async def test_head_redirect_errors_and_wrong_query_are_not_proof(self):
        cases:list[dict[str,Any]] = [{'method':'HEAD'},{'redirect':True},{'status':404},{'url':BASE+'/contact/?different'},{'url':'http://127.0.0.1:50021/contact/'},{'nav':False}]
        for args in cases:
            with self.subTest(args=args):
                self.start=self.w.mark();self.ctx.send(self.tab,**args)
                with self.assertRaises(AssertionError): await self.verify()

if __name__=='__main__': unittest.main(verbosity=2)
