import { cancelFrame, frame, springValue } from 'framer-motion/dom';
import { isStatic } from './shell-static';

// Existing CursorEffect uses Phosphor's ArrowUpRight/bold, 24px. Only this
// glyph is missing from the prerendered (inactive) cursor. No icon/React tree.
function cursorArrow() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 256 256'); svg.setAttribute('width', '24'); svg.setAttribute('height', '24'); svg.setAttribute('fill', 'currentColor');
  path.setAttribute('d', 'M204,64V168a12,12,0,0,1-24,0V93L72.49,200.49a12,12,0,0,1-17-17L163,76H88a12,12,0,0,1,0-24H192A12,12,0,0,1,204,64Z');
  svg.append(path); return svg;
}

function magnetic(el: HTMLElement) {
  // The same physical springs Framer uses for PhysicsLink and PhysicsButton.
  const original = el.style.transform;
  const options = { stiffness: 260, damping: 16, mass: .55 };
  const x = springValue<number>(0, options), y = springValue<number>(0, options);
  const scale = springValue<number>(1, { stiffness: 360, damping: 19 });
  const paint = () => {
    if (!isStatic(el)) return;
    const dx = x.get(), dy = y.get(), size = scale.get();
    el.style.transform = dx || dy || size !== 1 ? `translateX(${dx}px) translateY(${dy}px) scale(${size})` : original;
  };
  const schedule = () => { frame.render(paint); };
  x.on('change', schedule); y.on('change', schedule); scale.on('change', schedule);
  return {
    move(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return;
      const rect = el.getBoundingClientRect();
      x.set(Math.max(-9, Math.min(9, (event.clientX - rect.left - rect.width / 2) * .16)));
      y.set(Math.max(-7, Math.min(7, (event.clientY - rect.top - rect.height / 2) * .2)));
    },
    tap: (down: boolean) => scale.set(down ? .94 : 1),
    reset: () => { x.set(0); y.set(0); scale.set(1); },
    destroy: () => { x.destroy(); y.destroy(); scale.destroy(); cancelFrame(paint); if (isStatic(el)) el.style.transform = original; },
  };
}

export function installPointer(root: HTMLElement, first?: PointerEvent) {
  const cursor = document.querySelector<HTMLElement>('.interactive-cursor');
  const text = cursor?.querySelector('span'), arrow = cursorArrow();
  const events = new AbortController(), signal = events.signal;
  const fine = matchMedia('(any-pointer: fine)');
  const position = { stiffness: 480, damping: 35 };
  const x = springValue<number>(-100, position), y = springValue<number>(-100, position);
  let lastX = -100, lastY = -100, label = '';
  const draw = () => { if (cursor) cursor.style.transform = `translateX(${x.get()}px) translateY(${y.get()}px)`; };
  const schedule = () => { frame.render(draw); };
  x.on('change', schedule); y.on('change', schedule);
  if (cursor) {
    cursor.style.width = cursor.style.height = '34px';
    cursor.style.transition = 'background .2s, margin .2s, width .18s ease-out, height .18s ease-out, opacity .18s ease-out';
  }
  const updateLabel = (target: Element | null) => {
    const next = target?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor || (target?.closest('a') ? '↗' : '');
    if (label === next || !cursor || !text) return;
    label = next;
    cursor.classList.toggle('cursor-active', !!label);
    cursor.style.width = cursor.style.height = label ? '68px' : '34px';
    if (label === '↗') text.replaceChildren(arrow); else text.textContent = label;
  };
  const hide = () => { if (cursor) cursor.style.opacity = '0'; };
  const controls = new Map<HTMLElement, ReturnType<typeof magnetic>>();
  let pressed: ReturnType<typeof magnetic> | undefined;
  const control = (target: EventTarget | null) => {
    const el = target instanceof Element ? target.closest<HTMLElement>('a,button') : null;
    if (!el || !root.contains(el) || !isStatic(el) || el.matches(':disabled')) return;
    let effect = controls.get(el);
    // The original spring controls (and not plain native links/buttons) have
    // their x/y MotionValues rendered as this inline neutral transform in SSR.
    if (!effect && el.style.transform === 'none' && !el.matches('.portfolio-piece,.study-card,.capability-panel')) {
      effect = magnetic(el); controls.set(el, effect);
    }
    return effect;
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'touch' && fine.matches && cursor) {
      x.set(lastX = event.clientX); y.set(lastY = event.clientY);
      cursor.style.opacity = '1'; updateLabel(event.target instanceof Element ? event.target : null);
    }
    control(event.target)?.move(event);
  };
  const down = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return;
    pressed = control(event.target); pressed?.tap(true);
  };
  const up = () => { pressed?.tap(false); pressed = undefined; };
  document.addEventListener('pointermove', move, { passive: true, signal });
  document.addEventListener('pointerdown', down, { passive: true, signal });
  window.addEventListener('pointerup', up, { passive: true, signal });
  window.addEventListener('pointercancel', event => { control(event.target)?.reset(); up(); }, { signal });
  document.addEventListener('pointerout', event => {
    const el = event.target instanceof Element ? event.target.closest<HTMLElement>('a,button') : null;
    if (el && !(event.relatedTarget instanceof Node && el.contains(event.relatedTarget))) controls.get(el)?.reset();
  }, { signal });
  document.addEventListener('focusout', event => { control(event.target)?.reset(); }, { signal });
  document.addEventListener('pointerleave', hide, { signal });
  document.addEventListener('keydown', event => {
    hide(); if (!event.repeat && event.key === 'Enter') { pressed = control(event.target); pressed?.tap(true); }
  }, { signal });
  document.addEventListener('keyup', event => { if (event.key === 'Enter') up(); }, { signal });
  window.addEventListener('blur', () => { hide(); up(); }, { signal });
  window.addEventListener('scroll', () => updateLabel(document.elementFromPoint(lastX, lastY)), { passive: true, signal });
  if (first?.type === 'pointermove') move(first);
  else if (first?.buttons && first.target instanceof Element && first.target.closest(':active')) down(first);
  return () => {
    events.abort(); controls.forEach(effect => effect.destroy());
    x.destroy(); y.destroy(); cancelFrame(draw); hide(); updateLabel(null);
    if (cursor) cursor.style.transform = 'translateX(-100px) translateY(-100px)';
  };
}
