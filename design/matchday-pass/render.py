"""Render fallback art from the standalone site's shipping Three.js venue.

Run from the repository after installing dependencies:
  uv run --with playwright --with pillow design/matchday-pass/render.py
Set CHROME_BIN to an installed Chromium browser if needed. Uses loopback only.
Use --proof to save small frames in the ignored .sites-runtime directory.
Use --flight to render the two native-format scrub films. FFmpeg must be on PATH.
"""
import argparse
import base64
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
import json
import os
from pathlib import Path
import subprocess
import tempfile
from threading import Thread

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / 'labs/matchday-pass'
ENTRY = Path(__file__).with_name('capture.ts')
PUBLIC = LAB / 'public'
STANDS = ('north', 'east', 'west')
SEATS = ('b11', 'b12', 'b14', 'c12', 'c13', 'c14', 'p01')
FLIGHT_SIZES = {'wide': (1600,900), 'tall': (720,1520)}
FLIGHT_FRAMES, FLIGHT_FPS = 504, 60

def inspect_flight(page, movie, orientation):
    width,height=FLIGHT_SIZES[orientation]
    frames=json.loads(subprocess.check_output([
        'ffprobe','-v','error','-select_streams','v:0','-show_frames',
        '-show_entries','frame=key_frame,best_effort_timestamp_time','-of','json',str(movie)
    ]))['frames']
    keyframes=[i for i,f in enumerate(frames) if f['key_frame']==1]
    if len(frames)!=FLIGHT_FRAMES or keyframes!=list(range(0,FLIGHT_FRAMES,5)):
        raise RuntimeError(f'Unexpected keyframe interval: {keyframes}')
    if any(abs(float(f['best_effort_timestamp_time'])-i/FLIGHT_FPS)>.00001 for i,f in enumerate(frames)):
        raise RuntimeError('The film has irregular presentation timestamps')
    atoms=[]
    with movie.open('rb') as container:
        while head:=container.read(8):
            size,name=int.from_bytes(head[:4],'big'),head[4:];atoms.append(name)
            if size<8:break
            container.seek(size-8,1)
    if atoms.index(b'moov')>atoms.index(b'mdat'):
        raise RuntimeError('The MP4 index must precede the movie data')
    sample_indices=(0,round((FLIGHT_FRAMES-1)*.43),FLIGHT_FRAMES-1)
    select='select='+'+'.join('eq(n\\,'+str(n)+')' for n in sample_indices)
    pixels=subprocess.check_output(['ffmpeg','-v','error','-i',str(movie),'-vf',select,
        '-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','pipe:1'])
    pitch=width*height*3
    if len(pixels)!=pitch*len(sample_indices):raise RuntimeError('Missing decoded film landmarks')
    differences={}
    for i,pose in enumerate(['walk/0','walk/1','overview']):
        raw=page.evaluate('args=>window.poster(...args)',[pose,width,height])
        reference=Image.open(BytesIO(base64.b64decode(raw.split(',',1)[1]))).convert('RGB')
        frame=Image.frombytes('RGB',(width,height),pixels[i*pitch:(i+1)*pitch])
        difference=sum(ImageStat.Stat(ImageChops.difference(reference,frame)).mean)/3
        differences[pose]=round(difference,2)
        if difference>10:raise RuntimeError(f'Film frame differs from model at {pose}: {difference:.2f}/255')
    print(f'{movie.name}: {len(keyframes)} keyframes, interval 5, front-loaded index; source-frame mean RGB differences {differences}',flush=True)

def render_flight(page, art, orientation):
    width, height = FLIGHT_SIZES[orientation]
    rate, buffer = ('18M','9M') if orientation=='wide' else ('12M','6M')
    target = art / f'walkout-{orientation}.mp4'
    with tempfile.TemporaryDirectory(prefix='harbour-flight-',dir=art) as temporary:
        movie = Path(temporary) / target.name
        command = ['ffmpeg','-hide_banner','-loglevel','error','-y',
                   '-f','image2pipe','-framerate',str(FLIGHT_FPS),'-c:v','mjpeg','-i','pipe:0',
                   '-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
                   '-an','-c:v','libx264','-preset','medium','-threads','4','-crf','22','-maxrate',rate,'-bufsize',buffer,
                   '-pix_fmt','yuv420p','-profile:v','high','-level:v','4.2','-g','5','-keyint_min','5',
                   '-sc_threshold','0','-bf','0','-movflags','+faststart','-map_metadata','-1',
                   '-color_range','tv','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',str(movie)]
        with subprocess.Popen(command,stdin=subprocess.PIPE) as encoder:
            try:
                for frame in range(FLIGHT_FRAMES):
                    fraction = frame / (FLIGHT_FRAMES-1)
                    data = page.evaluate('args => window.flightFrame(...args)',[fraction,width,height])
                    encoder.stdin.write(base64.b64decode(data.split(',',1)[1]))
                    if frame%42==0:
                        print(f'{orientation} {frame+1}/{FLIGHT_FRAMES}',flush=True)
            finally:
                encoder.stdin.close()
            if encoder.wait()!=0:
                raise RuntimeError(f'FFmpeg failed to encode {orientation}')
        probe = subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries',
             'stream=width,height,nb_frames,duration,has_b_frames,pix_fmt,r_frame_rate','-of','json',str(movie)],
             text=True,capture_output=True,check=True)
        info = json.loads(probe.stdout)['streams'][0]
        if (int(info['nb_frames']),info['width'],info['height'],info['has_b_frames']) != (FLIGHT_FRAMES,width,height,0):
            raise RuntimeError(f'Unexpected flight encoding: {info}')
        if info['pix_fmt']!='yuv420p' or info['r_frame_rate']!=f'{FLIGHT_FPS}/1':
            raise RuntimeError(f'Unexpected flight pixel format or frame rate: {info}')
        inspect_flight(page,movie,orientation)
        os.replace(movie,target)
        print(f'{target.name} {target.stat().st_size:,} bytes {info}',flush=True)

def package_js(target):
    script = "import('esbuild').then(({build})=>build({entryPoints:[process.argv[1]],bundle:true,format:'esm',target:'es2022',outfile:process.argv[2],define:{'import.meta.env.BASE_URL':JSON.stringify('/labs/matchday-pass/')}}))"
    subprocess.run(['node','--input-type=module','-e',script,str(ENTRY),str(target)],cwd=ROOT,check=True)

def plates(proof=False):
    if proof:
        yield from [
            ('overview','overview',1000,562),('bank/north','bank',1000,562),
            ('eye/north/b12','eye',1000,562),('walk/0','tunnel',1000,562),('walk/1','threshold',1000,562),
            ('bank/west','bank-phone',405,720),('eye/north/b14','restricted',1000,562),
        ]
        return
    yield 'overview','ground-plan',1600,900
    yield 'overview','ground-plan-phone',720,1280
    yield 'walk/0','tunnel',1600,900
    yield 'walk/1','pitchside',1600,900
    yield 'walk/0','tunnel-phone',720,1520
    yield 'walk/1','pitchside-phone',720,1520
    for s in STANDS:
        yield 'bank/'+s,'banks/'+s,1600,900
        yield 'bank/'+s,'banks/'+s+'-phone',720,1280
        for seat in SEATS:
            yield f'eye/{s}/{seat}',f'sightlines/{s}-{seat}',1600,900

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--proof',action='store_true');ap.add_argument('--only',nargs='+')
    ap.add_argument('--flight',action='store_true',help='Encode the scroll-linked H.264 films instead of still plates.')
    ap.add_argument('--inspect-flight',action='store_true',help='Verify the already-encoded films against their model poses.')
    ap.add_argument('--orientation',choices=('wide','tall','both'),default='both')
    args=ap.parse_args()
    art=ROOT/'.sites-runtime/matchday-model-proof' if args.proof else PUBLIC/'art'
    art.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='harbour-model-') as folder, sync_playwright() as pw:
        code=Path(folder)/'capture.js';package_js(code)
        class Files(BaseHTTPRequestHandler):
            def do_GET(self):
                if self.path=='/':
                    data=b'<meta charset="utf-8"><style>*{margin:0}</style><script type="module" src="/capture.js"></script>'
                    mime='text/html'
                elif self.path=='/capture.js':data=code.read_bytes();mime='text/javascript'
                elif self.path.startswith('/labs/matchday-pass/materials/'):
                    fn=PUBLIC/'materials'/Path(self.path).name
                    if not fn.is_file():return self.send_error(404)
                    data=fn.read_bytes();mime='image/vnd.radiance' if fn.suffix=='.hdr' else 'image/webp'
                elif self.path=='/favicon.ico':self.send_response(204);self.end_headers();return
                else:return self.send_error(404)
                self.send_response(200);self.send_header('Content-Type',mime)
                self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
            def log_message(self,*args):pass
        with ThreadingHTTPServer(('127.0.0.1',0),Files) as server:
            Thread(target=server.serve_forever,daemon=True).start()
            candidate=Path(os.environ.get('PROGRAMFILES','/'))/'Google/Chrome/Application/chrome.exe'
            chrome=os.environ.get('CHROME_BIN') or (str(candidate) if candidate.is_file() else None)
            browser=pw.chromium.launch(executable_path=chrome)
            try:
                page=browser.new_page();page.on('pageerror',lambda msg: print('Page error',msg,flush=True))
                page.goto(f'http://127.0.0.1:{server.server_port}/',timeout=120_000)
                page.wait_for_function('typeof window.poster==="function"',timeout=120_000)
                print('Built',page.evaluate('window.seatCount'),'physical seats',flush=True)
                if args.flight or args.inspect_flight:
                    for orientation in FLIGHT_SIZES if args.orientation=='both' else [args.orientation]:
                        if args.inspect_flight:
                            inspect_flight(page,PUBLIC/'art'/f'walkout-{orientation}.mp4',orientation)
                        else:
                            render_flight(page,PUBLIC/'art',orientation)
                    return
                for name,stem,w,h in plates(args.proof):
                    if args.only and stem not in args.only:continue
                    dest=art/(stem+'.webp');dest.parent.mkdir(parents=True,exist_ok=True)
                    data=page.evaluate('p=>window.poster(...p)',[name,w,h])
                    image=Image.open(BytesIO(base64.b64decode(data.split(',',1)[1]))).convert('RGB')
                    image.save(dest,quality=89,method=4)
                    print(stem,dest.stat().st_size,flush=True)
                print('Render stats',json.dumps(page.evaluate('window.stats()')),flush=True)
            finally:
                browser.close();server.shutdown()

if __name__=='__main__':
    main()
