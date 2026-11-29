import { ACESFilmicToneMapping, PMREMGenerator, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// The same emitted ES module can run on the isolated rendering worker or locally.
export const roomModule=import.meta.url;
export function buildRoom(gl:WebGLRenderer){
  const generator=new PMREMGenerator(gl),room=new RoomEnvironment();
  try{return generator.fromScene(room,.04,.1,100,{size:128});}
  finally{room.dispose();generator.dispose();}
}
export type RoomPixels={width:number;height:number;pixels:Uint16Array<ArrayBuffer>};
if(typeof self!=='undefined' && typeof document==='undefined'){
  self.onmessage=()=>{
    let renderer:WebGLRenderer|undefined;
    try{
      renderer=new WebGLRenderer({canvas:new OffscreenCanvas(1,1),alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.toneMapping=ACESFilmicToneMapping;
      const target=buildRoom(renderer);
      try{
        const {width,height}=target,pixels=new Uint16Array(width*height*4);
        renderer.readRenderTargetPixels(target,0,0,width,height,pixels);
        self.postMessage({width,height,pixels}, {transfer:[pixels.buffer]});
      }finally{target.dispose();}
    }catch{self.postMessage(null);}
    finally{renderer?.dispose();renderer?.forceContextLoss();}
  };
}
