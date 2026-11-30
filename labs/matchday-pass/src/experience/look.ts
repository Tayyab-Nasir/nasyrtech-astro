import type { VenueCamera } from './venue-camera';

// The camera stays at the mapped spectator's eye. A drag only rotates its view.
export function connectLook(camera: VenueCamera, reset: HTMLButtonElement) {
  const surface = camera.canvas;
  let drag: { id:number; x:number; y:number; yaw:number; pitch:number } | undefined;
  surface.addEventListener('pointerdown', event => {
    if (camera.mode !== 'view' || !camera.settled || !event.isPrimary || event.button !== 0) return;
    drag = {id:event.pointerId,x:event.clientX,y:event.clientY,yaw:camera.yaw,pitch:camera.pitch};
    surface.setPointerCapture(event.pointerId);
    surface.focus({preventScroll:true});
  });
  surface.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id || camera.mode !== 'view') return;
    const scale = Math.min(.40,Math.max(.12,115/surface.clientWidth));
    camera.look(drag.yaw - (event.clientX-drag.x)*scale, drag.pitch + (event.clientY-drag.y)*scale);
  });
  const release = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    drag = undefined;
    if (surface.hasPointerCapture(event.pointerId)) surface.releasePointerCapture(event.pointerId);
  };
  surface.addEventListener('pointerup',release);
  surface.addEventListener('pointercancel',release);
  surface.addEventListener('lostpointercapture',() => { drag=undefined; });
  surface.addEventListener('keydown', event => {
    if (camera.mode !== 'view') return;
    const step = event.shiftKey ? 30 : 10;
    switch (event.key) {
      case 'ArrowLeft': camera.look(camera.yaw-step,camera.pitch); break;
      case 'ArrowRight': camera.look(camera.yaw+step,camera.pitch); break;
      case 'ArrowUp': camera.look(camera.yaw,camera.pitch+step); break;
      case 'ArrowDown': camera.look(camera.yaw,camera.pitch-step); break;
      case 'Home': camera.resetLook(); break;
      default: return;
    }
    event.preventDefault();
  });
  reset.addEventListener('click', () => { camera.resetLook(); surface.focus({preventScroll:true}); });
}

export function writeLook(root: HTMLElement, camera: VenueCamera) {
  root.dataset.yaw = camera.yaw.toFixed(2);
  root.dataset.pitch = camera.pitch.toFixed(2);
  root.dataset.stand = camera.stand;
  root.dataset.seat = camera.seat;
  root.dataset.renderer = 'webgl';
}
