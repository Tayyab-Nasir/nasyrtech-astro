"""Independently recount the selected 69 archived R2 PNG pairs, and the mobile ring crop. No new capture."""
from collections import Counter
from pathlib import Path
import json,hashlib,uuid,shutil
from PIL import Image,ImageChops,ImageDraw,ImageFont
HERE=Path(__file__).resolve().parent; D=HERE.parents[1]; R=D/'integration-r2'; E=D.parent; SIDE=E/'side-by-side/runs'
C='4518c71d-f19b-46b4-bb31-5b9e4a12e320'; O='33df7552-9d30-4369-80c0-6bdca1d5d938'; REV='048d12980ee8e27a6464d7ff27761f911294d46f'; H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest(); J=lambda p:json.loads(p.read_bytes()); BOX=(53,449,222,496)

def metrics(left,right):
    assert left.size==right.size; chans=ImageChops.difference(left,right).split(); m=ImageChops.lighter(ImageChops.lighter(chans[0],chans[1]),chans[2]); h=m.histogram(); return (sum(h[1:]),sum(h[17:]),m.point(lambda c:255 if c>16 else 0).getbbox())
def apex(im):
    x0,y0,x1,y1=BOX; a=im.getchannel('R').crop(BOX);pix=a.load(); ys=[y for y in range(a.height) if any(pix[x,y]>65 for x in range(a.width))];assert ys;xv=[x+x0 for y in range(ys[0],ys[0]+3) for x in range(a.width) if pix[x,y]>65];return {'firstInkY':ys[0]+y0,'meanXFirst3Rows':round(sum(xv)/len(xv),2),'rangeX':[min(xv),max(xv)]}
def font(size):
    for a in ['C:/Windows/Fonts/segoeui.ttf','C:/Windows/Fonts/arial.ttf']:
        if Path(a).is_file():return ImageFont.truetype(a,size)
    return ImageFont.load_default()
def main():
    assert __debug__ and shutil.disk_usage(HERE).free>1342177280+16*1024**2
    ft=R/'visual-triage/independent-visual-triage.json'; tri=J(ft); assert tri['candidate']['sourceRevision']==REV;pub=J(SIDE/C/'comparison.json'); assert pub['uiApproval'] is None
    for item in tri['sources'].values():
        p=Path(item['path']).resolve(); assert p.is_relative_to(E) and H(p)==item['sha256']
    recs=tri['pairsInRetainedOrder'];assert len(recs)==len(pub['pairs'])==69 and len({r['key'] for r in recs})==69
    # Known threshold boundary and geometry control; a 16-level change must not count as >16.
    test=Image.new('RGB',(3,2));delta=test.copy();delta.putpixel((0,0),(16,0,0));delta.putpixel((2,1),(0,17,0));assert metrics(test,delta)==(2,1,(2,1,3,2))
    counts=Counter(); classcount=Counter(); important=[];imgs=[];points=[]; examples=[]
    for r,pair in zip(recs,pub['pairs']):
        assert pair['key']==r['key'] and not pair['issues'] and not pair['fieldDifferences'];files=r['files']; pictures=[]
        for i,file in enumerate(files[:3] if r['key']=='390/workflow/use-initial' else files[:2]):
            assert file['run']==(O if i==2 else C); root=(SIDE/file['run']).resolve(); fn=(root/file['shot']).resolve(); assert fn.is_relative_to(root) and H(fn)==file['sha256'];
            if i<2:assert file['shot']==pair['shots'][i]
            with Image.open(fn) as im:pictures.append(im.convert('RGB'))
        n,over,bounds=metrics(*pictures[:2]);pix=pair['pixels'];assert n==pix['changedPixels'] and over==pix['pixelsOver16'] and (list(bounds) if bounds else None)==pix['boundsOver16']
        counts[pair['outcome']]+=1
        if pair['outcome']=='observed-difference':classcount[r['classification']]+=1
        if r.get('classification')=='substantive captured-frame difference':important.append(r['key'])
        if len(pictures)==3:
            points=[apex(im) for im in pictures];assert points==r['localPixelEvidence']['apexCurrentRef_Candidate_EarlierRef'];imgs=[im.crop((40,426,236,677)) for im in pictures];examples=files[:3]
    assert dict(counts)=={k:v for k,v in pub['counts'].items() if v} and dict(classcount)==tri['classificationCounts'] and len(important)==6;assert len(imgs)==3
    out=HERE/'runs'/str(uuid.uuid4());out.mkdir(parents=True,exist_ok=False);view=Image.new('RGB',(670,365),'#14171e');draw=ImageDraw.Draw(view);draw.text((12,7),'Workflow: first Customer support frame at 390 px',font=font(21),fill='white');
    for idx,label,xx in [(0,'Original',12),(2,'Original, other run',232),(1,'Astro',452)]:
        draw.text((xx,44),label,font=font(16),fill='#e6edf5');view.paste(imgs[idx],(xx,76));draw.text((xx,331),'Ring tip x: %.2f px'%points[idx]['meanXFirst3Rows'],font=font(15),fill='#e6edf5')
    picture=out/'workflow-entry.png';view.save(picture)
    with Image.open(picture) as im:im.verify()
    res={'scope':'Existing normal-motion screenshots only. Recomputed counts/positions; not an animation trajectory, UI approval or speed result.','revision':REV,'visualRun':C,'otherOriginalRun':O,'classificationSourceSha256':H(ft),'pairs':len(recs),'counts':pub['counts'],'unmatched':pub['counts']['unmatched'],'classificationOfDifferences':dict(classcount),'substantive':important,'ringMobile':{'files':examples,'originalCandidateEarlierOriginal':points,'method':'uppermost three rows, R>65 in [53,449,222,496] without image registration','clockRecorded':False},'cropSha256':H(picture),'next':'Measure one matched real scroll into Customer support, rather than assuming all differences are timing.'}; (out/'receipt.json').write_text(json.dumps(res,indent=2)+'\n',encoding='utf8');print('RESULT',out/'receipt.json');print('CROP',picture); print('VISUAL',len(recs),dict(counts),dict(classcount),'MOBILE RING',points)
if __name__=='__main__':main()
