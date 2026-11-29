// Chromium can suppress a native click immediately after a swipe. Recover only
// a stationary tap that ends on the same control in the same booking state.
export function recoverTouchTap<T>(control: HTMLElement, current: () => T | undefined, activate: () => void) {
  let start: { id: number; x: number; y: number; state: T } | undefined;
  let timer = 0;
  control.addEventListener('click', () => window.clearTimeout(timer));
  control.addEventListener('pointerdown', event => {
    window.clearTimeout(timer);
    const state = current();
    start = event.isPrimary && event.pointerType === 'touch' && state !== undefined
      ? { id: event.pointerId, x: event.clientX, y: event.clientY, state } : undefined;
  });
  control.addEventListener('pointermove', event => {
    if (start?.id === event.pointerId && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 9) start = undefined;
  });
  control.addEventListener('pointercancel', () => { start = undefined; window.clearTimeout(timer); });
  control.addEventListener('pointerup', event => {
    const tap = start;
    start = undefined;
    if (!tap || tap.id !== event.pointerId || Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 9) return;
    if (!control.contains(document.elementFromPoint(event.clientX, event.clientY))) return;
    timer = window.setTimeout(() => { if (current() === tap.state) activate(); }, 55);
  });
}
