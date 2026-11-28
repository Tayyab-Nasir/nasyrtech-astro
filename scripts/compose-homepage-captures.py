"""Retain full-width source views; join their settled middle bands into a disclosed composite."""
from pathlib import Path
from PIL import Image, ImageDraw
import json

root = Path(__file__).resolve().parents[1]
for name in ['cybertruck', 'cdrc', 'fastestvpn', 'zoox']:
    folder = root / 'assets' / 'project-captures' / name
    capture = json.loads((folder / 'capture.json').read_text())
    frames = capture['frames']
    unique = {f['y']: f for f in frames}
    ordered = sorted(unique.values(), key=lambda f: f['y'])
    first = Image.open(folder / 'frames' / ordered[0]['file']).convert('RGB')
    width, height = first.size
    scale = height / capture['viewport']['height']
    start = ordered[0]['y']
    end = ordered[-1]['y'] + capture['viewport']['height']
    composite = Image.new('RGB', (width, round((end-start)*scale)), '#ffffff')
    # The midpoint is below sticky navigation and allows entering text to settle.
    boundaries = [start] + [(a['y']+b['y'])/2+360 for a,b in zip(ordered, ordered[1:])] + [end]
    for i, frame in enumerate(ordered):
        top, bottom = max(start,boundaries[i]), min(end,boundaries[i+1])
        image = Image.open(folder / 'frames' / frame['file']).convert('RGB')
        source_top = max(0, round((top-frame['y'])*scale))
        target_top = round((top-start)*scale)
        rows = min(height-source_top, round((bottom-top)*scale))
        composite.paste(image.crop((0,source_top,width,source_top+rows)), (0,target_top))
    composite.save(folder / 'full-homepage.jpg', quality=91, optimize=True)
    first.save(folder / 'opening.jpg', quality=92, optimize=True)
    sheet = Image.new('RGB', (960, 570), '#e8e8e5')
    draw = ImageDraw.Draw(sheet)
    for i, fraction in enumerate([0,.2,.4,.6,.8,1]):
        frame = frames[round((len(frames)-1)*fraction)]
        thumb=Image.open(folder/'frames'/frame['file']).convert('RGB')
        thumb.thumbnail((470,264))
        x,y=(i%2)*480,(i//2)*190
        thumb.thumbnail((470,166))
        sheet.paste(thumb,(x,y+20)); draw.text((x+5,y+4),f"{name} / frame {frame['file']} / scroll {frame['y']}",fill='#111111')
    sheet.save(folder / 'contact-sheet.jpg', quality=90)
    capture['pixelDimensions']={'width':width,'height':height}
    capture['completeImage']={'file':'full-homepage.jpg','method':'Full-width scroll-sequence composite using overlapping viewport middle bands','startY':start,'endY':end,'width':width,'height':composite.height}
    (folder / 'capture.json').write_text(json.dumps(capture,indent=2))
    print(name, len(frames), first.size, composite.size)
