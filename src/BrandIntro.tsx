import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { AnimatePresence, motion as m } from 'framer-motion';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useSiteMotion } from './MotionExperience';
import InteractiveBrand from './InteractiveBrand';

const introSeenKey = 'nasyrtech-intro-3d-seen';

export function shouldShowIntro() {
  if (typeof window === 'undefined' || window.location.pathname !== '/') return false;
  try { return sessionStorage.getItem(introSeenKey) !== 'true'; } catch { return false; }
}

/** An opening moment, never a simulated network-progress indicator. */
export default function BrandIntro({ onComplete }: { onComplete: () => void }) {
  const enabled = useSiteMotion(), root = useRef<HTMLDivElement>(null), skip = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(true), [ready, setReady] = useState(false);
  const finished = useRef(false);
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true; setVisible(false);
  }, []);
  const sceneReady = useCallback(() => setReady(true), []);
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    skip.current?.focus({ preventScroll: true });
    try { sessionStorage.setItem(introSeenKey, 'true'); } catch { /* Optional when storage is unavailable. */ }
    const deadline = setTimeout(finish, enabled ? 5000 : 150);
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') finish(); };
    window.addEventListener('keydown', escape);
    return () => {
      clearTimeout(deadline); window.removeEventListener('keydown', escape);
      requestAnimationFrame(() => {
        if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus({ preventScroll: true });
        else document.querySelector<HTMLElement>('.wordmark')?.focus({ preventScroll: true });
      });
    };
  }, [enabled, finish]);
  return <AnimatePresence onExitComplete={onComplete}>{visible && <m.div ref={root} className="brand-intro immersive-intro" data-intro-motion={enabled} data-scene-ready={ready}
    role="dialog" aria-modal="true" aria-label="Welcome to NasyrTech" initial={false}
    exit={enabled ? { y: '-100%' } : { opacity: 0 }} transition={{ duration: enabled ? .34 : .1, ease: [.76, 0, .24, 1] }}
    onKeyDown={event => {
      if (event.key !== 'Tab') return;
      const controls = [...(root.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])') ?? [])];
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }}>
    <div className="intro-grid" aria-hidden="true"/>
    <div className="intro-coordinate"><span>NasyrTech</span><span>Creative intelligence. Connected.</span></div>
    <div className="intro-dimensional-stage">
      <div className="intro-halo" aria-hidden="true"><i/><i/><i/></div>
      <div className="intro-logo"><InteractiveBrand presentation="intro" onReady={sceneReady}/></div>
      <div className="intro-pixels" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--pixel-index': i } as CSSProperties}/>)}</div>
    </div>
    <p className="intro-statement"><span>Ideas.</span> <span>Identity.</span> <span>Impact.</span></p>
    <div className="intro-entry-track" aria-hidden="true"><span/></div>
    <div className="intro-bottom"><span>Built to move you.</span><button ref={skip} className="intro-skip" onClick={finish}>Enter the studio <ArrowUpRight size={19}/></button></div>
  </m.div>}</AnimatePresence>;
}
