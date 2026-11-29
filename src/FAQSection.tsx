import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Plus } from "@phosphor-icons/react";
import { AnimatedWords, useSiteMotion } from "./MotionExperience";
import { PhysicsLink } from "./PhysicsControl";
import { faqs } from './faq-data';
import { useProjectLink } from './project-market-links';

export { faqs } from './faq-data';

export default function FAQSection({enquiryHref}: {enquiryHref?:string}={}) {
  const [open, setOpen] = useState<number | null>(0);
  const enabled = useSiteMotion();
  const projectLink = useProjectLink();
  const schema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(item => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) };
  return <section className="section faq-section" id="faq" aria-labelledby="faq-heading" tabIndex={-1}>
    <span id="ideas" className="legacy-anchor" aria-hidden="true" />
    <script type="application/ld+json">{JSON.stringify(schema)}</script>
    <div className="faq-intro">
      <h2 id="faq-heading"><AnimatedWords text="Good questions."/><br/><span className="soft-word"><AnimatedWords text="Clear answers."/></span></h2>
      <p>About our creative agency, the work we do,<br className="desktop-break"/> and how your next project takes shape.</p>
      <PhysicsLink className="pill-button" href={enquiryHref ?? projectLink('/contact/#project-brief')}>Plan your project <ArrowUpRight size={18}/></PhysicsLink>
    </div>
    <div className="faq-list">{faqs.map((item, index) => <article className={`faq-item ${open === index ? "is-open" : ""}`} key={item.question}>
      <h3><button id={`faq-question-${index}`} aria-expanded={open === index} aria-controls={`faq-answer-${index}`} onClick={() => setOpen(open === index ? null : index)}><span>{item.question}</span><motion.span className="faq-toggle" animate={{ rotate: open === index ? 45 : 0 }} transition={{ duration: enabled ? .25 : 0 }}><Plus size={20}/></motion.span></button></h3>
      <div id={`faq-answer-${index}`} className="faq-answer" role="region" aria-labelledby={`faq-question-${index}`} inert={open !== index} aria-hidden={open !== index}><div><p>{item.answer}</p></div></div>
    </article>)}</div>
  </section>;
}
