import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';
import { revealSelector } from './shell-engine';

gsap.registerPlugin(ScrollTrigger);
const sameNodes = (a: Element[], b: Element[]) => a.length === b.length && a.every((n, i) => n === b[i]);
const watched = `${revealSelector}, .hero-line, .hero-caption p, .hero-underline, .manifesto, .manifesto-word`;

/** App's own timings, selectors and scrub, re-bound if a section adopts new DOM. */
export function startTimelines(root: HTMLElement, lenis: Lenis) {
  // A visitor may already be wheeling while this optional chunk arrives.
  // Preserve Lenis's millisecond clock as its RAF hands off to GSAP's ticker.
  const clockOffset = performance.now() - gsap.ticker.time * 1000;
  const frame = (seconds: number) => lenis.raf(clockOffset + seconds * 1000);
  const offScroll = lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(frame);
  const home = document.body.dataset.pageKind === 'home' || (!document.body.dataset.pageKind && location.pathname === '/');
  let live = true, scheduled = 0, refresh = 0;
  let heroNodes: Element[] = [], manifestoNodes: Element[] = [];
  let hero: gsap.Context | undefined, manifesto: gsap.Context | undefined;
  const reveals = new Map<Element, gsap.Context | null>();
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!live || !entry.isIntersecting || !reveals.has(entry.target)) return;
    observer.unobserve(entry.target);
    reveals.set(entry.target, gsap.context(() => {
      gsap.fromTo(entry.target, { y: 28 }, { y: 0, duration: .9, ease: 'power3.out', clearProps: 'transform' });
    }, root));
  }), { rootMargin: '0px 0px -8% 0px' });
  const queueRefresh = () => {
    if (live && !refresh) refresh = requestAnimationFrame(() => { refresh = 0; if (live) ScrollTrigger.refresh(); });
  };
  const scan = () => {
    scheduled = 0;
    if (!live) return;
    if (home) {
      const lines = [...root.querySelectorAll('.hero-line')], captions = [...root.querySelectorAll('.hero-caption p')], underlines = [...root.querySelectorAll('.hero-underline')];
      const nodes = [...lines, ...captions, ...underlines];
      if (!sameNodes(nodes, heroNodes)) {
        hero?.revert(); heroNodes = nodes;
        hero = gsap.context(() => {
          if (lines.length) gsap.fromTo(lines, { y: 38, rotation: 2 }, { y: 0, rotation: 0, duration: 1.1, stagger: .12, ease: 'power3.out', clearProps: 'transform' });
          if (captions.length) gsap.fromTo(captions, { y: 24 }, { y: 0, duration: 1.2, ease: 'power3.out', clearProps: 'transform' });
          if (underlines.length) gsap.fromTo(underlines, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.out', delay: .4 });
        }, root);
      }
    }
    const heading = root.querySelector('.manifesto');
    const words = heading ? [...heading.querySelectorAll('.manifesto-word')] : [];
    const nodes = heading ? [heading, ...words] : [];
    if (!sameNodes(nodes, manifestoNodes)) {
      manifesto?.revert(); manifestoNodes = nodes;
      if (heading && words.length) manifesto = gsap.context(() => {
        gsap.fromTo(words, { color: '#8190ad' }, { color: '#151515', stagger: .1, ease: 'none',
          scrollTrigger: { trigger: heading, start: 'top 78%', end: 'bottom 45%', scrub: .4 } });
      }, root);
    }
    for (const [node, ctx] of reveals) if (!root.contains(node)) {
      observer.unobserve(node); ctx?.revert(); reveals.delete(node);
    }
    for (const node of root.querySelectorAll(revealSelector)) if (!reveals.has(node)) {
      reveals.set(node, null); observer.observe(node);
    }
    queueRefresh();
  };
  // A surface can take over a section after the timeline starts. Bind the new
  // nodes, not the detached SSR headline. Typewriter text ticks never rescan.
  const containsTarget = (n: Node) => n instanceof Element && (n.matches(watched) || !!n.querySelector(watched));
  const changes = new MutationObserver(records => {
    if (!scheduled && records.some(r => [...r.addedNodes, ...r.removedNodes].some(containsTarget))) scheduled = requestAnimationFrame(scan);
  });
  changes.observe(root, { childList: true, subtree: true });
  const sizes = new ResizeObserver(queueRefresh);
  sizes.observe(root);
  scan(); void document.fonts.ready.then(queueRefresh);
  return () => {
    live = false;
    cancelAnimationFrame(scheduled); cancelAnimationFrame(refresh);
    changes.disconnect(); sizes.disconnect(); observer.disconnect();
    hero?.revert(); manifesto?.revert(); reveals.forEach(ctx => ctx?.revert());
    gsap.ticker.remove(frame); offScroll();
  };
}
