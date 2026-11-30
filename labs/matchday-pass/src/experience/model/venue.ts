import * as T from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import layout from '../venue-layout.json';
import { Builder, buyable, out, point, up, v, type StandId } from './geometry';
import { buildSeats, blockCenter } from './chairs';
import { buildBowl } from './bowl';
import { field, tunnel } from './groundworks';
import { materials, sky } from './materials';

// The survey uses east/north ordinates. Three's ground plane uses east/south.
const world = (p:T.Vector3) => v(p.x,p.y,-p.z);
export type Mode='overview'|'seats'|'view'|'tunnel';
export type Pose={position:T.Vector3;target:T.Vector3;fov:number;up:T.Vector3};
export function createVenue() {
  const scene=new T.Scene(), survey=new T.Group(),architecture=new T.Group(),roof=new T.Group(),marks=new T.Group();
  const b=new Builder(),cover=new Builder(),p=materials();const skyDome=sky(scene);
  survey.scale.z=-1;scene.add(survey);survey.add(architecture,roof,marks);
  const fieldwork=field(architecture,b,p);
  const sections=buildBowl(architecture,roof,b,cover,p), data=buildSeats(architecture,b,marks,p);
  const lamps=tunnel(architecture,b,p);
  const atmosphere=scene.fog;
  architecture.add(b.flush());roof.add(cover.flush());
  survey.traverse(obj=>{if(obj instanceof T.Mesh && obj.material && !Array.isArray(obj.material)) {
    const material=obj.material; const solid=!(material.transparent||!material.visible||material instanceof T.ShaderMaterial);
    obj.castShadow=solid && material instanceof T.MeshStandardMaterial && !(obj instanceof T.InstancedMesh); obj.receiveShadow=solid;
  }});
  for(const s of sections){s.center.copy(world(s.center));s.outline=s.outline.map(world);}
  for(const s of buyable)for(const seat of Object.values(data.seats[s])){
    seat.eye.copy(world(seat.eye));seat.position.copy(world(seat.position));seat.forward.copy(world(seat.forward));
  }
  scene.updateMatrixWorld(true);
  let mode:Mode='overview',stand:StandId|undefined,litSection:string|null=null, litSeat:string|null=null,disposed=false;
  const fill=new T.MeshBasicMaterial({color:'#f8d37e',transparent:true,opacity:.16,depthTest:false,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  const outlineMat=new T.MeshBasicMaterial({color:'#fbd381',depthTest:false,depthWrite:false,toneMapped:false,side:T.DoubleSide});
  const highlight=new T.Group();scene.add(highlight);
  const markers=new Map<string,T.Group>();
  for(const s of sections) {
    const item=new T.Group(),edge=new Builder(),pts=s.outline, coords=pts.flatMap(x=>x.toArray());
    const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(coords,3));gg.setIndex(s.mesh.geometry.index!.clone());
    const veil=new T.Mesh(gg,fill);veil.renderOrder=15;item.add(veil);
    for(let j=0;j<pts.length;j++)edge.beam(outlineMat,pts[j],pts[(j+1)%pts.length],.27);
    const rails=edge.flush();rails.children.forEach(c=>c.renderOrder=16);item.add(rails);highlight.add(item);
    item.visible=false;markers.set(s.id,item);
  }
  function highlightSection(id:string|null) {
    if(litSection)markers.get(litSection)!.visible=false;litSection=markers.has(id??'')?id:null;
    if(litSection && mode==='overview')markers.get(litSection)!.visible=true;
  }
  function remark() {
    for(const s of buyable)for(const [id,seat] of Object.entries(data.seats[s])) {
      const rim=data.rims[s+id], hovered=litSeat===id;
      const available=id!=='b13'&&id!=='c11'&&id!=='p02';
      rim.object.visible=mode==='seats'&&s===stand&&(available||hovered);
      if(rim.object.visible)rim.mat.color.set(hovered?(available?'#e6ffa7':'#d0d3c9'):'#edc67e');
    }
  }
  function highlightSeat(id:string|null){if(litSeat===id)return;litSeat=id;remark();}
  function setMode(next:Mode, which?:StandId,_seat?:string) {
    mode=next;stand=which;data.setDetail(mode==='seats'||mode==='view'?stand:undefined);litSeat=null;highlightSection(null);remark();
    scene.fog=mode==='overview'?null:atmosphere;roof.visible=mode!=='overview';skyDome.visible=mode!=='overview';
    fieldwork.asphalt.visible=mode!=='overview';scene.background=new T.Color(mode==='overview'?'#0a1215':'#495c63');
    lamps.forEach(l=>l.visible=mode==='tunnel');
  }
  function compileSeating(renderer:T.WebGLRenderer,camera:T.Camera) {
    // Three compiles hidden meshes too. Only fog and visible lights affect
    // the seating shader variants, so the active cutaway and hover stay intact.
    const fog=scene.fog;
    try {
      scene.fog=atmosphere;
      lamps.forEach(light=>light.visible=false);
      renderer.compile(scene,camera);
    } finally {
      scene.fog=fog;
      lamps.forEach(light=>light.visible=mode==='tunnel');
    }
  }
  function overviewPose(aspect=16/9):Pose {
    const landscape=aspect>=.85, w=landscape?244:211,h=landscape?211:244,fov=38;
    const distance=1.025*Math.max(w/aspect,h)/(2*Math.tan(T.MathUtils.degToRad(fov/2)))+30;
    return {position:v(landscape?-50:-21,29+distance,landscape?1:23),target:v(0,27,0),fov,up:landscape?v(1,0,0):v(0,0,-1)};
  }
  function bankPose(side:StandId,aspect=16/9):Pose {
    const fov=aspect<.85?58:51, d=Math.max(8.15,6.65/(2*aspect*Math.tan(T.MathUtils.degToRad(fov/2))));
    const at=blockCenter[side]+1.62;
    const target=world(point(side,at,10.70,9.48));
    return {position:world(point(side,at-.65,10.70-d,9.05)),target,fov,up:up.clone()};
  }
  function tunnelPose(t:number, aspect=16/9):Pose {
    t=T.MathUtils.clamp(t,0,1);
    const start=v(...(layout.tunnel.startEye as [number,number,number])),end=v(...(layout.tunnel.exitEye as [number,number,number]));
    const position=world(start.lerp(end,t));
    position.y+=Math.sin(t*4*Math.PI)*Math.sin(t*Math.PI)*.021;
    // Keep both sides of the tunnel mouth in frame on a portrait phone.
    const portraitFov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(21))/aspect));
    const fov=T.MathUtils.clamp(portraitFov,layout.tunnel.verticalFov,80);
    return {position,target:position.clone().add(v(22,.12+t*.70,0)),fov,up:up.clone()};
  }
  const assets=(import.meta.env.BASE_URL||'/labs/matchday-pass').replace(/\/$/,'')+'/materials/';
  const loader=new T.TextureLoader(), external:T.Texture[]=[];
  async function image(file:string,colour=false) {
    const tex=await loader.loadAsync(assets+file+'.webp'); if(disposed){tex.dispose();throw new Error('Venue closed');}
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
    if(colour)tex.colorSpace=T.SRGBColorSpace;external.push(tex);return tex;
  }
  const concrete=Promise.all([image('concrete-color',true),image('concrete-normal'),image('concrete-rough')]).then(([map,n,r])=>{
    for(const m of [p.concrete,p.treads,p.riser]){m.map=map;m.normalMap=n;m.normalScale.set(.36,.36);m.roughnessMap=r;m.needsUpdate=true;}
    p.rubber.normalMap=n;p.rubber.normalScale.set(.15,.15);p.rubber.roughness=.56;p.rubber.roughnessMap=r;p.rubber.needsUpdate=true;
  });
  const iron=Promise.all([image('roof-color',true),image('roof-normal'),image('roof-orm')]).then(([map,n,r])=>{
    p.roof.map=map;p.roof.normalMap=n;p.roof.normalScale.set(.52,.52);p.roof.roughnessMap=r;p.roof.metalnessMap=r;p.roof.needsUpdate=true;
    p.soffit.map=map;p.soffit.normalMap=n;p.soffit.normalScale.set(.30,.30);p.soffit.roughnessMap=r;p.soffit.needsUpdate=true;
  });
  const turf=Promise.all([image('turf-color',true),image('turf-normal'),image('turf-rough')]).then(([albedo,normal,rough])=>{
    const surface=fieldwork.turf;const reps=new T.Vector2(80/2.51,116/2.51);
    normal.repeat.copy(reps);rough.repeat.copy(reps);normal.anisotropy=8;rough.anisotropy=8;
    surface.roughness=.83;surface.normalMap=normal;surface.normalScale.set(.22,.22);surface.roughnessMap=rough;
    albedo.anisotropy=8;fieldwork.detail.value=albedo;surface.needsUpdate=true;
  });
  const lighting=new RGBELoader().loadAsync(assets+'stadium-light.hdr').then(tex=>{
    if(disposed){tex.dispose();return;}external.push(tex);tex.mapping=T.EquirectangularReflectionMapping;
    scene.environment=tex;scene.environmentIntensity=.48;
  });
  const ready=Promise.allSettled([concrete,iron,turf,lighting]).then(results=>{if(!disposed) {
    const failed=results.filter(result=>result.status==='rejected');if(failed.length)console.warn('Some stadium materials used their built-in finish',failed.length);
  }});
  function dispose() {
    disposed=true;fieldwork.neutral.dispose();const gs=new Set<T.BufferGeometry>(),ms=new Set<T.Material>(),textures=new Set<T.Texture>(external);
    scene.traverse(obj=>{const mesh=obj as T.Mesh;if(mesh.geometry)gs.add(mesh.geometry);
      if(mesh.material)(Array.isArray(mesh.material)?mesh.material:[mesh.material]).forEach(m=>ms.add(m));});
    gs.forEach(g=>g.dispose());ms.forEach(m=>{Object.values(m).forEach(o=>{if(o instanceof T.Texture)textures.add(o);});m.dispose();});
    textures.forEach(t=>t.dispose());scene.clear();
  }
  setMode('overview');scene.updateMatrixWorld(true);
  return {scene,sections,seats:data.seats,inspectUnreleased:data.inspectUnreleased,seatCount:data.count,bankPose,overviewPose,tunnelPose,setMode,compileSeating,highlightSection,highlightSeat,ready,dispose};
}
