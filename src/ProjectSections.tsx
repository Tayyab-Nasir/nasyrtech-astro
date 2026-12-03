import { PenNib, Code, DeviceMobile, Megaphone, FilmStrip, GameController, Circuitry } from '@phosphor-icons/react';
import { useRef } from "react";
import { motion as m, useScroll, useTransform } from "framer-motion";
import { useSiteMotion } from "./MotionExperience";

export function ImageStage({ src, alt, logo = false, eager = false, srcSet, position, preserveFrame = false }: { src: string; alt: string; logo?: boolean; eager?: boolean; srcSet?: string; position?: string; preserveFrame?:boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const enabled = useSiteMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  return <div ref={ref} className={`inner-image-stage ${logo ? "is-logo" : ""} ${preserveFrame?'is-site-capture':''}`}>
    <m.img src={src} srcSet={srcSet} sizes={srcSet ? "(max-width: 800px) 100vw, 92vw" : undefined} alt={alt} width="3840" height="2160" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" style={{ y: enabled && !preserveFrame ? y : 0, scale: enabled && !logo && !preserveFrame ? 1.14 : 1, objectPosition:position }}/>
  </div>;
}

export const disciplineIcons=[PenNib,Code,DeviceMobile,Megaphone,FilmStrip,GameController,Circuitry];
