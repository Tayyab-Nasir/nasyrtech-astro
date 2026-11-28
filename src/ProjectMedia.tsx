import { useEffect, useRef, useState } from 'react';
import { motion as m, useInView } from 'framer-motion';
import { ArrowUpRight, Play, Browser, ImageSquare, X, Check, ChatCircle, EnvelopeSimple, ArrowRight } from '@phosphor-icons/react';
import { AnimatedWords, useSiteMotion } from './MotionExperience';
import { BrandLogo } from './BrandLogo';
import { ArtImage } from './VisualMedia';
import type { Project } from './content';
import './project-media.css';

// Explicitly requested playback remains available when ambient site motion is off.
function LocalPlayback({src,poster,label}:{src:string;poster:string;label:string}){
 const video=useRef<HTMLVideoElement>(null), frame=useRef<HTMLDivElement>(null), wasVisible=useRef(false);
 const visible=useInView(frame,{amount:.12});
 useEffect(()=>{const pause=()=>{if(document.hidden)video.current?.pause();};document.addEventListener('visibilitychange',pause);return()=>document.removeEventListener('visibilitychange',pause);},[]);
 useEffect(()=>{if(visible)wasVisible.current=true;else if(wasVisible.current)video.current?.pause();},[visible]);
 return <div ref={frame} className="source-video"><video ref={video} src={src} poster={poster} controls autoPlay muted playsInline preload="metadata" aria-label={label}/></div>;
}

export function LocalFilm({src,poster,label,fourK}:{src:string;poster:string;label:string;fourK?:string}){
 const [active,setActive]=useState(false),[quality,setQuality]=useState<'hd'|'4k'>('hd');
 return <section className="section local-film" aria-label={label}>
  <div className="project-media-tabs"><span>{label}</span>{fourK&&<button aria-pressed={quality==='4k'} onClick={()=>{setQuality(quality==='hd'?'4k':'hd');setActive(false);}}>4K quality</button>}{active&&<button className="close-media" aria-label="Close concept film" onClick={()=>setActive(false)}><X size={18}/>Close</button>}</div>
  <div className="project-player">{active?<LocalPlayback key={quality} src={quality==='4k'&&fourK?fourK:src} poster={poster} label={label}/>:<><img src={poster} alt={label} width="1920" height="1080" loading="lazy"/><button className="media-launch" onClick={()=>setActive(true)}><span><Play size={27} weight="fill"/></span>Play the film</button></>}</div>
 </section>;
}

export function ProjectMedia({project}:{project:Project}){
 const [view,setView]=useState<'video'|'image'|'live'>('video'),[active,setActive]=useState(false),[failed,setFailed]=useState(false);
 const media=project.websiteMedia, film=project.embedVideoId;
 if(!media&&!film) return null;
 const source=project.liveUrl;
 const select=(next:'video'|'image'|'live')=>{setView(next);setActive(false);setFailed(false);};
 const external=view==='live'||Boolean(film);
 const iframeSource=view==='live'?source:film?`https://player.vimeo.com/video/${film}?autoplay=1&title=0&byline=0&portrait=0&badge=0&dnt=1`:undefined;
 return <section className="project-media section" aria-label={`${project.name} project presentation`}>
  <div className="source-frame-bar"><span><i/><i/><i/></span><span>{film?'NasyrTech client animation':source?new URL(source).hostname:'Client website'}</span><span>{film?'Animation':'Homepage walkthrough'}</span></div>
  <div className="project-media-tabs" aria-label="Choose project view">
   <button aria-pressed={view==='video'} onClick={()=>select('video')}><Play size={18}/>{film?'Watch the film':'Watch the walkthrough'}</button>
   {media&&<button aria-pressed={view==='image'} onClick={()=>select('image')}><ImageSquare size={18}/>Full homepage</button>}
   {source&&<button aria-pressed={view==='live'} onClick={()=>select('live')}><Browser size={18}/>Live website</button>}
   {active&&<button className="close-media" onClick={()=>setActive(false)} aria-label="Close active media"><X size={19}/>Close</button>}
  </div>
  {view==='image'&&media?<div className="full-homepage-view"><ArtImage name={project.art!} wide/><div><h2><AnimatedWords text="The whole experience."/></h2><p>Full-width homepage scroll-sequence composite, assembled from overlapping browser captures. Pinned scenes reflect the captured scroll positions.</p><a className="text-link" href={media.fullImage} target="_blank" rel="noopener noreferrer">Open the complete homepage image <ArrowUpRight size={20}/><span className="sr-only"> (opens in a new tab)</span></a></div></div>:
   <div className={`project-player ${view==='live'?'is-live':''}`}>
    {active&&!failed?(external&&iframeSource?iframeSource.startsWith('https://')?<iframe key={view} src={iframeSource} title={`${project.name} ${view==='live'?'live website':'published film'}`} referrerPolicy="no-referrer" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen onError={()=>setFailed(true)}/>:<div className="media-unavailable"><p>The original game uses HTTP and cannot be embedded in this secure website. Open the original game using the source link below.</p></div>:media?<LocalPlayback src={media.walkthrough} poster={project.image} label={`${project.name} homepage captured while scrolling from opening to footer`}/>:null):<>
      <ArtImage name={project.art!} wide eager/>
      <button className="media-launch" onClick={()=>{setFailed(false);setActive(true);}}><span>{view==='live'?<Browser size={27}/>:<Play size={27} weight="fill"/>}</span>{view==='live'?'Load the live website':film?'Play the film':'Play the homepage walkthrough'}</button>
     </>}
   </div>}
  <div className="project-media-caption"><p>{media?`Website views captured while scrolling from opening to footer, ${media.captured}. Full width retained; sampled frames replayed as a silent walkthrough.`:'Client animation by NasyrTech. Explore the story, composition and movement.'}</p>{source&&<a href={source} target="_blank" rel="noopener noreferrer" className="text-link">Open the original website <ArrowUpRight size={18}/></a>}</div>
  {view==='live'&&<p className="embed-notice">Live view loads the external website after you request it; its privacy policy applies. Some websites restrict embedding. If the frame is unavailable, use the original-site link or the local walkthrough.</p>}
 </section>;
}

const workflowStages={
 whatsapp:[{title:'Incoming enquiry',copy:'“I need a website for my new business.”',detail:'A synthetic message begins the example. No message is sent.'},{title:'Understand intent',copy:'Website project · needs discovery',detail:'Identify the question and retain the relevant conversation context.'},{title:'Prepare a response',copy:'“Let’s plan your project. What should the website help people do?”',detail:'A helpful draft asks for the missing project context.'},{title:'Human review',copy:'Review scope and commitments',detail:'Uncertain answers and project promises go to a person.'},{title:'CRM handoff',copy:'Sample enquiry → discovery task',detail:'A proposed record keeps the conversation and next action connected.'}],
 email:[{title:'Relevant context',copy:'Sample business · website refresh',detail:'Begin with a synthetic brief and an appropriate reason to reach out.'},{title:'Prepare a draft',copy:'“A clearer path from your homepage to an enquiry.”',detail:'A draft connects a specific observation with one useful next step.'},{title:'Human approval',copy:'Review relevance, tone and permissions',detail:'A person approves the message before any proposed sending action.'},{title:'Simulated schedule',copy:'Approved draft → example queue',detail:'This demonstration does not send email or run a campaign.'},{title:'Reply and handoff',copy:'Interested → discovery conversation',detail:'A sample reply is classified and the next task remains visible.'}],
};
export function WorkflowConcept({kind}:{kind:'whatsapp'|'email'}){
 const [step,setStep]=useState(0),enabled=useSiteMotion(),stages=workflowStages[kind],Icon=kind==='whatsapp'?ChatCircle:EnvelopeSimple;
 return <section className="section workflow-concept" aria-labelledby="workflow-title"><div className="section-intro"><h2 id="workflow-title"><AnimatedWords text="See the flow."/><br/><span className="soft-word"><AnimatedWords text="Choose the next step."/></span></h2><p>Interactive concept / synthetic examples.<br/>No real messages, campaigns or connections.</p></div><div className="workflow-workspace"><div className="workflow-brand"><BrandLogo tone="blue"/><span>{kind==='whatsapp'?'Conversation workflow':'Outreach workflow'} / original concept</span></div><div className="workflow-layout"><div className="workflow-steps" aria-label="Explore workflow stages">{stages.map((s,i)=><button key={s.title} aria-pressed={step===i} className={step===i?'is-active':''} onClick={()=>setStep(i)}><span>{i<step?<Check size={18}/>:String(i+1).padStart(2,'0')}</span>{s.title}<ArrowRight size={18}/></button>)}</div><m.div className="workflow-stage" key={step} initial={enabled?{opacity:0,y:18}:false} animate={{opacity:1,y:0}} transition={{duration:.4}} aria-live="polite"><Icon size={40} weight="light"/><span className="workflow-stage-number">STAGE {step+1} / {stages.length}</span><h3>{stages[step].title}</h3><blockquote>{stages[step].copy}</blockquote><p>{stages[step].detail}</p><button className="text-link" onClick={()=>setStep((step+1)%stages.length)}>{step===stages.length-1?'Replay the example':'Next stage'}<ArrowRight size={20}/></button></m.div></div></div></section>;
}
