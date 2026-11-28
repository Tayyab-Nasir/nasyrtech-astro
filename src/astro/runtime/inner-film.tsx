import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { Pause, Play } from '@phosphor-icons/react';
import { useSiteMotion } from '../MotionPreference';

export type FilmDetail = { title:string;label:string;poster:string;duration:string;fileStem:string;fourK:boolean };
export function FilmPlayer({compact=false,detail}:{compact?:boolean;detail:FilmDetail}) {
  const ref=useRef<HTMLDivElement>(null), video=useRef<HTMLVideoElement>(null);
  const visible=useInView(ref,{amount:.2}),enabled=useSiteMotion();
  const reached=useInView(ref,{margin:'200px',once:true});
  const [paused,setPaused]=useState(false),[quality,setQuality]=useState('hd'),[failed,setFailed]=useState(false),[requested,setRequested]=useState(false);
  useEffect(()=>{
    const el=video.current;if(!el)return;
    const sync=()=>{if((enabled||requested)&&visible&&!paused&&!document.hidden){el.play().catch(error=>{if(error.name!=="AbortError")setPaused(true);});}else el.pause();};
    sync();el.addEventListener('loadeddata',sync);document.addEventListener('visibilitychange',sync);return()=>{el.removeEventListener('loadeddata',sync);document.removeEventListener('visibilitychange',sync);el.pause();};
  },[visible,enabled,paused,quality,reached,detail.fileStem,requested]);
  return <div className={`motion-film ${compact?'is-compact':''}`} ref={ref} data-inner-film={JSON.stringify(detail)}>
    {!failed?<video ref={video} src={reached?`/videos/${detail.fileStem}-${quality}.mp4`:undefined} poster={detail.poster} muted loop playsInline preload="none" onError={()=>setFailed(true)} aria-label={detail.label}/>:<img src={detail.poster} alt={detail.label} width="1920" height="1080"/>}
    <div className="film-controls"><span>{detail.title} <span className="film-duration">/ {detail.duration}</span></span><div>
      <button aria-label={paused||(!enabled&&!requested)?'Play film':'Pause film'} disabled={failed} onClick={()=>{if(!enabled&&!requested){setRequested(true);setPaused(false);}else setPaused(v=>!v);}}>{paused||(!enabled&&!requested)?<Play size={18} weight="fill"/>:<Pause size={18} weight="fill"/>}</button>
      {detail.fourK&&<button aria-label="4K video quality" aria-pressed={quality==='4k'} title={quality==='4k'?'Switch to HD video':'Switch to 4K video'} onClick={()=>setQuality(v=>v==='4k'?'hd':'4k')} disabled={failed}>4K</button>}
    </div></div>
    {failed&&<p className="film-error">The film could not load. The original artwork is shown instead.</p>}
  </div>;
}
