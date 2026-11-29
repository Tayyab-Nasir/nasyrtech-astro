import { decodeFragment } from '../../navigation-state';
import { getState, requestIntro, setIntro, subscribe, toggleMotion } from './state';
import { enhance } from './surface';
import { installFooterFilm, installProgress, installType, isStatic } from './shell-static';

// Do not import BrandIntro (or its renderer) just to read one bit on a
// returning visit. The live opening uses that original interactive component.
function firstHomeVisit() {
  if (location.pathname !== '/') return false;
  try { return sessionStorage.getItem('nasyrtech-intro-3d-seen') !== 'true'; }
  catch { return false; }
}

function restoreFragment() {
  const id = decodeFragment(location.hash);
  if (id) requestAnimationFrame(() => {
    if (!getState().intro && id === decodeFragment(location.hash))
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  });
}

function installMenu(root: HTMLElement) {
  const trigger = root.querySelector<HTMLButtonElement>('.menu-trigger');
  const dialog = root.querySelector<HTMLDialogElement>('#site-menu');
  if (!trigger || !dialog) return;
  const close = dialog.querySelector<HTMLButtonElement>('[aria-label="Close navigation"]');
  trigger.addEventListener('click', () => {
    if (getState().intro || dialog.open) return;
    dialog.showModal();
    close?.focus({ preventScroll: true });
  });
  close?.addEventListener('click', () => dialog.close());
  dialog.querySelector('nav')?.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('a[href]')) dialog.close();
    // Native href, modifier keys, fragment, and project/campaign context stay intact.
  });
}

// The other icon (Phosphor Pause/regular) is the only piece not in the static
// footer. Keep its original SVG and the original play path, not a React footer.
const pausePath = 'M200,32H160a16,16,0,0,0-16,16V208a16,16,0,0,0,16,16h40a16,16,0,0,0,16-16V48A16,16,0,0,0,200,32Zm0,176H160V48h40ZM96,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16H96a16,16,0,0,0,16-16V48A16,16,0,0,0,96,32Zm0,176H56V48H96Z';
function installFooter(root: HTMLElement, replay: (button: HTMLElement) => void) {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('.studio-footer nav[aria-label="Studio actions"] button')];
  const again = buttons.find(b => b.textContent.trim() === 'Replay intro');
  const motion = buttons.find(b => /^(Enable|Pause) motion$/.test(b.textContent.trim()));
  again?.addEventListener('click', () => replay(again));
  if (!motion) return;
  motion.addEventListener('click', toggleMotion);
  const path = motion.querySelector('svg path'), playPath = path?.getAttribute('d');
  const label = [...motion.childNodes].find(n => n.nodeType === Node.TEXT_NODE && /motion/.test(n.textContent ?? ''));
  const sync = () => {
    const enabled = getState().motion;
    if (label) label.textContent = enabled ? 'Pause motion' : 'Enable motion';
    if (path && playPath) path.setAttribute('d', enabled ? pausePath : playPath);
  };
  sync(); subscribe(sync);
}

function installIntro(root: HTMLElement) {
  let registered = false, mounted = false, timer = 0, cycle = 0, version = 0;
  let pendingSlot: HTMLElement | undefined;
  let mode: 'closed' | 'still' | 'live' = 'closed';
  let removeStill: (() => void) | undefined, unlock: (() => void) | undefined;
  let returnTo: HTMLElement | null = null;
  let opener: HTMLElement | null | undefined, lastFocus: HTMLElement | null = null;
  document.addEventListener('focusin', event => {
    if (!getState().intro && event.target instanceof HTMLElement) lastFocus = event.target;
  });
  const restoreFocus = () => {
    const currentCycle = cycle, focus = returnTo?.isConnected ? returnTo : root.querySelector<HTMLElement>('.wordmark');
    // The inert background may already have blurred the invoker before React
    // mounted. Restore after BrandIntro's own RAF, without stealing newer input.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (currentCycle !== cycle || getState().intro || !focus?.isConnected) return;
      const current = document.activeElement;
      if (!current || current === document.body || current === root.querySelector('.wordmark') || current.closest('.brand-intro'))
        focus.focus({ preventScroll: true });
    }));
  };
  const arm = () => {
    window.clearTimeout(timer);
    // A fail-open watchdog, NOT the source presentation timeline. A failed
    // shared renderer or a stalled animation may never signal completion.
    timer = window.setTimeout(() => {
      if (!getState().intro) return;
      if (mode === 'live' && !mounted && pendingSlot?.isConnected) {
        pendingSlot.remove(); pendingSlot = undefined; registered = false;
      }
      setIntro(false);
    },
      mounted ? (getState().motion ? 6500 : 1500) : 5000);
  };
  const didMount = () => { if (getState().intro) { mounted = true; arm(); } };
  const didUnmount = () => { if (!getState().intro) restoreFocus(); };
  const sync = () => {
    const { intro, motion } = getState();
    const next = !intro ? 'closed' : motion ? 'live' : 'still';
    if (next === mode) return;
    const ticket = ++version;
    if (mode === 'closed') {
      cycle++;
      returnTo = opener === undefined ? lastFocus : opener; opener = undefined;
      // Cover the import gap before :has(.brand-intro) applies, and preserve
      // any inline overflow the document already had on each axis.
      const style = document.body.style, axes = ['overflow-x', 'overflow-y'];
      const saved = axes.map(key => [key, style.getPropertyValue(key), style.getPropertyPriority(key)]);
      for (const [key,,priority] of saved) style.setProperty(key, 'hidden', priority);
      unlock = () => { for (const [key,value,priority] of saved) if (style.getPropertyValue(key) === 'hidden') {
        if (value) style.setProperty(key, value, priority); else style.removeProperty(key);
      } };
    }
    mode = next; mounted = false;
    window.clearTimeout(timer); removeStill?.(); removeStill = undefined;
    if (next === 'closed') {
      unlock?.(); unlock = undefined;
      restoreFragment(); restoreFocus();
      return;
    }
    arm();
    if (next === 'still') {
      void import('./shell-still').then(({ showStill }) => {
        if (ticket !== version) return;
        removeStill = showStill(root, () => setIntro(false)); didMount();
      }).catch(() => { if (ticket === version) setIntro(false); });
      return;
    }
    if (registered) return;
    // One empty slot beside the inert page. A returning/inner reader does not
    // download a React renderer for the intro unless they actually replay it.
    const slot = document.createElement('span');
    root.before(slot); pendingSlot = slot; registered = true;
    // The visible opening needs these on its first frame. Read them alongside
    // the modal renderer, preserving the existing five-second opening and skip.
    void import('../../BrandDepthScene').catch(() => {});
    void import('../../brand-light-map').then(m => m.readStudioRoom()).catch(() => {});
    enhance(slot, async () => {
      try {
        // enhance() keeps static content on renderer rejection. This slot is
        // empty, so observe the SAME cached import to release the inert page
        // immediately, not five seconds later on the stalled-import watchdog.
        const [opening] = await Promise.all([import('./shell-intro'), import('./surface-react')]);
        return opening.introRenderer(didMount, didUnmount);
      }
      catch (error) {
        slot.remove();
        if (pendingSlot === slot) {
          pendingSlot = undefined; registered = false;
          if (mode === 'live') setIntro(false);
        }
        throw error;
      }
    }, 'now');
  };
  // BrandIntro handles Escape after it mounts. A pending module fetch must
  // never take away keyboard control of the page in the meantime.
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && getState().intro && !mounted) {
      try { sessionStorage.setItem('nasyrtech-intro-3d-seen', 'true'); } catch { /* Optional. */ }
      setIntro(false);
    }
  });
  const start = (invoker: HTMLElement | null) => {
    if (getState().intro) return;
    opener = invoker;
    requestIntro();
  };
  subscribe(sync);
  installFooter(root, start);
  if (getState().intro) sync();
  else if (firstHomeVisit()) start(document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null);
  else restoreFragment();
}

// Avoid fetching the spring renderer for a touch-only reader who did not
// touch a magnetic control. When it does load, feed it the initiating event.
function pointerOnDemand(root: HTMLElement) {
  const pending = new AbortController();
  let dispose: (() => void) | undefined, loading = false, alive = true, first: PointerEvent | undefined;
  const warm = () => {
    if (loading) return;
    loading = true;
    void import('./shell-pointer').then(({ installPointer }) => {
      if (!alive) return;
      pending.abort();
      dispose = installPointer(root, first);
    }).catch(() => { loading = false; });
  };
  const controlIntent = (target: EventTarget | null) => {
    const control = target instanceof Element ? target.closest<HTMLElement>('a[style],button[style]') : null;
    return control && root.contains(control) && control.style.transform === 'none' && isStatic(control);
  };
  const activate = (event: PointerEvent) => {
    const fine = event.pointerType !== 'touch' && matchMedia('(any-pointer: fine)').matches;
    if (!fine && !(event.type === 'pointerdown' && controlIntent(event.target))) return;
    first = event; warm();
  };
  root.addEventListener('focusin', event => { if (controlIntent(event.target)) warm(); }, { signal: pending.signal });
  document.addEventListener('pointermove', activate, { passive: true, signal: pending.signal });
  document.addEventListener('pointerdown', activate, { passive: true, signal: pending.signal });
  return () => { alive = false; pending.abort(); dispose?.(); };
}

let installed = false;
export function installShell() {
  if (installed) return;
  const root = document.querySelector<HTMLElement>('#root > [data-motion]');
  if (!root) return;
  installed = true;
  installMenu(root);
  installIntro(root); // decide first visit before installing an effect that might allocate a scroller
  installProgress(root);
  installFooterFilm(root);
  installType(root);
  const cursor = document.querySelector<HTMLElement>('.interactive-cursor');
  if (cursor) cursor.style.opacity = '0';
  let generation = 0, active = false, stopEngine: (() => void) | undefined, stopPointer: (() => void) | undefined;
  const sync = () => {
    const state = getState(), next = state.motion && !state.intro;
    if (next === active) return;
    active = next;
    const version = ++generation;
    stopEngine?.(); stopEngine = undefined;
    stopPointer?.(); stopPointer = undefined;
    if (!active) return;
    stopPointer = pointerOnDemand(root);
    void import('./shell-engine').then(({ startEngine }) => {
      if (version === generation) stopEngine = startEngine(root);
    }).catch(error => console.warn('Site motion could not start; native scrolling remains available.', error));
  };
  subscribe(sync); sync();
}
