import { Component, lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { useInView, useMotionValue, useScroll } from 'framer-motion';
import { ArrowClockwise } from '@phosphor-icons/react';
import { BrandLogo } from './BrandLogo';
import { useSiteMotion } from './MotionExperience';

const BrandDepthScene = lazy(() => import('./BrandDepthScene'));
class CanvasBoundary extends Component<PropsWithChildren<{ onFail: () => void }>, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}
export default function InteractiveBrand({ symbolOnly = false, presentation = 'studio', onReady: reportReady, onInteract }: { symbolOnly?: boolean; presentation?: 'studio' | 'intro'; onReady?: () => void; onInteract?: () => void }) {
  const ref = useRef<HTMLDivElement>(null), drag = useRef<{ x: number; y: number; moved: boolean } | null>(null), suppressClick = useRef(false);
  const hint = useId(), visible = useInView(ref, { margin: '80px' }), enabled = useSiteMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x = useMotionValue(0), y = useMotionValue(0);
  const [foreground, setForeground] = useState(true), [ready, setReady] = useState(false), [replay, setReplay] = useState(0);
  const onReady = useCallback(() => { setReady(true); reportReady?.(); }, [reportReady]), onFail = useCallback(() => setReady(false), []);
  const showScene = enabled && (presentation === 'intro' || visible) && foreground;
  useEffect(()=>{if(!showScene)setReady(false);},[showScene]);
  useEffect(() => {
    const sync = () => setForeground(!document.hidden);
    sync(); document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
  return <div className={`brand-object ${symbolOnly ? 'is-symbol' : 'is-lockup'}`} ref={ref}>
    <button type="button" className="brand-object-control" aria-label={`Rotate the NasyrTech ${symbolOnly ? 'N' : 'logo'}`} aria-describedby={hint} disabled={!enabled}
      data-ready={showScene && ready} onClick={() => { if (!suppressClick.current) { setReplay(value => value + 1); onInteract?.(); } suppressClick.current = false; }}
      onPointerDown={event => { onInteract?.(); suppressClick.current = false; if (event.pointerType === 'mouse') { drag.current = { x: event.clientX, y: event.clientY, moved: false }; event.currentTarget.setPointerCapture(event.pointerId); } }}
      onPointerMove={event => {
        if (!enabled || event.pointerType !== 'mouse') return;
        const rect = event.currentTarget.getBoundingClientRect(), held = drag.current;
        if (held) {
          held.moved ||= Math.abs(event.clientX - held.x) + Math.abs(event.clientY - held.y) > 6;
          x.set(Math.max(-1, Math.min(1, (event.clientX - held.x) / 130)));
          y.set(Math.max(-.6, Math.min(.6, (event.clientY - held.y) / 130)));
        } else { x.set((event.clientX - rect.left) / rect.width - .5); y.set((event.clientY - rect.top) / rect.height - .5); }
      }} onPointerLeave={() => { if (!drag.current) { x.set(0); y.set(0); } }}
      onPointerUp={event => { suppressClick.current = drag.current?.moved ?? false; drag.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
      onPointerCancel={() => { drag.current = null; x.set(0); y.set(0); }} onBlur={() => { x.set(0); y.set(0); }}
      onKeyDown={event => {
        if (!enabled) return;
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(event.key)) {
          event.preventDefault(); onInteract?.();
          if (event.key === 'Home') { x.set(0); y.set(0); }
          else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') x.set(Math.max(-1, Math.min(1, x.get() + (event.key === 'ArrowLeft' ? -.25 : .25))));
          else y.set(Math.max(-.6, Math.min(.6, y.get() + (event.key === 'ArrowUp' ? -.2 : .2))));
        }
      }}>
      <span className="brand-object-shadow" aria-hidden="true"/>
      <span className="brand-object-fallback" aria-hidden="true"><BrandLogo tone="blue" symbolOnly={symbolOnly}/></span>
      <span className="brand-object-canvas" aria-hidden="true">{showScene && <CanvasBoundary onFail={onFail}><Suspense fallback={null}><BrandDepthScene x={x} y={y} progress={scrollYProgress} replay={replay} symbolOnly={symbolOnly} presentation={presentation} onReady={onReady}/></Suspense></CanvasBoundary>}</span>
    </button>
    <span className="brand-object-hint" id={hint}>{enabled ? <><ArrowClockwise size={12}/><span className="brand-drag-hint">Drag to turn · click to spin</span><span className="brand-tap-hint">Tap to spin</span><span className="sr-only">. Use arrow keys to rotate, Home to reset, or Enter to spin.</span></> : 'NasyrTech. Ideas, identity, impact.'}</span>
  </div>;
}
