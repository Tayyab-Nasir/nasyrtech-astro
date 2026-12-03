import { artSrcSet } from './media-catalog';
import { useRef, useState } from "react";
import { motion as m, useInView, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import type { MotionValue } from "framer-motion";
import { ArrowUpRight, Plus, Code, PenNib, Cube, GameController, Megaphone } from "@phosphor-icons/react";
import { projects, projectArt, projectAttribution } from "./content";
import { AnimatedWords, useSiteMotion } from "./MotionExperience";
import { BrandLogo } from "./BrandLogo";
import { projectPath } from "./routes";

const ease = [.22, 1, .36, 1] as const;
const pixels = Array.from({ length: 96 }, (_, i) => ({ row: Math.floor(i / 12), col: i % 12 }));
const squarePositions = [[6,20,12],[12,32,8],[8,44,6],[88,18,10],[92,30,14],[85,42,7],[90,52,5],[14,56,5]];
const featuredProjects = ['cdrc', 'zoox', 'boddle', 'animation-philips'].map(slug => projects.findIndex(project => project.slug === slug));
function FloatingSquare({ item, index, progress }: { item: number[]; index: number; progress: MotionValue<number> }) {
  const enabled = useSiteMotion();
  const y = useSpring(useTransform(progress, [0, 1], [0, -(80 + index * 30)]), { stiffness: 40, damping: 20 });
  return <m.span className="case-floater" style={{ left: `${item[0]}%`, top: `${item[1]}%`, width: item[2], height: item[2], y: enabled ? y : 0 }}>
    <i style={{ animationDuration: `${3 + index * .4}s`, animationDelay: `${index * -.3}s` }} />
  </m.span>;
}
function MagneticSquare({ x, y, index }: { x: MotionValue<number>; y: MotionValue<number>; index: number }) {
  const dx = useSpring(useTransform(x, [0,1], [-12-index*3,12+index*3]), { stiffness:80,damping:18,mass:.6 });
  const dy = useSpring(useTransform(y, [0,1], [-15-index*2,15+index*2]), { stiffness:80,damping:18,mass:.6 });
  const positions = [[5,25,14],[10,40,9],[4,54,6],[84,57,13],[90,72,8],[79,79,5]];
  const [left,top,size] = positions[index];
  return <m.i className="case-magnet" style={{left:`${left}%`,top:`${top}%`,width:size,height:size,x:dx,y:dy}} />;
}
export function StudyCard({ index }: { index: number }) {
  const enabled = useSiteMotion();
  const project = projects[index];
  const x = useMotionValue(.5), y = useMotionValue(.5);
  const [active,setActive] = useState(false);
  return <m.a className={`study-card ${active ? "is-active" : ""}`} data-project={project.name} data-cursor="VIEW"
    aria-label={`Explore ${project.name} ${project.status==='completed'?'case study':'concept study'}`} href={projectPath(index)}
    initial={{y:enabled ? 35 : 0}} whileInView={{y:0}} viewport={{once:true,amount:.12}} transition={{duration:enabled ? .7 : 0,delay:Math.min(index,3)*.07,ease}}
    onPointerMove={event=>{if(!enabled || event.pointerType==="touch")return;const r=event.currentTarget.getBoundingClientRect();x.set((event.clientX-r.left)/r.width);y.set((event.clientY-r.top)/r.height);}}
    onPointerEnter={event=>{if(event.pointerType!=="touch")setActive(true);}} onPointerLeave={()=>{setActive(false);x.set(.5);y.set(.5);}}
    onFocus={()=>setActive(true)} onBlur={()=>setActive(false)}>
    <img className={project.status==='completed'?'source-art':undefined} src={project.image} srcSet={artSrcSet(projectArt[index])} sizes="(max-width:760px) 100vw, 50vw" alt={project.alt} width="1200" height="800" loading="lazy" />
    <div className="pixel-reveal" aria-hidden="true">{pixels.map(({row,col})=><i key={`${row}-${col}`} style={{left:`${col*100/12}%`,top:`${row*100/8}%`,transitionDelay:enabled ? `${active?(row+col)*.018:((8-row)+(12-col))*.012}s` : "0s"}} />)}</div>
    <span className="study-open" aria-hidden="true"><Plus size={18}/></span>
    <span className="study-reveal-copy" aria-hidden="true">Explore the<br/>{project.status==='completed'?'project.':'concept.'}<ArrowUpRight size={38}/></span>
    <span className="case-magnets" aria-hidden="true">{Array.from({length:6},(_,i)=><MagneticSquare key={i} index={i} x={x} y={y}/>)}</span>
    <span className="study-info"><span className="study-title">{project.name}</span><span className="study-category">{project.slug==='tesla-cybertruck'?'Website, 3D & motion':project.slug==='cdrc'?'Branding, web & SEO':project.type}{project.status!=='completed'&&<span>{projectAttribution(index)}</span>}</span></span>
  </m.a>;
}
const capabilities = [ [PenNib,"Brand strategy"],[Code,"Websites"],[Cube,"Digital products"],[Megaphone,"Marketing"],[GameController,"Interactive"],[PenNib,"Identity"],[Cube,"Motion"],[Code,"Development"],[Code,"AI automation"] ] as const;
export default function CaseStudies() {
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref);
  const { scrollYProgress } = useScroll({target:ref,offset:["start end","end start"]});
  return <section id="work" ref={ref} className="case-studies" data-visible={visible} aria-labelledby="work-heading">
    <div className="case-heading"><div className="case-floaters" aria-hidden="true">{squarePositions.map((item,index)=><FloatingSquare key={index} item={item} index={index} progress={scrollYProgress}/>)}</div>
      <h2 id="work-heading"><AnimatedWords text="A little taste"/><br/><span className="soft-word"><AnimatedWords text="of what’s possible."/></span></h2>
      <p>Selected projects / 2026</p>
    </div>
    <div className="studies-grid">{featuredProjects.map(index=><StudyCard key={projects[index].name} index={index}/>)}</div>
    <div className="work-index-link"><a className="pill-button" href="/portfolio/">Explore the portfolio <ArrowUpRight size={20}/></a><a className="text-link" href="/case-studies/">Behind the work <ArrowUpRight size={20}/></a></div>
    <div className="studies-footer"><div className="studies-invitation"><BrandLogo symbolOnly tone="blue" animated/>
      <p>We bring your identity, website, and messaging together into one considered experience. Explore completed projects and original studies from our studio.</p>
      <a className="study-cta" href="/contact/"><span>Let’s work together</span><ArrowUpRight size={21}/></a>
    </div><div className="studies-marquee" aria-label="Our creative capabilities"><div className="studies-marquee-track" aria-hidden="true">{[0,1].map(copy=><div className="studies-marquee-copy" key={copy}>{capabilities.map(([Icon,label])=><span key={label}><Icon size={23}/>{label}</span>)}</div>)}</div></div></div>
  </section>;
}
