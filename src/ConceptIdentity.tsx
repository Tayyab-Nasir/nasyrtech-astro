import { motion as m } from 'framer-motion';
import { AnimatedWords, useSiteMotion } from './MotionExperience';

const identities: Record<number,{name:string;idea:string;weight:string;colors:string[]}> = {
  0:{name:'VORA',idea:'Space between letters. Presence in every application.',weight:'A precise, widely spaced signature.',colors:['#2447ff','#0b1026','#fcfcfa']},
  1:{name:'FORME',idea:'A quiet signature, with room to breathe.',weight:'Light letterforms. Deliberate space.',colors:['#d5d3cf','#161616','#fcfcfa']},
  4:{name:'ORBIT',idea:'An assured wordmark for a wider everyday world.',weight:'Confident weight. Clear navigation.',colors:['#cbbca5','#2447ff','#161616']},
};
export function ConceptIdentity({index}:{index:number}) {
  const identity=identities[index], enabled=useSiteMotion();
  if(!identity)return null;
  return <section className="section concept-identity" aria-label={`${identity.name} concept identity system`}>
    <div className="section-intro"><h2><AnimatedWords text="One identity."/><br/><span className="soft-word"><AnimatedWords text="A world of details."/></span></h2><p>{identity.idea}<br/>Original concept identity system.</p></div>
    <div className="concept-identity-grid">
      <div className="concept-wordmark-panel"><m.img src={`/images/identities/${identity.name.toLowerCase()}-white.svg`} alt={`${identity.name} wordmark`} width="420" height="120" initial={false} whileInView={enabled?{y:[28,0],opacity:[0,1]}:undefined} viewport={{once:true,amount:.7}} transition={{duration:1.4,ease:[.22,1,.36,1]}}/><span>THE MASTER SIGNATURE</span></div>
      <div className="concept-identity-detail"><p className="eyebrow">COLOUR / TYPE / MOTION</p><h3>{identity.weight}</h3><div className="identity-swatches">{identity.colors.map(color=><div key={color}><span style={{background:color}}/><small>{color.toUpperCase()}</small></div>)}</div><p>The signature resolves to the same master. Consistent proportions and clear space carry it from packaging into the digital experience.</p></div>
    </div>
  </section>;
}
