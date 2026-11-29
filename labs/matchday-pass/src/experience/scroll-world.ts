/*!
 * The single-film player is adapted from oso95/scroll-world's references/scrub-engine.js.
 * Copyright (c) 2026 cyw. MIT license: public/licenses/scroll-world.txt.
 */

// Scroll World's 0.18 lerp at 60 Hz, normalized for high-refresh screens.
// A large trackpad flick still travels through the middle of the shot.
export function advanceFlight(current: number, target: number, elapsedMs: number) {
  const delta = target - current;
  if (Math.abs(delta) < .00065) return target;
  const ease = 1 - Math.pow(.82, elapsedMs * .06);
  const step = Math.min(Math.abs(delta) * ease, elapsedMs * .00066);
  return current + Math.sign(delta) * step;
}

// The booking HUD already owns the sticky stage. Feed its native scroll fraction
// to Scroll World's blob-backed, decoder-coalesced seek loop.
export function connectScrollFilm(video: HTMLVideoElement, onPaint: (painted: boolean) => void) {
  const portrait = matchMedia('(max-aspect-ratio: 17/20)');
  const coarse = matchMedia('(pointer: coarse)');
  let target = 0;
  let enabled = false;
  let painted = false;
  let pendingFrame = 0;
  let source = '';
  let blobUrl = '';
  let request: AbortController | undefined;
  let userReady = false;
  let primed = false;

  function paint(visible: boolean) {
    if (painted === visible) return;
    painted = visible;
    onPaint(visible);
  }

  function schedule() {
    if (enabled && !pendingFrame) pendingFrame = requestAnimationFrame(seek);
  }

  function seek() {
    pendingFrame = 0;
    if (!enabled || video.seeking || video.readyState < video.HAVE_METADATA || !Number.isFinite(video.duration)) return;
    // Frame centres give both endpoints a decodable sample. While one seek runs,
    // scroll may change target many times. 'seeked' consumes only the latest.
    const halfFrame = 1 / 120;
    const time = halfFrame + target * Math.max(0, video.duration - 2 * halfFrame);
    const epsilon = coarse.matches ? .008 : .004;
    if (Math.abs(video.currentTime - time) > epsilon) video.currentTime = time;
  }

  function prime() {
    if (!coarse.matches || !userReady || !enabled || primed || video.readyState < video.HAVE_CURRENT_DATA) return;
    primed = true;
    // A muted play/pause in the first gesture unlocks seeked frames on iOS.
    video.play().then(() => { video.pause(); schedule(); }).catch(() => { primed = false; });
  }

  function firstGesture() {
    userReady = true;
    prime();
  }
  window.addEventListener('touchstart', firstGesture, { once: true, passive: true });
  window.addEventListener('pointerdown', firstGesture, { once: true, passive: true });

  function release() {
    request?.abort();
    request = undefined;
    cancelAnimationFrame(pendingFrame);
    pendingFrame = 0;
    if (video.hasAttribute('src')) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    blobUrl = source = '';
    primed = false;
    paint(false);
  }

  function load() {
    const url = portrait.matches ? video.dataset.tall! : video.dataset.wide!;
    if (source === url) return;
    release();
    source = url;
    const controller = new AbortController();
    request = controller;
    fetch(url, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Camera film unavailable');
        return response.blob();
      })
      .then(blob => {
        if (controller.signal.aborted) return;
        blobUrl = URL.createObjectURL(blob);
        video.preload = 'auto';
        video.src = blobUrl;
      })
      .catch(() => { if (!controller.signal.aborted) onPaint(false); });
  }

  video.addEventListener('loadedmetadata', schedule);
  video.addEventListener('loadeddata', () => { video.pause(); prime(); schedule(); });
  video.addEventListener('seeked', () => {
    if (!blobUrl || video.readyState < video.HAVE_CURRENT_DATA) return;
    paint(true);
    schedule();
  });
  video.addEventListener('error', () => paint(false));
  portrait.addEventListener('change', () => { if (enabled) load(); });
  window.addEventListener('pagehide', event => { if (!event.persisted) release(); });

  return (progress: number, fullMotion: boolean, inTunnel: boolean) => {
    target = Math.min(1, Math.max(0, progress));
    enabled = fullMotion && inTunnel;
    if (!fullMotion && source) release();
    if (enabled) {
      load();
      // The camera already advances in an animation frame. Seeking here avoids
      // adding another frame of latency; in-flight seeks still coalesce below.
      if (pendingFrame) cancelAnimationFrame(pendingFrame);
      seek();
    }
  };
}
