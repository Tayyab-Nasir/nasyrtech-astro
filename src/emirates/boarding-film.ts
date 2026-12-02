import { portraitFilmMedia } from './boarding-framing';

/** Scrub the locally rendered flight. A poster remains visible until the video actually paints. */
export function boardingFilm(element: HTMLElement) {
  const video=element.querySelector('video')!;
  const phone=matchMedia(portraitFilmMedia);
  let progress=0,enabled=false,source='',loadedSource='',objectUrl='';
  let download:AbortController|undefined;
  const frameTime=()=>progress*Math.max(0,video.duration-1/40);
  function seek(){
    if(!enabled||source!==loadedSource||video.readyState<2||!video.duration||video.seeking)return;
    const time=frameTime();
    if(Math.abs(time-video.currentTime)<.014)return;
    video.currentTime=time;
  }
  async function start(){
    const next='/images/emirates-seat-experience/boarding-'+(phone.matches?'phone':'wide')+'.mp4';
    if(source===next)return;
    download?.abort();const job=new AbortController();download=job;
    source=next;element.classList.remove('painted');
    try{
      const response=await fetch(next,{signal:job.signal});if(!response.ok)throw Error('Boarding film unavailable');
      const data=await response.blob();if(job.signal.aborted)return;
      const old=objectUrl;objectUrl=URL.createObjectURL(data);loadedSource=next;video.src=objectUrl;video.preload='auto';video.load();
      if(old)URL.revokeObjectURL(old);
    }catch{
      if(job.signal.aborted)return;
      loadedSource=next;video.src=next;video.preload='auto';video.load();
      if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl='';}
    }
  }
  function presentFrame(){
    if(!enabled||source!==loadedSource)element.classList.remove('painted');
    else if(video.readyState>=2&&!video.seeking&&Math.abs(video.currentTime-frameTime())<.05)element.classList.add('painted');
    if(enabled)seek();
    else if(progress<.008&&!video.seeking&&video.currentTime>=.025)video.currentTime=0;
  }
  video.addEventListener('loadedmetadata',seek);
  video.addEventListener('loadeddata',presentFrame);
  video.addEventListener('seeked',presentFrame);
  video.addEventListener('error',()=>element.classList.remove('painted'));
  phone.addEventListener('change',()=>{if(enabled)void start();});
  return { prepare(){void start();}, scrub(value:number,active:boolean){
    progress=value;enabled=active;
    if(active)void start();
    presentFrame();
  }};
}
