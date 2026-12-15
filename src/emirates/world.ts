import * as T from 'three';
import { makeAirframe } from './airframe';
import { boardingFraming } from './boarding-framing';
import { headPosition, seatInspection } from './seat-inspection';
import { buildDeck } from './cabin-model';
import { cabinLighting, cabinUniforms } from './cabin-light';
import { cabinComposite } from './cabin-composite';
import { consoleLayout } from './furnishings';
import { loadCabinFinishes } from './cabin-finishes';
import { loadSeatMaterials } from './upholstery';
import { cabins, floorY, initialHeading, panoramaUrl, seatsIn, type Cabin, type Deck, type Seat } from './inventory';

export type View = {kind:'boarding';progress:number;deck:Deck} | {kind:'cabin';cabin:Cabin} | {kind:'seat';seat:Seat;inspect?:boolean};
type Pose = {eye:T.Vector3;target:T.Vector3;fov:number};
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const clamp=T.MathUtils.clamp;
const mid=(c:Cabin)=>c.z+(c.rows.length-1)*c.pitch/2;

// Two cubic segments share a tangent at the aisle shoulder, including when
// the path runs backwards to leave a seat.
function throughShoulder(start:T.Vector3,shoulder:T.Vector3,end:T.Vector3,t:number){
  const join=.62,range=Math.min(start.distanceTo(shoulder),shoulder.distanceTo(end));
  const tangent=end.clone().sub(start).normalize().multiplyScalar(range*.44);
  if(t<join)return new T.CubicBezierCurve3(start,start.clone().lerp(shoulder,.53),shoulder.clone().addScaledVector(tangent,-join),shoulder).getPoint(t/join);
  return new T.CubicBezierCurve3(shoulder,shoulder.clone().addScaledVector(tangent,1-join),shoulder.clone().lerp(end,.78),end).getPoint((t-join)/(1-join));
}

function contrails(){
  const group=new T.Group(),canvas=document.createElement('canvas');canvas.width=640;canvas.height=96;
  const c=canvas.getContext('2d')!,image=c.createImageData(canvas.width,canvas.height);
  for(let x=0;x<640;x++)for(let y=0;y<96;y++){
    const u=x/639,w=.022+.31*Math.sqrt(u),shift=.029*Math.sin(u*15)+.012*Math.sin(u*37);
    const edge=(y/95-.5-shift)/w;
    const density=Math.exp(-edge*edge*2.1)*Math.min(1,u*19)*Math.pow(1-u,.83)*(.78+.10*Math.sin(x*.051+y*.11)+.07*Math.sin(x*.24+y*.16));
    const i=(y*640+x)*4;image.data.set([240,244,246,Math.round(255*density)],i);
  }
  c.putImageData(image,0,0);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  for(const side of [-1,1])for(const [at,z] of [[14,-4.5],[25.3,1.2]]){
    const len=55,spread=3.5,geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute([side*at-spread,-2.2,z,side*at+spread,-2.2,z,side*at+spread,-1.86,z+len,side*at-spread,-1.86,z+len],3));
    geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));geo.setIndex([0,1,2,0,2,3]);group.add(new T.Mesh(geo,mat));
  }
  return group;
}

export async function createWorld(host:HTMLElement,markers:HTMLElement,onCabin:(c:Cabin)=>void,onSeat:(s:Seat)=>void,onLoss:()=>void,onPerspective:(pano:boolean,unavailable?:boolean)=>void=()=>{}) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  const textureLoader=new T.TextureLoader();
  const root='/images/emirates-seat-experience/';
  const [hull,cloudsWide,cloudsPhone,sky,finishes]=await Promise.all([
    makeAirframe(),textureLoader.loadAsync(root+'cloud-deck-wide.webp'),textureLoader.loadAsync(root+'cloud-deck-portrait.webp'),textureLoader.loadAsync(root+'cabin-sky-360.webp'),
    loadCabinFinishes(textureLoader),loadSeatMaterials(),
  ]);
  for(const t of [cloudsWide,cloudsPhone,sky])t.colorSpace=T.SRGBColorSpace;
  sky.mapping=T.EquirectangularReflectionMapping;
  const stillRatio=Math.min(devicePixelRatio,1.65);
  renderer.setClearColor(0,0);renderer.setPixelRatio(stillRatio);
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  const canvas=renderer.domElement;canvas.setAttribute('aria-label','Aircraft model. Choose Seat map for a keyboard-accessible list.');host.append(canvas);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.035,520);
  const shadeCabin=cabinComposite(renderer);
  scene.environment=sky;scene.environmentIntensity=.65;
  const daylight=new T.HemisphereLight('#fff4d9','#716252',1.00);scene.add(daylight);
  const sun=new T.DirectionalLight('#fff3d9',2.05);sun.position.set(-28,36,-21);scene.add(sun);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:12,bottom:-12,near:.5,far:48});sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.025;sun.shadow.bias=-.00028;scene.add(sun.target);
  renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  const fill=new T.DirectionalLight('#c0dbea',.54);fill.position.set(18,13,17);scene.add(fill);
  scene.add(hull.group);
  const decks={upper:buildDeck('upper',finishes),main:buildDeck('main',finishes)};scene.add(decks.upper.group,decks.main.group);
  // Preserve the tapered profile at both ends of the cut while the roof travels.
  const ceiling={value:-40}, exterior={value:1}, lighting={value:new T.Vector2()}, materials=new Set<T.Material>();
  for(const deck of Object.values(decks))deck.group.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return;
    const batch:T.Material[]=Array.isArray(obj.material)?obj.material:[obj.material];
    for(const mat of batch){
      if(materials.has(mat))continue;materials.add(mat);
      const base=mat.onBeforeCompile;
      mat.onBeforeCompile=(shader,gl)=>{
        base.call(mat,shader,gl);shader.uniforms.uCabinCut=ceiling;shader.uniforms.uExterior=exterior;
        shader.vertexShader='varying vec3 vCabin;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
          vec4 cabinPosition=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            cabinPosition=instanceMatrix*cabinPosition;
          #endif
          vCabin=(modelMatrix*cabinPosition).xyz;`);
        shader.fragmentShader='varying vec3 vCabin;uniform float uCabinCut;uniform float uExterior;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
          float width=3.38-.095*max(0.,vCabin.z-14.)-.062*max(0.,-21.-vCabin.z);
          if(uExterior>.5 && (vCabin.z<-25.6 || vCabin.z>min(20.6,uCabinCut) || abs(vCabin.x)>width)) discard;`);
        if((mat as T.MeshStandardMaterial).isMeshStandardMaterial){
          shader.uniforms.uDeck=lighting;
          shader.fragmentShader=cabinUniforms+shader.fragmentShader.replace('#include <opaque_fragment>',cabinLighting+'\n#include <opaque_fragment>');
        }
      };
    }
  });
  const cabinLight=new T.PointLight('#ffdfac',0,8,2),windowLight=new T.PointLight('#c8e1f7',0,11,2);
  let shadowedInterior=false;
  scene.add(cabinLight,windowLight);
  const trails=contrails();scene.add(trails);
  // The panorama sphere follows the viewer and is loaded on demand.
  const panoUniforms={frame:{value:null as T.Texture|null},opacity:{value:0}};
  const panorama=new T.Mesh(new T.SphereGeometry(8,42,26),new T.ShaderMaterial({
    side:T.BackSide,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms:panoUniforms,
    vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D frame;uniform float opacity;varying vec3 dir;
      void main(){vec3 d=normalize(dir);vec2 uv=vec2(fract(.5+atan(d.x,-d.z)/6.2831853),.5+asin(clamp(d.y,-1.,1.))/3.14159265);
      gl_FragColor=vec4(texture2D(frame,uv).rgb,opacity);
      #include <colorspace_fragment>
      }`,
  }));
  panorama.name='Selected-seat panorama';panorama.renderOrder=9999;panorama.frustumCulled=false;panorama.visible=false;scene.add(panorama);
  const photos=new Map<string,T.Texture>(),pendingPhotos=new Map<string,Promise<T.Texture>>();
  let wanted=false,currentPhoto='',panoActive=false,photoTime=0,panoInstant=false;
  let nextPhoto:{id:string;texture:T.Texture}|undefined;
  function keepPhoto(id:string,texture:T.Texture){
    photos.delete(id);photos.set(id,texture);
    while(photos.size>3){
      const oldest=Array.from(photos).find(([key,t])=>key!==id&&t!==panoUniforms.frame.value);
      if(!oldest)break;
      oldest[1].dispose();photos.delete(oldest[0]);
    }
  }
  function requestPhoto(s:Seat){
    function ready(t:T.Texture){
      if(dead)return;
      keepPhoto(s.id,t);
      if(wanted&&mode.kind==='seat'&&mode.seat.id===s.id){nextPhoto={id:s.id,texture:t};request();}
    }
    const cached=photos.get(s.id);if(cached){ready(cached);return;}
    if(pendingPhotos.has(s.id))return;
    const job=textureLoader.loadAsync(panoramaUrl(s));pendingPhotos.set(s.id,job);
    job.then(t=>{t.colorSpace=T.SRGBColorSpace;if(dead)t.dispose();else ready(t);}).catch(()=>{
      if(!dead&&wanted&&mode.kind==='seat'&&mode.seat.id===s.id){
        setPanorama(false,false);onPerspective(false,true);
      }
    }).finally(()=>pendingPhotos.delete(s.id));
  }
  const hitTargets=new Map<Cabin['id'],{mesh:T.InstancedMesh;seats:Seat[]}>();
  const hitGeometry=new T.BoxGeometry(1,1,1), hitMaterial=new T.MeshBasicMaterial({visible:false});
  for(const c of cabins){
    const list=seatsIn(c.id),mesh=new T.InstancedMesh(hitGeometry,hitMaterial,list.length),dummy=new T.Object3D();
    list.forEach((s,i)=>{dummy.position.set(s.x,floorY(c.deck)+.71,s.z+.05);dummy.scale.set(c.width+.12,1.43,Math.min(c.pitch-.12,1.12));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.computeBoundingSphere();hitTargets.set(c.id,{mesh,seats:list});scene.add(mesh);
  }
  const ray=new T.Raycaster(), pointer=new T.Vector2(),look=v(0,0,0);
  const overlay=document.createElement('canvas');overlay.className='cut-overlay';overlay.setAttribute('aria-hidden','true');markers.append(overlay);
  const ink=overlay.getContext('2d')!;
  let highlight:Cabin|undefined,hoverSeat:Seat|undefined;
  const hoverPlace=(s?:Seat)=>{
    if(hoverSeat===s)return;hoverSeat=s;request();
  };
  const footprints=new Map<Cabin,Path2D>();
  const setHighlight=(c?:Cabin)=>{if(highlight!==c){highlight=c;request();}};
  const tips=cabins.map(c=>{
    const b=document.createElement('button');b.className='marker';b.append(c.name);
    const fee=document.createElement('small');fee.textContent='AED '+c.fee+' · Explore';b.append(fee);
    b.setAttribute('aria-label','Explore '+c.name);b.addEventListener('click',()=>onCabin(c));
    b.onpointerenter=()=>setHighlight(c);b.onpointerleave=()=>setHighlight();b.onfocus=()=>setHighlight(c);b.onblur=()=>setHighlight();
    b.hidden=true;markers.append(b);return {b,c};
  });
  const seatTags=cabins.flatMap(c=>seatsIn(c.id).filter(s=>s.available).map(s=>{
    const b=document.createElement('button');b.className='marker seat-tag';b.textContent=s.id;b.hidden=true;
    b.setAttribute('aria-label','View seat '+s.id+', '+s.position);b.onclick=()=>onSeat(s);b.onpointerenter=()=>hoverPlace(s);b.onpointerleave=()=>hoverPlace();b.onfocus=()=>hoverPlace(s);b.onblur=()=>hoverPlace();markers.append(b);return {b,s};
  }));
  const hoverLabel=document.createElement('div');hoverLabel.className='marker seat-tip';hoverLabel.hidden=true;hoverLabel.style.pointerEvents='none';markers.append(hoverLabel);
  let mode:View={kind:'boarding',progress:0,deck:'upper'}, frame=0, width=1,height=1,shown=false,dead=false;
  let yaw=0,pitch=0,orbit=0,tilt=0,drag:{x:number;y:number;startYaw:number;startPitch:number}|null=null;
  let tween:{from:Pose;to:Pose;start:number;duration:number;arc:number;flySeat?:Seat;entering:boolean}|null=null;
  let applied=false,viewFade:Animation|undefined;
  let inspection:ReturnType<typeof seatInspection> | undefined;
  let modelHeading={yaw:0,pitch:0},photoHeading={yaw:0,pitch:0};
  function renderView(){
    if(shadeCabin&&mode.kind!=='boarding'&&!panorama.visible){
      shadeCabin(scene,camera,lighting.value.y>0);
    }else renderer.render(scene,camera);
  }
  function dissolveView(duration:number){
    const frame=document.createElement('canvas');frame.className='deck-transition';frame.setAttribute('aria-hidden','true');
    frame.width=canvas.width;frame.height=canvas.height;const ctx=frame.getContext('2d');
    if(!ctx)return;
    renderView();ctx.drawImage(canvas,0,0);host.append(frame);
    viewFade=frame.animate([{opacity:1},{opacity:0}],{duration,easing:'cubic-bezier(.36,0,.22,1)'});
    viewFade.onfinish=viewFade.oncancel=()=>frame.remove();
  }

  function pose(view:View):Pose{
    function orbitEye(eye:T.Vector3,target:T.Vector3){
      if(!orbit&&!tilt)return eye;
      const s=new T.Spherical().setFromVector3(eye.sub(target));s.theta+=orbit;s.phi=clamp(s.phi+tilt,.035,1.24);
      return eye.setFromSpherical(s).add(target);
    }
    if(view.kind==='boarding'){
      const t=clamp(view.progress,0,1),{portrait,filmAspect,fit}=boardingFraming(camera.aspect,t);
      // Sweep along the hull before climbing over the decks. The flyby tapers
      // back to the same camera used for picking cabins at the end of the film.
      const flyby=Math.sin(Math.PI*Math.min(t/.80,1))**2;
      const tan=Math.tan(T.MathUtils.degToRad(19));
      const aspect=T.MathUtils.lerp(filmAspect,camera.aspect,fit);
      const angle=T.MathUtils.radToDeg(2*Math.atan(tan*T.MathUtils.lerp(Math.min(1,filmAspect/camera.aspect),1,fit)));
      const distance=portrait?T.MathUtils.lerp(155,92,t):72.8/(2*tan*aspect*T.MathUtils.lerp(.62,.93,t));
      const target=v(portrait?-1:T.MathUtils.lerp(-7.6,0,t),portrait?1.2:T.MathUtils.lerp(3.1,1.2,t),0);
      const direction=portrait?v(.27,.83,.56).lerp(v(.16,.92,.43),t):v(.85,.56,-.39).lerp(v(.22,.975,.002),t);
      direction.x+=flyby*(portrait?.16:.06);
      direction.y-=flyby*(portrait?.14:.24);
      direction.z-=flyby*(portrait?.085:.55);
      target.z-=flyby*(portrait?2.1:3.3);
      const radius=Math.max(T.MathUtils.lerp(portrait?123:111,portrait?72:50,t),distance)*(1-.065*flyby);
      return {eye:orbitEye(direction.normalize().multiplyScalar(radius).add(target),target),target,fov:angle};
    }
    if(view.kind==='cabin'){
      const c=view.cabin,center=mid(c), y=floorY(c.deck),portrait=camera.aspect<.89;
      const span=c.pitch*c.rows.length, tan=Math.tan(T.MathUtils.degToRad(21));
      const distance=portrait?Math.max((span+4.3)/(2*tan),7.6/(2*tan*camera.aspect)):Math.max(9.45/(2*tan),(span+2.2)/(2*tan*camera.aspect));
      const target=v(portrait?0:.38,y+.57,center+(portrait?.40:-.25));
      const direction=portrait?v(.04,1,.16):v(.20,1,.012);
      return {eye:orbitEye(direction.normalize().multiplyScalar(distance).add(target),target),target,fov:42};
    }
    const s=view.seat,eye=inspection?headPosition(inspection,yaw):v(s.x,floorY(s.cabin.deck)+1.29,s.z-.045);
    return {eye,target:eye.clone().add(v(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(6)),fov:inspection ? (width<height?92:73) : 80};
  }
  function applyPose(p:Pose){
    camera.position.copy(p.eye);look.copy(p.target);camera.lookAt(look);
    if(Math.abs(camera.fov-p.fov)>.001){camera.fov=p.fov;camera.updateProjectionMatrix();}
    camera.updateMatrixWorld();
  }
  function positionAt(world:T.Vector3){
    const ndc=world.project(camera);
    return {x:(ndc.x+1)*width/2,y:(1-ndc.y)*height/2,front:ndc.z>0&&ndc.z<1};
  }
  function draw(){
    frame=0;if(dead||!shown)return;
    const movingRatio=Math.min(stillRatio,width<700?1.1:.89);
    const ratio=tween?movingRatio:stillRatio;
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    if(tween){
      const raw=clamp((performance.now()-tween.start)/tween.duration,0,1);
      const t=raw<.5?4*raw*raw*raw:1-Math.pow(-2*raw+2,3)/2, {from,to,arc}=tween;
      let eye=from.eye.clone().lerp(to.eye,t),target=from.target.clone().lerp(to.target,t);
      if(tween.flySeat){
        const seat=tween.flySeat,entry=tween.entering,pass=entry?raw:1-raw;
        const far=entry?from:to,near=entry?to:from;
        // Approach over the aisle shoulder so the chosen chair is visible
        // before the camera settles at passenger eye height.
        const side=seat.x<0?1:-1,shoulder=v(seat.x+side*.55,floorY(seat.cabin.deck)+2.24,seat.z+.39);
        const aim=v(seat.x,floorY(seat.cabin.deck)+.86,seat.z-.30);
        const pathTime=T.MathUtils.smootherstep(pass,0,1);
        eye=throughShoulder(far.eye,shoulder,near.eye,pathTime);
        target=throughShoulder(far.target,aim,near.target,pathTime);
      }else eye.y+=Math.sin(Math.PI*t)*arc;
      applyPose({eye,target,fov:T.MathUtils.lerp(from.fov,to.fov,t)});
      if(raw===1){tween=null;if(renderer.getPixelRatio()!==stillRatio)renderer.setPixelRatio(stillRatio);}
    }
    const deck=mode.kind==='boarding'?mode.deck:mode.kind==='cabin'?mode.cabin.deck:mode.seat.cabin.deck;
    const seated=(mode.kind==='seat'||tween?.flySeat?.cabin.deck===deck)&&camera.position.y<floorY(deck)+2.16;
    lighting.value.set(floorY(deck),seated?1:0);
    const d=decks[deck];d.interior.visible=seated;d.outsideRows.visible=!seated;for(const part of Object.values(d.sections))part.visible=!seated;
    hull.fromCabin(seated);
    const aspect=width/height;
    const filmFrame=mode.kind==='boarding'?boardingFraming(aspect,mode.progress):undefined;
    const clouds=(filmFrame?filmFrame.portrait:width<height)?cloudsPhone:cloudsWide;
    if(seated){
      scene.background=sky;scene.environment=finishes.probe??sky;
      scene.environmentIntensity=finishes.probe ? 1.12 : .54;
    }
    else{
      const source=clouds.image.width/clouds.image.height;
      const t=mode.kind==='boarding'?mode.progress:1;
      const scale=.97-t*.075,rx=Math.min(1,aspect/source)*scale,ry=Math.min(1,source/aspect)*scale;
      const panX=.16+.69*t,panY=.35+.42*t;
      clouds.repeat.set(rx,ry);clouds.offset.set((1-rx)*panX,(1-ry)*panY);
      if(filmFrame&&filmFrame.fit<1){
        // Reproduce object-fit: cover on the baked cloud plate during the dissolve.
        const {filmAspect,fit}=filmFrame,cropX=Math.min(1,aspect/filmAspect),cropY=Math.min(1,filmAspect/aspect);
        const filmX=Math.min(1,filmAspect/source)*scale,filmY=Math.min(1,source/filmAspect)*scale;
        clouds.repeat.set(T.MathUtils.lerp(filmX*cropX,rx,fit),T.MathUtils.lerp(filmY*cropY,ry,fit));
        clouds.offset.set(T.MathUtils.lerp((1-filmX)*panX+filmX*(1-cropX)/2,(1-rx)*panX,fit),T.MathUtils.lerp((1-filmY)*panY+filmY*(1-cropY)/2,(1-ry)*panY,fit));
      }
      scene.background=clouds;scene.environment=sky;scene.environmentIntensity=mode.kind==='cabin'?.43:.40;
    }
    daylight.intensity=seated?.47:mode.kind==='cabin'?.72:.58;
    fill.intensity=seated?.93:mode.kind==='cabin'?.54:.82;
    if(seated){
      const seat=mode.kind==='seat'?mode.seat:tween?.flySeat;
      fill.position.set((Math.sign(seat?.x??-1)||1)*6.8,3.35,3.1);
    }
    sun.color.set(mode.kind==='boarding'?'#ffda9b':seated?'#ffdfac':'#fff3d9');
    sun.intensity=seated?1.65:mode.kind==='cabin'?2.45:4.7;
    cabinLight.intensity=seated?(deck==='upper'?.125:1.15):0;windowLight.intensity=seated?8.3:0;
    // The roof disappears during the descent. Bake the seated shadow only
    // after the modelled window cutouts and overhead bins enter the scene.
    if(shadowedInterior!==seated){
      shadowedInterior=seated;
      daylight.color.set(seated?'#eff5ff':'#fff4d9');
      daylight.groundColor.set(seated?'#897e85':'#716252');
      fill.color.set(seated?'#c9e1ff':'#c0dbea');
      // Daylight reflected from the broad front window bank defines the seat
      // face while the sun and passenger-service lights pick out its edges.
      if(!seated)fill.position.set(18,13,17);
      renderer.shadowMap.needsUpdate=true;
    }
    const now=performance.now(),elapsed=photoTime?Math.min(240,now-photoTime):16;photoTime=now;
    const opacity=panoUniforms.opacity;
    if(nextPhoto&&mode.kind==='seat'&&mode.seat.id===nextPhoto.id&&(panoInstant||opacity.value===0||currentPhoto===nextPhoto.id)){
      currentPhoto=nextPhoto.id;panoUniforms.frame.value=nextPhoto.texture;nextPhoto=undefined;
    }
    const showPhoto=mode.kind==='seat'&&wanted&&currentPhoto===mode.seat.id&&(!tween||camera.position.y<floorY(deck)+1.40);
    const goal=showPhoto?1:0;
    opacity.value=panoInstant?goal:T.MathUtils.clamp(opacity.value+Math.sign(goal-opacity.value)*Math.min(Math.abs(goal-opacity.value),elapsed/370),0,1);
    panorama.visible=opacity.value>0;panorama.position.copy(camera.position);
    // A panorama can be the very first render of a seat, when its visible
    // room has never contributed to the frozen shadow map.
    if(seated&&opacity.value<1&&!d.group.visible)renderer.shadowMap.needsUpdate=true;
    if(opacity.value===1){d.interior.visible=false;d.group.visible=false;}
    else if(mode.kind!=='boarding')d.group.visible=true;
    if(showPhoto!==panoActive||mode.kind==='seat'&&!host.dataset.seatView){panoActive=showPhoto;host.dataset.seatView=showPhoto?'panorama':'model';onPerspective(showPhoto);}
    host.dataset.panoramaSeat=showPhoto?currentPhoto:'';
    ink.clearRect(0,0,width,height);footprints.clear();
    for(const {b,c} of tips){
      if(mode.kind!=='boarding'||mode.progress<.86||c.deck!==deck){b.hidden=true;continue;}
      const forward=c.id==='first'||c.id==='premium', front=forward?-24:-8.6,back=forward?-9.4:19.8;
      const corners=[[-3.29,front],[3.29,front],[3.29,back],[-3.29,back]].map(([x,z])=>positionAt(v(x,floorY(deck)+1.25,z)));
      const path=new Path2D();corners.forEach((pt,i)=>i?path.lineTo(pt.x,pt.y):path.moveTo(pt.x,pt.y));path.closePath();footprints.set(c,path);
      const point=positionAt(v(forward?-2.9:2.9,floorY(deck)+1.25,(front+back)/2));
      const bx=clamp(point.x,76,width-76),by=clamp(point.y+(forward?-1:1)*clamp(height*.11,45,92),92,height-135);
      b.hidden=!point.front;b.style.left=bx+'px';b.style.top=by+'px';
      if(point.front){
        ink.beginPath();ink.moveTo(point.x,point.y);ink.lineTo(bx,by);ink.strokeStyle='#fff3d5';ink.lineWidth=1.2;ink.stroke();
        ink.beginPath();ink.arc(point.x,point.y,3.3,0,Math.PI*2);ink.fillStyle='#f9d79a';ink.fill();
      }
    }
    const area=highlight&&footprints.get(highlight);
    if(area){
      const mask=new Path2D();mask.rect(0,0,width,height);mask.addPath(area);ink.fillStyle='rgba(13,23,33,.42)';ink.fill(mask,'evenodd');
      ink.strokeStyle='#ffda93';ink.lineWidth=2;ink.stroke(area);
    }
    if(mode.kind==='cabin'&&hoverSeat?.available&&hoverSeat.cabin===mode.cabin&&!tween){
      const s=hoverSeat,w=s.cabin.width*.63,front=s.cabin.pitch*.46,y=floorY(deck)+.81;
      const corners=[[-w,-front],[w,-front],[w,.41],[-w,.41]].map(([x,z])=>positionAt(v(s.x+x,y,s.z+z)));
      ink.beginPath();corners.forEach((pt,i)=>i?ink.lineTo(pt.x,pt.y):ink.moveTo(pt.x,pt.y));ink.closePath();
      ink.fillStyle='rgba(241,187,91,.17)';ink.strokeStyle='#ffe3a4';ink.lineWidth=2;ink.fill();ink.stroke();
    }
    const panel=mode.kind==='cabin'?host.closest('.pin')?.querySelector<HTMLElement>('#selection-panel'):null;
    const dock=panel?.getBoundingClientRect(),bounds=dock?host.getBoundingClientRect():undefined;
    for(const {b,s} of seatTags){
      if(mode.kind!=='cabin'||mode.cabin!==s.cabin||tween){b.hidden=true;continue;}
      const p=positionAt(v(s.x,floorY(s.cabin.deck)+1.49,s.z-.03));
      const x=clamp(p.x,22,width-22);
      let y=clamp(p.y,68,height-23);
      if(dock&&bounds&&x>dock.left-bounds.left-25&&x<dock.right-bounds.left+25&&y>dock.top-bounds.top-20){
        y=dock.top-bounds.top-22;
      }
      if(Math.abs(y-p.y)>6||Math.abs(x-p.x)>6){
        ink.beginPath();ink.moveTo(p.x,p.y);ink.lineTo(x,y);ink.strokeStyle='#ffdb97';ink.lineWidth=1.15;ink.stroke();
      }
      b.hidden=!p.front;b.style.left=x+'px';b.style.top=y+'px';
    }
    renderView();host.dataset.painted='true';if(tween||opacity.value!==goal||nextPhoto)request();
  }
  function request(){if(!frame&&shown&&!dead)frame=requestAnimationFrame(draw);}
  function setView(next:View,move=true){
    const prev=mode,same=(next.kind==='boarding'&&prev.kind==='boarding'&&next.deck===prev.deck&&Math.abs(next.progress-prev.progress)<.0001)||
      (next.kind==='cabin'&&prev.kind==='cabin'&&next.cabin===prev.cabin)||(next.kind==='seat'&&prev.kind==='seat'&&next.seat===prev.seat);
    if(applied&&same){
      if(next.kind==='seat'&&(next.inspect===false)!==wanted){
        setPanorama(next.inspect===false,move);
      }
      return;
    }
    const deckChange=prev.kind==='boarding'&&next.kind==='boarding'&&prev.deck!==next.deck;
    if(deckChange||prev.kind!==next.kind){viewFade?.cancel();viewFade=undefined;}
    if(applied&&move&&deckChange&&shown)dissolveView(630);
    applied=true;mode=next;panoInstant=!move;
    inspection=undefined;
    if(next.kind==='seat'&&(prev.kind!=='seat'||prev.seat!==next.seat)){
      const observer=seatInspection(next.seat,camera.aspect);
      modelHeading={yaw:observer.yaw,pitch:observer.pitch};
      photoHeading={yaw:initialHeading(next.seat),pitch:-.105};
      inspection=next.inspect===false?undefined:observer;
      wanted=!inspection;nextPhoto=undefined;
      if(wanted)requestPhoto(next.seat);
    }else if(next.kind!=='seat'){wanted=false;nextPhoto=undefined;}

    if(prev.kind!==next.kind||(next.kind==='boarding'&&next.progress<.86)){orbit=0;tilt=0;}
    const deck=next.kind==='boarding'?next.deck:next.kind==='cabin'?next.cabin.deck:next.seat.cabin.deck;
    renderer.shadowMap.enabled=next.kind!=='boarding';
    if(next.kind!=='boarding'){
      const z=next.kind==='cabin'?mid(next.cabin):next.seat.z;
      const seatLight=next.kind==='seat',radius=seatLight?5.7:11;
      sun.target.position.set(seatLight?next.seat.x*.44:0,floorY(deck)+(seatLight ? .77 : 0),z);
      sun.position.copy(sun.target.position).add(seatLight?v(-10.5,1.64,7.25):v(-9.5,9,-6.5));
      Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius+1,bottom:-radius-1});
      sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=seatLight ? .009 : .025;
      renderer.shadowMap.needsUpdate=true;
    }else{sun.target.position.set(0,0,0);sun.position.set(-38,25.5,20);}
    if(next.kind==='seat'&&(prev.kind!=='seat'||prev.seat.id!==next.seat.id)){
      ({yaw,pitch}=inspection?modelHeading:photoHeading);
    }
    const p=pose(next);
    const changed=deckChange||next.kind!==prev.kind||(next.kind==='cabin'&&prev.kind==='cabin'&&next.cabin!==prev.cabin)||
      (next.kind==='seat'&&prev.kind==='seat'&&prev.seat.id!==next.seat.id);
    if(move&&changed&&shown){tween={from:{eye:camera.position.clone(),target:look.clone(),fov:camera.fov},to:p,start:performance.now(),duration:deckChange?680:next.kind==='seat'||prev.kind==='seat'?1740:1300,arc:deckChange?.85:2,
      flySeat:next.kind==='seat'?next.seat:prev.kind==='seat'&&prev.seat.cabin.deck===deck?prev.seat:undefined,entering:next.kind==='seat'};}
    else{tween=null;applyPose(p);}
    decks.upper.group.visible=deck==='upper';decks.main.group.visible=deck==='main';
    const d=decks[deck], close=next.kind==='cabin'?next.cabin:next.kind==='seat'?next.seat.cabin:undefined;
    for(const c of cabins.filter(c=>c.deck===deck)){
      d.cabinGroups[c.id]!.visible=c===close;
      d.previews[c.id]!.visible=c!==close;
      d.sections[c.id]!.visible=true;
    }
    highlight=undefined;hoverSeat=undefined;
    hull.reveal(next.kind==='boarding'?next.progress:1,floorY(deck));
    ceiling.value=hull.open.value;exterior.value=next.kind==='boarding'?1:0;
    if(next.kind==='boarding'&&next.progress<=.225)decks[deck].group.visible=false;
    trails.visible=next.kind==='boarding';trails.traverse(obj=>{if(obj instanceof T.Mesh)obj.material.opacity=next.kind==='boarding'?.33*(1-T.MathUtils.smoothstep(next.progress,.23,.80)):0;});
    if(next.kind==='seat'){
      const seat=next.seat,y=floorY(deck);
      // Broad indirect ceiling and window fill. Keeping the sources away from
      // the liner avoids the inverse-square hotspot beside a window seat.
      if(deck==='upper'){
        const {desk,tableY,lampZ}=consoleLayout(seat);
        cabinLight.position.set(seat.x+desk,y+tableY+.173,seat.z+lampZ);
        cabinLight.color.set('#ffb653');
      }else{
        cabinLight.position.set(seat.x*.33,y+2.70,seat.z+.50);
        cabinLight.color.set('#ffdfac');
      }
      windowLight.position.set((Math.sign(seat.x)||1)*5.14,y+2.06,seat.z-1.18);
    }
    hoverLabel.hidden=true;canvas.style.cursor='';canvas.tabIndex=next.kind==='seat'?0:-1;
    canvas.setAttribute('aria-label',next.kind==='seat'?'View from seat '+next.seat.id+'. Drag or use the arrow keys to look around.':'3D aircraft model. The seat map also lists the seats.');request();
  }
  function resize(){
    width=Math.max(1,host.clientWidth);height=Math.max(1,host.clientHeight);camera.aspect=width/height;camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);overlay.width=width;overlay.height=height;tween=null;applyPose(pose(mode));request();
  }
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);
  function region(e:PointerEvent){
    const r=canvas.getBoundingClientRect();
    for(const [c,path] of footprints){if(ink.isPointInPath(path,e.clientX-r.left,e.clientY-r.top))return c;}
  }
  function pick(e:PointerEvent){
    if(mode.kind!=='cabin'||!shown)return;
    const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(pointer,camera);const target=hitTargets.get(mode.cabin.id)!;
    const hit=ray.intersectObject(target.mesh,false)[0];return hit?.instanceId===undefined?undefined:target.seats[hit.instanceId];
  }
  function turn(dx:number,dy=0){
    if(mode.kind!=='seat')return;
    tween=null;yaw+=dx;pitch=clamp(pitch+dy,-1.24,1.17);applyPose(pose(mode));request();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return;
    drag={x:e.clientX,y:e.clientY,startYaw:mode.kind==='seat'?yaw:orbit,startPitch:mode.kind==='seat'?pitch:tilt};
    if(mode.kind==='seat')canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return;
    if(drag&&mode.kind==='seat'){yaw=drag.startYaw;pitch=drag.startPitch;turn((drag.x-e.clientX)*.006,(e.clientY-drag.y)*.005);return;}
    if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){
      canvas.setPointerCapture(e.pointerId);tween=null;
      orbit=drag.startYaw+(drag.x-e.clientX)*.006;tilt=clamp(drag.startPitch+(drag.y-e.clientY)*.004,-.8,.85);
      hoverLabel.hidden=true;applyPose(pose(mode));request();return;
    }
    if(mode.kind==='boarding'&&e.pointerType==='mouse'){const c=region(e);setHighlight(c);canvas.style.cursor=c?'pointer':'grab';return;}
    if(mode.kind!=='cabin'||e.pointerType!=='mouse')return;
    const s=pick(e);hoverPlace(s);hoverLabel.hidden=!s;
    canvas.style.cursor=s?(s.available?'pointer':'not-allowed'):'default';
    if(s){
      const rc=canvas.getBoundingClientRect();hoverLabel.style.left=clamp(e.clientX-rc.left,60,width-60)+'px';
      hoverLabel.style.top=clamp(e.clientY-rc.top-26,18,height-18)+'px';hoverLabel.textContent=s.id+' · '+(s.available?s.position:'Occupied');
    }
  });
  canvas.addEventListener('pointerup',e=>{
    if(!drag||!e.isPrimary)return;
    const click=Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<9;drag=null;
    if(click&&mode.kind==='boarding'){const c=region(e);if(c)onCabin(c);}
    if(click&&mode.kind==='cabin'){const s=pick(e);if(s?.available)onSeat(s);}
  });
  canvas.addEventListener('pointercancel',()=>{drag=null;});canvas.addEventListener('pointerleave',()=>{setHighlight();hoverPlace();hoverLabel.hidden=true;if(mode.kind!=='seat')drag=null;});
  canvas.addEventListener('keydown',e=>{
    if(mode.kind!=='seat')return;
    const deltas:Record<string,[number,number]>={ArrowLeft:[-.24,0],ArrowRight:[.24,0],ArrowUp:[0,.16],ArrowDown:[0,-.16]};
    const d=deltas[e.key];if(d){e.preventDefault();turn(...d);}
  });
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;for(const texture of photos.values())texture.dispose();photos.clear();cancelAnimationFrame(frame);resizeObserver.disconnect();markers.replaceChildren();onLoss();});
  resize();setView(mode,false);
  function warmCabinShaders(){
    if(dead||mode.kind!=='boarding')return;
    // Compile the shadowed cabin shaders during the exterior scene so the
    // first move through the roof does not wait on the graphics driver.
    const shadows=renderer.shadowMap.enabled;renderer.shadowMap.enabled=true;
    try{void renderer.compileAsync(scene,camera).catch(()=>{});}finally{renderer.shadowMap.enabled=shadows;}
  }
  if('requestIdleCallback' in window)window.requestIdleCallback(warmCabinShaders,{timeout:1400});
  else setTimeout(warmCabinShaders,280);
  function setPanorama(value:boolean,animate:boolean){
    if(mode.kind!=='seat'||wanted===value)return;
    viewFade?.cancel();
    if(animate&&shown)dissolveView(430);
    tween=null;wanted=value;
    if(value){
      modelHeading={yaw,pitch};
      ({yaw,pitch}=photoHeading);
      inspection=undefined;
      requestPhoto(mode.seat);
    }else{
      photoHeading={yaw,pitch};
      inspection=seatInspection(mode.seat,camera.aspect);
      ({yaw,pitch}=modelHeading);
    }
    panoInstant=true;applyPose(pose(mode));request();
  }
  return {setView,
    setPanorama,
    snap(){tween=null;viewFade?.cancel();panoInstant=true;applyPose(pose(mode));request();},
    show(value:boolean){shown=value;markers.hidden=!value;if(value)request();else hoverLabel.hidden=true;}
  };
}
export type World=Awaited<ReturnType<typeof createWorld>>;
