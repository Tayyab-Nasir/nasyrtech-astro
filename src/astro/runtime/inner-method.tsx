import { useRef, useState } from 'react';
import { motion as m, useScroll } from 'framer-motion';
import { ArrowRight, Lightbulb, PencilRuler, RocketLaunch, TrendUp } from '@phosphor-icons/react';
import type { ServiceStory } from '../../showcase-content';
import { AnimatedWords } from '../WordMotion';
import { useSiteMotion } from '../MotionPreference';

// Only this decorative rail mounts on the client; the native method buttons never move.
export function LiveMethodRail({section}:{section:HTMLElement}) {
  const ref=useRef(section),enabled=useSiteMotion();
  const {scrollYProgress}=useScroll({target:ref,offset:['start 80%','end 50%']});
  return <div className="method-rail"><m.i style={{scaleX:enabled?scrollYProgress:1}}/></div>;
}

const processIcons=[Lightbulb,PencilRuler,RocketLaunch,TrendUp];
export default function ServiceProcess({story}:{story:Pick<ServiceStory,'steps'>}) {
  const [active,setActive]=useState(0),ref=useRef<HTMLElement>(null),enabled=useSiteMotion();
  const {scrollYProgress}=useScroll({target:ref,offset:['start 80%','end 50%']});
  return <section ref={ref} className="section service-method"><div className="section-intro"><h2><AnimatedWords text="A clear process."/><br/><span className="soft-word"><AnimatedWords text="Room for great ideas."/></span></h2><p>Shared direction. Reviewable stages.<br/>A considered path from idea to delivery.</p></div><div className="method-rail"><m.i style={{scaleX:enabled?scrollYProgress:1}}/></div><div className="method-steps">{story.steps.map((step,i)=>{const Icon=processIcons[i];return <button key={step.title} className={active===i?'is-active':''} aria-pressed={active===i} onClick={()=>setActive(i)}><span className="method-number">0{i+1}<Icon size={30} weight="light" aria-hidden="true"/></span><h3><AnimatedWords text={step.title}/></h3><span className="method-copy" id={`method-step-${i}`}>{step.copy}</span><ArrowRight size={25}/></button>})}</div></section>;
}
