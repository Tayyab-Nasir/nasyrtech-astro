/** Scrub the locally rendered flight. A poster remains visible until the video actually paints. */
export function boardingFilm(element: HTMLElement) {
  const video=element.querySelector('video')!;
  const phone=matchMedia('(max-width:680px)');
  let progress=0,enabled=false,source='',objectUrl='';
  function seek(){
    if(!enabled||video.readyState<2||!video.duration||video.seeking)return;
    const time=progress*Math.max(0,video.duration-1/40);
    if(Math.abs(time-video.currentTime)<.014)return;
    video.currentTime=time;
  }
  async function start(){
    const next='/images/emirates-seat-experience/boarding-'+(phone.matches?'phone':'wide')+'.mp4';
    if(source===next)return;
    source=next;element.classList.remove('painted');
    try{
      const response=await fetch(next);if(!response.ok)throw Error('Boarding film unavailable');
      const data=await response.blob();if(source!==next)return;
      const old=objectUrl;objectUrl=URL.createObjectURL(data);video.src=objectUrl;video.preload='auto';video.load();
      if(old)URL.revokeObjectURL(old);
    }catch{if(source===next){video.src=next;video.preload='auto';video.load();}}
  }
  function presentFrame(){
    element.classList.toggle('painted',enabled&&video.readyState>=2);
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
