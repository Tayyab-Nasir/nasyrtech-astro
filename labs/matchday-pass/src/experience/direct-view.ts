import { connectLook, writeLook } from './look';
import type { StandId } from './ground';
import type { VenueCamera } from './venue-camera';

const frame = document.querySelector<HTMLElement>('[data-direct-view]');
if (frame) connect(frame);

function connect(frame: HTMLElement) {
  const launch=frame.querySelector<HTMLButtonElement>('[data-launch-view]')!;
  const controls=frame.querySelector<HTMLElement>('[data-look-tools]')!;
  const status=frame.querySelector<HTMLElement>('[data-model-status]')!;
  const stage=frame.querySelector<HTMLElement>('[data-direct-stage]')!;
  const stand=frame.dataset.stand as StandId, seat=frame.dataset.seat!;
  let camera: VenueCamera|undefined;
  launch.hidden=false;
  function unavailable() {
    camera?.dispose();camera=undefined;
    frame.dataset.renderer='webgl-unavailable';
    delete frame.dataset.panorama;
    controls.hidden=true;launch.hidden=true;
    status.textContent='Your browser is showing the fixed pitch view for this seat.';
    status.hidden=false;
  }
  launch.addEventListener('click',async()=>{
    launch.disabled=true;
    launch.textContent='Opening 360° view…';
    try {
      const { VenueCamera }=await import('./venue-camera');
      camera = new VenueCamera(stage, cam=>{
        if (cam.mode!=='view') return;
        writeLook(frame,cam);
        frame.dataset.flight=cam.settled?'settled':'moving';
      },unavailable);
      camera.canvas.dataset.panoramaSurface='';
      frame.dataset.panorama='';
      camera.setMode('view',stand,seat,false);
      connectLook(camera,frame.querySelector('[data-reset-look]')!);
      launch.hidden=true;controls.hidden=false;
      camera.renderNow();
      camera.canvas.focus({preventScroll:true});
      document.addEventListener('matchday:render',()=>camera?.renderNow());
    } catch {unavailable();}
  });
}
