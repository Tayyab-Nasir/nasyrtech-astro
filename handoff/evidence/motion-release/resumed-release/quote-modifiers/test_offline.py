"""Offline controls only. Never constructs a Target, browser, listener, or page."""
import base64, copy, hashlib, importlib.util, json, sys, unittest
from pathlib import Path
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
class Contract(unittest.TestCase):
    def setUp(self):
        self.assertTrue((HERE/'run.py').is_file(),'modifier runner is absent; no approval')
        import run as r
        self.r=r
    def test_historical_quotes(self):
        r=self.r; refs=HERE.parents[1]/'visitor-qa/runs'
        for name in ('first-native-quote-88abdf57','first-native-quote-eea1191d'):
            cases=json.loads((refs/name/'result.json').read_text())['cases']; orig=cases['original']; bad=cases['candidate']; self.assertTrue(r.initial(orig['before'],False)); self.assertTrue(r.initial(bad['before'],True)); self.assertTrue(r.selected(orig['beforeNativeClick'],False)); self.assertFalse(r.selected(bad['beforeNativeClick'],True))
            good=dict(orig['beforeNativeClick'],islandSSR=True); self.assertTrue(r.selected(good,True))
            for k,v in {'price':'$2499','href':r.WANT+'x','selected':'false','panel':'pricing-service-brand-strategy','inert':True,'shown':False,'islandSSR':False,'path':'/pricing/'}.items():self.assertFalse(r.selected(dict(good,**{k:v}),True),k)
            self.assertFalse(r.initial(dict(orig['before'],path=r.SELECTED),False))
    def test_native_topology_and_focus(self):
        r=self.r; src={'url':r.SELECTED,'focus':True,'visibility':'visible','openerNull':True,'history':2}; dest={'url':r.WANT,'focus':False,'visibility':'hidden','openerNull':True,'history':2}
        for mode in ('ctrl','middle'):
            self.assertEqual(r.topology(mode,False,2,src,src,dest),[])
            for key,val in [('url',r.WANT+'x'),('openerNull',False),('focus',True),('visibility','visible')]:self.assertTrue(r.topology(mode,False,2,src,src,dict(dest,**{key:val})))
            self.assertTrue(r.topology(mode,False,2,src,dict(src,history=3),dest))
        self.assertEqual(r.topology('keyboard',True,1,src,{},dict(dest,focus=True,visibility='visible')),[]);self.assertTrue(r.topology('keyboard',False,2,src,src,dest))
    def test_only_the_trace_request_supplies_bytes(self):
        r=self.r; data=b'first'; ident={'requestId':'first','loaderId':'first','frameId':'p'}
        class CD:
            def __init__(self,reply):self.reply=reply;self.calls=[]
            def send(self,k,p):self.calls.append((k,p));return self.reply
        for wire in ({'body':'first','base64Encoded':False},{'body':base64.b64encode(data).decode(),'base64Encoded':True}):
            cd=CD(wire);self.assertEqual(r.body_hash(cd,ident,data),hashlib.sha256(data).hexdigest());self.assertEqual(cd.calls,[('Network.getResponseBody',{'requestId':'first'})])
        for bad in ({'body':'later','base64Encoded':False},{'body':'','base64Encoded':False},{}):
            cd=CD(bad)
            with self.assertRaises(Exception):r.body_hash(cd,ident,data)
            self.assertEqual(len(cd.calls),1)
        cd=CD({});
        with self.assertRaises(Exception):r.body_hash(cd,dict(ident,loaderId='other'),data)
        self.assertEqual(cd.calls,[])
    def test_trusted_native_events(self):
        r=self.r;cat=dict(which='category',type='keydown',trusted=True)
        for mode in r.MODES:
            q=dict(which='quote',href=r.WANT,trusted=True,type='auxclick' if mode=='middle' else 'click',button=int(mode=='middle'),ctrl=mode=='ctrl',detail=0 if mode=='keyboard' else 1); keys=[dict(which='quote',type='keydown',trusted=True)] if mode=='keyboard' else []; events=[cat,*keys,q];self.assertTrue(r.events_ok(events,mode));self.assertFalse(r.events_ok([*events,q],mode));self.assertFalse(r.events_ok([cat,*keys,dict(q,trusted=False)],mode));self.assertFalse(r.events_ok([cat,*keys,dict(q,href=r.SELECTED)],mode))
    def test_first_trace_is_required_before_reading_bytes(self):
        r=self.r;url='http://127.0.0.1:52987'+r.WANT; target=url.split('#')[0];data=b'first';log=[]
        class CD:
            def send(self,k,args=None):
                log.append(k)
                if k=='Page.getFrameTree':return {'frameTree':{'frame':{'id':'p','loaderId':'first','url':url,'mimeType':'text/html'}}}
                self_check=(k=='Network.getResponseBody' and args=={'requestId':'first'});assert self_check;return {'body':'first','base64Encoded':False}
        class Trace:
            existing={'source'}
            def finish(self):return 'finished'
            def first_document(self,ids,u,n):
                assert ids==('p','first') and u==target and n==5;return dict(requestId='first',loaderId='first',frameId='p')
        cd=CD();tr=Trace();b=type('B',(),{'_sync':lambda self,x:x})();p=type('P',(),{'url':url})();receipt={};r.document(b,tr,cd,p,url,data,True,receipt);self.assertTrue(receipt['verified']);tr.existing={'p'};log.clear()
        with self.assertRaises(ValueError):r.document(b,tr,cd,p,url,data,True,{})
        self.assertNotIn('Network.getResponseBody',log)
    def test_import_gate(self):
        r=self.r; p=r.PINFILE; h=hashlib.sha256(p.read_bytes()).hexdigest(); q,w=r.inputs(h);self.assertEqual(q.WANT,r.WANT);self.assertTrue(callable(w.PopupTrace.first_document))
        for bad in ('',h.upper(),'0'*64):
            with self.assertRaises(Exception):r.inputs(bad)
    def test_matrix_cannot_pass_on_partial_or_indeterminate(self):
        r=self.r; good={k:{m:{'status':'pass'} for m in r.MODES} for k in ('original','candidate')};self.assertTrue(r.complete(good));wrong=copy.deepcopy(good);wrong['original']['ctrl']['status']='indeterminate';self.assertFalse(r.complete(wrong));del good['candidate']['keyboard'];self.assertFalse(r.complete(good));self.assertFalse(r.complete({}))
if __name__=='__main__':unittest.main(verbosity=2)
