import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion as m, useInView, useMotionValue } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Asterisk,
  Pause,
  Play,
} from "@phosphor-icons/react";
import { AnimatedWords, usePageActive, useSiteMotion } from "./MotionExperience";
import { projects, projectArt } from "./content";
import { artSrcSet } from "./media-catalog";
import { projectPath, projectIndex } from "./routes";
import { PixelReveal } from "./PixelReveal";

const slides = [
  {
    label: "Branding",
    title: "Make your mark.",
    lines: ["Make your", "mark."],
    body: "An identity people recognise. A story they remember. Logo design, brand guidelines, packaging, print and merchandise, considered together from the first sketch to the final detail.",
    tags: ["Logo & guidelines", "Packaging", "Print", "Merchandise"],
    project: 'forme',
    service: "branding-design",
  },
  {
    label: "Websites",
    title: "Build your digital home.",
    lines: ["Build your", "digital home."],
    body: "Website design and development that puts people first. From custom sites and landing pages to Shopify stores, WordPress, Webflow and Walmart or eBay storefronts, built around your business.",
    tags: ["Custom websites", "Shopify", "WordPress / Webflow", "Marketplace stores"],
    project: 'orbit',
    service: "websites-ecommerce",
  },
  {
    label: "Apps",
    title: "From idea to everyday.",
    lines: ["From idea", "to everyday."],
    body: "Turn a useful idea into a digital product. UI/UX design, web app development, mobile apps and SaaS interfaces, shaped around the people who will use them every day.",
    tags: ["UI/UX design", "Web apps", "Mobile apps", "SaaS products"],
    project: 'pulse',
    service: "apps-products",
  },
  {
    label: "Marketing",
    title: "Reach the right people.",
    lines: ["Reach the", "right people."],
    body: "Connect your brand with its next audience. SEO, Google Ads and PPC, paid social campaigns, social media management, email marketing, cold outreach and lead generation, with a clear plan behind the creative.",
    tags: ["SEO", "Google Ads / PPC", "Social media", "Email & outreach", "Lead generation"],
    project: 'gap',
    service: "marketing-growth",
  },
  {
    label: "Animation",
    title: "Stories that move people.",
    lines: ["Stories that", "move people."],
    body: "Make your message easy to see and remember. 2D and whiteboard explainers, 3D product animation, motion graphics, SaaS videos, promotional films, UGC ad creative and AI avatar videos.",
    tags: ["2D & whiteboard", "3D product", "Motion graphics", "SaaS videos", "UGC & avatars"],
    project: 'microsoft-onenote',
    service: "animation-video",
  },
  {
    label: "Games",
    title: "Built to play.",
    lines: ["Built to", "play."],
    body: "Give people a world to take part in. Game design and development, 2D and 3D prototypes, browser and mobile games, WebGL experiences and playful brand interactions, from the first mechanic to the final build.",
    tags: ["2D & 3D games", "Browser & mobile", "WebGL", "Playable brands"],
    project: 'boddle',
    service: "games-experiences",
  },
  {
    label: "AI & automation",
    title: "Make work flow.",
    lines: ["Make work", "flow."],
    body: "Connect the tools and tasks behind your business. Custom AI solutions, chatbots, voice agents, WhatsApp bots and workflow automation, including inventory, customer support and e-commerce operations, with people in control.",
    tags: ["Custom AI", "Chatbots & voice", "WhatsApp bots", "Workflow automation", "Inventory & commerce"],
    project: 'whatsapp-workflow',
    service: "ai-automation",
  },
];

export function CreativeTicker() {
  const ref=useRef<HTMLElement>(null),visible=useInView(ref),active=usePageActive();
  const words = ["BRAND", "BUILD", "MOVE", "PLAY", "AUTOMATE"];
  return (
    <section ref={ref} className="creative-ticker" data-active={visible&&active} aria-label="Brand, build, move, play, automate">
      {[false, true].map((reverse) => (
        <div
          className={`ticker-lane ${reverse ? "ticker-outline" : ""}`}
          key={String(reverse)}
          aria-hidden="true"
        >
          <div className="ticker-track">
            {[0, 1, 2, 3].map((copy) => (
              <div className="ticker-copy" key={copy}>
                {words.map((word) => (
                  <span key={word}>
                    {word}
                    <Asterisk weight="bold" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

export default function CapabilityReel() {
  const enabled = useSiteMotion();
  const ref = useRef<HTMLElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [auto, setAuto] = useState(true);
  const [focused, setFocused] = useState(false);
  const [tabVisible, setTabVisible] = useState(typeof document === "undefined" || !document.hidden);
  const [remaining, setRemaining] = useState(3);
  const [cycle, setCycle] = useState(0);
  const elapsed = useRef(0);
  const progress = useMotionValue(0);
  const playing = auto && enabled && inView && !focused && tabVisible;
  function go(next: number) {
    elapsed.current = 0;
    progress.set(0);
    setRemaining(3);
    setCycle(value=>value+1);
    setDirection(next >= index ? 1 : -1);
    setIndex((next + slides.length) % slides.length);
  }
  useEffect(()=>{const sync=()=>setTabVisible(!document.hidden);document.addEventListener("visibilitychange",sync);return()=>document.removeEventListener("visibilitychange",sync);},[]);
  useEffect(() => {
    const revealSelected = () => {
      const rail = tabs.current, selected = rail?.children[index] as HTMLElement | undefined;
      if (!rail || !selected) return;
      const bounds = rail.getBoundingClientRect(), item = selected.getBoundingClientRect();
      if (item.left < bounds.left || item.right > bounds.right)
        rail.scrollTo({ left: rail.scrollLeft + item.left - bounds.left - (rail.clientWidth - item.width) / 2, behavior: enabled ? "smooth" : "auto" });
    };
    revealSelected();
    window.addEventListener("resize", revealSelected);
    return () => window.removeEventListener("resize", revealSelected);
  }, [index, enabled]);
  useEffect(() => {
    if (!playing) return;
    let frame=0, previous=performance.now();
    const tick=(now:number)=>{
      elapsed.current += now-previous;
      previous=now;
      progress.set(Math.min(elapsed.current/3000,1));
      setRemaining(Math.max(1,Math.ceil((3000-elapsed.current)/1000)));
      if (elapsed.current >= 3000) {
        elapsed.current=0;
        progress.set(0);
        setRemaining(3);
        setDirection(1);
        setIndex((value) => (value + 1) % slides.length);
        return;
      }
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, index, cycle, progress]);
  const slide = slides[index],
    project = projects[projectIndex(slide.project)];
  return (
    <section
      ref={ref}
      id="possibilities"
      className="capability-reel section"
      aria-roledescription="carousel"
      aria-label="Explore our capabilities"
      onFocusCapture={(event) => setFocused(Boolean((event.target as HTMLElement).closest('.capability-slide')))}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setFocused(false);
      }}
      onKeyDown={(event) => {
        if (!event.altKey && !event.ctrlKey && !event.metaKey && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
          event.preventDefault();
          go(index + (event.key === "ArrowRight" ? 1 : -1));
        }
      }}
    >
      <div className="reel-heading">
        <h2>
          <AnimatedWords text="One studio." />
          <br />
          <span className="soft-word">
            <AnimatedWords text="Endless possibilities." />
          </span>
        </h2>
        <p>
          Find your next move.
          <br />
          <span>Drag to explore, or pick a direction.</span>
        </p>
      </div>
      <div ref={tabs} className="reel-tabs" role="group" aria-label="Choose a capability" data-native-scroll>
        {slides.map((item, i) => (
          <button
            key={item.label}
            aria-pressed={i === index}
            onClick={() => go(i)}
          >
            {item.label}
            {i === index && (
              <m.span
                className="reel-tab-line"
                layoutId="active-capability"
                transition={{ type: "spring", stiffness: 380, damping: 35 }}
              />
            )}
          </button>
        ))}
      </div>
      <div className="capability-stage" data-cursor="DRAG" data-native-scroll>
        <AnimatePresence initial={false} mode="popLayout" custom={direction}>
          <m.div
            className="capability-slide"
            key={index}
            custom={direction}
            initial={enabled ? { x: `${direction * 100}%`, opacity: 1 } : false}
            animate={{ x: 0, opacity: 1 }}
            exit={enabled ? { x: `${direction * -100}%`, opacity: 1 } : undefined}
            transition={{
              duration: enabled ? 0.65 : 0,
              ease: [0.22, 1, 0.36, 1],
            }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={enabled ? 0.12 : 0}
            onDragEnd={(_, info) => {
              if (
                Math.abs(info.offset.x) > 45 ||
                Math.abs(info.velocity.x) > 250
              )
                go(index + (info.offset.x < 0 ? 1 : -1));
            }}
          >
            <div className="capability-copy">
              <span className="reel-count">
                {String(index + 1).padStart(2, "0")} <span>/ {String(slides.length).padStart(2, "0")}</span>
              </span>
              <h3 aria-label={slide.title}>
                {slide.lines.map((line, i) => (
                  <span key={line}>
                    {line}
                    {i === 0 ? " " : ""}
                  </span>
                ))}
              </h3>
              <p>{slide.body}</p>
              <div className="reel-tags">
                {slide.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              <a className="reel-cta" href={`/services/${slide.service}/`} data-cursor="↗">
                Explore this service <ArrowUpRight size={23} />
              </a>
            </div>
            <a className="capability-art pixel-target" href={projectPath(projectIndex(slide.project))} aria-label={`Explore ${project.name} concept study`} draggable={false} data-cursor="VIEW">
              <m.img
                src={project.image}
                srcSet={artSrcSet(projectArt[projectIndex(slide.project)])}
                sizes="(max-width: 760px) 92vw, 50vw"
                alt={project.alt}
                width="3840"
                height="2160"
                loading="lazy"
                decoding="async"
                draggable={false}
                initial={enabled ? { scale: 1.16 } : false}
                animate={{ scale: 1 }}
                transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
              />
              <span className="reel-art-label">
                {project.name} / Concept exploration
              </span>
              <PixelReveal />
            </a>
          </m.div>
        </AnimatePresence>
      </div>
      <div className="reel-controls">
        <div className="reel-progress" aria-hidden="true">
          {slides.map((item, i) => (
            <span key={item.label} className={index === i ? "current" : ""}>{index === i && <m.i style={{scaleX:progress}}/>}</span>
          ))}
        </div>
        <span className="reel-timer" aria-hidden="true">{playing ? `${remaining}s` : "Paused"}<span> / 3s</span></span>
        <span className="sr-only" aria-live={auto ? "off" : "polite"}>
          {slide.label}, slide {index + 1} of {slides.length}
        </span>
        <button
          className="reel-play"
          onClick={() => setAuto((value) => !value)}
          disabled={!enabled}
          aria-label={
            !enabled
              ? "Slider autoplay paused with page motion"
              : auto
                ? "Pause slider autoplay"
                : "Start slider autoplay"
          }
        >
          {auto ? <Pause size={17} /> : <Play size={17} />}
        </button>
        <button
          className="reel-arrow"
          onClick={() => go(index - 1)}
          aria-label="Previous capability"
        >
          <ArrowLeft size={23} />
        </button>
        <button
          className="reel-arrow"
          onClick={() => go(index + 1)}
          aria-label="Next capability"
        >
          <ArrowRight size={23} />
        </button>
      </div>
    </section>
  );
}
