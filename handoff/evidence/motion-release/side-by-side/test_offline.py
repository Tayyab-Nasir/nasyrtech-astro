"""No Chrome, sockets, subprocess serving, file fixtures or UI verdicts."""
import argparse,copy,io,json,subprocess,sys,unittest
from pathlib import Path
from unittest.mock import patch
from bs4 import BeautifulSoup
from PIL import Image
import replay as r
from visual_pair import changes,pixels,tile

class Controls(unittest.TestCase):
 def test_image_substitution_and_geometry(self):
    a=Image.new('RGB',(12,16));b=a.copy();b.putpixel((3,4),(201,25,19));p=pixels(a,b);self.assertEqual((p['changedPixels'],p['pixelsOver16'],p['boundsOver16']),(1,1,(3,4,4,5)));self.assertEqual(pixels(a,a)['changedPixels'],0)
    with self.assertRaises(ValueError):pixels(a,a.resize((11,16)))
    c={'anchor':{'rect':[1,2,8,10],'font':['Source','32px']},'images':[{'src':'/same','fit':'cover'}]};d=copy.deepcopy(c);d['anchor']['rect'][0]=6;d['anchor']['font'][0]='Other';d['images'][0]['src']='/different';d['images'][0]['fit']='fill';self.assertEqual({x['field'] for x in changes(c,d)},{'/anchor/rect/0','/anchor/font/0','/images/0/src','/images/0/fit'});self.assertFalse(changes(c,c));s=tile(a,b,'offline diagnostic');buf=io.BytesIO();s.save(buf,'PNG');self.assertEqual(Image.open(io.BytesIO(buf.getvalue())).size,(750,288))
 def test_six_sealed_documents_have_real_baseline_landmarks(self):
    root=Path(r.G.load(r.A.REF/'package.json')['visitor_assets']);self.assertEqual(list(r.STEPS),list(r.A.ROUTES));n=0
    for slug,path in r.A.ROUTES.items():
        dom=BeautifulSoup((root/path.strip('/')/'index.html').read_bytes(),'lxml');self.assertTrue(dom.select_one('.site-header'));self.assertTrue(dom.select_one('h1'))
        for name,sel,*_ in r.STEPS[slug]:
            if name in ('first-intro','assistant-open'):continue # mounted by live JS only
            with self.subTest(slug=slug,name=name):self.assertIsNotNone(dom.select_one(sel),sel);n+=1
    self.assertGreaterEqual(n,20)
 def test_refusals_before_target_or_browser(self):
    args=argparse.Namespace(source=r.G.ROOT/'motion-integration',package=r.G.ROOT/'example',revision=r.PIN,build_id='1'*64,port=59001,lock_wait=0);r.validate(args)
    for k,v in [('port',4873),('port',4871),('revision','xyz'),('build_id','F'*64),('build_id',r.A.INTERIM['buildId']),('source',r.G.ROOT/'site'),('package',Path('//host/share/remote'))]:
        with self.subTest(k=k),self.assertRaises(ValueError):r.validate(argparse.Namespace(**{**vars(args),k:v}))
    t=r.G.Target.__new__(r.G.Target);t.allowed={'/','/asset.png'};t.base='http://127.0.0.1:59001';t.routes={'/':'home'}
    self.assertTrue(t.permit(t.base,t.base+'/asset.png','GET'))
    for m,u in [('POST',t.base+'/'),('GET',t.base+'/api/config'),('GET',t.base+'/asset.png?x=1'),('GET',t.base.replace('59001','4873')+'/'),('GET','https://not-allowed.invalid/')]:self.assertFalse(t.permit(t.base,u,m))
 def test_incomplete_guard_never_accepted(self):
    good={'allowedMethods':{'GET':2},'socketAudit':[{}],'locks':[{'browserLock':{'acquired':'a','released':'b'}}]};self.assertTrue(r.guard_complete(good,1))
    for d in ({'socketAudit':[]},{'privateAPIRequests':['POST']},{'allowedMethods':{'POST':1}},{'locks':[]}):self.assertFalse(r.guard_complete({**good,**d},1))
 def test_js_grammar_all_predicates_no_navigation(self):
    scripts=[r.INSTALL,r.SNAP,r.WIT]+[r.predicate(x[3]) for plans in r.STEPS.values() for x in plans];res=subprocess.run(['node','-e',"for(const s of JSON.parse(require('fs').readFileSync(0,'utf8')))new (require('vm').Script)('('+s+')')"],input=json.dumps(scripts),text=True,capture_output=True);self.assertEqual(res.returncode,0,res.stderr)

if __name__=='__main__':unittest.main(verbosity=2)
