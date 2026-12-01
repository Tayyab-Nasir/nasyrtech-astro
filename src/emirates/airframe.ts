import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** The licensed exterior and the cabin share metre coordinates. Only the pressure shell is cut. */
export async function makeAirframe(){
  const {scene:group}=await new GLTFLoader().loadAsync('/models/emirates-a380/a380-exterior.glb');
  const shell=group.getObjectByName('Fuselage') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined;
  if(!shell?.isMesh)throw Error('Aircraft pressure shell missing');
  const open={value:-38},rim={value:2.9};
  function cut(material:T.MeshStandardMaterial){
    material.onBeforeCompile=shader=>{
      shader.uniforms.uOpenZ=open;shader.uniforms.uRim=rim;
      shader.vertexShader='varying vec3 vHull;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHull=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='varying vec3 vHull;uniform float uOpenZ;uniform float uRim;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vHull.z > -25.7 && vHull.z < min(20.6,uOpenZ) && vHull.y > uRim) discard;');
    };
  }
  const enamel=shell.material.clone();enamel.roughness=.30;enamel.metalness=.23;shell.material=enamel;cut(enamel);
  const liner=new T.MeshStandardMaterial({color:'#797965',roughness:.72,side:T.BackSide});cut(liner);
  const inside=new T.Mesh(shell.geometry,liner);inside.scale.set(.983,.984,.997);inside.name='Interior lining';group.add(inside);
  const nose=-25.7, panelLength=(20.6-nose)/7;
  const panels=Array.from({length:7},(_,index)=>{
    const start=nose+index*panelLength,end=start+panelLength;
    const mat=shell.material.clone();
    mat.transparent=true;mat.depthWrite=false;mat.side=T.DoubleSide;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.uStart={value:start};shader.uniforms.uEnd={value:end};shader.uniforms.uRim=rim;
      shader.vertexShader='varying vec3 vSkin;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSkin=position;');
      shader.fragmentShader='varying vec3 vSkin;uniform float uStart;uniform float uEnd;uniform float uRim;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vSkin.z<uStart || vSkin.z>=uEnd || vSkin.y<=uRim)discard;');
    };
    const mesh=new T.Mesh(shell.geometry,mat);mesh.visible=false;group.add(mesh);
    return {mesh,start,end};
  });
  function reveal(progress:number,floor:number){
    rim.value=floor+.27;
    const seq=T.MathUtils.smoothstep(progress,.23,.84)*7.78;
    open.value=seq===0?nose:nose+Math.min(7,Math.ceil(seq))*panelLength;
    panels.forEach(({mesh},index)=>{
      const t=T.MathUtils.clamp(seq-index,0,1);
      mesh.visible=t>0&&t<.995;
      if(!mesh.visible)return;
      mesh.position.set(-t*2.5,t*(2.7+t*2.4),t*.55);
      mesh.rotation.z=t*.42;mesh.material.opacity=1-T.MathUtils.smoothstep(t,.30,.99);
    });
  }
  group.traverse(object=>{if(object instanceof T.Mesh){object.castShadow=false;object.receiveShadow=false;}});
  return {group,open,rim,reveal};
}
