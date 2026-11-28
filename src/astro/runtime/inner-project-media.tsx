import { useState } from 'react';
import { ArrowUpRight, Play, Browser, ImageSquare, X } from '@phosphor-icons/react';
import { AnimatedWords } from '../WordMotion';
import { OriginalImage, type OriginalArt } from './inner-photo';
import type { Project } from '../../content';
import LocalPlayback from './inner-playback';

export type ProjectPresentation = Pick<Project, 'name'|'image'|'art'|'liveUrl'|'websiteMedia'|'embedVideoId'>;

export type PresentationProps = {project:ProjectPresentation;art:OriginalArt};
export function ProjectMedia({project,art}:PresentationProps){
 const {name,image,art:artName,liveUrl,websiteMedia,embedVideoId}=project;
 if(!websiteMedia&&!embedVideoId)return null;
 return <section className="project-media section" data-inner-media={JSON.stringify({name,image,art:artName,liveUrl,websiteMedia,embedVideoId} satisfies ProjectPresentation)} aria-label={`${name} project presentation`}><ProjectMediaContents project={project} art={art}/></section>;
}

export function ProjectMediaContents({project,art}:PresentationProps){
 const [view,setView]=useState<'video'|'image'|'live'>('video'),[active,setActive]=useState(false),[failed,setFailed]=useState(false);
 const media=project.websiteMedia, film=project.embedVideoId;
 if(!media&&!film) return null;
 const source=project.liveUrl;
 const select=(next:'video'|'image'|'live')=>{setView(next);setActive(false);setFailed(false);};
 const external=view==='live'||Boolean(film);
 const iframeSource=view==='live'?source:film?`https://player.vimeo.com/video/${film}?autoplay=1&title=0&byline=0&portrait=0&badge=0&dnt=1`:undefined;
 return <>
  <div className="source-frame-bar"><span><i/><i/><i/></span><span>{film?'NasyrTech client animation':source?new URL(source).hostname:'Client website'}</span><span>{film?'Animation':'Homepage walkthrough'}</span></div>
  <div className="project-media-tabs" aria-label="Choose project view">
   <button data-case-media-action="view-video" aria-pressed={view==='video'} onClick={()=>select('video')}><Play size={18}/>{film?'Watch the film':'Watch the walkthrough'}</button>
   {media&&<button data-case-media-action="view-image" aria-pressed={view==='image'} onClick={()=>select('image')}><ImageSquare size={18}/>Full homepage</button>}
   {source&&<button data-case-media-action="view-live" aria-pressed={view==='live'} onClick={()=>select('live')}><Browser size={18}/>Live website</button>}
   {active&&<button className="close-media" onClick={()=>setActive(false)} aria-label="Close active media"><X size={19}/>Close</button>}
  </div>
  {view==='image'&&media?<div className="full-homepage-view"><OriginalImage art={art}/><div><h2><AnimatedWords text="The whole experience."/></h2><p>Full-width homepage scroll-sequence composite, assembled from overlapping browser captures. Pinned scenes reflect the captured scroll positions.</p><a className="text-link" href={media.fullImage} target="_blank" rel="noopener noreferrer">Open the complete homepage image <ArrowUpRight size={20}/><span className="sr-only"> (opens in a new tab)</span></a></div></div>:
   <div className={`project-player ${view==='live'?'is-live':''}`}>
    {active&&!failed?(external&&iframeSource?iframeSource.startsWith('https://')?<iframe key={view} src={iframeSource} title={`${project.name} ${view==='live'?'live website':'published film'}`} referrerPolicy="no-referrer" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen onError={()=>setFailed(true)}/>:<div className="media-unavailable"><p>The original game uses HTTP and cannot be embedded in this secure website. Open the original game using the source link below.</p></div>:media?<LocalPlayback src={media.walkthrough} poster={project.image} label={`${project.name} homepage captured while scrolling from opening to footer`}/>:null):<>
      <OriginalImage art={art} eager/>
      <button key={view} className="media-launch" data-case-media-action={`launch-${view}`} onClick={()=>{setFailed(false);setActive(true);}}><span>{view==='live'?<Browser size={27}/>:<Play size={27} weight="fill"/>}</span>{view==='live'?'Load the live website':film?'Play the film':'Play the homepage walkthrough'}</button>
     </>}
   </div>}
  <div className="project-media-caption"><p>{media?`Website views captured while scrolling from opening to footer, ${media.captured}. Full width retained; sampled frames replayed as a silent walkthrough.`:'Client animation by NasyrTech. Explore the story, composition and movement.'}</p>{source&&<a href={source} target="_blank" rel="noopener noreferrer" className="text-link">Open the original website <ArrowUpRight size={18}/></a>}</div>
  {view==='live'&&<p className="embed-notice">Live view loads the external website after you request it; its privacy policy applies. Some websites restrict embedding. If the frame is unavailable, use the original-site link or the local walkthrough.</p>}
 </>;
}
