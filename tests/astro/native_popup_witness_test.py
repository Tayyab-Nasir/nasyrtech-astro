"""Offline adverse controls for a first HTTP document when a native tab attached late."""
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

if __name__=='__main__':unittest.main(verbosity=2)
