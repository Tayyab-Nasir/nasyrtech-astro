import { motion as m, useMotionValue, useSpring } from 'framer-motion';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useProjectLink } from '../../project-market-links';
import { useSiteMotion } from '../MotionPreference';
import { AnimatedWords } from '../WordMotion';
import { OriginalImage, type OriginalArt } from './inner-photo';
import { ClientFilm } from '../../ClientFilm';
import type { CompletedProject } from '../../completed-projects';
import { PixelReveal } from '../../PixelReveal';

export type PortfolioEntry = { href:string; image:OriginalArt; name:string; type:string; status:string; attribution?:string; year?:string; categories:readonly string[]; demoPath?:string; slug?:string; clientFilm?:CompletedProject['clientFilm'] };

export default function PortfolioPiece({card,eager=false}:{card:PortfolioEntry;eager?:boolean}) {
  const projectLink = useProjectLink();
  const enabled=useSiteMotion(), x=useMotionValue(0),y=useMotionValue(0);
  const rx=useSpring(y,{stiffness:150,damping:22}),ry=useSpring(x,{stiffness:150,damping:22});
  const {image,...project}=card;
  const grouped = Boolean(card.demoPath || card.clientFilm);
  const piece = <m.a href={projectLink(card.href)} className="portfolio-piece pixel-target" data-inner-card={grouped?undefined:JSON.stringify(project)} data-cursor="VIEW" aria-label={`Explore ${project.name} ${project.status==='completed'?'case study':'concept study'}`}
    initial={false} whileInView={enabled?{clipPath:['inset(0 0 12% 0)','inset(0 0 0% 0)']}:undefined} viewport={{once:true,amount:.16}} transition={{duration:.85,ease:[.22,1,.36,1]}}
    onPointerMove={e=>{if(!enabled||e.pointerType!=='mouse')return;const r=e.currentTarget.getBoundingClientRect();x.set(((e.clientX-r.left)/r.width-.5)*7);y.set(-((e.clientY-r.top)/r.height-.5)*5);}} onPointerLeave={()=>{x.set(0);y.set(0);}}>
    <m.div className="portfolio-media" style={{rotateX:enabled?rx:0,rotateY:enabled?ry:0}}><OriginalImage art={image} eager={eager}/><span className="portfolio-view"><ArrowUpRight size={30}/></span><PixelReveal label={project.status==='completed'?'Explore the project.':'Explore the concept.'}/></m.div>
    <div className="portfolio-caption"><h2><AnimatedWords text={project.name}/></h2><p>{project.type}</p>{project.status!=='completed'&&<span>{card.attribution}{project.year?` / ${project.year}`:''}</span>}</div>
  </m.a>;
  if (!grouped) return piece;
  return <article id={card.slug} className="portfolio-demo-card" data-inner-card={JSON.stringify(project)}>
    {piece}
    {card.demoPath && <a className="text-link" href={card.demoPath}>Try Live Demo <ArrowUpRight size={18} aria-hidden="true"/></a>}
    {card.clientFilm && <details className="portfolio-film" onToggle={event=>{if(!event.currentTarget.open)event.currentTarget.querySelector('video')?.pause();}}>
      <summary className="text-link" style={{cursor:'pointer',minHeight:44}}>Watch the film<span className="sr-only"> — {card.name}</span></summary>
      <ClientFilm film={card.clientFilm}/>
    </details>}
  </article>;
}
