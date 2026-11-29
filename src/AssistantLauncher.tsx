import type { ReactNode } from 'react';
import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ChatCircleDots, ArrowUpRight, X } from '@phosphor-icons/react';
import { maintainConversationStorage, maintainPendingBookingStorage, readPendingBooking } from './assistant-storage';
import './assistant-launcher.css';
import { readyPanelStyle } from './astro/runtime/assistant-panel-style';

const AssistantPanel = lazy(() => Promise.all([import('./AssistantPanel'),readyPanelStyle()]).then(([panel])=>panel));
class AssistantBoundary extends Component<{children: ReactNode; open: boolean}, {failed: boolean}> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  render() {
    if (!this.state.failed) return this.props.children;
    return this.props.open ? <section id="nt-assistant-panel" className="nt-panel nt-panel-loading" role="alert">
      <p>The assistant could not load. Your page and enquiry form are still available.</p>
      <p>Copy any unsent details before reloading, or email <a href="mailto:contact@nasyrtech.com">contact@nasyrtech.com</a>.</p>
      <button type="button" onClick={() => window.location.reload()}>Reload page</button>
    </section> : null;
  }
}
function contactFormVisible() {
  const form=document.querySelector('#project-brief');
  if(!form)return false;
  const rect=form.getBoundingClientRect();
  return rect.bottom>0 && rect.top<window.innerHeight;
}
export default function AssistantLauncher({ready,initialOpen=false}: {ready: boolean; initialOpen?:boolean}) {
  const [mounted,setMounted]=useState(initialOpen);
  const [loaded,setLoaded]=useState(()=>initialOpen || Boolean(readPendingBooking()));
  const [open,setOpen]=useState(initialOpen);
  const [teaser,setTeaser]=useState(false);
  const [unread,setUnread]=useState(false);
  const button=useRef<HTMLButtonElement>(null);
  // No launcher in SSR or under the first intro. After first use do not tear down
  // a visitor's inner panel, uncontrolled intake fields, or pending request on replay.
  useEffect(()=>{if(ready)setMounted(true);},[ready]);
  useEffect(()=>maintainConversationStorage(),[]);
  useEffect(()=>maintainPendingBookingStorage(),[]);
  useEffect(()=>{
    if (!ready || !mounted) return;
    let seen=false; try {seen=sessionStorage.getItem('nt-assistant-greeting')==='seen';} catch { /* optional preference */ }
    if (seen) return;
    const timer=window.setTimeout(()=>{if(!document.querySelector('dialog[open]')&&!contactFormVisible())setTeaser(true);},18000);
    return ()=>clearTimeout(timer);
  },[ready,mounted]);
  useEffect(()=>{
    if(!teaser || open)return;
    const clearOverForm=()=>{if(contactFormVisible())setTeaser(false);};
    window.addEventListener('scroll',clearOverForm,{passive:true});
    document.addEventListener('focusin',clearOverForm);
    clearOverForm();
    return()=>{window.removeEventListener('scroll',clearOverForm);document.removeEventListener('focusin',clearOverForm);};
  },[teaser,open]);
  const dismiss=()=>{setTeaser(false);try{sessionStorage.setItem('nt-assistant-greeting','seen');}catch{/* optional preference */}};
  const show=()=>{dismiss();setLoaded(true);setOpen(true);setUnread(false);};
  const minimize=()=>{setOpen(false);window.setTimeout(()=>button.current?.focus(),0);};
  if (!mounted) return null;
  return <div className="nt-assistant" data-native-scroll data-open={open} hidden={!ready} inert={!ready}>
    {teaser&&!open&&<aside className="nt-greeting" aria-label="NasyrTech assistant introduction" role={unread?'status':undefined} aria-live={unread?'polite':undefined}>
      <button className="nt-greeting-close" aria-label="Dismiss assistant greeting" onClick={dismiss}><X size={15}/></button>
      <span className="nt-eyebrow">A GOOD PLACE TO START</span>
      <button className="nt-greeting-action" onClick={show}>{unread?<>You have an update.<br/>Let's pick up your idea.</>:<>Have an idea?<br/>Let's find your next step.</>} <ArrowUpRight size={20}/></button>
      <p>{unread?'Open the assistant to continue your conversation.':'Services, packages, or a chat with the team.'}</p>
    </aside>}
    {loaded&&<AssistantBoundary open={ready&&open}><Suspense fallback={ready&&open?<section className="nt-panel nt-panel-loading" role="status">Opening your studio assistant…</section>:null}>
      <AssistantPanel open={ready&&open} onMinimize={minimize} onUnread={()=>{setUnread(true);setTeaser(true);}}/>
    </Suspense></AssistantBoundary>}
    <button ref={button} className="nt-launcher" onClick={open?minimize:show} aria-label={open?'Minimize NasyrTech assistant':`Open NasyrTech assistant${unread?', new update':''}`} aria-expanded={open} aria-controls={loaded?'nt-assistant-panel':undefined}>
      <span className="nt-launcher-icon">{open?<X size={24}/>:<ChatCircleDots size={27} weight="regular"/>}</span>
      <span className="nt-launcher-label">Ask NasyrTech <span>Ideas start here.</span></span>
      {!open&&unread&&<span className="nt-unread" aria-label="New update">1</span>}
    </button>
  </div>;
}
