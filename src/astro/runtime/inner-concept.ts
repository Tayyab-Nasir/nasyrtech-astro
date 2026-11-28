import { getState, subscribe } from './state';

// Adopt the published image. Re-rendering ConceptIdentity would detach the
// wordmark just as the visitor scrolls to it. Its headings use shell word rolls.
export function installConceptIdentity(main: HTMLElement) {
  const image = main.querySelector<HTMLImageElement>('.concept-identity .concept-wordmark-panel img');
  if (!image || !image.animate || typeof IntersectionObserver === 'undefined') return;
  const wordmark = image;
  let visible = false, revealed = false;
  let animation: Animation | undefined;
  const observer = new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1];
    visible = entry.isIntersecting && entry.intersectionRatio >= .7;
    sync();
  }, {threshold: .7});
  const unsubscribe = subscribe(sync);
  function sync() {
    const { motion, intro } = getState();
    if (!motion || intro) {
      // No hidden inline state: cancellation immediately restores the SSR still.
      if (animation) { animation.cancel(); unsubscribe(); }
    } else if (visible && !revealed) {
      revealed = true;
      observer.disconnect();
      animation = wordmark.animate([
        {opacity: 0, transform: 'translateY(28px)'},
        {opacity: 1, transform: 'translateY(0px)'},
      ], {duration: 1400, easing: 'cubic-bezier(0.22, 1, 0.36, 1)'});
      animation.onfinish = unsubscribe;
    }
  }
  observer.observe(wordmark);
}
