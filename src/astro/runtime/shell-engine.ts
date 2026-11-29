import Lenis from 'lenis';
import { startReveals } from './reveals';
import { setScrollDriver } from './state';

export const revealSelector = '.about-bottom p, .principles, .section-intro p, .contact-copy p, .inner-lede, .case-narrative p';

export function startEngine(root: HTMLElement) {
  const lenis = new Lenis({ lerp: .09, smoothWheel: true, anchors: true,
    prevent: node => Boolean(node.closest('dialog, [data-native-scroll]')) });
  let frame = 0, running = true, stopTimeline: (() => void) | undefined;
  const tick = (time: number) => {
    lenis.raf(time);
    frame = lenis.isScrolling === 'smooth' ? requestAnimationFrame(tick) : 0;
  };
  // Start the clock at the gesture. An idle tab must not advance a new scroll
  // by the entire interval since the previous wheel event or anchor click.
  const wake = () => {
    if (frame || !running) return;
    lenis.time = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const offWheel = lenis.on('virtual-scroll', wake);
  window.addEventListener('click', wake, true);
  setScrollDriver(top => {
    wake();
    lenis.scrollTo(top, { duration: .8, lerp: 0, easing: t => 1 - Math.pow(1 - t, 4) });
  });
  const syncDialogs = () => document.querySelector('dialog[open]') ? lenis.stop() : lenis.start();
  const includesDialog = (node: Node) => node instanceof Element &&
    (node.matches('dialog[open]') || !!node.querySelector('dialog[open]'));
  const dialogs = new MutationObserver(records => {
    if (records.some(r => r.type === 'attributes' || (!(r.target instanceof Element && r.target.closest('.word-group'))
      && [...r.addedNodes, ...r.removedNodes].some(includesDialog)))) syncDialogs();
  });
  dialogs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'], childList: true });
  syncDialogs();
  if (root.querySelector('.hero-line, .manifesto')) {
    void import('./shell-timeline').then(({ startTimelines }) => {
      if (running) stopTimeline = startTimelines(root, lenis);
    }).catch(error => console.warn('Scroll animation unavailable', error));
  } else {
    stopTimeline = startReveals(root);
  }
  return () => {
    running = false;
    cancelAnimationFrame(frame); offWheel(); window.removeEventListener('click', wake, true);
    stopTimeline?.(); dialogs.disconnect(); setScrollDriver(null); lenis.destroy();
  };
}
