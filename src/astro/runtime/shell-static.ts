import { getState, subscribe } from './state';

const componentOwned = 'astro-island,[data-astro-surface="ready"]';
export function isStatic(element: Element) { return !element.closest(componentOwned); }

/** ReadingProgress is present independently of the visitor's motion choice. */
export function installProgress(root: HTMLElement) {
  const bar = root.querySelector<HTMLElement>('.reading-progress');
  if (!bar) return;
  let frame = 0;
  const paint = () => {
    frame = 0;
    const scroll = document.scrollingElement ?? document.documentElement;
    const distance = scroll.scrollHeight - scroll.clientHeight;
    const value = distance > 0 ? Math.max(0, Math.min(1, scroll.scrollTop / distance)) : 0;
    bar.style.transform = `scaleX(${value})`;
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(paint); };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
  new ResizeObserver(queue).observe(root);
  paint();
}

/** The poster, video, sizes and all footer links are already the original SSR. */
export function installFooterFilm(root: HTMLElement, name:'hero'|'footer'='footer') {
  const film = root.querySelector<HTMLElement>(name==='hero'?'.hero-parallax > .ambient-film':'.footer-film-card > .ambient-film');
  const video = film?.querySelector('video');
  if (!film || !video) return;
  let visible = false, failed = false, running = false;
  const sync = () => {
    const { motion, intro } = getState();
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const constrained = connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? '');
    const play = visible && !document.hidden && motion && !intro && !constrained && !failed;
    if (play === running) return;
    running = play;
    if (!play) { video.pause(); return; }
    if (!video.hasAttribute('src')) video.src = `/videos/ambient/${name}-${matchMedia('(max-width: 800px)').matches ? 'mobile' : 'desktop'}.mp4`;
    void video.play().catch(() => { /* Autoplay restrictions keep the original poster. */ });
  };
  video.addEventListener('playing', () => { film.dataset.playing = 'true'; });
  video.addEventListener('error', () => { failed = true; film.dataset.playing = 'false'; sync(); });
  new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1];
    visible = entry.isIntersecting && entry.intersectionRatio >= .05;
    sync();
  }, { threshold: .05 }).observe(video);
  subscribe(sync); document.addEventListener('visibilitychange', sync);
}

function stagger(group: HTMLElement, enabled: boolean) {
  const text = group.querySelector(':scope > .sr-only')?.textContent;
  const rows = group.querySelector<HTMLElement>(':scope > [aria-hidden]');
  if (!text || !rows) return;
  const words = text.split(' ');
  let start = 0;
  for (const [wi,row] of [...rows.children].entries()) {
    const word=words[wi] ?? '';
    const delay=(i:number)=>enabled?Math.min(.24,Math.abs(start+i-(text.length-1)/2)*.018):0;
    const rest=row.querySelector('.roll-rest');
    if(rest && enabled){
      const letters=document.createDocumentFragment();
      for(const [i,letter] of [...word].entries()){
        const frame=document.createElement('span'),glyph=document.createElement('span'),first=document.createElement('span');
        frame.className='roll-window';glyph.className=rows.dataset.rollText==='single'?'roll-glyph single-row':'roll-glyph';
        glyph.style.transitionDelay=delay(i)+'s';first.textContent=letter;
        glyph.append(first, first.cloneNode(true));frame.append(glyph);letters.append(frame);
      }
      rest.replaceWith(letters);
    }else{
      row.querySelectorAll<HTMLElement>('.roll-glyph').forEach((glyph,i)=>{glyph.style.transitionDelay=delay(i)+'s';});
    }
    start+=word.length+1;
  }
}

const logos = '.site-header .wordmark .brand-logo, #site-menu .wordmark .brand-logo, .footer-film-content > a .brand-logo';
export function installType(root: HTMLElement) {
  let on = false;
  let stop: (() => void) | undefined;
  const sync = () => {
    const { motion, intro } = getState();
    const next = motion && !intro;
    if (on === next) return;
    on = next; stop?.(); stop = undefined;
    if (!on) return;
    const adjusted = new Set<HTMLElement>(), rolled = new Set<HTMLElement>(), animated = new Set<HTMLElement>();
    const frames = new Map<HTMLElement, number>();
    const hasDelays = (el: HTMLElement) => {
      if (isStatic(el) && !adjusted.has(el)) { adjusted.add(el); stagger(el, true); }
    };
    const near = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { hasDelays(entry.target as HTMLElement); near.unobserve(entry.target); }
    }), { rootMargin: '150px' });
    const words = new IntersectionObserver(entries => entries.forEach(entry => {
      const group = entry.target as HTMLElement;
      if (!isStatic(group)) return;
      cancelAnimationFrame(frames.get(group) ?? 0);
      frames.delete(group);
      if (entry.isIntersecting) {
        const fresh = !!group.querySelector('.roll-rest');
        hasDelays(group);
        const roll = () => {
          frames.delete(group);
          if (on && group.isConnected && isStatic(group)) {
            group.dataset.rolled = 'true';
            rolled.add(group);
          }
        };
        // The new glyphs need an unrolled frame for the original CSS transition.
        if (fresh) frames.set(group, requestAnimationFrame(() => frames.set(group, requestAnimationFrame(roll))));
        else roll();
      } else if (rolled.delete(group)) group.dataset.rolled = 'false';
    }), { rootMargin: '0px 0px -8% 0px' });
    const brands = new IntersectionObserver(entries => entries.forEach(entry => {
      const el = entry.target as HTMLElement;
      if (!isStatic(el)) return;
      el.dataset.animated = String(entry.isIntersecting);
      if (entry.isIntersecting) animated.add(el); else animated.delete(el);
    }));
    for (const group of root.querySelectorAll<HTMLElement>('.word-group')) {
      if (!isStatic(group)) continue;
      if (group.matches('.animated-words')) words.observe(group); else near.observe(group);
    }
    root.querySelectorAll(logos).forEach(el => brands.observe(el));
    const events = new AbortController();
    // onPointerEnter in AnimatedWords restarts the transition on two distinct
    // frames. Delegation keeps static cards and long legal documents lightweight.
    root.addEventListener('pointerover', event => {
      const group = event.target instanceof Element ? event.target.closest<HTMLElement>('.word-group') : null;
      if (!group || !isStatic(group) || (event.relatedTarget instanceof Node && group.contains(event.relatedTarget))) return;
      hasDelays(group);
      if (!group.matches('.animated-words')) return;
      cancelAnimationFrame(frames.get(group) ?? 0);
      group.dataset.rolled = 'false';
      frames.set(group, requestAnimationFrame(() => frames.set(group, requestAnimationFrame(() => {
        frames.delete(group);
        if (group.isConnected && isStatic(group)) { group.dataset.rolled = 'true'; rolled.add(group); }
      }))));
    }, { signal: events.signal });
    root.addEventListener('focusin', event => {
      const group = event.target instanceof Element ? event.target.closest('.roll-link')?.querySelector<HTMLElement>('.word-group') : null;
      if (group) hasDelays(group);
    }, { signal: events.signal });
    stop = () => {
      near.disconnect(); words.disconnect(); brands.disconnect(); events.abort(); frames.forEach(cancelAnimationFrame);
      for (const el of adjusted) if (el.isConnected && isStatic(el)) stagger(el, false);
      for (const el of rolled) if (el.isConnected && isStatic(el)) el.dataset.rolled = 'false';
      for (const el of animated) if (el.isConnected && isStatic(el)) el.dataset.animated = 'false';
    };
  };
  subscribe(sync); sync();
}
