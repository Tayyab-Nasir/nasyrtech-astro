import { ProjectLinkContext, usePageProjectLink } from '../../../src/project-market-links';
import { decodeFragment } from '../../../src/navigation-state';
import { useEffect, useRef, useState } from "react";
import type { ComponentType } from 'react';
import { ArrowUpRight, List, X } from "@phosphor-icons/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { RollingLink, initialMotion, MotionExperience, ReadingProgress, rememberMotion } from "../../../src/MotionExperience";
import { BrandLogo } from "../../../src/BrandLogo";
import BrandIntro, { shouldShowIntro } from '../../../src/BrandIntro';
import { SiteAnalytics } from '../../../src/SiteAnalytics';
import StudioFooter from "../../../src/StudioFooter";
import { PhysicsLink, PhysicsButton } from "../../../src/PhysicsControl";
import { navigation, origin, resolvePage } from "../../../src/routes";
import type { Page } from '../../../src/routes';
import AssistantLauncher from '../../../src/AssistantLauncher';

gsap.registerPlugin(ScrollTrigger);

export type PageContentProps = { page: Page; ready: boolean; intro: boolean; motion: boolean; toggleMotion: () => void };
export default function App({ path = typeof window === "undefined" ? "/" : window.location.pathname, content: PageContent }: { path?: string; content: ComponentType<PageContentProps> }) {
  const page = resolvePage(path);
  const projectLink = usePageProjectLink(page);
  const isHome = page.kind === "home";
  const root = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  // Match the pre-rendered document first; attach behavior without replacing it.
  const [motion, setMotion] = useState(false);
  const [intro, setIntro] = useState(false);
  const toggleMotion = () => setMotion(value => { rememberMotion(!value); return !value; });

  useEffect(() => {
    setMotion(initialMotion());
    setIntro(shouldShowIntro());
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotion(initialMotion());
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    document.title = page.title;
    const setMeta = (selector: string, content: string) => document.querySelector(selector)?.setAttribute("content", content);
    setMeta('meta[name="description"]', page.description);
    setMeta('meta[property="og:title"]', page.title);
    setMeta('meta[property="og:description"]', page.description);
    setMeta('meta[property="og:url"]', origin + page.path);
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", origin + page.path);
  }, [page.path, page.title, page.description]);

  useEffect(() => {
    if (intro) return;
    // Restore deep links after the intro releases the inert page and scroll lock.
    const id = decodeFragment(window.location.hash);
    if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "instant" }));
  }, [intro]);

  useEffect(() => {
    if (!motion || intro) return;
    let observer: IntersectionObserver;
    const context = gsap.context(() => {
      if (isHome) {
        gsap.fromTo(".hero-line", { y: 38, rotation: 2 }, { y: 0, rotation: 0, duration: 1.1, stagger: .12, ease: "power3.out", clearProps: "transform" });
        gsap.fromTo(".hero-caption p", { y: 24 }, { y: 0, duration: 1.2, ease: "power3.out", clearProps: "transform" });
        gsap.fromTo(".hero-underline", { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: "expo.out", delay: .4 });
      }
      observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        context.add(() => gsap.fromTo(entry.target, { y: 28 }, { y: 0, duration: .9, ease: "power3.out", clearProps: "transform" }));
        observer.unobserve(entry.target);
      }), { rootMargin: "0px 0px -8% 0px" });
      gsap.utils.toArray<HTMLElement>(".about-bottom p, .principles, .section-intro p, .contact-copy p, .inner-lede, .case-narrative p").forEach(el => observer.observe(el));
      if (root.current?.querySelector(".manifesto")) gsap.fromTo(".manifesto-word", { color: "#8190ad" }, { color: "#151515", stagger: .1, ease: "none", scrollTrigger: { trigger: ".manifesto", start: "top 78%", end: "bottom 45%", scrub: .4 } });
    }, root);
    document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => { observer?.disconnect(); context.revert(); };
  }, [motion, intro, isHome]);

  return <SiteAnalytics page={page.path}><ProjectLinkContext.Provider value={projectLink}><MotionExperience enabled={motion} suspended={intro}>
    {intro && <BrandIntro onComplete={() => setIntro(false)} />}
    <div ref={root} className={isHome ? undefined : "inner-shell"} data-motion={motion ? "on" : "off"} inert={intro} aria-hidden={intro || undefined}>
      <ReadingProgress />
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header" id="top">
        <a className="wordmark" href="/" aria-label="NasyrTech home"><BrandLogo tone={isHome ? "original" : "blue"} animated /></a>
        <nav aria-label="Main navigation">{navigation.map(item => <RollingLink key={item.href} className="text-link" href={projectLink(item.href)} aria-current={page.path.startsWith(item.href) ? "page" : undefined}>{item.label}</RollingLink>)}</nav>
        <PhysicsLink className="nav-cta" href={projectLink("/contact/")}><span className="accent-dot" /> Let's talk <ArrowUpRight size={18} /></PhysicsLink>
        <PhysicsButton className="menu-trigger icon-button" aria-label="Open navigation" aria-haspopup="dialog" aria-controls="site-menu" onClick={() => menu.current?.showModal()}><List size={23} /></PhysicsButton>
      </header>
      <main id="main">
        <PageContent page={page} ready={!intro} intro={intro} motion={motion} toggleMotion={toggleMotion}/>
      </main>
      <StudioFooter onReplay={() => setIntro(true)} onToggleMotion={toggleMotion} />
      <AssistantLauncher ready={!intro}/>
      <dialog id="site-menu" className="menu-dialog" ref={menu} aria-label="Navigation">
        <div className="menu-header"><a className="wordmark" href="/" aria-label="NasyrTech home"><BrandLogo tone="blue" animated /></a><PhysicsButton className="icon-button" autoFocus onClick={() => menu.current?.close()} aria-label="Close navigation"><X size={28} /></PhysicsButton></div>
        <nav aria-label="All pages">{[{label:"Home",href:"/"},...navigation,{label:"Locations",href:"/locations/"},{label:"Contact us",href:"/contact/"}].map(item => <RollingLink key={item.href} href={projectLink(item.href)} aria-current={page.path === item.href ? "page" : undefined} onClick={() => menu.current?.close()}>{item.label}</RollingLink>)}</nav>
        <p>Ideas made extraordinary.</p>
      </dialog>
    </div>
  </MotionExperience></ProjectLinkContext.Provider></SiteAnalytics>;
}
