import { getState, subscribe } from './state';

// The original Artwork, ImageStage and MarketPage already emit the full images,
// including sizes/alt/position. Keep the actual nodes and their responsive loads.
export function installArt(main: HTMLElement) {
  const eligible = '.scroll-artwork:not(.preserve-source),.inner-image-stage:not(.is-site-capture),.market-work .project-parallax';
  const frames = [...main.querySelectorAll<HTMLElement>(eligible)];
  const nearby = new Set<HTMLElement>();
  let raf = 0;
  const paint = () => {
    raf = 0;
    if (!getState().motion || getState().intro) return;
    for (const frame of nearby) {
      const layer = frame.firstElementChild as HTMLElement | null;
      if (!layer) continue;
      const r = frame.getBoundingClientRect();
      const progress = Math.min(1,Math.max(0,(innerHeight-r.top)/(innerHeight+r.height)));
      const market = frame.classList.contains('project-parallax'), stage = frame.classList.contains('inner-image-stage');
      const extent = market ? 11 : stage ? 6 : 5;
      const scale = market ? 1.28 : stage ? (frame.classList.contains('is-logo') ? 1 : 1.14) : 1.12;
      layer.style.transform = `translateY(${(2*progress-1)*extent}%) scale(${scale})`;
    }
  };
  const queue = () => { if (nearby.size && !raf && getState().motion && !getState().intro) raf = requestAnimationFrame(paint); };
  if (frames.length) {
    const observer = new IntersectionObserver(entries => {
      for(const e of entries) { if(e.isIntersecting)nearby.add(e.target as HTMLElement);else nearby.delete(e.target as HTMLElement); }
      queue();
    },{rootMargin:'180px'});
    frames.forEach(f=>observer.observe(f));
    addEventListener('resize',queue,{passive:true});addEventListener('scroll',queue,{passive:true});
    subscribe(()=>{ if (!getState().motion || getState().intro) {
      for (const f of frames) (f.firstElementChild as HTMLElement)?.style.removeProperty('transform');
    } else queue(); });
  }

  // Only static, inner-owned targets. Mounted PortfolioPiece, CapabilityPanel,
  // and atlas components own their own PixelReveal listeners; no island overlap.
  const pixelTargets = '.case-index-row,.case-service-links .directory-row,.next-case,.specialist-link,.location-postcard,.market-work .pixel-target,.service-media-clip,.service-bento-art,.offering-directory-link';
  for (const target of main.querySelectorAll(pixelTargets)) {
    const effect=target.querySelector('.pixel-effect'), pixels=effect?.querySelector('.pixel-reveal');
    if (!effect || !pixels) continue;
    let prepared = false;
    function prepare() {
      if (prepared) return;
      prepared = true;
      if (!pixels!.childElementCount) {
        const cells = document.createDocumentFragment();
        for(let i=0;i<96;i++) {
          const row=Math.floor(i/12),col=i%12,cell=document.createElement('i');
          cell.style.left=`${col*100/12}%`;cell.style.top=`${row*100/8}%`;
          cell.style.setProperty('--pixel-in',`${(row+col)*.018}s`);cell.style.setProperty('--pixel-out',`${((8-row)+(12-col))*.012}s`);
          cells.append(cell);
        }
        pixels!.append(cells);
      }
      const arm = () => effect!.classList.add('is-armed');
      if (target.matches('.market-work .pixel-target')) {
        // Resolve the unarmed style once so the original diagonal CSS transition
        // runs on this gesture, even if animation frames are delayed on arrival.
        void getComputedStyle(pixels!.firstElementChild!).opacity;
        arm();
      } else requestAnimationFrame(()=>requestAnimationFrame(arm));
    }
    target.addEventListener('pointerenter', prepare, {once:true});target.addEventListener('focusin', prepare, {once:true});
    if (target.matches(':hover,:focus-within')) prepare();
  }

  const logos=main.querySelectorAll<HTMLElement>('.inner-hero-bottom .brand-logo');
  if(logos.length){
    const visible=new Set<HTMLElement>();
    const sync=()=>logos.forEach(n=>{n.dataset.animated=String(visible.has(n)&&getState().motion&&!getState().intro);});
    const io=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting)visible.add(e.target as HTMLElement);else visible.delete(e.target as HTMLElement);}sync();});
    logos.forEach(n=>io.observe(n));subscribe(sync);
  }
}
