import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import gsap from 'gsap';
import { useSiteMotion } from './MotionExperience';
import { flatProjection, globeRadius, initialView, projectCity } from './location-cartography';
import type { AtlasGeography, AtlasMode, AtlasRenderer, CanvasSize, Coordinates } from './location-cartography';

const clamp = (n:number, low:number, high:number) => Math.max(low, Math.min(n,high));
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const referenceSize = { width: 640, height: 430 };
export type AtlasSelection<Id extends string> = { id: Id; visits: number };
type LabelOffsets = Readonly<Record<string, [number, number]>>;

function placement(id:string, mode:AtlasMode, size:CanvasSize, view:Coordinates, labelWidth:number, geography: AtlasGeography, offsets: LabelOffsets) {
  const point=projectCity(id,mode,size,view,geography);
  const [dx,dy]=offsets[id] ?? [18,-25], gap=size.width<440?.8:1;
  const half=labelWidth/2;
  const labelX=clamp(point.x+dx*gap+Math.sign(dx)*half,half+5,size.width-half-5);
  const labelY=clamp(point.y+dy*gap,24,size.height-24);
  return {...point,labelX,labelY,endX:clamp(point.x,labelX-half,labelX+half)};
}

type ViewportProps<Id extends string> = {
  mode:AtlasMode; selected:AtlasSelection<Id>; onSelect:(id:Id)=>void; onGlobeUnavailable:()=>void;
  cities: readonly {id:Id; city:string}[]; geography: AtlasGeography; offsets: LabelOffsets; name: string;
};

export function AtlasViewport<Id extends string>({mode,selected,onSelect,onGlobeUnavailable,cities,geography,offsets,name}:ViewportProps<Id>) {
  const stage=useRef<HTMLDivElement>(null), layer=useRef<HTMLDivElement>(null), flatLand=useRef<HTMLDivElement>(null);
  const leaders=useRef<SVGSVGElement>(null);
  const labels=useRef<Partial<Record<string,HTMLButtonElement>>>({});
  const widths=useRef<Partial<Record<string,number>>>({});
  const marks=useRef<Partial<Record<string,SVGGElement>>>({});
  const engine=useRef<AtlasRenderer|null>(null);
  const geometry=useRef<CanvasSize>(referenceSize), view=useRef<Coordinates>({...initialView});
  const selection=useRef(selected.id), displayMode=useRef(mode), visible=useRef(false);
  const flight=useRef<gsap.core.Tween|null>(null);
  const entered=useRef(false), motionAllowed=useRef(false), interacted=useRef(false);
  const gesture=useRef<{id:number; x:number; y:number; lastX:number; lastY:number; lastTime:number; vx:number; vy:number; lat:number; lon:number; dragging:boolean}|null>(null);
  const [started,setStarted]=useState(false), [ready,setReady]=useState<AtlasMode|null>(null);
  const motion=useSiteMotion();

  const draw=useCallback(()=>{
    const size=geometry.current, kind=displayMode.current, face=view.current;
    const occupied: {x:number; y:number; half:number}[] = [];
    leaders.current?.setAttribute('viewBox',`0 0 ${size.width} ${size.height}`);
    function plot(id: Id) {
      const label=labels.current[id], mark=marks.current[id];
      if(!mark)return;
      const width=widths.current[id] || 74;
      const p=placement(id,kind,size,face,width,geography,offsets);
      mark.style.visibility=p.visible?'visible':'hidden';
      let showLabel=p.visible;
      if(label) {
        if(geography.world && showLabel) {
          const half=width/2+3;
          showLabel=!occupied.some(box=>Math.abs(box.y-p.labelY)<44 && Math.abs(box.x-p.labelX)<box.half+half);
          if(showLabel)occupied.push({x:p.labelX,y:p.labelY,half});
        }
        label.style.left=`${p.labelX}px`; label.style.top=`${p.labelY}px`;
        label.style.visibility=showLabel?'visible':'hidden';
      }
      const line=mark.firstElementChild!, dot=mark.lastElementChild!;
      if (line !== dot) {
        if(geography.world)line.setAttribute('visibility',showLabel?'visible':'hidden');
        line.setAttribute('x1',String(p.x)); line.setAttribute('y1',String(p.y));
        line.setAttribute('x2',String(p.endX)); line.setAttribute('y2',String(p.labelY));
      }
      dot.setAttribute('cx',String(p.x)); dot.setAttribute('cy',String(p.y));
    }
    // The selected city takes precedence when labels compete for space.
    plot(selection.current);
    for(const {id} of cities) if(id!==selection.current)plot(id);
    if(flatLand.current&&kind==='map') {
      const {unit,originX,originY}=flatProjection(size,geography.world);
      Object.assign(flatLand.current.style,{width:`${unit*360}px`,height:`${unit*180}px`,left:`${originX-unit*180}px`,top:`${originY-unit*90}px`});
    }
    if(visible.current && !document.hidden) engine.current?.draw(size,face,selection.current);
  },[cities,geography,offsets]);

  useBrowserLayoutEffect(()=>{
    if(!stage.current)return;
    const measure=()=>{const element=stage.current;if(!element)return;
      geometry.current={width:element.clientWidth,height:element.clientHeight};
      for(const {id} of cities)widths.current[id]=labels.current[id]?.offsetWidth;
      if(element.clientWidth&&element.clientHeight)draw();
    };
    measure();
    const resize=new ResizeObserver(measure); resize.observe(stage.current);
    const observe=new IntersectionObserver(entries=>{
      visible.current=entries[0].isIntersecting;
      if(visible.current){setStarted(true);draw();}
    },{rootMargin:'120px'});
    observe.observe(stage.current);
    document.addEventListener('visibilitychange',draw);
    return ()=>{resize.disconnect();observe.disconnect();document.removeEventListener('visibilitychange',draw);flight.current?.kill();};
  },[cities,draw]);

  useBrowserLayoutEffect(()=>{
    displayMode.current=mode; selection.current=selected.id;
    motionAllowed.current=motion;
    const label=labels.current[selected.id];
    if(label)widths.current[selected.id]=label.offsetWidth;
    if(selected.visits)interacted.current=true;
    flight.current?.kill(); gesture.current=null;
    if(stage.current)delete stage.current.dataset.dragging;
    if(mode==='globe' && selected.visits) {
      const target=geography.positions[selected.id], delta=((target.lon+10-view.current.lon)%360+540)%360-180;
      const lat=target.lat-7,lon=view.current.lon+delta;
      if(motion && visible.current && engine.current) {
        flight.current=gsap.to(view.current,{lon,lat,duration:.95,ease:'power3.inOut',onUpdate:draw});
      } else Object.assign(view.current,{lon,lat});
    }
    draw();
  },[mode,selected,motion,draw,geography]);

  useEffect(()=>{
    if(!started||!layer.current)return;
    const mount=layer.current, canvas=document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true'); mount.append(canvas);
    let cancelled=false, result:AtlasRenderer|undefined;
    setReady(null);
    const contextLost=(event:Event)=>{event.preventDefault();if(!cancelled)onGlobeUnavailable();};
    if(mode==='globe')canvas.addEventListener('webglcontextlost',contextLost);
    async function start() {
      try {
        const create=mode==='globe' ? (await import('./location-globe')).createGlobe : (await import('./location-flat-map')).createFlatMap;
        if(cancelled)return;
        result=await create(canvas,geography);
        if(cancelled){result.dispose();return;}
        engine.current=result;
        result.draw(geometry.current,view.current,selection.current);
        setReady(mode);draw();
        if(mode==='globe'&&!entered.current) {
          entered.current=true;
          if(motionAllowed.current&&!interacted.current&&visible.current&&!document.hidden){
            view.current.lon=initialView.lon-13;
            flight.current=gsap.to(view.current,{lon:initialView.lon,duration:1.25,ease:'power2.out',onUpdate:draw});
          }
        }
      } catch {
        if(!cancelled && mode==='globe')onGlobeUnavailable();
      }
    }
    void start();
    return ()=>{cancelled=true;canvas.removeEventListener('webglcontextlost',contextLost);
      if(engine.current===result)engine.current=null;
      result?.dispose();canvas.remove();
    };
  },[mode,started,draw,onGlobeUnavailable,geography]);

  function down(e:PointerEvent<HTMLDivElement>) {
    if(mode!=='globe'||ready!=='globe'||e.button!==0||!e.isPrimary||(e.target as Element).closest('button,a'))return;
    flight.current?.kill();
    interacted.current=true;
    gesture.current={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,lastTime:e.timeStamp,vx:0,vy:0,lat:view.current.lat,lon:view.current.lon,dragging:false};
  }
  function move(e:PointerEvent<HTMLDivElement>) {
    const drag=gesture.current;if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.dragging) {
      if(Math.abs(dx)+Math.abs(dy)<5)return;
      if(e.pointerType==='touch' && Math.abs(dy)>Math.abs(dx)){gesture.current=null;return;}
      drag.dragging=true;e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.dataset.dragging='true';
    }
    const sensitivity=75/globeRadius(geometry.current);
    const elapsed=Math.max(8,e.timeStamp-drag.lastTime);
    drag.vx=(e.clientX-drag.lastX)/elapsed;drag.vy=(e.clientY-drag.lastY)/elapsed;
    drag.lastTime=e.timeStamp;drag.lastX=e.clientX;drag.lastY=e.clientY;
    view.current.lon=drag.lon-dx*sensitivity;
    view.current.lat=clamp(drag.lat+dy*sensitivity,-78,78);
    draw();
  }
  function up(e:PointerEvent<HTMLDivElement>) {
    const drag=gesture.current;
    if(!drag||drag.id!==e.pointerId)return;
    gesture.current=null;
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
    delete e.currentTarget.dataset.dragging;
    if(e.type==='pointerup'&&drag.dragging&&motionAllowed.current&&e.timeStamp-drag.lastTime<90) {
      flight.current=gsap.to(view.current,{lon:view.current.lon-clamp(drag.vx*18,-22,22),
        lat:clamp(view.current.lat+clamp(drag.vy*10,-10,10),-78,78),duration:.48,ease:'power3.out',onUpdate:draw});
    }
  }
  function key(e:KeyboardEvent<HTMLDivElement>) {
    if(e.target!==e.currentTarget||mode!=='globe'||ready!=='globe')return;
    const steps:Record<string,[number,number]>={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,10],ArrowDown:[0,-10]};
    const step=steps[e.key];if(!step)return;
    e.preventDefault();flight.current?.kill();
    view.current.lon+=step[0];view.current.lat=clamp(view.current.lat+step[1],-78,78);draw();
  }

  return <div className="atlas-viewport" data-mode={mode} data-ready={ready===mode} ref={stage}
    role="group" aria-label={mode==='globe'?`${name} globe. Drag to rotate, or use the arrow keys.`:`${name} map. Select a city.`}
    tabIndex={mode==='globe'?0:undefined} onKeyDown={key}
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
    onPointerLeave={e=>{if(!gesture.current?.dragging)up(e);}}>
    {mode==='globe'?<img className="atlas-poster" src="/images/locations/globe-poster.webp"
      srcSet="/images/locations/globe-poster-320.webp 320w, /images/locations/globe-poster-480.webp 480w, /images/locations/globe-poster-512.webp 512w, /images/locations/globe-poster-720.webp 720w, /images/locations/globe-poster.webp 960w"
      sizes="(max-width: 750px) clamp(245px, 61vw, 358px), clamp(313px, 28vw, 480px)"
      width="960" height="960" alt="" draggable={false} fetchPriority="high"/>:<div className="atlas-flat-land" ref={flatLand} aria-hidden="true"/>}
    <div className="atlas-canvas-layer" ref={layer} aria-hidden="true"/>
    <svg ref={leaders} className="atlas-leaders" viewBox="0 0 640 430" preserveAspectRatio="none" aria-hidden="true">{cities.map(({id})=>{
      const p=placement(id,mode,referenceSize,initialView,74,geography,offsets);
      const labelled=Boolean(offsets[id]) || id===selected.id;
      return <g key={id} data-current={id===selected.id} data-labelled={labelled} ref={node=>{if(node)marks.current[id]=node;}}
        style={{visibility:p.visible?'visible':'hidden'}}>
        {labelled && <line x1={p.x} y1={p.y} x2={p.endX} y2={p.labelY}/>}<circle cx={p.x} cy={p.y} r={id===selected.id?4.5:labelled?3.1:2.15}/>
      </g>;
    })}</svg>
    {cities.filter(({id})=>offsets[id] || id===selected.id).map(({id,city})=>{
      const p=placement(id,mode,referenceSize,initialView,74,geography,offsets);
      return <button key={id} ref={node=>{if(node)labels.current[id]=node;else delete labels.current[id];}} type="button" className="atlas-pin"
        style={{left:`${p.labelX/referenceSize.width*100}%`,top:`${p.labelY/referenceSize.height*100}%`,visibility:p.visible?'visible':'hidden'}}
        aria-pressed={selected.id===id} aria-label={`Focus ${city} on the ${mode}`} onClick={()=>onSelect(id)}><span>{city}</span></button>;
    })}
  </div>;
}
