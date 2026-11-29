import Lenis from 'lenis';
import {startReveals} from './reveals';
import { setScrollDriver } from './state';

export const revealSelector = '.about-bottom p, .principles, .section-intro p, .contact-copy p, .inner-lede, .case-narrative p';

/** MotionExperience's single scroll owner, without mounting the React page. */
export function startEngine(root: HTMLElement) {
  const lenis = new Lenis({ lerp: .09, smoothWheel: true, anchors: true,
    prevent: node => Boolean(node.closest('dialog, [data-native-scroll]')) });
  setScrollDriver((top: number) => lenis.scrollTo(top, { duration: .8, lerp: 0, easing: t => 1 - Math.pow(1 - t, 4) }));
  const syncDialogs = () => document.querySelector('dialog[open]') ? lenis.stop() : lenis.start();
  const includesDialog = (node: Node) => node instanceof Element && (node.matches('dialog[open]') || !!node.querySelector('dialog[open]'));
  const dialogs = new MutationObserver(records => {
    if (records.some(r => r.type === 'attributes' || [...r.addedNodes, ...r.removedNodes].some(includesDialog))) syncDialogs();
  });
  dialogs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'], childList: true });
  syncDialogs();
  let frame = 0, running = true, stopTimeline: (() => void) | undefined;
  const tick = (time: number) => { lenis.raf(time); frame = requestAnimationFrame(tick); };
  frame = requestAnimationFrame(tick);
  // A legal/static document without a reveal does not need GSAP/ScrollTrigger.
  // Where App actually choreographs an element, share its ticker with Lenis.
  if (root.querySelector('.hero-line, .manifesto')) {
    void import('./shell-timeline').then(({ startTimelines }) => {
      if (!running) return;
      stopTimeline = startTimelines(root, lenis);
      cancelAnimationFrame(frame);
    }).catch(error => console.warn('Scroll animation unavailable; native content is still visible.', error));
  }
  if (!root.querySelector('.hero-line, .manifesto')) stopTimeline=startReveals(root);
  return () => {
    running = false;
    cancelAnimationFrame(frame); stopTimeline?.(); dialogs.disconnect();
    setScrollDriver(null); lenis.destroy();
  };
}
