import { PixelReveal } from './PixelReveal';
import { useEffect, useRef, useState } from "react";
import { motion as m, useScroll, useMotionValueEvent, type Transition } from "framer-motion";
import { ArrowUpRight, Plus } from "@phosphor-icons/react";
import { services } from "./content";
import { AnimatedWords, useSiteMotion, useSiteScroll } from "./MotionExperience";
import { PhysicsLink } from "./PhysicsControl";
import { servicePath, contactPath } from "./routes";
import { useProjectLink } from './project-market-links';
import { offeringLink, pricingPath } from './service-offerings';
import { serviceScrollMedia } from './astro/runtime/home-gallery-layout';
import gsap from 'gsap';

const scrollPanelTransition: Transition = { type: 'tween', duration: .5, ease: [.32, 0, .18, 1] };
const manualPanelTransition: Transition = { type: 'spring', stiffness: 115, damping: 25 };

export default function ServicesGallery({ heading = true }: { heading?: boolean }) {
  const projectLink = useProjectLink();
  const [active,setActive] = useState(0);
  const [mounted,setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const enabled = useSiteMotion();
  const scrollTo = useSiteScroll();
  const sequence=useRef<HTMLDivElement>(null);
  const status=useRef<HTMLDivElement>(null);
  const copy=useRef<HTMLDivElement>(null);
  const mobileTabs=useRef<HTMLDivElement>(null);
  const jumpTarget=useRef<number | null>(null);
  const [wide,setWide]=useState(false);
  const scrollMode=heading&&enabled&&wide;
  const panelTransition = scrollMode ? scrollPanelTransition : manualPanelTransition;
  const {scrollYProgress}=useScroll({target:sequence,offset:['start start','end end']});
  useEffect(() => {
    if (!heading) return;
    const query = matchMedia(serviceScrollMedia);
    const sync = () => setWide(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, [heading]);
  useEffect(() => {
    const container = sequence.current, details = copy.current;
    if (!scrollMode || !container || !details) return;
    let frame = 0;
    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Use the space above the active links, rather than a fixed fraction of the viewport.
        const room = window.innerHeight - 16 - 28 - (status.current?.offsetHeight ?? 0) - details.offsetHeight;
        container.style.setProperty('--service-gallery-height', `${Math.max(200, Math.min(720, room))}px`);
      });
    };
    const observer = new ResizeObserver(fit);
    observer.observe(details);
    if (status.current) observer.observe(status.current);
    window.addEventListener('resize', fit);
    fit();
    return () => { observer.disconnect(); window.removeEventListener('resize', fit); cancelAnimationFrame(frame); container.style.removeProperty('--service-gallery-height'); };
  }, [scrollMode]);
  useEffect(() => {
    if (!enabled || !sequence.current) return;
    const context = gsap.context(() => {
      gsap.fromTo('.service-gallery-detail:not([hidden])', { y: 12 }, { y: 0, duration: .4, ease: 'power3.out', clearProps: 'transform' });
    }, sequence);
    return () => context.revert();
  }, [active, enabled]);
  useEffect(() => {
    if (!scrollMode) return;
    const interrupt = () => { jumpTarget.current = null; };
    const interruptOnKey = (event: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) interrupt();
    };
    const finish = () => {
      if (jumpTarget.current === null) return;
      interrupt();
      const index = Math.floor(scrollYProgress.get() * services.length);
      setActive(Math.max(0, Math.min(services.length - 1, index)));
    };
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchstart', interrupt, { passive: true });
    window.addEventListener('keydown', interruptOnKey);
    window.addEventListener('scrollend', finish);
    return () => {
      interrupt();
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchstart', interrupt);
      window.removeEventListener('keydown', interruptOnKey);
      window.removeEventListener('scrollend', finish);
    };
  }, [scrollMode, scrollYProgress]);
  useMotionValueEvent(scrollYProgress, 'change', progress => {
    if (!scrollMode) return;
    const index = Math.max(0, Math.min(services.length - 1, Math.floor(progress * services.length)));
    if (jumpTarget.current !== null) {
      if (index !== jumpTarget.current) return;
      jumpTarget.current = null;
    }
    setActive(index);
  });
  useEffect(()=>{const container=mobileTabs.current;if(!container||container.scrollWidth<=container.clientWidth)return;const selected=container.querySelector<HTMLButtonElement>('[aria-pressed="true"]');if(selected)container.scrollTo({left:selected.offsetLeft-(container.clientWidth-selected.offsetWidth)/2,behavior:'instant'});},[active,scrollMode]);
  function choose(index:number){
    setActive(index);
    if(scrollMode&&sequence.current){const el=sequence.current;const top=el.getBoundingClientRect().top+window.scrollY;jumpTarget.current=index;scrollTo(top+Math.max(0,el.offsetHeight-window.innerHeight)*(index+.15)/services.length);}
  }
  const intent = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(intent.current), []);
  return <section className="section services" id="services" aria-label="Our services">
    {heading && <div className="services-intro">
      <h2 id="services-heading"><AnimatedWords text="Big picture."/><br/><span className="soft-word"><AnimatedWords text="Every little detail."/></span></h2>
      <p>Branding, development, marketing and AI.<br/>Seven connected disciplines. One creative partner.<span className="gallery-hint">{scrollMode?'Scroll through the services. Choose a panel to jump.':'Choose a service. Explore what’s included.'}</span></p>
    </div>}
    <div ref={sequence} className={`service-scroll-sequence ${scrollMode?'is-scroll-sequence':''}`} data-active-service={services[active].id}>
    <div className="service-scroll-sticky">
    {heading&&<div ref={status} className="service-sequence-status"><span>{scrollMode?'Scroll sequence':'Explore our services'}</span><span aria-live="polite">{String(active+1).padStart(2,'0')} / 07 · {services[active].title}</span><div className="service-sequence-meter" aria-hidden="true"><m.i style={{scaleX:scrollMode?scrollYProgress:(active+1)/services.length}}/></div></div>}
    <div ref={mobileTabs} className="service-sequence-mobile-controls" aria-label="Choose a service">{services.map((s,i)=><button key={s.id} aria-pressed={active===i} aria-controls={`service-detail-${i} service-copy-${s.id}`} onClick={()=>choose(i)}>{String(i+1).padStart(2,'0')} / {s.title}</button>)}</div>
    <div className="service-gallery">
      {services.map((service,index) => {
        const selected = active === index;
        const { image:file, alt, position } = service;
        return <m.article key={service.title} className={`service-panel ${selected?"is-expanded":""}`} initial={false}
          animate={{flexGrow:selected?1:0}} transition={enabled ? panelTransition : { duration: 0 }}
          onPointerEnter={event => {if(!scrollMode&&event.pointerType!=="touch" && matchMedia("(hover: hover)").matches) {clearTimeout(intent.current);intent.current=setTimeout(()=>setActive(index),100);}}}
          onPointerLeave={()=>clearTimeout(intent.current)}>
          <button className="service-rail" aria-expanded={selected} aria-controls={`service-detail-${index} service-copy-${service.id}`} onClick={()=>choose(index)} onFocus={()=>{if(!scrollMode)setActive(index);}}>
            <span className="rail-number">0{index+1}</span><span className="rail-title">{service.title}</span><Plus size={22}/>
          </button>
          <div className="service-panel-body" id={`service-detail-${index}`} inert={!selected} aria-hidden={!selected}>
            <a className="service-media-clip pixel-target" href={projectLink(servicePath(service.id))} aria-label={`Explore ${service.title}`}>
            <img src={`/images/services/${file}-1440.webp`} srcSet={[720,1440,2560,3840].map(w=>`/images/services/${file}-${w}.webp ${w}w`).join(", ")} sizes="(max-width: 760px) 92vw, (max-width: 1150px) calc(92vw - 434px), (max-width: 1700px) calc(92vw - 532px), 1080px" alt={alt} style={{objectPosition:position}} width="3840" height="2160" loading="lazy" decoding="async"/>
            <div className="service-photo-caption"><span>{service.preview}</span><ArrowUpRight size={26}/></div><PixelReveal label="Explore the possibilities."/>
            </a>
          </div>
        </m.article>;
      })}
    </div>
    <div ref={copy} className="service-copy-collection" aria-live="polite" aria-atomic="false">{services.map((service,index)=><div key={service.id} id={`service-copy-${service.id}`} className="service-gallery-detail" hidden={mounted && active !== index} role="region" aria-labelledby={`service-heading-${service.id}`}>
      <div><h3 id={`service-heading-${service.id}`}><AnimatedWords text={service.title}/></h3><p>{service.description}</p></div>
      <div className="service-detail-right"><div className="service-deliverables">{service.groups.map(group=><div key={group.title}><h4>{group.title}</h4><ul>{group.items.map(item=><li key={item}><a href={projectLink(offeringLink(service.id,item))}>{item}<ArrowUpRight size={12}/></a></li>)}</ul></div>)}</div><div className="service-page-actions"><PhysicsLink href={projectLink(servicePath(service.id))} aria-label={`Explore ${service.title.toLowerCase()}`} className="text-link">Explore service <ArrowUpRight size={18}/></PhysicsLink><PhysicsLink href={projectLink(pricingPath(service.id))} className="text-link">Compare packages <ArrowUpRight size={18}/></PhysicsLink><PhysicsLink href={projectLink(contactPath(service.id))} className="text-link">Plan a project <ArrowUpRight size={18}/></PhysicsLink></div></div>
    </div>)}</div>
    </div></div>
  </section>;
}
