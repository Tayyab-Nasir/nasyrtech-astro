import { useRef } from 'react';
import { motion as m, useScroll, useTransform } from 'framer-motion';
import { useSiteMotion } from './MotionExperience';

import { artSrc, artSrcSet, artworkAlt, artDimensions, isSourceArt } from './media-catalog';
export { projectArt } from './content';
export { artSrc, artSrcSet, artworkAlt, serviceArt } from './media-catalog';

export function ArtImage({ name, eager = false, wide = false }: { name: string; eager?: boolean; wide?: boolean }) {
  const dimensions=artDimensions(name);
  return <img className={isSourceArt(name)?'source-art':undefined} src={artSrc(name)} srcSet={artSrcSet(name)} sizes={wide ? '100vw' : '(max-width:760px) 100vw, 50vw'} alt={artworkAlt[name] || name.replaceAll('-',' ')} width={dimensions.width} height={dimensions.height} loading={eager ? 'eager' : 'lazy'} decoding="async" />;
}

export function ScrollArtwork({ name, className = '', children }: { name:string; className?:string; children?:React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), enabled = useSiteMotion();
  const { scrollYProgress } = useScroll({target:ref,offset:['start end','end start']});
  const y = useTransform(scrollYProgress,[0,1],['-5%','5%']);
  const preserve=isSourceArt(name);
  return <div ref={ref} className={`scroll-artwork ${preserve?'preserve-source':''} ${className}`}><m.div style={{y:enabled&&!preserve?y:0,scale:enabled&&!preserve?1.12:1}}><ArtImage name={name} wide/></m.div>{children}</div>;
}
