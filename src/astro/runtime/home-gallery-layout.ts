import { getState, subscribe } from './state';

/** Establish the original page height before any anchor jump or scroll measurement.
 * No image, catalogue, React or animation code is needed for these two SSR attributes.
 * All remaining gallery behavior (including which panel is active) belongs to ServicesGallery.
 */
export function prepareGallery(section: Element) {
  const sequence = section.querySelector<HTMLElement>('.service-scroll-sequence');
  if (!sequence) return () => {};
  const details = [...sequence.querySelectorAll<HTMLElement>('.service-gallery-detail')];
  const wide = matchMedia('(min-width: 1000px) and (min-height: 650px)');
  const sync = () => {
    sequence.classList.toggle('is-scroll-sequence', getState().motion && wide.matches);
    for (const item of details) item.hidden = item.id !== `service-copy-${sequence.dataset.activeService}`;
  };
  sync();
  const unsubscribe = subscribe(sync);
  wide.addEventListener('change', sync);
  return (restoreFallback = false) => {
    unsubscribe();
    wide.removeEventListener('change', sync);
    if (restoreFallback) {
      sequence.classList.remove('is-scroll-sequence');
      for (const item of details) item.hidden = false;
    }
  };
}
