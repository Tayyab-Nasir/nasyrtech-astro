import { useState } from 'react';
import { Play, X } from '@phosphor-icons/react';
import './project-media.css';
import LocalPlayback from './astro/runtime/inner-playback';
import { ProjectMedia as MediaView } from './astro/runtime/inner-project-media';
import { publishedArt } from './astro/runtime/inner-art-props.server';
import type { Project } from './content';
export { WorkflowConcept } from './astro/runtime/inner-workflow-concept';

export function ProjectMedia({project}:{project:Project}) {
  if(!project.websiteMedia&&!project.embedVideoId)return null;
  return <MediaView project={project} art={publishedArt(project.art!,true)}/>;
}

export function LocalFilm({src,poster,label,fourK}:{src:string;poster:string;label:string;fourK?:string}){
 const [active,setActive]=useState(false),[quality,setQuality]=useState<'hd'|'4k'>('hd');
 return <section className="section local-film" aria-label={label}>
  <div className="project-media-tabs"><span>{label}</span>{fourK&&<button aria-pressed={quality==='4k'} onClick={()=>{setQuality(quality==='hd'?'4k':'hd');setActive(false);}}>4K quality</button>}{active&&<button className="close-media" aria-label="Close concept film" onClick={()=>setActive(false)}><X size={18}/>Close</button>}</div>
  <div className="project-player">{active?<LocalPlayback key={quality} src={quality==='4k'&&fourK?fourK:src} poster={poster} label={label}/>:<><img src={poster} alt={label} width="1920" height="1080" loading="lazy"/><button className="media-launch" onClick={()=>setActive(true)}><span><Play size={27} weight="fill"/></span>Play the film</button></>}</div>
 </section>;
}
