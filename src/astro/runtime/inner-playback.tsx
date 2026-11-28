import { useEffect, useRef } from 'react';
import { useInView } from 'framer-motion';

// Explicitly requested playback remains available when ambient site motion is off.
export default function LocalPlayback({src,poster,label}:{src:string;poster:string;label:string}){
 const video=useRef<HTMLVideoElement>(null), frame=useRef<HTMLDivElement>(null), wasVisible=useRef(false);
 const visible=useInView(frame,{amount:.12});
 useEffect(()=>{const pause=()=>{if(document.hidden)video.current?.pause();};document.addEventListener('visibilitychange',pause);return()=>document.removeEventListener('visibilitychange',pause);},[]);
 useEffect(()=>{if(visible)wasVisible.current=true;else if(wasVisible.current)video.current?.pause();},[visible]);
 return <div ref={frame} className="source-video"><video ref={video} src={src} poster={poster} controls autoPlay muted playsInline preload="metadata" aria-label={label}/></div>;
}
