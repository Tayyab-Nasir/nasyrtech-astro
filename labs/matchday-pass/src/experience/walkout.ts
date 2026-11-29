import { advanceFlight } from './scroll-world';
import layout from './venue-layout.json';

// The map landmark is the scroll position where the camera reaches its overhead pose.
// Wheel, touch, keyboard and the scrollbar all move through the same native document.
export function connectWalkout(runway: HTMLElement, position: (travel: number, approach: number, fullMotion: boolean) => void) {
  const landmark = runway.querySelector<HTMLElement>('.map-landmark')!;
  const stage = runway.querySelector<HTMLElement>('[data-immersive-stage]')!;
  const cue = runway.querySelector<HTMLElement>('[data-walk-instruction]')!;
  const skip = document.querySelector<HTMLAnchorElement>('.skip-content')!;
  const choose = runway.querySelector<HTMLAnchorElement>('[data-open-stands]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  let fullMotion = true;
  let transitions = true;
  let scheduled = 0;
  let frame = 0;
  let previousTick = 0;
  let travelled = 0;
  let destination = 0;
  let approach = 0;
  runway.dataset.scrollJourney = '';

  function readMotion() {
    const choice = new URL(location.href).searchParams.get('motion');
    fullMotion = choice !== 'still';
    transitions = fullMotion && (!reduced.matches || choice === 'full');
    runway.dataset.motion = fullMotion ? 'full' : 'still';
    runway.dataset.transitions = transitions ? 'on' : 'off';
  }

  function showPosition() {
    const chapter = travelled === 1 ? 'ground' : travelled >= layout.walkout.ascent ? 'rise'
      : travelled >= layout.walkout.pitchside ? 'pitchside' : 'tunnel';
    if (runway.dataset.chapter !== chapter) {
      runway.dataset.chapter = chapter;
      cue.textContent = chapter === 'rise' ? 'Keep scrolling to choose a stand'
        : chapter === 'pitchside' ? 'Scroll to rise above the pitch' : 'Scroll through the players’ tunnel';
    }
    runway.style.setProperty('--travel', String(travelled));
    const cameraTravel = fullMotion || travelled === 1 ? travelled
      : (travelled >= layout.walkout.pitchside ? layout.walkout.pitchside : 0);
    position(cameraTravel, fullMotion ? approach : 0, fullMotion);
  }

  function animate(now: number) {
    frame = 0;
    const elapsed = previousTick ? Math.min(80, now - previousTick) : 1000 / 60;
    previousTick = now;
    travelled = advanceFlight(travelled, destination, elapsed);
    showPosition();
    if (travelled !== destination) frame = requestAnimationFrame(animate);
    else previousTick = 0;
  }

  function sync(snap = false) {
    cancelAnimationFrame(scheduled);
    scheduled = 0;
    const offset = -runway.getBoundingClientRect().top;
    const distance = Math.max(1, landmark.offsetTop);
    destination = offset >= distance - .5 ? 1 : clamp(offset / distance);
    approach = clamp((offset - distance) / Math.max(1, runway.offsetHeight - stage.offsetHeight - distance));
    runway.dataset.progress = destination.toFixed(3);
    if (snap || !transitions || travelled === destination) {
      cancelAnimationFrame(frame);
      frame = previousTick = 0;
      travelled = destination;
      showPosition();
    } else if (!frame) frame = requestAnimationFrame(animate);
  }

  function requestSync() {
    if (!scheduled) scheduled = requestAnimationFrame(() => sync());
  }

  function changeMotion() {
    const offset = -runway.getBoundingClientRect().top;
    const distance = Math.max(1, landmark.offsetTop);
    readMotion();
    // Keep the current camera landmark when changing between long and short walks.
    if (offset > 0 && offset <= distance) {
      window.scrollTo({ top: window.scrollY - offset + (offset / distance) * landmark.offsetTop, behavior: 'instant' });
    }
    sync(true);
  }

  function jump(element: HTMLElement) {
    window.scrollTo({ top: Math.ceil(window.scrollY + element.getBoundingClientRect().top), behavior: 'instant' });
    sync(true);
  }

  function ensureMap() {
    if (landmark.getBoundingClientRect().top > .5 || stage.getBoundingClientRect().top < -1) jump(landmark);
    else sync(true);
  }

  function skipToMap() {
    jump(landmark);
    choose.focus({ preventScroll: true });
  }
  skip.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    skipToMap();
  });
  runway.querySelector('[data-walk-map]')!.addEventListener('click', () => {
    jump(runway);
    skip.focus({ preventScroll: true });
  });
  function followFragment() {
    if (location.hash === '#walkout') jump(runway);
    else if (location.hash === '#ground' || location.hash.startsWith('#ground/')) ensureMap();
  }
  window.addEventListener('scroll', requestSync, { passive: true });
  window.addEventListener('resize', requestSync);
  window.addEventListener('hashchange', followFragment);
  window.addEventListener('pageshow', () => { followFragment(); sync(); });
  reduced.addEventListener('change', changeMotion);
  window.addEventListener('popstate', () => { readMotion(); requestSync(); });
  readMotion();
  followFragment();
  sync(true);
  return { ensureMap, sync };
}
