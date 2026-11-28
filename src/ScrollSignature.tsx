import { useRef } from "react";
import { motion as m, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight } from "@phosphor-icons/react";
import InteractiveBrand from './InteractiveBrand';
import { AnimatedWords, useSiteMotion } from "./MotionExperience";
import { signaturePath } from "./signaturePath";

// Path supplied by the user from Skiper 19, authored by @gurvinder-singh02.
// Inspired by comgio.ai; free-version Skiper UI attribution is in the footer.
export default function ScrollSignature() {
  const ref = useRef<HTMLElement>(null);
  const enabled = useSiteMotion();
  const { scrollYProgress } = useScroll({target:ref,offset:["start 85%","end 65%"]});
  const length = useSpring(useTransform(scrollYProgress,[0,1],[0,1]),{stiffness:80,damping:24});
  return <section ref={ref} className="signature-section" aria-labelledby="signature-heading">
    <div className="signature-copy"><InteractiveBrand symbolOnly/>
      <h2 id="signature-heading"><AnimatedWords text="One idea."/><br/><span><AnimatedWords text="Connected"/><br/><AnimatedWords text="possibilities."/></span></h2>
      <p>From the identity people recognise to the experience they remember. We connect every part of your brand.</p>
      <a href="/contact/" className="text-link">Let’s connect the dots <ArrowUpRight size={22}/></a>
    </div>
    <div className="signature-art" aria-hidden="true"><svg viewBox="0 0 1278 2700" fill="none">
      <path d={signaturePath} stroke="#2447ff" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" opacity=".08"/>
      <m.path d={signaturePath} stroke="#2447ff" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" style={{pathLength:enabled?length:1}}/>
    </svg></div>
  </section>;
}
