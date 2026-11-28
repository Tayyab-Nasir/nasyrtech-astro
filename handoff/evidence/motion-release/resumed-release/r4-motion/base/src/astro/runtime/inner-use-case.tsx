import { useState } from 'react';
import { motion as m } from 'framer-motion';
import { ArrowUpRight, Check } from '@phosphor-icons/react';
import type { ServiceStory } from '../../showcase-content';
import { AnimatedWords } from '../WordMotion';
import { useSiteMotion } from '../MotionPreference';

export default function UseCaseStage({story}:{story:Pick<ServiceStory,'uses'>}) {
  const [active,setActive]=useState(0),enabled=useSiteMotion();
  return <section className="section use-case-stage" data-inner-uses={JSON.stringify(story.uses)}><div><h2><AnimatedWords text="Built around"/><br/><span><AnimatedWords text="your next move."/></span></h2><div className="use-case-options" aria-label="Explore applications">{story.uses.map((use,i)=><button key={use.title} aria-pressed={active===i} onClick={()=>setActive(i)}><span>{use.title}</span><ArrowUpRight size={23}/></button>)}</div></div><m.div className="use-case-detail" key={active} initial={enabled?{y:25}:false} animate={{y:0}} transition={{duration:.45,ease:[.22,1,.36,1]}}><div className="use-case-orbit" aria-hidden="true"><i/><i/><i/><span><Check size={55}/></span></div><h3>{story.uses[active].title}</h3><p>{story.uses[active].copy}</p></m.div></section>;
}
