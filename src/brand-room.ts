import { PMREMGenerator, type WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Used by a renderer that cannot decode the baked studio lighting.
export function buildRoom(gl:WebGLRenderer){
  const generator=new PMREMGenerator(gl),room=new RoomEnvironment();
  try{return generator.fromScene(room,.04,.1,100,{size:128});}
  finally{room.dispose();generator.dispose();}
}
