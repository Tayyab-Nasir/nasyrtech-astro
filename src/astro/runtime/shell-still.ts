import markup from './shell-still-markup';

/** The exact motion-off BrandIntro frame, without charging a still image for
 * React, Framer, GSAP or WebGL. No page content or untrusted input is parsed. */
export function showStill(root: HTMLElement, complete: () => void) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  const dialog = template.content.firstElementChild as HTMLElement;
  const enter = dialog.querySelector<HTMLButtonElement>('.intro-skip')!;
  const events = new AbortController();
  let leaving = false, fade: Animation | undefined, exit = 0;
  const finish = () => {
    if (leaving) return;
    leaving = true;
    fade = dialog.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 100, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' });
    exit = window.setTimeout(complete, 100);
  };
  root.before(dialog);
  enter.focus({ preventScroll: true });
  try { sessionStorage.setItem('nasyrtech-intro-3d-seen', 'true'); } catch { /* Optional. */ }
  const deadline = window.setTimeout(finish, 150);
  enter.addEventListener('click', finish, { signal: events.signal });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') finish();
    if (event.key === 'Tab') { event.preventDefault(); enter.focus({ preventScroll: true }); }
  }, { signal: events.signal });
  return () => {
    events.abort(); clearTimeout(deadline); clearTimeout(exit); fade?.cancel(); dialog.remove();
  };
}
