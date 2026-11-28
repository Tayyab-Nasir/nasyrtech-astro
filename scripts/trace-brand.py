"""Trace the supplied logo alpha into editable 3D contours; never modify the PNG."""
from PIL import Image
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
IMAGE = Image.open(ROOT / 'public/images/nasyrtech-logo.png').getchannel('A')

def area(points):
    return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(points, points[1:]+points[:1]))/2

def simplify(points, tolerance=.7):
    if len(points)<3: return points
    a,b=points[0],points[-1]
    dx,dy=b[0]-a[0],b[1]-a[1]
    denom=(dx*dx+dy*dy)**.5
    distances=[abs(dy*p[0]-dx*p[1]+b[0]*a[1]-b[1]*a[0])/denom if denom else ((p[0]-a[0])**2+(p[1]-a[1])**2)**.5 for p in points]
    index=max(range(len(points)),key=distances.__getitem__)
    if distances[index]<=tolerance:return [a,b]
    return simplify(points[:index+1],tolerance)[:-1]+simplify(points[index:],tolerance)

def trace(box,size):
    im=IMAGE.crop(box).resize(size,Image.Resampling.LANCZOS)
    w,h=im.size
    pixels=im.load()
    filled=lambda x,y:0<=x<w and 0<=y<h and pixels[x,y]>=128
    edges={}
    def edge(a,b):edges.setdefault(a,[]).append(b)
    for y in range(h):
        for x in range(w):
            if not filled(x,y):continue
            if not filled(x,y-1):edge((x,y),(x+1,y))
            if not filled(x+1,y):edge((x+1,y),(x+1,y+1))
            if not filled(x,y+1):edge((x+1,y+1),(x,y+1))
            if not filled(x-1,y):edge((x,y+1),(x,y))
    loops=[]
    while edges:
        start=next(iter(edges));points=[start];point=start
        while True:
            nxt=edges[point].pop()
            if not edges[point]:del edges[point]
            points.append(nxt);point=nxt
            if point==start:break
        signed=area(points[:-1])
        if abs(signed)>6:
            mid=len(points)//2
            simple=simplify(points[:mid+1])[:-1]+simplify(points[mid:])[:-1]
            loops.append({'hole':signed<0,'points':[[round(x/w,5),round(1-y/h,5)] for x,y in simple]})
    return loops

data={'symbol':trace((488,145,1048,670),(280,263)),'lettering':trace((65,677,1475,942),(705,133))}
target=ROOT/'src/brand-contours.ts'
target.write_text('// Generated from the owner-supplied PNG alpha by scripts/trace-brand.py.\nexport type BrandContour = { hole: boolean; points: [number, number][] };\nexport const brandContours: { symbol: BrandContour[]; lettering: BrandContour[] } = '+json.dumps(data,separators=(',',':'))+';\n',encoding='utf8')
print({key:{'contours':len(value),'points':sum(len(x['points']) for x in value)} for key,value in data.items()})
