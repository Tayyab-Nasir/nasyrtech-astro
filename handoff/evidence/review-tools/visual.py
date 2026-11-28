"""Pair the pinned original with a lab capture. Offline; never edits a capture."""
import argparse
import csv
from collections import Counter
from html import escape as esc
import json
from pathlib import Path
import sys
from PIL import Image, ImageChops, __version__ as pillow_version
from common import CSV_HASH, LAB, PIN, ROUTES, href, inside, ishash, local, output, readj, sha, writej

NOTICE = ('Same route, viewport and named cue do not synchronize video, WebGL, intro, scrolling, or text-reveal frames. '
          'Every decoded pixel is counted; no masks, thresholds, cropping, realignment or animation waivers. '
          'Static-watch rectangles are review prompts, not proof of a static background. Pixel identity is not design parity.')
CONTROL = ('/contact/', 390, '02-settled-hero')


def index(root):
    manifest = inside(root, 'screenshots.csv')
    with manifest.open(encoding='utf-8-sig', newline='') as f:
        r = csv.DictReader(f)
        required = {'path','slug','widthCSS','heightCSS','dpr','name','cue','file','sha256','bytes'}
        if not required <= set(r.fieldnames or []):
            raise ValueError('Invalid screenshots.csv header')
        rows, files, issues = {}, set(), []
        for i, v in enumerate(r, 2):
            k = (v['path'], int(v['widthCSS']), v['name'])
            p = inside(root, v['file'])
            if p.suffix.lower() != '.png' or not v['file'].startswith('visual/'):
                raise ValueError(f'Not a lab PNG at CSV line {i}')
            if k in rows or p in files:
                issues.append(f'Duplicate key or reused file at line {i}: {k}')
            if k not in rows:
                rows[k] = (v,p)
            files.add(p)
        for p in sorted((root/'visual').rglob('*.png')):
            if p.resolve() not in files:
                issues.append('Unindexed PNG: '+p.relative_to(root).as_posix())
        return rows, issues


def checked(row, p):
    if not ishash(row['sha256']) or not p.is_file() or p.stat().st_size != int(row['bytes']) or sha(p) != row['sha256']:
        raise ValueError('Missing PNG or manifest length/SHA mismatch: '+row['file'])
    with p.open('rb') as f:
        header=f.read(26)
    if len(header)!=26 or header[:8]!=b'\x89PNG\r\n\x1a\n' or header[24]>8:
        raise ValueError('Expected a single <=8-bit/channel PNG: '+row['file'])
    with Image.open(p) as im:
        if im.format != 'PNG' or im.n_frames!=1 or im.size != (int(row['widthCSS']),int(row['heightCSS'])):
            raise ValueError('Unexpected CSS raster dimensions/format: '+row['file'])
        return im.convert('RGBA')


def context(row, p):
    result={k:row.get(k) or None for k in ('cue','beforeMs','afterMs','phaseTimingNote','pngWrittenUTC','startedUTC','intro','shellMotion','fontStatus')}
    result['sidecar_present']=p.with_suffix('.json').is_file()
    if result['sidecar_present']:
        m=readj(p.with_suffix('.json'))
        if (m.get('sha256') is not None and m['sha256']!=row['sha256']) or (m.get('name') is not None and m['name']!=row['name']):
            raise ValueError('Phase sidecar does not match CSV: '+row['file'])
        for k in ('before','after'):
            q=m.get(k) or {}
            result[k]={n:q.get(n) for n in ('timingMs','scrollY','playingAnimations','motionReduced','fonts')}
            result[k]['media_times']=[{'tag':v.get('element',{}).get('tag'),'currentTime':v.get('currentTime'),'paused':v.get('paused')} for v in q.get('visibleMedia',[])]
    return result


def watch(k, size):
    # Measured in CSS raster pixels, independently of candidate positions. Deliberately small, non-exhaustive.
    w,h=size
    if k[2].startswith(('01-','02-')):
        return [('top-left brand/header or intro label', (0,0,min(260, w//2),min(64,h)))]
    return [('section reading column / copy or controls', (int(.04*w),int(.14*h),int(.48*w),int(.38*h)))]


def full_diff(a,b):
    if a.size!=b.size:
        raise ValueError('Cannot compare different raster dimensions')
    channels=ImageChops.difference(a,b).split()
    maximum=ImageChops.lighter(ImageChops.lighter(channels[0],channels[1]),ImageChops.lighter(channels[2],channels[3]))
    mask=maximum.point([0]+[255]*255)
    return mask, mask.histogram()[255], mask.getbbox()


def make_gallery(out, report):
    s=report['counts']; parts=['<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src \'self\' file:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>Offline visual review</title><style>body{font:16px system-ui;max-width:1350px;margin:auto;padding:1rem;color:#222}article{border-top:1px solid #999;padding:1rem 0}.pair{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}.pair img,.blend img{width:100%;height:auto;display:block}.blend{display:grid;max-width:50%}.blend img{grid-area:1/1}.blend img+img{opacity:.5}figure{margin:0}figcaption{font-weight:bold}summary{cursor:pointer}code{overflow-wrap:anywhere}.alert{color:#8c2116}p{max-width:100ch}nav a{margin-right:1rem}</style>',
        '<h1>Offline visual review</h1><p><strong>'+esc(report['result'])+'</strong> · '+esc(report['mode'])+'</p><p>'+esc(NOTICE)+'</p>',
        f"<p>{s['compared']}/{s['expected']} pairs measured · {s['changed_pairs']} changed · {s['changed_pixels']:,} different pixels · {s['static_watch_flags']} static-watch flags · {s['coverage_issues']} input/coverage issues.</p>",
        '<p>Two originals are linked directly on the self-control; nothing is copied. Click an image for native resolution. The optional blend is 50% candidate over baseline. White in an exact diff map = changed pixel; black = unchanged.</p>',
        '<nav>'+''.join('<a href="#'+slug+'">'+slug+'</a>' for slug in ROUTES)+'</nav>']
    for issue in report['issues']:
        parts.append('<p class="alert">'+esc(issue)+'</p>')
    previous=None
    for r in report['pairs']:
        if r['slug']!=previous:
            previous=r['slug'];parts.append('<h2 id="'+esc(previous)+'">'+esc(previous)+'</h2>')
        title=f"{r['path']} · {r['widthCSS']} CSS px · {r['phase']}"
        parts.append('<article><h3>'+esc(title)+'</h3>')
        if r['state'] in ('missing','invalid'):
            parts.append('<p class="alert">'+esc(r['state']+': '+r['reason'])+'</p></article>');continue
        def image(src,alt):return '<img loading="lazy" decoding="async" src="'+esc(src,quote=True)+'" alt="'+esc(alt,quote=True)+'">'
        def figure(src,label):return '<figure><figcaption>'+label+'</figcaption><a href="'+esc(src,quote=True)+'">'+image(src,label+' '+title)+'</a></figure>'
        a,b=r['baseline_href'],r['candidate_href'];parts.append('<div class="pair">'+figure(a,'Baseline')+figure(b,'Candidate / control')+'</div>')
        parts.append(f"<p><b>{r['changed_pixels']:,} / {r['pixel_count']:,}</b> pixels changed; bounding box (left, top, right, bottom; exclusive ends): {esc(str(r['bbox']))}. Static watch: {esc(str(r['watch'][0]['changed_pixels']))} changed in {esc(r['watch'][0]['label'])}.</p>")
        ca,cb=r['capture']['baseline'],r['capture']['candidate'];parts.append('<p>Cue: '+esc(ca['cue'] or 'unknown')+'; capture bracket (baseline / candidate, ms): '+esc(f"{ca['beforeMs']}–{ca['afterMs']} / {cb['beforeMs']}–{cb['afterMs']}")+'. None = unrecorded.</p>')
        if r['diff_href']:parts.append('<p class="alert"><a href="'+r['diff_href']+'">Exact binary diff map</a> · compare at native resolution.</p>')
        parts.append('<details><summary>Show 50/50 overlay</summary><div class="blend">'+image(a,'Baseline layer')+image(b,'Candidate layer')+'</div></details></article>')
    (out/'index.html').write_text(''.join(parts)+'</html>\n',encoding='utf-8')


def run(args):
    cand=local(args.candidate); base=local(LAB)
    out=output(args.out,[base,cand]);
    try:return evaluate(args,cand,base,out)
    except (OSError,ValueError,KeyError,TypeError,csv.Error) as err:
        msg=str(err);writej(out/'report.json',{'schema':1,'result':'BLOCKED','exit_code':2,'issues':[msg],'notice':NOTICE,'baseline_commit':PIN});(out/'index.html').write_text('<!doctype html><meta charset="utf-8"><h1>Visual review blocked</h1><p>'+esc(msg)+'</p><p>'+esc(NOTICE)+'</p>',encoding='utf8');print('BLOCKED:',msg,file=sys.stderr);return 2


def evaluate(args,cand,base,out):
    issues=[]
    if sha(base/'screenshots.csv')!=CSV_HASH or readj(base/'origin.json')['referenceCommit']!=PIN:
        raise ValueError('Frozen baseline identity/manifest changed')
    if args.one_pixel_control and cand!=base:raise ValueError('The isolated pixel control must use the original as both inputs')
    a,ai=index(base); b,bi=index(cand);issues.extend(ai+bi)
    if len(a)!=72:raise ValueError('Pinned manifest coverage is not 72')
    keys=sorted(a,key=lambda k:(list(ROUTES.values()).index(k[0]),k[1],k[2]))
    for k in sorted(b.keys()-a.keys()):issues.append('Extra candidate key: '+repr(k))
    result=[]; counts=Counter(expected=len(keys),candidate_keys=len(b),compared=0,changed_pairs=0,changed_pixels=0,static_watch_flags=0,total_pixels=0,encoded_identical=0,missing=0,invalid=0)
    mutation=None
    for k in keys:
        ar,ap=a[k]; rec={'path':k[0],'slug':ar['slug'],'widthCSS':k[1],'heightCSS':int(ar['heightCSS']),'dpr':float(ar['dpr']),'phase':k[2]};result.append(rec)
        if k not in b:
            msg='Missing candidate key '+repr(k);issues.append(msg);rec.update(state='missing',reason=msg);counts['missing']+=1;continue
        br,bp=b[k]
        try:
            for n in ('slug','cue','heightCSS','dpr'):
                same=(float(ar[n])==float(br[n])) if n in ('heightCSS','dpr') else (ar[n]==br[n]);
                if not same:raise ValueError(f'{n} differs: {ar[n]!r} versus {br[n]!r}')
            x=checked(ar,ap); y=x if ap==bp and ar['sha256']==br['sha256'] and ar['bytes']==br['bytes'] else checked(br,bp)
            ca=context(ar,ap);cb=ca if ap==bp else context(br,bp)
            encoded=ar['sha256']==br['sha256'];bh=br['sha256'];wc=watch(k,x.size)
            if args.one_pixel_control and k==CONTROL:
                y=x.copy();point=(30,26);old=y.getpixel(point);new=tuple(255-i for i in old[:3])+(old[3],);y.putpixel(point,new)
                bp=out/'fixture-one-pixel.png';y.save(bp);bh=sha(bp);encoded=False
                with Image.open(bp) as check:y=check.convert('RGBA')
                mutation={'key':list(k),'xy':point,'before_RGBA':old,'after_RGBA':new,'artifact':bp.name,'sha256':bh}
            n=0;bb=None;mask=None;diff=None
            if not encoded:
                mask,n,bb=full_diff(x,y)
                if n:
                    name=f"{ar['slug']}-{k[1]}-{k[2]}-diff.png"; diffdir=out/'diff';diffdir.mkdir(exist_ok=True);target=inside(diffdir,name);mask.convert('1').save(target);diff=href(target,out)
            watches=[{'label':label,'bbox':box,'changed_pixels':mask.crop(box).histogram()[255] if mask is not None else 0} for label,box in wc]
            pixels=x.width*x.height;counts.update(compared=1,changed_pairs=int(bool(n)),changed_pixels=n,total_pixels=pixels,encoded_identical=int(encoded),static_watch_flags=int(any(v['changed_pixels'] for v in watches)))
            rec.update(state='different' if n else 'pixel-identical',baseline_href=href(ap,out),candidate_href=href(bp,out),baseline_sha256=ar['sha256'],candidate_sha256=bh,encoded_identical=encoded,pixel_count=pixels,changed_pixels=n,changed_fraction=n/pixels,bbox=bb,watch=watches,diff_href=diff,capture={'baseline':ca,'candidate':cb})
        except (OSError,ValueError,KeyError,TypeError) as exc:
            msg=f'{k}: {exc}';issues.append(msg);counts['invalid']+=1;rec.update(state='invalid',reason=msg)
    counts['coverage_issues']=len(issues); counts['identical_pairs']=counts['compared']-counts['changed_pairs'];code=2 if issues else int(bool(counts['changed_pairs']))
    label=('INCOMPLETE / INVALID','REVIEW REQUIRED','NO PIXEL DIFFERENCES')[0 if code==2 else 1 if code==1 else 2]
    coverage={slug:{str(w):{'expected':[k[2] for k in keys if k[:2]==(route,w)],'compared':[r['phase'] for r in result if (r['path'],r['widthCSS'])==(route,w) and r['state'] in ('different','pixel-identical')]} for w in (390,768,1440)} for slug,route in ROUTES.items()}
    report={'schema':1,'mode':'synthetic one-pixel control' if args.one_pixel_control else ('original self-pair' if base==cand else 'baseline vs candidate capture'),'result':label,'exit_code':code,'baseline_commit':PIN,'baseline_manifest_sha256':CSV_HASH,'candidate_manifest_sha256':sha(cand/'screenshots.csv'),'baseline_input':str(base),'candidate_input':str(cand),'counts':dict(counts),'issues':issues,'coverage':coverage,'pairs':result,'control':mutation,'notice':NOTICE,'algorithm':'Exact decoded RGBA (including alpha), any nonzero channel; CSS raster; exclusive bounding boxes. PNG encoding, metadata and ICC transformations are not design equivalence.','pillow':pillow_version,'python':sys.version.split()[0]}
    writej(out/'report.json',report);make_gallery(out,report);print(label, json.dumps(dict(counts),sort_keys=True));print(out/'index.html');return code


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--candidate',required=True,help='Lab folder containing screenshots.csv and visual/');parser.add_argument('--out',required=True);parser.add_argument('--one-pixel-control',action='store_true',help='Isolated test only: invert one pixel of original contact/390/settled; never edits original')
    try:sys.exit(run(parser.parse_args()))
    except (OSError,KeyError,ValueError,TypeError) as err:print('BLOCKED:',err,file=sys.stderr);sys.exit(2)
