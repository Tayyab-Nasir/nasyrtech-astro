import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { PropsWithChildren, ReactNode } from "react";
import type { HTMLMotionProps } from "framer-motion";
import {
  motion as m,
  MotionConfig,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "@phosphor-icons/react";
import HeroFilm from "./HeroFilm";

const MotionEnabled = createContext(true);
export const useSiteMotion = () => useContext(MotionEnabled);
const PageActive = createContext(true);
export const usePageActive = () => useContext(PageActive);
const SiteScroll = createContext<(top: number) => void>(top => { if (typeof window !== 'undefined') window.scrollTo({ top, behavior: 'instant' }); });
export const useSiteScroll = () => useContext(SiteScroll);
const preferenceKey = "nasyrtech-motion";

export function initialMotion() {
  if (typeof window === "undefined") return false;
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved !== null) return saved === "on";
  } catch {
    /* Storage is optional. */
  }
  return !matchMedia("(prefers-reduced-motion: reduce)").matches;
}
export function rememberMotion(enabled: boolean) {
  try {
    localStorage.setItem(preferenceKey, enabled ? "on" : "off");
  } catch {
    /* Private browsing may block storage. */
  }
}

export function MotionExperience({
  enabled,
  suspended = false,
  children,
}: PropsWithChildren<{ enabled: boolean; suspended?: boolean }>) {
  const scroller = useRef<Lenis | null>(null);
  const scrollTo = useCallback((top: number) => {
    if (scroller.current) scroller.current.scrollTo(top, { duration: .8, lerp: 0, easing: t => 1 - Math.pow(1 - t, 4) });
    else window.scrollTo({ top, behavior: 'instant' });
  }, []);
  useEffect(() => {
    if (!enabled || suspended) return;
    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      anchors: true,
      prevent: (node) => Boolean(node.closest("dialog, [data-native-scroll]")),
    });
    scroller.current = lenis;
    const frame = (seconds: number) => lenis.raf(seconds * 1000);
    const syncDialogs = () =>
      document.querySelector("dialog[open]") ? lenis.stop() : lenis.start();
    const dialogs = new MutationObserver(syncDialogs);
    dialogs.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["open"],
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(frame);
    syncDialogs();
    return () => {
      dialogs.disconnect();
      gsap.ticker.remove(frame);
      lenis.destroy();
      if (scroller.current === lenis) scroller.current = null;
    };
  }, [enabled, suspended]);
  return (
    <MotionEnabled.Provider value={enabled}><PageActive.Provider value={!suspended}><SiteScroll.Provider value={scrollTo}>
      <MotionConfig reducedMotion={enabled ? "never" : "always"}>
        {children}
        <CursorEffect />
      </MotionConfig>
    </SiteScroll.Provider></PageActive.Provider></MotionEnabled.Provider>
  );
}

function RollLetters({ text, singleVisibleRow = false }: { text: string; singleVisibleRow?: boolean }) {
  const enabled = useSiteMotion();
  let position = 0;
  return <><span className="sr-only">{text}</span><span aria-hidden="true">{text.split(" ").map((word, wi, words) => {
    const start = position;
    position += word.length + 1;
    return <span className="roll-word" key={wi}>{[...word].map((letter, i) => {
      const delay=enabled?Math.min(.24, Math.abs(start+i-(text.length-1)/2)*.018):0;
      return <span className="roll-window" key={i}><span className={`roll-glyph ${singleVisibleRow?'single-row':''}`} style={{transitionDelay:`${delay}s`}}><span>{letter}</span><span>{letter}</span></span></span>;
    })}{wi < words.length-1 ? " " : ""}</span>;
  })}</span></>;
}

export function RollingLink({ children, end, ...props }: Omit<HTMLMotionProps<"a">, "children"> & {children:string;end?:ReactNode}) {
  return <m.a {...props} className={`roll-link ${props.className||""}`}><span className="word-group"><RollLetters text={children}/></span>{end}</m.a>;
}

export function AnimatedWords({ text, play = true, singleVisibleRow = false }: { text: string; play?: boolean; singleVisibleRow?: boolean }) {
  const enabled = useSiteMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { margin: "0px 0px -8% 0px" });
  const [rolled,setRolled]=useState(false),frame=useRef(0),secondFrame=useRef(0);
  const roll = () => {
    if(!enabled||!play)return;
    setRolled(false);cancelAnimationFrame(frame.current);cancelAnimationFrame(secondFrame.current);
    frame.current=requestAnimationFrame(()=>{secondFrame.current=requestAnimationFrame(()=>setRolled(true));});
  };
  useEffect(() => {
    setRolled(inView&&enabled&&play);
  }, [inView, enabled, play, text]);
  useEffect(()=>()=>{cancelAnimationFrame(frame.current);cancelAnimationFrame(secondFrame.current);},[]);
  return <span className="word-group animated-words" ref={ref} data-rolled={rolled&&enabled} onPointerEnter={roll}><RollLetters text={text} singleVisibleRow={singleVisibleRow}/></span>;
}

const heroWords = ["matter", "inspire", "connect", "perform"];
export function TypewriterWord() {
  const motionEnabled = useSiteMotion();
  const pageActive = usePageActive();
  const enabled = motionEnabled && pageActive;
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref);
  const [typed, setTyped] = useState(heroWords[0]);
  useEffect(() => {
    if (!enabled || !inView) {
      setTyped(heroWords[0]);
      return;
    }
    let index = 0,
      count = heroWords[0].length,
      deleting = true;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (document.hidden) {
        timer = setTimeout(tick, 500);
        return;
      }
      const word = heroWords[index];
      count += deleting ? -1 : 1;
      setTyped(word.slice(0, count));
      let delay = deleting ? 65 : 115;
      if (count === 0) {
        index = (index + 1) % heroWords.length;
        deleting = false;
        delay = 280;
      } else if (count === word.length && !deleting) {
        deleting = true;
        delay = 1900;
      }
      timer = setTimeout(tick, delay);
    };
    setTyped(heroWords[0]);
    timer = setTimeout(tick, 1900);
    return () => clearTimeout(timer);
  }, [enabled, inView]);
  return (
    <span className="typewriter-slot" ref={ref} aria-hidden="true">
      <span className="typewriter-measure">perform.</span>
      <span className="typewriter-live">
        <span data-typed-word>{typed}</span>
        <span className="period">.</span>
        <span className="typing-caret" />
      </span>
      <span className="hero-underline" />
    </span>
  );
}

export function HeroBackdrop() {
  const enabled = useSiteMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [0, 220]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.04, 1.2]);
  return (
    <div ref={ref} className="hero-backdrop-anchor">
      <m.div
        className="hero-parallax"
        style={{ y: enabled ? y : 0, scale: enabled ? scale : 1 }}
      >
        <HeroFilm />
      </m.div>
    </div>
  );
}

export function ParallaxImage({ src, alt }: { src: string; alt: string }) {
  const enabled = useSiteMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["-11%", "11%"]);
  return (
    <div ref={ref} className="project-parallax">
      <m.img
        src={src}
        alt={alt}
        width="1200"
        height="800"
        loading="lazy"
        style={{ y: enabled ? y : "0%", scale: enabled ? 1.28 : 1 }}
      />
    </div>
  );
}

export function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  return (
    <m.div
      className="reading-progress"
      aria-hidden="true"
      style={{ scaleX: scrollYProgress }}
    />
  );
}

function CursorEffect() {
  const motionEnabled = useSiteMotion();
  const pageActive = usePageActive();
  const enabled = motionEnabled && pageActive;
  const x = useMotionValue(-100),
    y = useMotionValue(-100);
  const springX = useSpring(x, { stiffness: 480, damping: 35 }),
    springY = useSpring(y, { stiffness: 480, damping: 35 });
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState("");
  useEffect(() => {
    if (!enabled || !matchMedia("(any-pointer: fine)").matches) {
      setVisible(false);
      return;
    }
    const updateLabel = (target: Element | null) => {
      setLabel(
        target?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor ||
          (target?.closest("a") ? "↗" : ""),
      );
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      x.set(event.clientX);
      y.set(event.clientY);
      setVisible(true);
      updateLabel(event.target instanceof Element ? event.target : null);
    };
    const scroll = () =>
      updateLabel(document.elementFromPoint(x.get(), y.get()));
    const leave = () => setVisible(false);
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    document.addEventListener("keydown", leave);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("blur", leave);
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      document.removeEventListener("keydown", leave);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("blur", leave);
    };
  }, [enabled, x, y]);
  return (
    <m.div
      aria-hidden="true"
      className={`interactive-cursor ${label ? "cursor-active" : ""}`}
      style={{ x: springX, y: springY }}
      animate={{
        opacity: visible && enabled ? 1 : 0,
        width: label ? 68 : 34,
        height: label ? 68 : 34,
      }}
      transition={{ duration: 0.18 }}
    >
      <span>{label === "↗" ? <ArrowUpRight size={24} weight="bold" /> : label}</span>
    </m.div>
  );
}
