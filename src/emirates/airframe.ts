import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { aircraftPaint } from './aircraft-paint';

function navigationLights(group:T.Group){
  const lens=new T.SphereGeometry(.114,12,8);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const pen=canvas.getContext('2d')!,glow=pen.createRadialGradient(32,32,0,32,32,32);
  glow.addColorStop(0,'white');glow.addColorStop(.15,'rgba(255,255,255,.57)');
  glow.addColorStop(.45,'rgba(255,255,255,.13)');glow.addColorStop(1,'rgba(255,255,255,0)');
  pen.fillStyle=glow;pen.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(canvas);
  for(const side of [-1,1]){
    const color=side<0?'#ff3924':'#26ffc1';
    const light=new T.Mesh(lens,new T.MeshBasicMaterial({color,toneMapped:false}));
    light.position.set(39.81*side,2.56,13.52);
    const halo=new T.Sprite(new T.SpriteMaterial({color,map,depthWrite:false,blending:T.AdditiveBlending}));
    halo.scale.setScalar(1.92);light.add(halo);group.add(light);
  }
}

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
  const enamel=shell.material.clone();shell.material=enamel;cut(enamel);
  const painted=new Set<T.MeshStandardMaterial>();
  group.traverse(obj=>{
    const {material}=obj as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
    if(!material?.isMeshStandardMaterial||painted.has(material))return;
    aircraftPaint(material);
    painted.add(material);
  });
  const liner=new T.MeshStandardMaterial({color:'#797965',roughness:.72,side:T.BackSide});cut(liner);
  const inside=new T.Mesh(shell.geometry,liner);inside.scale.set(.983,.984,.997);inside.name='Interior lining';group.add(inside);
  const nose=-25.7, panelLength=(20.6-nose)/7;
  navigationLights(group);
  const fairing=new T.SphereGeometry(1,24,12);
  const panels=Array.from({length:7},(_,index)=>{
    const start=nose+index*panelLength,end=start+panelLength;
    const mat=shell.material.clone();
    mat.transparent=true;mat.depthWrite=false;mat.side=T.DoubleSide;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.uStart={value:start};shader.uniforms.uEnd={value:end};shader.uniforms.uRim=rim;
      shader.fragmentShader='uniform float uStart;uniform float uEnd;uniform float uRim;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vSkin.z<uStart || vSkin.z>=uEnd || vSkin.y<=uRim)discard;');
    };
    aircraftPaint(mat,'lifting');
    const carrier=new T.Group();group.add(carrier);
    const mesh=new T.Mesh(shell.geometry,mat);mesh.visible=false;carrier.add(mesh);
    let fitting:T.Mesh<T.SphereGeometry,T.MeshStandardMaterial>|undefined;
    // The SATCOM cover and blade aerials travel with their roof panel.
    if(index===3||index===1||index===5){
      const dome=new T.Mesh(fairing,new T.MeshStandardMaterial({color:'#e2e6ed',roughness:.31,metalness:.23,transparent:true}));
      if(index===3)dome.scale.set(.68,.305,1.69);
      else dome.scale.set(.046,.425,.265);
      dome.position.set(0,5.915,(start+end)/2);
      if(index!==3)dome.rotation.x=.35;
      fitting=dome;carrier.add(dome);
    }
    return {carrier,mesh,fitting};
  });
  function reveal(progress:number,floor:number){
    rim.value=floor+.27;
    const seq=T.MathUtils.smoothstep(progress,.23,.84)*7.78;
    open.value=seq===0?nose:nose+Math.min(7,Math.ceil(seq))*panelLength;
    panels.forEach(({carrier,mesh,fitting},index)=>{
      const t=T.MathUtils.clamp(seq-index,0,1);
      mesh.visible=t>0&&t<.995;
      if(fitting){
        fitting.visible=t<.5;
        fitting.material.opacity=1-T.MathUtils.smoothstep(t,.1,.5);
      }
      carrier.position.set(-t*2.5,t*(2.7+t*2.4),t*.55);
      carrier.rotation.z=t*.42;mesh.material.opacity=1-T.MathUtils.smoothstep(t,.30,.99);
    });
  }
  group.traverse(object=>{if(object instanceof T.Mesh){object.castShadow=false;object.receiveShadow=false;}});
  // The cabin liner takes over at eye level. Keep the actual wings beyond
  // the panes so that looking aft from a window seat reveals the correct wing.
  const wingParts=new Set(['Wings','Winglets','Control_surface_seams','Pylons','Nacelles','Turbofans']);
  const shellParts=group.children.filter(child=>!wingParts.has(child.name));
  function fromCabin(seated:boolean){
    for(const part of shellParts)part.visible=!seated;
  }
  return {group,open,rim,reveal,fromCabin};
}
