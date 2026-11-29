import { PenNib, Code, DeviceMobile, Megaphone, FilmStrip, GameController, Circuitry } from '@phosphor-icons/react';
import { useRef } from "react";
import { motion as m, useScroll, useTransform } from "framer-motion";
import { useSiteMotion } from "./MotionExperience";
import { newConcepts } from "./showcase-content";
import { completedProjects } from './completed-projects';

export function ImageStage({ src, alt, logo = false, eager = false, srcSet, position, preserveFrame = false }: { src: string; alt: string; logo?: boolean; eager?: boolean; srcSet?: string; position?: string; preserveFrame?:boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const enabled = useSiteMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  return <div ref={ref} className={`inner-image-stage ${logo ? "is-logo" : ""} ${preserveFrame?'is-site-capture':''}`}>
    <m.img src={src} srcSet={srcSet} sizes={srcSet ? "(max-width: 800px) 100vw, 92vw" : undefined} alt={alt} width="3840" height="2160" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" style={{ y: enabled && !preserveFrame ? y : 0, scale: enabled && !logo && !preserveFrame ? 1.14 : 1, objectPosition:position }}/>
  </div>;
}

export const projectServices = [[0, 1], [0, 1], [4, 5, 3], [0, 1, 4], ...newConcepts.map(p=>p.related), ...completedProjects.map(p=>p.related)];

export const conceptNotes = [
  { challenge: "Make everyday listening feel like a personal statement. The concept asks how a new audio brand could stand out through a recognisable identity, without relying on a long list of technical claims.", application: "A bold packaging direction gives the product a clear presence on a shelf or a screen. The same typography, palette and image language carry into merchandise, campaign layouts and a proposed digital storefront.", takeaway: "One confident visual system, from the first impression to the product in your hands." },
  { challenge: "Create a skincare direction that makes choosing feel simple. The brief explores how restraint, useful product information and tactile materials could bring clarity to a crowded category.", application: "A packaging family and storefront direction share generous spacing and a clear hierarchy. Silver and chalk-white materials create continuity between the physical product and its digital presentation.", takeaway: "A calm, coherent identity that gives the product room to speak." },
  { challenge: "Turn the energy of gaming into a visual world people would want to enter. The concept explores a campaign that feels expressive across static images, motion and interactive touchpoints.", application: "The art direction establishes a language for campaign graphics, proposed motion sequences and interactive experiences. These are exploratory directions; they are not presented as a shipped game or measured campaign.", takeaway: "A visual invitation to participate, built around the energy of play." },
  { challenge: "Connect a broad creative and technology offering through one recognisable identity. The supplied circuit-inspired N and custom wordmark provide the starting point for the NasyrTech experience.", application: "The original mark appears in the opening animation, site navigation, editorial sections and dimensional footer. Royal blue, Archivo typography and repeatable motion connect the identity across the website.", takeaway: "A consistent digital identity with movement built into its expression." },
  ...newConcepts.map(({challenge,application,takeaway})=>({challenge,application,takeaway})),
  ...completedProjects.map(({challenge,application,takeaway})=>({challenge,application,takeaway})),
];

export const disciplineIcons=[PenNib,Code,DeviceMobile,Megaphone,FilmStrip,GameController,Circuitry];
