"""Bake the approved Three.js RoomEnvironment into a lossless single-channel half-float texture."""
import argparse
import base64
import hashlib
import json
from array import array
from PIL import Image
import http.server
import threading
from functools import partial
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[2]

class Source(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def bake(chrome, report):
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Source,directory=str(ROOT/'node_modules/three')))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=chrome,args=['--enable-unsafe-swiftshader','--no-proxy-server'])
            page=browser.new_page()
            page.goto(f'http://127.0.0.1:{server.server_address[1]}/')
            page.add_script_tag(type='importmap',content='{"imports":{"three":"/build/three.module.js"}}')
            result=page.evaluate("""async()=>{
              const THREE=await import('/build/three.module.js');
              const {RoomEnvironment}=await import('/examples/jsm/environments/RoomEnvironment.js');
              const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
              renderer.toneMapping=THREE.ACESFilmicToneMapping;
              const generator=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
              const target=generator.fromScene(room,.04,.1,100,{size:128});
              const {width,height}=target,rgba=new Uint16Array(width*height*4),gray=new Uint16Array(width*height);
              renderer.readRenderTargetPixels(target,0,0,width,height,rgba);
              let maximum=0;
              for(let i=0;i<gray.length;i++){
                const light=rgba[i*4];maximum=Math.max(maximum,light);
                if(rgba[i*4+1]!==light || rgba[i*4+2]!==light)throw Error('Room lighting is no longer monochrome');
                gray[i]=light;
              }
              if(!maximum)throw Error('Empty light map');
              const bytes=new Uint8Array(gray.buffer);let binary='';
              for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
              target.dispose();room.dispose();generator.dispose();renderer.dispose();
              return {width,height,data:btoa(binary)};
            }""")
            browser.close()
    finally:
        server.shutdown();server.server_close()
    assert (result['width'],result['height'])==(384,512),result.keys()
    raw=base64.b64decode(result['data'])
    gray=array('H');gray.frombytes(raw)
    width,height=result['width'],result['height']
    # Store a lossless signed horizontal difference in two 8-bit channels. The
    # original half-floats are restored exactly, including HDR values above one.
    rgb=bytearray(len(gray)*3)
    for i,current in enumerate(gray):
        delta=current-(gray[i-1] if i%width else 0)
        encoded=(delta<<1)^(delta>>31)
        assert 0<=encoded<=65535
        rgb[3*i]=encoded&255;rgb[3*i+1]=encoded>>8
    out=ROOT/'src/assets/studio-room-128.webp'
    out.parent.mkdir(parents=True,exist_ok=True)
    Image.frombytes('RGB',(width,height),bytes(rgb)).save(out,lossless=True,method=6)
    packed=Image.open(out).convert('RGB').tobytes()
    restored=array('H')
    for i in range(len(gray)):
        encoded=packed[3*i]|packed[3*i+1]<<8
        value=(restored[-1] if i%width else 0)+((encoded>>1)^-(encoded&1))
        restored.append(value)
    assert restored.tobytes()==raw
    evidence=dict(width=width,height=height,source='Three.js RoomEnvironment, PMREM fromScene(.04,.1,100,{size:128})',
                  neutralTexels=len(gray),rgbChannelDifferences=0,decodedHalfFloatDifferences=0,
                  linearChannelSHA256=hashlib.sha256(raw).hexdigest(),assetSHA256=hashlib.sha256(out.read_bytes()).hexdigest(),bytes=out.stat().st_size)
    if report:report.parent.mkdir(parents=True,exist_ok=True);report.write_text(json.dumps(evidence,indent=2)+'\n',encoding='utf8')
    print(json.dumps(evidence))
if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__);cli.add_argument('--chrome');cli.add_argument('--report',type=Path)
    args=cli.parse_args();bake(args.chrome,args.report)
