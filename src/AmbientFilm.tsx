import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { usePageActive, useSiteMotion } from './MotionExperience';

/** Poster first. Attach a small movie only while the scene is actually visible. */
export default function AmbientFilm({name,className}:{name:'hero'|'footer';className?:string}) {
  const ref=useRef<HTMLVideoElement>(null), visible=useInView(ref,{amount:.05});
  const enabled=useSiteMotion(), active=usePageActive();
  const [source,setSource]=useState<string>(),[playing,setPlaying]=useState(false),[failed,setFailed]=useState(false);
  useEffect(() => {
    const video=ref.current;if(!video)return;
    const connection=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
    const constrained=connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? '');
    const sync=()=>{
      if(!document.hidden&&enabled&&active&&visible&&!constrained&&!failed) {
        if(!source)setSource(`/videos/ambient/${name}-${matchMedia('(max-width: 800px)').matches?'mobile':'desktop'}.mp4`);
        void video.play().catch(()=>{});
      } else video.pause();
    };
    sync();
    document.addEventListener('visibilitychange',sync);
    return()=>{document.removeEventListener('visibilitychange',sync);video.pause();};
  },[enabled,active,visible,source,name,failed]);
  return <div className={`ambient-film ${className??''}`} data-playing={playing} aria-hidden="true">
    <img src={`/images/ambient/${name}-poster.webp`} alt="" width={name==='hero'?1280:960} height={name==='hero'?724:540} loading={name==='hero'?'eager':'lazy'} fetchPriority={name==='hero'?'high':'auto'} decoding="async"/>
    <video ref={ref} src={source} muted loop playsInline preload="none" tabIndex={-1}
      onPlaying={()=>setPlaying(true)} onError={()=>{setFailed(true);setPlaying(false);}}/>
  </div>;
}
