import { allIn, currency, fixture, labels, seatLabel, seats, selectable, stands, url } from '../fixture';
import { sightlinePath, type StandId } from './ground';
import { connectLook, writeLook } from './look';
import { connectWalkout } from './walkout';
import { connectScrollFilm } from './scroll-world';
import layout from './venue-layout.json';
import type { CameraMode, VenueCamera } from './venue-camera';

const viewport = document.querySelector<HTMLElement>('[data-ground-viewport]');
if (viewport) connect(viewport);

function connect(view: HTMLElement) {
  const el = <T extends HTMLElement = HTMLElement>(selector: string) => view.querySelector<T>(selector)!;
  const stage = el('[data-venue-stage]');
  const pinLayer = el('[data-section-pins]');
  const chairLayer = el('[data-chair-pins]');
  const tools = el('[data-look-tools]');
  const tip = el('[data-ground-tip]');
  const poster = el<HTMLImageElement>('[data-model-poster]');
  const phonePoster = el<HTMLSourceElement>('picture source');
  const portal = el<HTMLButtonElement>('[data-walk-map]');
  const scrim = view.querySelector<SVGPathElement>('[data-block-scrim]')!;
  const trace = view.querySelector<SVGPathElement>('[data-block-trace]')!;
  const pins = new Map([...view.querySelectorAll<HTMLAnchorElement>('[data-stand-hit]')].map(p => [p.dataset.standHit!,p]));
  const chairs = new Map([...view.querySelectorAll<HTMLButtonElement>('[data-seat-hit]')].map(p => [p.dataset.seatHit!,p]));
  const runway = view.closest<HTMLElement>('[data-ground-runway]')!;
  const fullMotion = () => runway.dataset.transitions === 'on';
  let mode: CameraMode = 'tunnel';
  let walkProgress = 0;
  let stand: StandId = 'north';
  let seat = 'b12';
  let hovered: string|null = null;
  let camera: VenueCamera | undefined;
  let posterFlight: (() => void) | undefined;
  const broadcast = (name: string, detail: Record<string,string> = {}) => document.dispatchEvent(new CustomEvent('matchday:'+name,{detail}));
  const standData = () => stands.find(s => s.id === stand)!;
  let visible = true;
  let filmPainted = false;
  const scrub = connectScrollFilm(el<HTMLVideoElement>('[data-walk-film]'), painted => {
    filmPainted = painted;
    view.dataset.film = painted ? 'visible' : 'fallback';
    updateCameraVisibility();
  });

  function updateCameraVisibility() {
    // Keep the main thread free for decoding inside the tunnel. The model takes
    // over during the final few frames, at the actual aspect ratio of the stage.
    const behindFilm = filmPainted && mode === 'tunnel' && walkProgress < .94;
    camera?.setVisible(visible && !behindFilm);
  }

  function setPoster() {
    if (view.dataset.renderer === 'webgl') return;
    const pitchside = walkProgress >= layout.walkout.pitchside;
    const file = mode === 'tunnel' ? url(pitchside ? 'art/pitchside.webp' : 'art/tunnel.webp')
      : mode === 'view' ? sightlinePath(stand,seat) : mode === 'seats'
      ? url('art/banks/'+stand+'.webp') : url('art/ground-plan.webp');
    const phoneFile = mode === 'view' ? file : file.replace('.webp', '-phone.webp');
    if (phonePoster.getAttribute('srcset') !== phoneFile) phonePoster.srcset = phoneFile;
    if (poster.getAttribute('src') !== file) poster.src = file;
    poster.alt = mode === 'tunnel' ? (pitchside ? 'On the west touchline at halfway, facing the East Stand.' : 'Inside the West Stand players’ tunnel, looking out across the halfway line.')
      : mode === 'view' ? 'Pitch sightline from '+standData().name+', '+seat.toUpperCase()+'.'
      : mode === 'seats' ? 'Seating rows in '+standData().name+', block '+standData().block+'.'
      : fixture.ground+' concept viewed from above, showing the seating blocks around the pitch.';
  }

  function hideTip() {
    tip.hidden = true;
    delete view.dataset.hoverZone;
    delete view.dataset.hoverSeat;
    delete stage.dataset.cursor;
    for (const pin of pins.values()) pin.classList.remove('is-lit');
    if (hovered !== null) camera?.highlight(null,null);
    hovered = null;
  }

  function tooltip(x: number, y: number, title: string, note: string) {
    tip.querySelector('b')!.textContent = title;
    tip.querySelector('small')!.textContent = note;
    tip.hidden = false;
    const inset=tip.offsetWidth/2+6;
    tip.style.left = Math.min(view.clientWidth-inset,Math.max(inset,x))+'px';
    tip.style.top = Math.max(tip.offsetHeight+8,y-12)+'px';
  }

  function outlineScrim(cam: VenueCamera, id:string) {
    const block=cam.model.sections.find(s=>s.id===id);
    if (!block) return;
    const inner=block.outline.map(v=>{const p=cam.project(v);return p.x.toFixed(1)+' '+p.y.toFixed(1);}).join(' L ');
    scrim.setAttribute('d','M 0 0 H '+view.clientWidth+' V '+view.clientHeight+' H 0 Z M '+inner+' Z');
    trace.setAttribute('d','M '+inner+' Z');
    trace.setAttribute('stroke',block.stand?'#f8d387':'#cbd1c3');
  }

  function inspect(id: string | null) {
    if (!id || !camera || !camera.settled) { hideTip(); return; }
    if (hovered===id) return;
    hideTip();
    if (mode === 'overview') {
      const block = camera.model.sections.find(block => block.id===id);
      if (!block) return;
      const place = stands.find(s => s.id===block.stand);
      const point = camera.project(block.center);
      const pin = pins.get(id);
      pin?.classList.add('is-lit');
      const ptY = point.y - (pin?.offsetHeight??0)/2;
      tooltip(point.x,ptY,place ? place.name+' · '+block.code : 'Block '+block.code,place
        ? seats.filter(selectable).length+' available · from '+currency(place.price-6) : block.reason ?? 'Unavailable');
      camera.highlight(id,null);
      outlineScrim(camera,id);
      stage.dataset.cursor=place?'select':'inspect';
      view.dataset.hoverZone = id;
    } else if (mode === 'seats') {
      const chair = seats.find(s => s.id===id);
      const target = camera.model.seats[stand][id];
      if (!chair || !target) return;
      const point = camera.project(target.position);
      const cost = chair.state==='sold' ? 'Sold out' : chair.state==='companion' ? 'Companion · with P01' : labels[chair.state]+' · '+currency(allIn(standData(),chair));
      tooltip(point.x,point.y-12,standData().block+' · Row '+chair.row+' · '+(chair.state==='wheelchair'?'Space ':'Seat ')+chair.number,cost);
      camera.highlight(null,id);
      view.dataset.hoverSeat = id;
      stage.dataset.cursor = selectable(chair)?'select':'inspect';
    } else return;
    hovered = id;
  }

  function inspectUnreleased() {
    const place=camera?.nearbyChair();
    if (!place || !camera) return false;
    const key='scenery:'+place.label;
    if (hovered!==key) {
      hideTip();
      const point=camera.project(place.position);
      tooltip(point.x,point.y-10,place.label,place.reason);
      hovered=key;
      view.dataset.hoverSeat='unreleased';
      stage.dataset.cursor='inspect';
    }
    return true;
  }

  function frame(cam: VenueCamera) {
    view.dataset.flight = cam.settled?'settled':'moving';
    if (mode==='tunnel') { view.dataset.scene='tunnel';return; }
    if (mode==='view') {tools.hidden=!cam.settled;writeLook(view,cam);return;}
    if (view.dataset.renderer!=='webgl') return;
    pinLayer.hidden = mode!=='overview' || !cam.settled;
    chairLayer.hidden = mode!=='seats' || !cam.settled;
    const mark = (node: HTMLElement, point: ReturnType<VenueCamera['project']>) => {
      node.style.setProperty('--px',point.x.toFixed(2)+'px');
      node.style.setProperty('--py',point.y.toFixed(2)+'px');
      node.dataset.projectedX=point.x.toFixed(2);
      node.dataset.projectedY=point.y.toFixed(2);
      node.hidden=!point.visible;
    };
    if (!pinLayer.hidden) {
      if (hovered) outlineScrim(cam,hovered);
      for (const block of cam.model.sections) {
        const pin = pins.get(block.id);
        if (!pin) continue;
        mark(pin,cam.project(block.center));
        pin.dataset.outline=block.outline.map(world => {const p=cam.project(world);return p.x.toFixed(1)+','+p.y.toFixed(1);}).join(' ');
      }
      const mouth = cam.model.tunnelPose(1).position.clone();
      // Portal is precisely the mouth in the map, several metres behind the exit camera.
      mouth.set(layout.tunnel.mouth[0],layout.tunnel.mouth[1]+.7,layout.tunnel.mouth[2]);
      mark(portal,cam.project(mouth));
    } else if (!chairLayer.hidden) {
      for (const item of Object.values(cam.model.seats[stand])) {
        const button = chairs.get(item.id);
        if (button) mark(button,cam.project(item.position));
      }
    }
  }

  // Browsers without WebGL can transition between the model's exported views.
  // Hold the outgoing image until the destination has decoded.
  function transitionPoster(previous: CameraMode, next: CameraMode) {
    const outgoing = new Image();
    outgoing.className = 'venue-poster';
    outgoing.alt = '';
    outgoing.style.objectFit = getComputedStyle(poster).objectFit;
    outgoing.src = poster.currentSrc || poster.src;
    view.insertBefore(outgoing, stage);
    const entering = previous === 'overview' || next === 'view';
    const portrait = matchMedia('(max-aspect-ratio: 4/5)').matches;
    const origins = portrait ? {north:'50% 24%',east:'73% 50%',west:'27% 50%'}
      : {north:'26% 50%',east:'50% 25%',west:'50% 75%'};
    outgoing.style.transformOrigin = previous === 'overview' ? origins[stand] : 'center';
    let arrival: Animation | undefined;
    const departure = outgoing.animate([
      {transform:'scale(1)'}, {transform:entering ? 'scale(1.65)' : 'scale(.84)'},
    ], {duration:900, easing:'cubic-bezier(.35,0,.2,1)', fill:'forwards'});
    const cancel = () => {
      outgoing.remove();
      departure.cancel();
      arrival?.cancel();
    };
    posterFlight = cancel;
    return async () => {
      try { await poster.decode(); } catch { /* Leave the accessible booking lists available. */ }
      if (posterFlight !== cancel) return;
      arrival = poster.animate([{transform:entering ? 'scale(.94)' : 'scale(1.18)'}, {transform:'scale(1)'}],
        {duration:780, easing:'ease-out'});
      const fade = outgoing.animate([{opacity:1}, {opacity:0}], {delay:130, duration:520, fill:'forwards'});
      fade.onfinish = () => outgoing.remove();
      arrival.onfinish = () => { if (posterFlight === cancel) {cancel(); posterFlight = undefined;} };
    };
  }

  function setScene(next: CameraMode, animate = true) {
    hideTip();
    posterFlight?.();
    posterFlight = undefined;
    const revealPoster = !camera && animate && fullMotion() && next !== mode &&
      next !== 'tunnel' && mode !== 'tunnel' ? transitionPoster(mode,next) : undefined;
    mode=next;
    view.dataset.scene=mode;
    view.dataset.flight=(camera && animate && fullMotion())?'moving':'settled';
    if (mode === 'view') {
      view.dataset.panorama='';
      view.dataset.seat=seat;
    } else {
      delete view.dataset.panorama;
      delete view.dataset.seat;
    }
    if (mode==='overview' || mode==='tunnel') delete view.dataset.stand;
    else view.dataset.stand=stand;
    pinLayer.hidden = true;
    chairLayer.hidden = true;
    camera?.setMode(mode,stand,seat,animate);
    tools.hidden = mode!=='view' || !camera?.settled;
    updateCameraVisibility();
    setPoster();
    void revealPoster?.();
  }

  function section(id: string, notify = true) {
    const block = stands.find(s => s.id===id);
    if (!block) return;
    journey.ensureMap();
    stand=block.id;
    for (const chair of seats) {
      const price = selectable(chair) ? ', '+currency(allIn(block,chair))+' all-in' : '';
      chairs.get(chair.id)?.setAttribute('aria-label',chair.id.toUpperCase()+', '+seatLabel(chair)+', '+labels[chair.state]+price);
    }
    setScene('seats');
    if (notify) broadcast('section',{stand});
  }

  function selectSeat(id: string, notify = true) {
    const choice = seats.find(s => s.id===id);
    if (!choice || !selectable(choice)) {inspect(id); return;}
    if (mode==='view' && seat===id && view.dataset.stand===stand) return;
    seat=id;
    setScene('view');
    if (notify) broadcast('seat',{stand,seat});
  }

  function overview(notify = true, animate = true) {
    journey.ensureMap();
    setScene('overview',animate);
    if (notify) broadcast('overview');
  }

  // Keep the guide's map link inside the same camera journey. Its HTML href
  // still opens the standalone seating plan when the interactive view is unavailable.
  document.querySelector<HTMLAnchorElement>('[data-guide-map]')?.addEventListener('click', event => {
    if (!camera || !fullMotion() || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    overview();
    runway.querySelector<HTMLElement>('[data-open-stands]')?.focus({preventScroll:true});
  });

  for (const [id,pin] of pins) {
    pin.addEventListener('focus',()=>inspect(id));
    pin.addEventListener('blur',hideTip);
    pin.addEventListener('pointerenter',()=>inspect(id));
    pin.addEventListener('pointerleave',hideTip);
    pin.addEventListener('click',event=>{
      if (event.ctrlKey||event.metaKey||event.altKey||event.shiftKey) return;
      event.preventDefault();section(id);
    });
  }
  for (const [id,button] of chairs) {
    button.addEventListener('focus',()=>inspect(id));
    button.addEventListener('blur',hideTip);
    button.addEventListener('click',()=>selectSeat(id));
  }
  document.addEventListener('matchday:go',event=>{
    const id=(event as CustomEvent).detail?.stand;
    if (id) section(id,false); else overview(false);
  });
  document.addEventListener('matchday:highlight',event=>{
    const {stand:id,seat:key}=(event as CustomEvent).detail??{};
    if (!stands.some(s => s.id===id) || !key) return;
    stand=id;selectSeat(key,false);
  });

  const journey = connectWalkout(runway, (travel, approach, fullMotion) => {
    walkProgress = travel;
    if (mode !== 'overview' && mode !== 'tunnel') return;
    const next = travel < 1 ? 'tunnel' : 'overview';
    if (next !== mode) {
      setScene(next, false);
      if (next === 'tunnel') broadcast('rewind');
    }
    scrub(travel, fullMotion, next === 'tunnel');
    updateCameraVisibility();
    if (next === 'tunnel') {
      const opacity = camera ? Math.max(0, Math.min(1, (1 - travel) / .045)) : 1;
      view.style.setProperty('--film-opacity', String(opacity));
      camera?.walk(travel);
      if (!camera) setPoster();
    } else camera?.scroll(approach);
  });
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    updateCameraVisibility();
  }).observe(view);

  function unavailable() {
    camera?.dispose();camera=undefined;
    view.dataset.renderer='webgl-unavailable';
    view.dataset.flight='settled';
    pinLayer.hidden=chairLayer.hidden=tools.hidden=true;
    setPoster();
  }

  void import('./venue-camera').then(async ({ VenueCamera })=>{
    // Paint the tunnel and booking links before compiling the model.
    await new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
    camera = new VenueCamera(stage,frame,unavailable,fullMotion);
    view.dataset.renderer='webgl';
    updateCameraVisibility();
    camera.setMode(mode,stand,seat,false);
    connectLook(camera,el('[data-reset-look]'));
    tools.hidden=mode!=='view';
    const surface=camera.canvas;
    surface.dataset.panoramaSurface='';
    surface.addEventListener('pointermove',event=>{
      if (event.pointerType==='touch' || !camera || (mode!=='overview' && mode!=='seats')) return;
      const id=camera.hit(event.clientX,event.clientY);
      if (!id && mode==='seats' && inspectUnreleased()) return;
      inspect(id);
    });
    surface.addEventListener('pointerleave',hideTip);
    surface.addEventListener('click',event=>{
      if (!camera || !camera.settled || (mode!=='overview' && mode!=='seats')) return;
      let id=camera.hit(event.clientX,event.clientY);
      if (!id && mode==='seats' && inspectUnreleased()) return;
      // Preserve mesh priority, then allow a fingertip to land just beside a small chair.
      if (!id && mode==='seats' && (event as PointerEvent).pointerType==='touch') {
        const box=surface.getBoundingClientRect();
        let distance=19;
        for (const item of Object.values(camera.model.seats[stand])) {
          const p=camera.project(item.position);
          const d=Math.hypot(p.x-(event.clientX-box.left),p.y-(event.clientY-box.top));
          if(p.visible && d<distance) {id=item.id;distance=d;}
        }
      }
      if (!id) return;
      if (mode==='overview' && pins.has(id)) section(id);
      else if (mode==='seats') selectSeat(id);
      else inspect(id);
    });
    journey.sync();
    camera.renderNow();
  }).catch(unavailable);

  setPoster();
  document.addEventListener('matchday:render',()=>camera?.renderNow());
}
