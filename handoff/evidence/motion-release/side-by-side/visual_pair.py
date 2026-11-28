"""Pure comparison. No browser, network, release decisions or filesystem writes."""
import math
from PIL import Image, ImageChops, ImageStat, ImageDraw

SIZES={390:(844,2),768:(1024,2),1440:(900,1)}
PIN='3c86c359a943b0aaedd5ce59b186818ca914fb12'
# All units in geometry are CSS pixels. The sampled films are 24fps; we do not claim frame identity.
FRAME=4.0
FRAME_WINDOW=.25

def alignment(left,right):
    errors=[]
    for s in (left,right):
        if not s or s.get('word')!='inspire' or not s.get('playing') or not s.get('framesAdvanced') or not s.get('source'):
            errors.append('complete word / live playback not witnessed');continue
        a,b=s.get('preFrame'),s.get('postFrame')
        if not all(type(x) in (int,float) and math.isfinite(x) for x in (a,b)) or not FRAME-.045<=a<=b<=FRAME+FRAME_WINDOW:
            errors.append('decoded-film bracket outside declared window')
    if left and right and left.get('source')!=right.get('source'):errors.append('different film source')
    if not errors and max(left['postFrame'],right['postFrame'])-min(left['preFrame'],right['preFrame'])>FRAME_WINDOW:errors.append('pair spans too many film frames')
    return list(dict.fromkeys(errors))

def pixels(left,right):
    if left.size!=right.size:raise ValueError('unequal raster dimensions; no resizing to hide mismatch')
    diff=ImageChops.difference(left.convert('RGB'),right.convert('RGB'));r,g,b=diff.split();peak=ImageChops.lighter(r,ImageChops.lighter(g,b));hist=peak.histogram();n=sum(hist)
    return {'size':list(left.size),'changedPixels':n-hist[0],'pixelsOver16':sum(hist[17:]),'fractionOver16':round(sum(hist[17:])/n,7),'meanAbsRGB':round(sum(ImageStat.Stat(diff).mean)/3,4),'boundsOver16':peak.point(lambda x:255 if x>16 else 0).getbbox()}

def changes(a,b,path=''):
    out=[]
    if type(a)!=type(b) and not (type(a) in (float,int) and type(b) in (float,int)):return [{'field':path,'reference':a,'candidate':b}]
    if isinstance(a,dict):
        for k in sorted(set(a)|set(b)):
            if k not in a or k not in b:out.append({'field':path+'/'+k,'reference':a.get(k),'candidate':b.get(k)})
            else:out+=changes(a[k],b[k],path+'/'+k)
    elif isinstance(a,(list,tuple)) and len(a)==len(b):
        for i,(x,y) in enumerate(zip(a,b)):out+=changes(x,y,path+'/'+str(i))
    elif type(a) in (float,int) and type(b) in (float,int):
        if abs(a-b)>1:out.append({'field':path,'reference':a,'candidate':b,'delta':round(b-a,3)})
    elif a!=b:out.append({'field':path,'reference':a,'candidate':b})
    return out

def tile(left,right,label,matched=True):
    sheet=Image.new('RGB',(750,288),'#f4f3ef');draw=ImageDraw.Draw(sheet);draw.text((6,3),label,fill='black');pics=[left,right,None]
    if matched and left is not None and right is not None and left.size==right.size:pics[2]=ImageChops.difference(left.convert('RGB'),right.convert('RGB')).point(lambda x:min(255,3*x))
    for i,(im,name) in enumerate(zip(pics,['REFERENCE','CANDIDATE','ABS DIFFERENCE x3'])):
        x=250*i;draw.text((x+6,21),name,fill='black')
        if im is None:draw.text((x+6,90),'NO MATCHED IMAGE',fill='#9a2030');continue
        t=im.copy();t.thumbnail((244,240),Image.Resampling.LANCZOS);sheet.paste(t,(x+(250-t.width)//2,43))
    return sheet
