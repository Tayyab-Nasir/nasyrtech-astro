import { CubeUVReflectionMapping, DataTexture, HalfFloatType, LinearFilter, LinearSRGBColorSpace, RGBAFormat, type WebGLRenderer } from 'three';
import { readStudioRoom } from './brand-light-map';

export async function studioEnvironment(gl:WebGLRenderer,cancelled:()=>boolean){
  try{
    const pixels=await readStudioRoom();
    if(cancelled())return;
    const texture=new DataTexture(pixels,384,512,RGBAFormat,HalfFloatType);
    texture.mapping=CubeUVReflectionMapping;texture.colorSpace=LinearSRGBColorSpace;
    texture.minFilter=texture.magFilter=LinearFilter;texture.needsUpdate=true;
    return {texture,dispose:()=>texture.dispose()};
  }catch{
    if(cancelled())return;
    const {buildRoom}=await import('./brand-room');
    if(cancelled())return;
    const target=buildRoom(gl);
    return {texture:target.texture,dispose:()=>target.dispose()};
  }
}
