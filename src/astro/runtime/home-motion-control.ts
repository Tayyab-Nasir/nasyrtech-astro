import { getState, subscribe, toggleMotion } from './state';

// The early button keeps the exact original Phosphor Pause/fill and the Play/fill
// path already in the server markup. Its real React counterpart takes over on mount.
const pausePath = 'M216,48V208a16,16,0,0,1-16,16H160a16,16,0,0,1-16-16V48a16,16,0,0,1,16-16h40A16,16,0,0,1,216,48ZM96,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16H96a16,16,0,0,0,16-16V48A16,16,0,0,0,96,32Z';

export function prepareHeroControl(hero: Element) {
  const button = hero.querySelector<HTMLButtonElement>('.hero-motion');
  const parent = hero.parentElement;
  if (!button || !parent) return;
  const label = button.querySelector('span'), path = button.querySelector('svg path');
  const playPath = path?.getAttribute('d');
  const paint = () => {
    const { motion } = getState();
    const name = motion ? 'Pause motion' : 'Enable motion';
    button.setAttribute('aria-label', name);
    if (label) label.textContent = name;
    if (path && playPath) path.setAttribute('d', motion ? pausePath : playPath);
  };
  const click = (e: Event) => {
    if (e.target instanceof Node && button.contains(e.target)) {
      // This is the original server node. Consume exactly one activation; do not also
      // queue a replay for the replacement button (whose label is now different).
      e.stopImmediatePropagation();
      toggleMotion();
    }
  };
  paint();
  const stop = subscribe(paint);
  hero.addEventListener('click', click, true);
  const handoff = new MutationObserver(() => {
    if (hero.isConnected) return;
    stop(); hero.removeEventListener('click', click, true); handoff.disconnect();
  });
  handoff.observe(parent, { childList: true });
}
