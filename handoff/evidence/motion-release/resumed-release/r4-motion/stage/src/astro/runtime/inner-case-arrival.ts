import { surfaceFailed, surfaceRecovered } from './surface-recovery';

type Adopt = () => (button:HTMLButtonElement) => void;
export function prepareCaseMedia(section:HTMLElement,load:()=>Promise<Adopt>){
  const pending:{button:HTMLButtonElement;action:string}[]=[];
  let loading=false, observer:IntersectionObserver|undefined;
  const intent=['pointerover','pointerdown','focusin'];
  function listen(){for(const name of intent)section.addEventListener(name,start);section.addEventListener('click',capture,true);}
  function stop(){observer?.disconnect();for(const name of intent)section.removeEventListener(name,start);section.removeEventListener('click',capture,true);}
  async function start(){
    if(loading)return;loading=true;observer?.disconnect();
    try{
      const adopt=await load();if(!section.isConnected){stop();return;}
      const replay=adopt();stop();
      for(const {button,action} of pending.splice(0)){
        // Never reinterpret a click on the local poster as permission to embed
        // a remote website if a preceding queued tab switch changed the button.
        if(section.contains(button)&&!button.disabled&&button.dataset.caseMediaAction===action)replay(button);
      }
      section.dataset.astroSurface='ready';surfaceRecovered(section);
    }catch{
      stop();pending.length=0;loading=false;
      surfaceFailed(section,()=>{listen();void start();});
    }
  }
  function capture(event:MouseEvent){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    const button=event.target instanceof Element?event.target.closest<HTMLButtonElement>('button[data-case-media-action]'):null;
    if(!button||button.disabled||button.form||button.closest('[inert],dialog,astro-island'))return;
    event.preventDefault();event.stopImmediatePropagation();
    if(pending.length<16)pending.push({button,action:button.dataset.caseMediaAction!});
    void start();
  }
  listen();
  if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))void start();},{rootMargin:'320px 0px'});observer.observe(section);}
  else void start();
}
