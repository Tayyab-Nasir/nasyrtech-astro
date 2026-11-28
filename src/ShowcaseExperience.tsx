import { buyerQuestions } from './buyer-questions';
import { ServiceMarketExamples } from './ServiceMarketExamples';
import { useProjectLink } from './project-market-links';
import { WorkflowWorksheet } from './WorkflowWorksheet';
import { websiteRedesignBriefPath } from './WebsiteRedesignBrief';
import { useEffect, useRef, useState } from 'react';
import { motion as m, useInView, useMotionValue, useScroll, useSpring } from 'framer-motion';
import { ArrowUpRight, ArrowRight, Play, Pause, Plus, Minus, Check, PenNib, Code, DeviceMobile, Megaphone, FilmStrip, GameController, Circuitry, Lightbulb, PencilRuler, RocketLaunch, TrendUp } from '@phosphor-icons/react';
import { AnimatedWords, useSiteMotion } from './MotionExperience';
import { PhysicsLink, PhysicsButton } from './PhysicsControl';
import { projects, services, projectAttribution, projectOrder } from './content';
import { projectPath, contactPath } from './routes';
import { categoriesForProject, portfolioCategories, serviceStories, specialties, specialtyPath } from './showcase-content';
import type { ServiceStory } from './showcase-content';
import { offerings, offeringContact, pricingPath } from './service-offerings';
import { plansFor, priceSummary } from './pricing-data';
import { PixelReveal } from './PixelReveal';
import { ArtImage, projectArt, artSrc } from './VisualMedia';

export function ProjectImage({index,eager=false,wide=false}:{index:number;eager?:boolean;wide?:boolean}) {
  return <ArtImage name={projectArt[index]} eager={eager} wide={wide}/>;
}

type FilmKind = 'studio' | 'product' | 'material' | 'tesla' | 'cdrc';
const filmDetails = {
  studio: { title: 'NasyrTech / motion reel', label: 'Original NasyrTech studio motion reel', poster: artSrc('kinetic'), duration: '00:12', fileStem:'nasyrtech-studio', fourK:true },
  product: { title: 'Product motion study', label: 'Original VORA product campaign motion study', poster: artSrc('vora'), duration: '00:08', fileStem:'nasyrtech-product', fourK:true },
  material: { title: 'Material in motion / Mixkit', label: 'Blue ink moving underwater — footage from Mixkit', poster: '/images/material-poster.webp', duration: '00:12', fileStem:'nasyrtech-material', fourK:true },
  tesla: { title: 'Cybertruck / website footage', label: 'Vehicle footage from the completed Cybertruck showcase website', poster: artSrc('cybertruck-film'), duration:'00:10', fileStem:'project-cybertruck', fourK:false },
  cdrc: { title: 'CDRC / website film', label:'Architecture and CDRC logo animation from the completed website', poster:artSrc('cdrc-film'), duration:'00:24', fileStem:'project-cdrc', fourK:true },
};
export function MotionFilm({compact=false,film='studio'}:{compact?:boolean;film?:FilmKind}) {
  const detail=filmDetails[film];
  const ref=useRef<HTMLDivElement>(null), video=useRef<HTMLVideoElement>(null);
  const visible=useInView(ref,{amount:.2}),enabled=useSiteMotion();
  const reached=useInView(ref,{margin:'200px',once:true});
  const [paused,setPaused]=useState(false),[quality,setQuality]=useState('hd'),[failed,setFailed]=useState(false),[requested,setRequested]=useState(false);
  useEffect(()=>{
    const el=video.current;if(!el)return;
    const sync=()=>{if((enabled||requested)&&visible&&!paused&&!document.hidden){el.play().catch(error=>{if(error.name!=="AbortError")setPaused(true);});}else el.pause();};
    sync();el.addEventListener('loadeddata',sync);document.addEventListener('visibilitychange',sync);return()=>{el.removeEventListener('loadeddata',sync);document.removeEventListener('visibilitychange',sync);el.pause();};
  },[visible,enabled,paused,quality,reached,film,requested]);
  return <div className={`motion-film ${compact?'is-compact':''}`} ref={ref}>
    {!failed?<video ref={video} src={reached?`/videos/${detail.fileStem}-${quality}.mp4`:undefined} poster={detail.poster} muted loop playsInline preload="none" onError={()=>setFailed(true)} aria-label={detail.label}/>:<img src={detail.poster} alt={detail.label} width="1920" height="1080"/>}
    <div className="film-controls"><span>{detail.title} <span className="film-duration">/ {detail.duration}</span></span><div>
      <button aria-label={paused||(!enabled&&!requested)?'Play film':'Pause film'} disabled={failed} onClick={()=>{if(!enabled&&!requested){setRequested(true);setPaused(false);}else setPaused(v=>!v);}}>{paused||(!enabled&&!requested)?<Play size={18} weight="fill"/>:<Pause size={18} weight="fill"/>}</button>
      {detail.fourK&&<button aria-label="4K video quality" aria-pressed={quality==='4k'} title={quality==='4k'?'Switch to HD video':'Switch to 4K video'} onClick={()=>setQuality(v=>v==='4k'?'hd':'4k')} disabled={failed}>4K</button>}
    </div></div>
    {failed&&<p className="film-error">The film could not load. The original artwork is shown instead.</p>}
  </div>;
}

function AnimationPortfolio() {
  return <div className="animation-collection"><div className="portfolio-exhibition-grid">{projects.map((p,i)=>p.categories?.includes('Motion & video')&&p.status==='completed'?<PortfolioCard key={p.name} index={i}/>:null)}</div><p className="concept-disclosure">Animation and motion work for NasyrTech clients. Explore the visual direction, storytelling and finished project imagery.</p></div>;
}

export function PortfolioCard({index,eager=false}:{index:number;eager?:boolean}) {
  const projectLink = useProjectLink();
  const enabled=useSiteMotion(), x=useMotionValue(0),y=useMotionValue(0);
  const rx=useSpring(y,{stiffness:150,damping:22}),ry=useSpring(x,{stiffness:150,damping:22});
  const project=projects[index];
  return <m.a href={projectLink(projectPath(index))} className="portfolio-piece pixel-target" data-cursor="VIEW" aria-label={`Explore ${project.name} ${project.status==='completed'?'case study':'concept study'}`}
    initial={false} whileInView={enabled?{clipPath:['inset(0 0 12% 0)','inset(0 0 0% 0)']}:undefined} viewport={{once:true,amount:.16}} transition={{duration:.85,ease:[.22,1,.36,1]}}
    onPointerMove={e=>{if(!enabled||e.pointerType!=='mouse')return;const r=e.currentTarget.getBoundingClientRect();x.set(((e.clientX-r.left)/r.width-.5)*7);y.set(-((e.clientY-r.top)/r.height-.5)*5);}} onPointerLeave={()=>{x.set(0);y.set(0);}}>
    <m.div className="portfolio-media" style={{rotateX:enabled?rx:0,rotateY:enabled?ry:0}}><ProjectImage index={index} eager={eager}/><span className="portfolio-view"><ArrowUpRight size={30}/></span><PixelReveal label={project.status==='completed'?'Explore the project.':'Explore the concept.'}/></m.div>
    <div className="portfolio-caption"><h2><AnimatedWords text={project.name}/></h2><p>{project.type}</p>{project.status!=='completed'&&<span>{projectAttribution(index)}{project.year?` / ${project.year}`:''}</span>}</div>
  </m.a>;
}

export function ExpandedPortfolio({ready}:{ready:boolean}) {
  const projectLink = useProjectLink();
  const [filter,setFilter]=useState('All work');
  const visible=projectOrder().filter(i=>filter==='All work'||categoriesForProject(i).includes(filter));
  return <>
    <section className="section portfolio-intro"><h1><AnimatedWords text="Ideas in action." play={ready}/><br/><span className="soft-word"><AnimatedWords text="Possibilities on show." play={ready}/></span></h1><div><p>Brand worlds. Digital products. Stories in motion. Explore completed websites and original work across the NasyrTech studio.</p><p className="concept-note">Completed projects, our own identity and clearly labeled concept studies.</p></div></section>
    <section className="section portfolio-exhibition" aria-label="NasyrTech portfolio"><div className="portfolio-filter-bar"><div className="portfolio-filters" aria-label="Filter projects">{portfolioCategories.map(label=><PhysicsButton key={label} aria-pressed={filter===label} className={filter===label?'is-selected':''} onClick={()=>setFilter(label)}>{label}</PhysicsButton>)}</div><p role="status">{visible.length} {visible.length===1?'project':'projects'}</p></div>
      <div className="portfolio-exhibition-grid">{visible.map((index,i)=><PortfolioCard key={index} index={index} eager={i<2}/>)}</div>
      <p className="concept-disclosure">Client work across websites, apps, games and animation, alongside original brand and AI concept studies.</p>
    </section>
    <section className="section page-invitation"><h2><AnimatedWords text="Your next chapter."/><br/><span className="soft-word"><AnimatedWords text="Let’s create it."/></span></h2><PhysicsLink className="pill-button dark" href={projectLink("/contact/")}>Plan your project <ArrowUpRight size={20}/></PhysicsLink></section>
  </>;
}

const serviceIcons=[PenNib,Code,DeviceMobile,Megaphone,FilmStrip,GameController,Circuitry];
function CapabilityPanel({title,copy,index,href,service}:{title:string;copy:string;index:number;href:string;service:number}) {
  const enabled=useSiteMotion();
  const Icon=serviceIcons[service];
  return <m.a href={href} aria-label={`${href.startsWith("/contact")?"Plan a project: ":"Explore "}${title}`} className={`capability-panel pixel-target panel-${index}`} whileHover={enabled?{y:-8}:undefined} transition={{type:'spring',stiffness:160,damping:18}}>
    <Icon className="capability-icon" size={54} weight="light" aria-hidden="true"/><h3><AnimatedWords text={title}/></h3><p>{copy}</p><ArrowUpRight className="panel-arrow" size={29}/><PixelReveal compact label={href.startsWith('/contact')?'Shape your project.':'Find your direction.'}/>
  </m.a>;
}

function UseCaseStage({story}:{story:ServiceStory}) {
  const [active,setActive]=useState(0),enabled=useSiteMotion();
  return <section className="section use-case-stage"><div><h2><AnimatedWords text="Built around"/><br/><span><AnimatedWords text="your next move."/></span></h2><div className="use-case-options" aria-label="Explore applications">{story.uses.map((use,i)=><button key={use.title} aria-pressed={active===i} onClick={()=>setActive(i)}><span>{use.title}</span><ArrowUpRight size={23}/></button>)}</div></div><m.div className="use-case-detail" key={active} initial={enabled?{y:25}:false} animate={{y:0}} transition={{duration:.45,ease:[.22,1,.36,1]}}><div className="use-case-orbit" aria-hidden="true"><i/><i/><i/><span><Check size={55}/></span></div><h3>{story.uses[active].title}</h3><p>{story.uses[active].copy}</p></m.div></section>;
}

const processIcons=[Lightbulb,PencilRuler,RocketLaunch,TrendUp];
export function ServiceProcess({story}:{story:Pick<ServiceStory,'steps'>}) {
  const [active,setActive]=useState(0),ref=useRef<HTMLElement>(null),enabled=useSiteMotion();
  const {scrollYProgress}=useScroll({target:ref,offset:['start 80%','end 50%']});
  return <section ref={ref} className="section service-method"><div className="section-intro"><h2><AnimatedWords text="A clear process."/><br/><span className="soft-word"><AnimatedWords text="Room for great ideas."/></span></h2><p>Shared direction. Reviewable stages.<br/>A considered path from idea to delivery.</p></div><div className="method-rail"><m.i style={{scaleX:enabled?scrollYProgress:1}}/></div><div className="method-steps">{story.steps.map((step,i)=>{const Icon=processIcons[i];return <button key={step.title} className={active===i?'is-active':''} aria-pressed={active===i} onClick={()=>setActive(i)}><span className="method-number">0{i+1}<Icon size={30} weight="light" aria-hidden="true"/></span><h3><AnimatedWords text={step.title}/></h3><span className="method-copy" id={`method-step-${i}`}>{step.copy}</span><ArrowRight size={25}/></button>})}</div></section>;
}

const readableService = (value:string) => value.toLowerCase().replace(/\b(ai|ui\/ux|2d|3d|saas)\b/g, acronym=>acronym==='saas'?'SaaS':acronym.toUpperCase());

export function ServiceFaq({index,slug}:{index:number;slug?:string}) {
  const story=serviceStories[index], specialty=specialties.find(s=>s.slug===slug);
  const offering=offerings.find(item=>item.slug===slug);
  const items=specialty?[{title:`What is included in ${readableService(specialty.title)}?`,copy:specialty.detail},...(offering?[{title:'What are the package prices?',copy:`${plansFor(offering).map(plan=>`${plan.name}: ${priceSummary(plan)}`).join('; ')}. Each package has defined deliverables and review rounds. Compare the complete inclusions on our pricing page. ${plansFor(offering)[0].note}`}]:[]),...(buyerQuestions[slug ?? ''] ?? []),...story.faqs]:story.faqs;
  const [open,setOpen]=useState<number|null>(0);
  return <section className="section specific-faq"><div><h2><AnimatedWords text="A few useful"/><br/><span className="soft-word"><AnimatedWords text="answers."/></span></h2><p>About {readableService(specialty?.title||services[index].title)}, the scope and where to start.</p></div><div>{items.map((item,i)=><article key={item.title}><h3><button aria-expanded={open===i} aria-controls={`specific-answer-${i}`} onClick={()=>setOpen(open===i?null:i)}>{item.title}{open===i?<Minus size={21}/>:<Plus size={21}/>}</button></h3><div id={`specific-answer-${i}`} className="specific-answer" hidden={open!==i}><p>{item.copy}</p></div></article>)}</div><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'FAQPage',mainEntity:items.map(i=>({'@type':'Question',name:i.title,acceptedAnswer:{'@type':'Answer',text:i.copy}}))}).replace(/</g,'\\u003c')}}/></section>;
}

export function ServiceExperience({index,slug}:{index:number;slug?:string}) {
  const projectLink=useProjectLink();
  const current=slug && offerings.find(item=>item.slug===slug);
  const enquiry=current?offeringContact(current):contactPath(services[index].id);
  const story=serviceStories[index],related=specialties.filter(s=>s.parent===index&&s.slug!==slug);
  const destinations:Record<number,(string|null)[]>={2:["ui-ux-design",null,"mobile-app-development"],3:[null,"social-media-marketing",null],4:["animated-explainer-videos","3d-product-animation","motion-graphics"],6:["generative-ai-development","ai-chatbots-voice-agents","workflow-automation"]};
  return <>
    <section className="section service-pricing-link"><PhysicsLink className="pill-button" href={projectLink(pricingPath(services[index].id,slug))}>Compare service packages <ArrowUpRight size={20}/></PhysicsLink>
      {!slug && services[index].id === 'ai-automation' && <a className="text-link" href={projectLink("/services/workflow-automation/#time-savings")}>Compare workflows in the time-savings worksheet <ArrowUpRight size={18}/></a>}
      {!slug && services[index].id === 'websites-ecommerce' && <a className="text-link redesign-brief-related" href={projectLink(websiteRedesignBriefPath)}>Get the website redesign brief <ArrowUpRight size={18} aria-hidden="true"/></a>}
    </section>
    <section className="section service-capabilities"><div className="service-story-intro"><h2><AnimatedWords text={story.promise}/></h2><p>{story.intro}</p></div><div className="capability-panels">{story.features.map((feature,i)=><CapabilityPanel key={feature.title} {...feature} index={i} service={index} href={projectLink(destinations[index]?.[i]&&destinations[index][i]!==slug?specialtyPath(destinations[index][i]!):enquiry)}/>)}</div></section>
    {related.length>0&&<section className="section specialist-directory"><div><h2><AnimatedWords text="Find your focus."/></h2><p>Explore the services in more detail.</p></div><div>{related.map(item=><a className="specialist-link pixel-target" href={projectLink(specialtyPath(item.slug))} key={item.slug}><h3>{item.title}</h3><ArrowUpRight size={22}/><PixelReveal compact label="Explore this service."/></a>)}</div></section>}
    <UseCaseStage story={story}/><ServiceProcess story={story}/>
    <div className="service-tool-tape" aria-label="Areas and tools considered for the project"><div>{[0,1].map(copy=><div key={copy} aria-hidden={copy===1?true:undefined}>{story.tools.map(tool=><span key={tool}>{tool}<i/></span>)}</div>)}</div></div>
    <section className="section service-selected-work"><div className="section-intro"><h2><AnimatedWords text="See the possibilities."/></h2><a className="text-link" href={projectLink("/portfolio/")}>Explore all work <ArrowUpRight size={20}/></a></div><p className="selected-work-note">Selected project work and original concepts.</p>{index===4&&<AnimationPortfolio/>}<div className="related-project-grid">{(index===2?[12,13]:index===5?[14,15]:index===6?[16,17]:index===1?[10,11]:story.projects.slice(0,2)).map(i=><PortfolioCard key={i} index={i}/>)}</div></section>
    <ServiceMarketExamples family={services[index].id} offering={slug}/>
    <ServiceFaq index={index} slug={slug}/>
  </>;
}

export function SpecialtyPage({index,ready}:{index:number;ready:boolean}) {
  const projectLink=useProjectLink();
  const item=specialties[index],parent=services[item.parent];
  const offering=offerings.find(entry=>entry.slug===item.slug);
  const enquiry=offering?offeringContact(offering):contactPath(parent.id);
  return <><section className="section specialty-hero"><nav className="breadcrumbs" aria-label="Breadcrumb"><a href={projectLink("/services/")}>Services</a><span>/</span><a href={projectLink(`/services/${parent.id}/`)}>{parent.title}</a><span>/</span><span aria-current="page">{item.title}</span></nav><h1><AnimatedWords text={item.title} play={ready}/><span className="blue-word">.</span></h1><div className="service-hero-grid"><p className="inner-lede">{item.intro}</p><PhysicsLink href={projectLink(enquiry)} className="pill-button dark">Plan a project <ArrowUpRight size={20}/></PhysicsLink></div><div className="specialty-cover">{item.slug==='motion-graphics'?<MotionFilm compact/>:item.slug==='3d-product-animation'?<MotionFilm compact film="product"/>:<ProjectImage index={item.project} eager wide/>}</div></section>
    {item.slug === 'workflow-automation' && <WorkflowWorksheet/>}
    <section className="section specialty-focus"><div><h2><AnimatedWords text={item.first}/><br/><span className="soft-word"><AnimatedWords text={item.second}/></span></h2><p>{item.detail}</p>{item.slug === 'workflow-automation' && <a className="text-link" href="/resources/choose-first-workflow-automation/">Choose your first workflow automation <ArrowUpRight size={18} aria-hidden="true"/></a>}</div><ul>{item.focus.map(t=><li key={t}><Check size={20}/><span>{t}</span></li>)}</ul></section>
    <ServiceExperience index={item.parent} slug={item.slug}/><section className="section page-invitation"><h2><AnimatedWords text="Ready to begin?"/><br/><span className="soft-word"><AnimatedWords text="Let’s shape the idea."/></span></h2><PhysicsLink className="pill-button dark" href={projectLink(enquiry)}>Create your project brief <ArrowUpRight size={20}/></PhysicsLink></section></>;
}
