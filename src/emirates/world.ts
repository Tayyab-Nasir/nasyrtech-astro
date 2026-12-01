import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeAirframe } from './airframe';
import { buildDeck } from './cabin-model';
import { cabins, floorY, seatsIn, type Cabin, type Deck, type Seat } from './inventory';

export type View = {kind:'boarding';progress:number;deck:Deck} | {kind:'cabin';cabin:Cabin} | {kind:'seat';seat:Seat};
type Pose = {eye:T.Vector3;target:T.Vector3;fov:number};
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const clamp=T.MathUtils.clamp;
const mid=(c:Cabin)=>c.z+(c.rows.length-1)*c.pitch/2;

// The horizon stays in world space while turning. The window opening and the seat position determine the sightline.
function makeSky(){
  return new T.Mesh(new T.SphereGeometry(175,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 dir; void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
    varying vec3 dir;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    float fbm(vec2 p){return .5*noise(p)+.25*noise(p*2.04+9.)+.125*noise(p*4.1-8.)+.0625*noise(p*8.3);}
    void main(){vec3 d=normalize(dir);float h=d.y;vec3 col=mix(vec3(.93,.83,.72),vec3(.33,.55,.72),smoothstep(-.05,.65,h));
      if(h<.06){vec2 sampleAt=d.xz/(.08+max(.0,-h))*.92;float n=fbm(sampleAt);vec3 clouds=mix(vec3(.67,.65,.64),vec3(1.,.96,.87),smoothstep(.30,.66,n));col=mix(col,clouds,smoothstep(.06,-.10,h));}
      col+=vec3(.15,.10,.035)*pow(max(0.,dot(d,normalize(vec3(-.9,.15,-.3)))),25.);gl_FragColor=vec4(col,1.);}
    `
  }));
}

export function createWorld(host:HTMLElement,markers:HTMLElement,onCabin:(c:Cabin)=>void,onSeat:(s:Seat)=>void,onLoss:()=>void) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;
  const canvas=renderer.domElement;canvas.setAttribute('aria-label','Aircraft model. Choose Seat map for a keyboard-accessible list.');host.append(canvas);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.035,420);
  const envMaker=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=envMaker.fromScene(room,.05);
  scene.environment=env.texture;scene.environmentIntensity=.41;room.dispose();envMaker.dispose();
  scene.add(new T.HemisphereLight('#fff4d9','#8d7b70',1.05));
  const sun=new T.DirectionalLight('#fff3d9',2.05);sun.position.set(-28,36,-21);scene.add(sun);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:12,bottom:-12,near:.5,far:48});sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.025;sun.shadow.bias=-.00028;scene.add(sun.target);
  renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  const fill=new T.DirectionalLight('#c0dbea',.54);fill.position.set(18,13,17);scene.add(fill);
  const sky=makeSky();sky.visible=false;scene.add(sky);
  const hull=makeAirframe();scene.add(hull.group);
  const decks={upper:buildDeck('upper'),main:buildDeck('main')};scene.add(decks.upper.group,decks.main.group);
  const hitTargets=new Map<Cabin['id'],{mesh:T.InstancedMesh;seats:Seat[]}>();
  const hitGeometry=new T.BoxGeometry(1,1,1), hitMaterial=new T.MeshBasicMaterial({visible:false});
  for(const c of cabins){
    const list=seatsIn(c.id),mesh=new T.InstancedMesh(hitGeometry,hitMaterial,list.length),dummy=new T.Object3D();
    list.forEach((s,i)=>{dummy.position.set(s.x,floorY(c.deck)+.71,s.z+.05);dummy.scale.set(c.width+.12,1.43,Math.min(c.pitch-.12,1.12));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.computeBoundingSphere();hitTargets.set(c.id,{mesh,seats:list});scene.add(mesh);
  }
  const ray=new T.Raycaster(), pointer=new T.Vector2(),look=v(0,0,0);
  const tips=cabins.map(c=>{
    const b=document.createElement('button');b.className='marker';b.innerHTML='<i></i>';b.append(document.createTextNode(c.name));
    b.setAttribute('aria-label','Explore '+c.name);b.addEventListener('click',()=>onCabin(c));b.hidden=true;markers.append(b);return {b,c};
  });
  const seatTags=cabins.flatMap(c=>{
    const list=seatsIn(c.id).filter(s=>s.available);
    return [list[0],list[Math.floor(list.length*.49)],list[list.length-1]].map(s=>{
      const b=document.createElement('button');b.className='marker seat-tag';b.textContent=s.id;b.hidden=true;
      b.setAttribute('aria-label','View seat '+s.id+', '+s.position);b.onclick=()=>onSeat(s);markers.append(b);return {b,s};
    });
  });
  const hoverLabel=document.createElement('div');hoverLabel.className='marker seat-tip';hoverLabel.hidden=true;hoverLabel.style.pointerEvents='none';markers.append(hoverLabel);
  let mode:View={kind:'boarding',progress:0,deck:'upper'}, frame=0, width=1,height=1,shown=false,dead=false;
  let yaw=0,pitch=0,orbit=0,tilt=0,drag:{x:number;y:number;startYaw:number;startPitch:number}|null=null;
  let tween:{from:Pose;to:Pose;start:number;duration:number;arc:number}|null=null;

  function pose(view:View):Pose{
    function orbitEye(eye:T.Vector3,target:T.Vector3){
      if(!orbit&&!tilt)return eye;
      const s=new T.Spherical().setFromVector3(eye.sub(target));s.theta+=orbit;s.phi=clamp(s.phi+tilt,.035,1.24);
      return eye.setFromSpherical(s).add(target);
    }
    if(view.kind==='boarding'){
      const t=T.MathUtils.smoothstep(view.progress,.04,.97), fit=Math.max(1,1.29/camera.aspect);
      const eye=v(93,18,-67).lerp(v(56,84,20),t).multiplyScalar(fit);
      const target=v(0,.8,0);return {eye:orbitEye(eye,target),target,fov:T.MathUtils.lerp(43,40,t)};
    }
    if(view.kind==='cabin'){
      const c=view.cabin,center=mid(c), y=floorY(c.deck);
      const distance=Math.max(12.6,(c.pitch*(c.rows.length-1)+4)*1.47,10.6/camera.aspect);
      const target=v(0,y+.30,center);
      return {eye:orbitEye(v(.12,y+distance,center-distance*.22),target),target,fov:42};
    }
    const s=view.seat,eye=v(s.x,floorY(s.cabin.deck)+1.31,s.z-.10);
    return {eye,target:eye.clone().add(v(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(6)),fov:78};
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
    if(tween){
      const raw=clamp((performance.now()-tween.start)/tween.duration,0,1);
      const t=raw<.5?4*raw*raw*raw:1-Math.pow(-2*raw+2,3)/2, {from,to,arc}=tween;
      const eye=from.eye.clone().lerp(to.eye,t);eye.y+=Math.sin(Math.PI*t)*arc;
      applyPose({eye,target:from.target.clone().lerp(to.target,t),fov:T.MathUtils.lerp(from.fov,to.fov,t)});
      if(raw===1)tween=null;
    }
    const deck=mode.kind==='boarding'?mode.deck:mode.kind==='cabin'?mode.cabin.deck:mode.seat.cabin.deck;
    const seated=mode.kind==='seat'&&camera.position.y<floorY(deck)+2.13;
    decks[deck].interior.visible=seated;sky.visible=seated;
    hull.group.visible=mode.kind==='boarding'||(Boolean(tween)&&camera.position.y>floorY(deck)+10);
    for(const {b,c} of tips){
      if(mode.kind!=='boarding'||mode.progress<.87||c.deck!==deck){b.hidden=true;continue;}
      const point=positionAt(v(0,floorY(deck)+2.8,mid(c)+(c.id==='business'||c.id==='economy'?5:-2.0)));
      b.hidden=!point.front;b.style.left=clamp(point.x,65,width-65)+'px';b.style.top=clamp(point.y+(c.id==='first'||c.id==='premium'?-28:24),32,height-32)+'px';
    }
    for(const {b,s} of seatTags){
      if(mode.kind!=='cabin'||mode.cabin!==s.cabin||tween){b.hidden=true;continue;}
      const p=positionAt(v(s.x,floorY(s.cabin.deck)+1.49,s.z-.03));
      b.hidden=!p.front;b.style.left=p.x+'px';b.style.top=p.y+'px';
    }
    renderer.render(scene,camera);host.dataset.painted='true';if(tween)request();
  }
  function request(){if(!frame&&shown&&!dead)frame=requestAnimationFrame(draw);}
  function setView(next:View,move=true){
    const prev=mode;mode=next;
    if(prev.kind!==next.kind||(next.kind==='boarding'&&next.progress<.86)){orbit=0;tilt=0;}
    const deck=next.kind==='boarding'?next.deck:next.kind==='cabin'?next.cabin.deck:next.seat.cabin.deck;
    renderer.shadowMap.enabled=next.kind!=='boarding';
    if(next.kind!=='boarding'){
      const z=next.kind==='cabin'?mid(next.cabin):next.seat.z;
      sun.target.position.set(0,floorY(deck),z);sun.position.copy(sun.target.position).add(v(-7.5,13,-6.5));
      renderer.shadowMap.needsUpdate=true;
    }else{sun.target.position.set(0,0,0);sun.position.set(-28,36,-21);}
    if(next.kind==='seat'&&(prev.kind!=='seat'||prev.seat.id!==next.seat.id)){
      yaw=next.seat.position==='Window'?Math.sign(next.seat.x)*.38:0;pitch=-.045;
    }
    const p=pose(next);
    const changed=next.kind!==prev.kind||(next.kind==='cabin'&&prev.kind==='cabin'&&next.cabin!==prev.cabin)||
      (next.kind==='seat'&&prev.kind==='seat'&&prev.seat.id!==next.seat.id);
    if(move&&changed&&shown){tween={from:{eye:camera.position.clone(),target:look.clone(),fov:camera.fov},to:p,start:performance.now(),duration:next.kind==='seat'?1450:1250,arc:next.kind==='seat'?1.24:2.0};}
    else{tween=null;applyPose(p);}
    decks.upper.group.visible=deck==='upper';decks.main.group.visible=deck==='main';
    const d=decks[deck];d.context.visible=next.kind!=='cabin';d.structure.visible=next.kind!=='cabin';
    for(const c of cabins.filter(c=>c.deck===deck)){
      d.cabinGroups[c.id]!.visible=next.kind!=='cabin'||next.cabin===c;
      d.sections[c.id]!.visible=next.kind==='cabin'&&next.cabin===c;
    }
    hull.open.value=next.kind==='boarding'?T.MathUtils.lerp(-37,38,T.MathUtils.smoothstep(next.progress,.20,.79)):38;
    hull.rim.value=floorY(deck)+.27;hoverLabel.hidden=true;canvas.style.cursor='';canvas.tabIndex=next.kind==='seat'?0:-1;
    canvas.setAttribute('aria-label',next.kind==='seat'?'View from seat '+next.seat.id+'. Drag or use the arrow keys to look around.':'3D aircraft model. The seat map also lists the seats.');request();
  }
  function resize(){
    width=Math.max(1,host.clientWidth);height=Math.max(1,host.clientHeight);camera.aspect=width/height;camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);tween=null;applyPose(pose(mode));request();
  }
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);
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
    if(mode.kind!=='cabin'||e.pointerType!=='mouse')return;
    const s=pick(e);hoverLabel.hidden=!s;
    canvas.style.cursor=s?(s.available?'pointer':'not-allowed'):'default';
    if(s){
      const rc=canvas.getBoundingClientRect();hoverLabel.style.left=clamp(e.clientX-rc.left,60,width-60)+'px';
      hoverLabel.style.top=clamp(e.clientY-rc.top-26,18,height-18)+'px';hoverLabel.textContent=s.id+' · '+(s.available?s.position:'Occupied');
    }
  });
  canvas.addEventListener('pointerup',e=>{
    if(!drag||!e.isPrimary)return;
    const click=Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<9;drag=null;
    if(click&&mode.kind==='cabin'){const s=pick(e);if(s?.available)onSeat(s);}
  });
  canvas.addEventListener('pointercancel',()=>{drag=null;});canvas.addEventListener('pointerleave',()=>{hoverLabel.hidden=true;if(mode.kind!=='seat')drag=null;});
  canvas.addEventListener('keydown',e=>{
    if(mode.kind!=='seat')return;
    const deltas:Record<string,[number,number]>={ArrowLeft:[-.24,0],ArrowRight:[.24,0],ArrowUp:[0,.16],ArrowDown:[0,-.16]};
    const d=deltas[e.key];if(d){e.preventDefault();turn(...d);}
  });
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;cancelAnimationFrame(frame);resizeObserver.disconnect();markers.replaceChildren();onLoss();});
  resize();setView(mode,false);
  return {setView,show(value:boolean){shown=value;markers.hidden=!value;if(value)request();else hoverLabel.hidden=true;},
    look(direction:string){if(direction==='reset'){yaw=0;pitch=-.04;turn(0);}else turn(direction==='left'?-Math.PI/4:Math.PI/4);}};
}
export type World=ReturnType<typeof createWorld>;
