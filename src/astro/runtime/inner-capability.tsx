import { motion as m } from 'framer-motion';
import { ArrowUpRight, PenNib, Code, DeviceMobile, Megaphone, FilmStrip, GameController, Circuitry } from '@phosphor-icons/react';
import { AnimatedWords } from '../WordMotion';
import { useSiteMotion } from '../MotionPreference';
import { useProjectLink } from '../../project-market-links';
import { PixelReveal } from '../../PixelReveal';

const serviceIcons=[PenNib,Code,DeviceMobile,Megaphone,FilmStrip,GameController,Circuitry];
export default function CapabilityPanel({title,copy,index,href,service}:{title:string;copy:string;index:number;href:string;service:number}) {
  const enabled=useSiteMotion(), projectLink=useProjectLink();
  const Icon=serviceIcons[service];
  return <m.a href={projectLink(href)} data-inner-capability={JSON.stringify({title,copy,index,href,service})} aria-label={`${href.startsWith("/contact")?"Plan a project: ":"Explore "}${title}`} className={`capability-panel pixel-target panel-${index}`} whileHover={enabled?{y:-8}:undefined} transition={{type:'spring',stiffness:160,damping:18}}>
    <Icon className="capability-icon" size={54} weight="light" aria-hidden="true"/><h3><AnimatedWords text={title}/></h3><p>{copy}</p><ArrowUpRight className="panel-arrow" size={29}/><PixelReveal compact label={href.startsWith('/contact')?'Shape your project.':'Find your direction.'}/>
  </m.a>;
}
