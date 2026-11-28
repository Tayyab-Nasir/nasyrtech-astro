import { useRef, useState } from "react";
import { motion as m, useInView, useMotionValue, useSpring } from "framer-motion";
import { ArrowUpRight } from "@phosphor-icons/react";
import { AnimatedWords, useSiteMotion } from "./MotionExperience";

const stages = [
  {title:"Discover",body:"We listen, ask the right questions, and find what makes your brand matter.",detail:"A shared understanding of the challenge, the audience, and the direction."},
  {title:"Create",body:"We explore the ideas, shape the direction, and make every interaction count.",detail:"Ideas become visual directions, prototypes, and a connected creative language."},
  {title:"Build",body:"We bring it to life, test the details, and put it in the hands of real people.",detail:"Design and engineering come together, with care for performance and accessibility."},
  {title:"Evolve",body:"We learn from the launch and keep making the experience better.",detail:"Real-world feedback guides the next iteration. Launch is a beginning."},
];

function ProcessCard({index}:{index:number}) {
  const stage=stages[index];
  const ref=useRef<HTMLDivElement>(null);
  const visible=useInView(ref,{amount:.25});
  const enabled=useSiteMotion();
  const [open,setOpen]=useState(false);
  const rx=useMotionValue(0), ry=useMotionValue(0);
  const rotateX=useSpring(rx,{stiffness:180,damping:22}),rotateY=useSpring(ry,{stiffness:180,damping:22});
  const moving=enabled&&visible;
  return <m.div ref={ref} className={`process-card stage-${index} ${open?"is-open":""}`} data-animate={moving?"true":"false"}
    style={{rotateX:enabled?rotateX:0,rotateY:enabled?rotateY:0,transformPerspective:1000}}
    initial={false} whileInView={enabled?{y:0}:undefined}
    onPointerMove={event=>{if(!enabled||event.pointerType==="touch")return;const r=event.currentTarget.getBoundingClientRect();rx.set(-(event.clientY-r.top-r.height/2)/r.height*8);ry.set((event.clientX-r.left-r.width/2)/r.width*8);}}
    onPointerLeave={()=>{rx.set(0);ry.set(0);}}>
    <button className="process-card-toggle" aria-expanded={open} aria-controls={`stage-detail-${index}`} onClick={()=>setOpen(v=>!v)}>
      <span className="process-card-top"><span>0{index+1}</span><span className="process-card-action"><span>{open?"Close":"Explore"}</span><ArrowUpRight size={20}/></span></span>
      <span className={`process-art process-art-${index}`} aria-hidden="true">
        {index===0&&<><i className="radar-ring ring-a"/><i className="radar-ring ring-b"/><i className="radar-ring ring-c"/><i className="radar-scan"/><i className="radar-point point-a"/><i className="radar-point point-b"/><i className="radar-point point-c"/></>}
        {index===1&&<span className="create-composition">{Array.from({length:9},(_,i)=><i key={i} style={{animationDelay:`${i*.12}s`}}/>)}</span>}
        {index===2&&<span className="build-stack"><i/><i/><i/><span className="build-cursor"/></span>}
        {index===3&&<span className="evolve-orbit"><i/><i/><i/><span className="orbit-satellite"/><span className="orbit-core"/></span>}
      </span>
      <span className="process-card-title"><AnimatedWords text={stage.title}/></span><span className="process-card-copy">{stage.body}</span>
    </button>
    <m.div id={`stage-detail-${index}`} className="process-card-detail" initial={false} animate={{height:open?"auto":0,opacity:open?1:0}} transition={{duration:enabled?.35:0,ease:[.22,1,.36,1]}} inert={!open} aria-hidden={!open}><p>{stage.detail}</p></m.div>
  </m.div>;
}

export default function ProcessSection() {
  return <section className="process-band" id="process" aria-labelledby="process-heading"><div className="section process-layout">
    <div className="process-heading"><h2 id="process-heading"><AnimatedWords text="From “what if”"/><br/><AnimatedWords text="to"/> <span className="blue-word"><AnimatedWords text="“it’s live.”"/></span></h2><p>Curiosity starts it.<br/>Craft makes it happen.</p><a href="/contact/" className="text-link">Start your next chapter <ArrowUpRight size={20}/></a></div>
    <div className="process-card-grid">{stages.map((stage,index)=><ProcessCard key={stage.title} index={index}/>)}</div>
  </div></section>;
}
