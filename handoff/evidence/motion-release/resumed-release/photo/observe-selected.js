// Playwright page.evaluate(fileText). Synchronous, read-only, no installation.
() => {
  const seq = document.querySelector('#services .service-scroll-sequence');
  const panels = [...(seq?.querySelectorAll('.service-gallery > .service-panel') || [])];
  const active = panels.find(p => p.classList.contains('is-expanded'));
  const rail = active?.querySelector('.service-rail'), clip = active?.querySelector('.service-media-clip');
  const img = clip?.querySelector('img'), caption = clip?.querySelector('.service-photo-caption');
  const detail = seq?.querySelector('.service-gallery-detail:not([hidden])');
  if (!rail || !img || !caption || !detail) return { ready: false };
  const rect = e => { const { x, y, width, height } = e.getBoundingClientRect(); return [x, y, width, height]; };
  const is = getComputedStyle(img), cs = getComputedStyle(caption), fx = clip.querySelector('.pixel-effect');
  return {
    ready: img.complete && img.naturalWidth > 0, at: performance.now(), scrollY,
    route: location.pathname + location.search + location.hash, local: !!img.currentSrc && new URL(img.currentSrc).origin === location.origin,
    normal: !matchMedia('(prefers-reduced-motion: reduce)').matches && navigator.maxTouchPoints === 0,
    visible: document.visibilityState === 'visible' && document.fonts.status === 'loaded' && img.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}),
    focusOK: !document.querySelector('.brand-intro') && !document.querySelector('[data-motion]')?.inert,
    selectedCount: panels.filter(p => p.classList.contains('is-expanded')).length, expandedCount: panels.filter(p => p.querySelector('.service-rail')?.getAttribute('aria-expanded') === 'true').length,
    controls: rail.getAttribute('aria-controls'),
    viewport: [innerWidth, innerHeight, devicePixelRatio], motion: document.querySelector('[data-motion]')?.dataset.motion,
    active: seq.dataset.activeService, detail: detail.id, expanded: rail.getAttribute('aria-expanded'),
    source: img.currentSrc ? new URL(img.currentSrc).pathname : null, natural: [img.naturalWidth, img.naturalHeight],
    gallery: rect(active.parentElement), panel: rect(active), clip: rect(clip), image: rect(img), caption: rect(caption),
    rails: panels.map(p => [p.querySelector('.service-rail').getBoundingClientRect().x, +getComputedStyle(p).flexGrow]),
    paint: [is.objectFit, is.objectPosition, is.transform, is.transformOrigin, is.opacity, is.filter, cs.opacity, cs.transform],
    effect: [clip.matches(':hover'), clip.matches(':focus-within'), !!fx?.classList.contains('is-armed'), fx?.querySelectorAll('.pixel-reveal i').length ?? 0],
    running: [img, caption].flatMap(e => e.getAnimations().filter(a => a.playState === 'running' || a.pending).map(a => a.transitionProperty || a.animationName || a.constructor.name))
  };
}
