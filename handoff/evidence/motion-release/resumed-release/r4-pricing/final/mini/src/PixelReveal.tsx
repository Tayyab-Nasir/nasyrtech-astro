import type { CSSProperties } from 'react';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';

const cells = Array.from({ length: 96 }, (_, index) => ({ row: Math.floor(index / 12), col: index % 12 }));

/** The same 12 × 8 diagonal reveal used by the homepage case studies. */
export function PixelReveal({ label = 'Explore the concept.', compact = false }: { label?: string; compact?: boolean }) {
  const ref=useRef<HTMLSpanElement>(null),[mounted,setMounted]=useState(false),[armed,setArmed]=useState(false);
  useEffect(()=>{
    const target=ref.current?.closest('.pixel-target');if(!target)return;
    let first=0,second=0;
    const prepare=()=>{setMounted(true);first=requestAnimationFrame(()=>{second=requestAnimationFrame(()=>setArmed(true));});};
    target.addEventListener('pointerenter',prepare);target.addEventListener('focusin',prepare);
    return()=>{target.removeEventListener('pointerenter',prepare);target.removeEventListener('focusin',prepare);cancelAnimationFrame(first);cancelAnimationFrame(second);};
  },[]);
  return <span ref={ref} className={`pixel-effect ${compact ? 'is-compact' : ''} ${armed?'is-armed':''}`} aria-hidden="true">
    <span className="pixel-reveal">{mounted&&cells.map(({ row, col }) => <i key={`${row}-${col}`} style={{
      left: `${col * 100 / 12}%`, top: `${row * 100 / 8}%`,
      '--pixel-in': `${(row + col) * .018}s`, '--pixel-out': `${((8 - row) + (12 - col)) * .012}s`,
    } as CSSProperties} />)}</span>
    <span className="pixel-effect-copy">{label}<ArrowUpRight size={34} /></span>
  </span>;
}
