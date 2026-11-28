"""Offline protocol fixtures; not Chromium observations. Read only the sealed city file."""
import unittest, base64, copy
from types import SimpleNamespace as NS
from unittest.mock import Mock
import mounted as M

SEL='integrated-be02494'; PKG=M.pin.SOURCE/'.astro-local/fb5048d8-74b8-4a38-80c5-c60488a936b1/package'; BASE='http://127.0.0.1:52984'; URL=BASE+M.DUBAI
class FirstTab(unittest.TestCase):
 def test_separate_real_assets(self):
    self.assertIn('integrated-be02494',getattr(M,'ASSET_SETS',{}),'missing new independent production boundary pins')
    old=M.assets(M.pin.PKG/'client');new=M.assets(PKG/'client',SEL);self.assertEqual(set(new),set(old));self.assertTrue(all(new[k]!=old[k] for k in old))
    for client,sel in [(PKG/'client','repair-06adced'),(M.pin.PKG/'client',SEL),(PKG/'client','unlisted')]:
        with self.assertRaises(ValueError):M.assets(client,sel)
 def setUp(self):
    self.f=PKG/'client/service-areas/dubai/index.html';self.raw=self.f.read_bytes();self.t=NS(base=BASE,routes={M.DUBAI:'city'},disk=lambda path:self.f)
    self.nav=[dict(url=URL,type='navigate',status=200,redirects=0,worker=0,size=len(self.raw))]; self.fr={'id':'tab-main','loaderId':'cold','url':URL};self.hist={'currentIndex':0,'entries':[{'url':URL}]};self.content=dict(content=self.raw.decode('utf8'),base64Encoded=False)
    self.cd=Mock();self.calls=[]
    def send(cmd,params=None):
        self.calls.append((cmd,params)); self.assertIn(cmd,('Page.enable','Page.getFrameTree','Page.getNavigationHistory','Page.getResourceContent'))
        if cmd=='Page.getFrameTree':return {'frameTree':{'frame':self.fr.copy()}}
        if cmd=='Page.getNavigationHistory':return self.hist
        if cmd=='Page.getResourceContent':self.assertEqual(params,{'frameId':'tab-main','url':URL});return self.content
    self.cd.send.side_effect=send;self.ctx=Mock();self.ctx.new_cdp_session.return_value=self.cd;self.pg=Mock();self.pg.url=URL; self.pg.evaluate.side_effect=lambda expr:copy.deepcopy(self.nav)
 def observe(self,responses=()):return M.first_tab(self.t,self.ctx,self.pg,M.DUBAI,responses)
 def test_missing_response_observes_loaded_resource_only(self):
    self.assertTrue(hasattr(M,'first_tab'),'no first-tab fallback'); proof=self.observe();self.assertEqual((proof['url'],proof['sha256'],proof['status']),(URL,M.G.sha(self.raw),200));self.assertEqual(self.calls[0][0],'Page.enable');self.assertEqual(sum(k=='Page.getResourceContent' for k,_ in self.calls),1);self.ctx.new_cdp_session.assert_called_once_with(self.pg);self.pg.goto.assert_not_called();self.pg.reload.assert_not_called()
    self.content={'base64Encoded':True,'content':base64.b64encode(self.raw).decode()};self.assertEqual(self.observe()['sha256'],M.G.sha(self.raw))
 def test_refuse_navigation_and_byte_substitutions(self):
    for k,v in [('url',BASE+'/other/'),('url',URL+'?different'),('type','reload'),('type','back_forward'),('redirects',1),('status',304),('worker',1),('size',len(self.raw)+1)]:
        with self.subTest(k=k,v=v):
            old=self.nav[0][k];self.nav[0][k]=v
            with self.assertRaises(ValueError):self.observe()
            self.nav[0][k]=old
    for obj,k,v in [(self.fr,'url',URL+'?wrong'),(self.fr,'unreachableUrl',URL),(self.hist,'entries',[{'url':URL},{'url':URL}]),(self.content,'content',self.raw.decode()+'!')]:
        old=obj.copy();obj[k]=v
        with self.subTest(key=k),self.assertRaises(ValueError):self.observe()
        obj.clear();obj.update(old)
    self.pg.url=BASE+'/other/'
    with self.assertRaises(ValueError):self.observe()
 def test_response_is_first_choice_and_bad_response_never_downgrades(self):
    q=NS(resource_type='document',method='GET',redirected_from=None,redirected_to=None,is_navigation_request=lambda:True);res=NS(url=URL,frame=self.pg.main_frame,status=200,from_service_worker=False,request=q,body=lambda:self.raw)
    self.assertEqual(self.observe([res])['url'],URL);self.assertFalse(any(c=='Page.getResourceContent' for c,_ in self.calls))
    for obj,k,v in [(q,'method','POST'),(q,'redirected_from',q),(q,'redirected_to',q),(res,'url',URL+'?x'),(res,'frame',object()),(res,'from_service_worker',True),(res,'status',201),(res,'body',lambda:b'wrong')]:
        old=getattr(obj,k);setattr(obj,k,v)
        with self.subTest(k=k),self.assertRaises(ValueError):self.observe([res])
        setattr(obj,k,old)
    with self.assertRaises(ValueError):self.observe([res,res])
    self.assertFalse(any(c=='Page.getResourceContent' for c,_ in self.calls))

if __name__=='__main__':unittest.main(verbosity=2)
