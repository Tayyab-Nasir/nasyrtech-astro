import { CubeUVReflectionMapping, DataTexture, HalfFloatType, LinearFilter, LinearSRGBColorSpace, RGBAFormat, type WebGLRenderer } from 'three';
import { buildRoom, roomModule, type RoomPixels } from './brand-room';

let shared:Promise<RoomPixels|null>|undefined;
function prepareRoom():Promise<RoomPixels|null> {
  if(typeof OffscreenCanvas==='undefined' || typeof Worker==='undefined')return Promise.resolve(null);
  return shared??=new Promise(resolve=>{
    let worker:Worker;
    try{worker=new Worker(roomModule,{type:'module',name:'NasyrTech studio lighting'});}
    catch{resolve(null);return;}
    const finish=(result:RoomPixels|null)=>{clearTimeout(timeout);worker.terminate();resolve(result);};
    const timeout=window.setTimeout(()=>finish(null),3000);
    worker.onmessage=event=>finish(event.data);
    worker.onerror=()=>finish(null);
    worker.postMessage('prepare');
  });
}
export async function studioEnvironment(gl:WebGLRenderer,cancelled:()=>boolean){
  const map=await prepareRoom();
  if(cancelled())return;
  if(!map){const target=buildRoom(gl);return {texture:target.texture,dispose:()=>target.dispose()};}
  const texture=new DataTexture(map.pixels,map.width,map.height,RGBAFormat,HalfFloatType);
  texture.mapping=CubeUVReflectionMapping;texture.colorSpace=LinearSRGBColorSpace;
  texture.minFilter=texture.magFilter=LinearFilter;texture.needsUpdate=true;
  return {texture,dispose:()=>texture.dispose()};
}
