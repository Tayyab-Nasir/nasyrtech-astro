"""Offline controls; never create a browser, connection, listener or output file."""
import copy,unittest
from pathlib import Path
from PIL import Image,ImageDraw
import photo_operator as op


def state(right=1081,dt=1):
    return dict(ready=True,at=dt,scrollY=3917,viewport=[1440,900,1],motion='on',normal=True,local=True,route='/',focusOK=True,selectedCount=1,expandedCount=1,visible=True,active='websites-ecommerce',detail='service-copy-websites-ecommerce',expanded='true',source=op.SRC,natural=[792,445],gallery=[58,72,1325,571],panel=[118,73,right-117,569],clip=[178,73,right-178,569],image=[178,73,right-178,569],caption=[190,570,right-202,58],rails=[[x,float(i==1)] for i,x in enumerate([58,118]+[right+1+i*60 for i in range(5)])],paint=['cover','50% 50%','matrix(1, 0, 0, 1, 0, 0)','center','1','none','1','none'],effect=[False,False,False,0],running=[])

def screen(right=1081,tint=False):
    im=Image.new('RGB',(1440,900),op.PAPER);d=ImageDraw.Draw(im);d.rectangle((118,73,177,641),fill=op.BLUE);d.rectangle((178,73,right-1,641),fill='#9d5544' if tint else '#665544');
    for i in range(5):d.line((right+i*60,73,right+i*60,641),fill=op.LINE)
    return im

class Controls(unittest.TestCase):
    def test_same_and_shifted_paint(self):
        for right in (1078,1081,1084):
            self.assertEqual(op.edges(screen(right)),(178,right));self.assertTrue(op.paint_matches(state(right),op.edges(screen(right))))
        self.assertFalse(op.paint_matches(state(1081),op.edges(screen(1078))));self.assertEqual(op.raw(screen(),screen())['pixelsOver16'],0)
    def test_stability(self):
        base=state();future=state(dt=2);self.assertTrue(op.stable([base,future]));self.assertFalse(op.stable([base,base]));self.assertFalse(op.stable([base,state(1084,2)]))
        for k,v in [('running',['transform']),('active','branding'),('visible',False),('motion','off'),('source','/wrong.webp')]:
            x=copy.deepcopy(future);x[k]=v;self.assertFalse(op.stable([base,x]),k)
        x=copy.deepcopy(future);x['rails'][1][1]=.92;self.assertFalse(op.stable([base,x]));x=copy.deepcopy(future);x['image'][0]+=.3;self.assertFalse(op.stable([base,x]))
    def test_two_pairs_rule(self):
        def pair(a,b,tint=False):return op.pair_result(state(a),state(b),op.edges(screen(a)),op.edges(screen(b)),op.raw(screen(a),screen(b,tint)))
        same=pair(1081,1081);shift=pair(1081,1084);opposite=pair(1081,1078);color=pair(1081,1081,True)
        self.assertEqual(op.disposition([same,same]),'no-material-trigger');self.assertEqual(op.disposition([shift,shift]),'repeatable-material-trigger');self.assertEqual(op.disposition([color,color]),'repeatable-material-trigger');self.assertEqual(op.disposition([shift,opposite]),'inconsistent');self.assertEqual(op.disposition([same,shift]),'inconsistent');self.assertEqual(op.disposition([same,None]),'unmatched')
    def test_frozen_negative(self):
        old=Path(__file__).resolve().parents[2]/'side-by-side/runs/3a83b956-1959-427e-a0b0-5d4ae53d8a10';ims=[Image.open(old/f'{role}-1440/home-service-selected.png').convert('RGB') for role in ('reference','scratch')];self.assertEqual([op.edges(im) for im in ims],[(178,1078),(178,1081)]);self.assertFalse(op.paint_matches(state(1081),op.edges(ims[0])));self.assertEqual(op.raw(*ims)['pixelsOver16'],52226)
    def test_unlisted_and_historical_selection(self):
        for name in ('http://127.0.0.1:1','repair-5aabe04','legacy','unregistered'):
            with self.assertRaises(Exception):op.selection(name)
        self.assertEqual(op.selection('repair-6725852').port,52986)
    def test_resumed_frozen_control(self):
        runs=op.HERE.parents[1]/'side-by-side/runs';uids=('3a83b956-1959-427e-a0b0-5d4ae53d8a10','33df7552-9d30-4369-80c0-6bdca1d5d938');a,b,c=[Image.open(runs/u/f'{k}-1440/home-service-selected.png').convert('RGB') for u,k in ((uids[0],'reference'),(uids[1],'reference'),(uids[1],'scratch'))];self.assertEqual(op.R.pixels(a,b)['pixelsOver16'],0);self.assertEqual(op.R.pixels(b,c)['pixelsOver16'],96261);self.assertEqual(op.raw(b,c)['pixelsOver16'],71334);self.assertEqual([op.bezel(x) for x in (a,b,c)],[672,672,675]);self.assertEqual(op.edges(c),(180,1081));self.assertFalse(op.paint_matches(state(),op.edges(c)))
    def test_sparse_bezel_and_missing_paint(self):
        ims=[screen() for _ in range(2)]
        for i,im in enumerate(ims):ImageDraw.Draw(im).rectangle((672+i*2,295,678+i*2,405),fill='#111111')
        m=op.raw(*ims);self.assertLess(m['fractionOver16'],.01);dx=op.bezel(ims[1])-op.bezel(ims[0]);p=op.pair_result(state(),state(),op.edges(ims[0]),op.edges(ims[1]),m,dx);self.assertEqual(op.disposition([p,p]),'repeatable-material-trigger')
        with self.assertRaises(op.Cue):op.bezel(screen())
        with self.assertRaises(op.Cue):op.edges(Image.new('RGB',(1440,900)))
if __name__=='__main__':unittest.main(verbosity=2)
