import { useEffect, useRef, useState } from 'react';
import { ACESFilmicToneMapping, AmbientLight, DirectionalLight, ExtrudeGeometry, Group, MathUtils, Mesh, MeshPhysicalMaterial, Path, PerspectiveCamera, Scene, Shape, Vector2, WebGLRenderer } from 'three';
import type { MotionValue } from 'framer-motion';
import gsap from 'gsap';
import { brandContours, type BrandContour } from './brand-contours';

type Input = { x: MotionValue<number>; y: MotionValue<number>; progress: MotionValue<number>; replay: number; symbolOnly: boolean; presentation: 'studio' | 'intro'; onReady: () => void };
function inside(point: [number, number], polygon: [number, number][]) {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a[1] > point[1]) !== (b[1] > point[1]) && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) result = !result;
  }
  return result;
}
function geometry(contours: BrandContour[], width: number, height: number, depth: number) {
  const shapes = contours.filter(c => !c.hole).map(contour => {
    const shape = new Shape(contour.points.map(([x, y]) => new Vector2((x - .5) * width, (y - .5) * height)));
    for (const hole of contours.filter(c => c.hole && inside(c.points[0], contour.points)))
      shape.holes.push(new Path(hole.points.map(([x, y]) => new Vector2((x - .5) * width, (y - .5) * height))));
    return shape;
  });
  const model = new ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .018, bevelThickness: .018, curveSegments: 20 });
  model.translate(0, 0, -depth / 2);
  return model;
}
export default function BrandDepthScene({x,y,progress,replay,symbolOnly,presentation,onReady}:Input) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const spin=useRef<((replay:number)=>void)|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const surface=canvas.current!;
    let renderer:WebGLRenderer;
    try{renderer=new WebGLRenderer({canvas:surface,alpha:true,antialias:true,powerPreference:'low-power'});}
    catch{setFailed(true);return;}
    renderer.setClearAlpha(0);renderer.toneMapping=ACESFilmicToneMapping;
    renderer.setPixelRatio(Math.min(1.25,Math.max(1,window.devicePixelRatio||1)));
    const scene=new Scene(),camera=new PerspectiveCamera(30,1,.1,1000),group=new Group();
    group.position.x=symbolOnly?0:.25;scene.add(group,new AmbientLight(0xffffff,.5));
    for(const [color,intensity,px,py,pz] of [[0xffffff,3,3,4,5],[0x9ebaff,1.5,-4,-1,2]]){
      const light=new DirectionalLight(color,intensity);light.position.set(px,py,pz);scene.add(light);
    }
    const face=new MeshPhysicalMaterial({color:'#2447ff',metalness:.45,roughness:.23,clearcoat:1,clearcoatRoughness:.12});
    const edge=new MeshPhysicalMaterial({color:'#122ca5',metalness:.65,roughness:.2,clearcoat:1});
    const symbol=new Mesh(geometry(brandContours.symbol,symbolOnly?2.4:1.65,symbolOnly?2.25:1.55,.24),[face,edge]);
    group.add(symbol);
    let letters:Mesh<ExtrudeGeometry>|undefined;
    if(!symbolOnly){
      symbol.position.set(-2.9,0,.03);
      letters=new Mesh(geometry(brandContours.lettering,4.9,.92,.12),[face,edge]);
      letters.position.set(.75,-.015,0);group.add(letters);
    }
    let frame=0,last=performance.now(),alive=true,ready=false,painted=false;
    let timeline:gsap.core.Timeline|undefined,environment:{dispose:()=>void}|undefined;
    let compiling: Promise<unknown> | undefined;
    const invalidate=()=>{if(alive&&ready&&!frame)frame=requestAnimationFrame(paint);};
    function paint(now:number){
      frame=0;const dt=Math.min(.1,(now-last)/1000);last=now;
      if(!timeline?.isActive()){
        group.rotation.y=MathUtils.euclideanModulo(group.rotation.y+Math.PI,Math.PI*2)-Math.PI;
        const tx=.14-y.get()*.6,ty=-.25+x.get()*.95,tz=(progress.get()-.5)*.13;
        group.rotation.x=MathUtils.damp(group.rotation.x,tx,8,dt);group.rotation.y=MathUtils.damp(group.rotation.y,ty,8,dt);group.rotation.z=MathUtils.damp(group.rotation.z,tz,8,dt);
        if(Math.abs(group.rotation.x-tx)+Math.abs(group.rotation.y-ty)+Math.abs(group.rotation.z-tz)>.001)invalidate();
      }
      renderer.render(scene,camera);
      if(!painted){painted=true;onReady();}
    }
    function resize(){
      const w=surface.clientWidth,h=surface.clientHeight;if(!w||!h)return;
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=symbolOnly?6.2:Math.max(7.8,15.7/Math.max(.5,camera.aspect));camera.updateProjectionMatrix();invalidate();
    }
    const observer=new ResizeObserver(resize);observer.observe(surface);resize();
    const remove=[x,y,progress].map(v=>v.on('change',invalidate));
    const turn=(count:number)=>{
      if(!ready)return;
      timeline?.kill();const opening=presentation==='intro'&&!count;
      timeline=gsap.timeline({onUpdate:invalidate,onComplete:invalidate});
      timeline.fromTo(group.rotation,{x:opening?.4:.28,y:count?-.25:opening?-1.9:-.75,z:opening?-.08:0},{x:.14,y:count?Math.PI*2-.25:-.25,z:0,duration:count?1.35:opening?1.25:.9,ease:'power3.inOut'});
      const scale=opening?.68:.9;timeline.fromTo(group.scale,{x:scale,y:scale,z:scale},{x:1,y:1,z:1,duration:opening?1.1:.8,ease:'back.out(1.5)'},0);
    };
    let requested=0;spin.current=count=>{requested=count;turn(count);};
    void import('./brand-environment').then(async({studioEnvironment})=>{
      const result=await studioEnvironment(renderer,()=>!alive);if(!result)return;
      if(!alive){result.dispose();return;}
      environment=result;scene.environment=result.texture;
      compiling=renderer.compileAsync(scene,camera);
      await compiling;
      compiling=undefined;
      if(!alive)return;
      ready=true;turn(requested);invalidate();
    }).catch(()=>{if(alive)setFailed(true);});
    return ()=>{
      alive=false;spin.current=null;cancelAnimationFrame(frame);timeline?.kill();observer.disconnect();remove.forEach(off=>off());
      const release=()=>{
        environment?.dispose();symbol.geometry.dispose();letters?.geometry.dispose();face.dispose();edge.dispose();renderer.dispose();renderer.forceContextLoss();
      };
      // Three polls each material's program after compileAsync returns. A skip
      // may remove this canvas in that interval; keep its GPU handles until the poll settles.
      if(compiling)void compiling.then(release,release);else release();
    };
  },[x,y,progress,symbolOnly,presentation,onReady]);
  useEffect(()=>spin.current?.(replay),[replay]);
  if(failed)throw new Error('The brand scene could not initialize');
  return <canvas ref={canvas} style={{display:'block',width:'100%',height:'100%'}}/>;
}
