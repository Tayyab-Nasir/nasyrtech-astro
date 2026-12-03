import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { motion as m } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Check, PenNib, Code, DeviceMobile, Megaphone, FilmStrip, GameController, Circuitry } from '@phosphor-icons/react';
import { services } from '../content';
import { AnimatedWords } from './WordMotion';
import { useSiteMotion } from './MotionPreference';
import { PhysicsLink } from '../PhysicsControl';
import { PixelReveal } from '../PixelReveal';
import { offerings, offeringContact, offeringPath, pricingPath, type Offering } from '../service-offerings';
import { plansFor, money, billingLabel } from '../pricing-data';
import { comparisonFeatures } from '../package-guarantees';
import { usePageProjectLink } from '../project-market-links';
import { isPricingTab, pricingGroupFor, pricingIntroduction, pricingTabSlug, pricingTitle } from '../pricing-groups';
import { pricingIndex } from './pricing-index';
import { exposePricing, pricingEntry, requestedPricingSlug } from './pricing-intent';

const icons=[PenNib,Code,DeviceMobile,Megaphone,FilmStrip,GameController,Circuitry];

function selectionFor(slug?: string){
  const item=offerings.find(offer=>offer.slug===slug) ?? offerings[0];
  return {family:item.parent,slug:item.slug};
}
function arrowTabs(event:KeyboardEvent<HTMLButtonElement>,index:number,count:number,choose:(index:number)=>void){
  const next=event.key==='ArrowRight'?(index+1)%count:event.key==='ArrowLeft'?(index+count-1)%count:event.key==='Home'?0:event.key==='End'?count-1:null;
  if(next===null)return;event.preventDefault();choose(next);const buttons=event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');buttons?.[next]?.focus();buttons?.[next]?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});
}

export default function PricingConfigurator({initialSlug}: {initialSlug?:string} = {}) {
  const nativeSeed=pricingEntry()?.dataset.pricingSeed;
  const [selection,setSelection]=useState(()=>selectionFor(initialSlug ?? nativeSeed)),[expanded,setExpanded]=useState(()=>!initialSlug && pricingEntry()?.dataset.pricingExpanded==='true'),enabled=useSiteMotion();
  const [buttonsPending,setButtonsPending]=useState(Boolean(pricingEntry()?.dataset.pricingLocked));
  useLayoutEffect(()=>{ if(buttonsPending) setButtonsPending(false); },[buttonsPending]);
  const projectLink=usePageProjectLink({path:'/pricing/',kind:'pricing'},Boolean(nativeSeed));
  useEffect(() => {
    const desired=requestedPricingSlug(pricingIndex,new URLSearchParams(location.search));
    setSelection(current=>current.slug===desired ? current : selectionFor(desired));
    // The directive finishing does not mean React has committed event handlers.
    // Release canonical activations only after reconciling the initial URL.
    pricingEntry()?.dispatchEvent(new Event('pricing:ready'));
  }, []);
  useLayoutEffect(()=>{
    // When the optional native asset fails, keep the generic SSR links inert
    // until React has committed the URL-selected view and its real hrefs.
    const entry=pricingEntry();
    if (entry && selection.slug===requestedPricingSlug(pricingIndex,new URLSearchParams(location.search))) {
      if (entry.inert) exposePricing(entry);
      const panel=entry.querySelector<HTMLElement>('#pricing-plan-panel');
      if (panel) exposePricing(panel);
    }
  },[selection]);
  const categoryTabs=useRef<HTMLDivElement>(null),serviceTabs=useRef<HTMLDivElement>(null);
  const family=services[selection.family],familyOffers=offerings.filter(item=>item.parent===selection.family && isPricingTab(item.slug)),item=offerings.find(i=>i.slug===selection.slug)??familyOffers[0],Icon=icons[selection.family],plans=plansFor(item);
  useEffect(()=>{for(const container of [categoryTabs.current,serviceTabs.current]){if(!container||container.scrollWidth<=container.clientWidth)continue;const selected=container.querySelector<HTMLButtonElement>('[aria-selected="true"]');if(selected)container.scrollTo({left:selected.offsetLeft-(container.clientWidth-selected.offsetWidth)/2,behavior:enabled?'smooth':'instant'});}},[selection,enabled]);
  const group=pricingGroupFor(item.slug), activeTab=pricingTabSlug(item.slug);
  function select(next:Offering){setSelection({family:next.parent,slug:next.slug});setExpanded(false);if(typeof window!=='undefined')window.history.replaceState(null,'',projectLink(pricingPath(services[next.parent].id,next.slug)));}
  return (
    <section className="section pricing-configurator" id="packages" aria-labelledby="packages-title"><div className="pricing-section-label"><h2 id="packages-title">Find your package</h2><span>01 / Choose your direction</span></div><div ref={categoryTabs} className="pricing-category-tabs" role="tablist" aria-label="Service categories">{services.map((s,index)=>{const TabIcon=icons[index];return <button key={s.id} id={`pricing-category-${index}`} role="tab" tabIndex={selection.family===index?0:-1} aria-selected={selection.family===index} aria-controls="pricing-service-panel" onKeyDown={e=>arrowTabs(e,index,services.length,i=>select(offerings.find(o=>o.parent===i)!))} onClick={()=>select(offerings.find(o=>o.parent===index)!)}><TabIcon size={23}/><span>{s.title}</span></button>;})}</div>
      <div id="pricing-service-panel" role="tabpanel" aria-labelledby={`pricing-category-${selection.family}`}><div className="pricing-section-label"><span>02 / Choose your service</span><a className="text-link" href={projectLink(`/services/${family.id}/`)}>Explore {family.title.toLowerCase()} <ArrowUpRight size={17}/></a></div><div ref={serviceTabs} className="pricing-service-tabs" role="tablist" aria-label={`${family.title} services`}>{familyOffers.map((offer,i)=><button key={offer.slug} role="tab" id={`pricing-service-${offer.slug}`} tabIndex={activeTab===offer.slug?0:-1} aria-selected={activeTab===offer.slug} aria-controls="pricing-plan-panel" onKeyDown={e=>arrowTabs(e,i,familyOffers.length,n=>select(familyOffers[n]))} onClick={()=>select(offer)}>{pricingGroupFor(offer.slug)?.title ?? offer.title}</button>)}</div>
      <div suppressHydrationWarning role="tabpanel" id="pricing-plan-panel" aria-labelledby={`pricing-service-${item.slug}`}>
        <div className="pricing-scope-options" role="group" aria-label="Project scope" hidden={!group}>
          <span>Project scope</span><div>{group?.scopes.map(([slug,label])=>
            <button type="button" key={slug} id={slug===activeTab?'pricing-option-'+slug:'pricing-service-'+slug} data-pricing-scope={slug}
              aria-pressed={item.slug===slug} onClick={()=>select(offerings.find(offer=>offer.slug===slug)!)}>{label}</button>)}</div>
        </div>
        <m.div key={item.slug} initial={enabled?{opacity:0,y:15}:false} animate={{opacity:1,y:0}} transition={{duration:.3}}>
          <div className="pricing-selected-service"><div><Icon size={32} weight="light"/><h3><AnimatedWords text={pricingTitle(item)}/></h3></div><p>{pricingIntroduction(item)}</p><a className="text-link" href={projectLink(offeringPath(item))}>See the service <ArrowUpRight size={17}/></a></div>
          <div className="pricing-plan-grid">{plans.map((plan,i)=><m.article key={plan.name} className={`pricing-plan ${i===1?'is-featured':''} pixel-target`} whileHover={enabled?{y:-7}:undefined} transition={{type:'spring',stiffness:170,damping:22}}>
            <div className="pricing-plan-top"><span>0{i+1} / {i===0?'One priority':i===1?'The full picture':'More possibilities'}</span>{i===1&&<span className="pricing-plan-badge">Recommended</span>}</div>
            <h4>{plan.name}</h4><p className="pricing-fit">{plan.summary}</p>
            <div className="pricing-quote"><strong>{money(plan.price)}</strong><span>{billingLabel(plan.billing)}</span></div>
            <div className="pricing-plan-details"><span>{plan.delivery}</span><span>{plan.revisions}</span></div>
            <ul>{comparisonFeatures(plan.features,expanded).map(feature=><li key={feature}><Check size={17}/><span>{feature}</span></li>)}</ul>
            <PhysicsLink className={`pill-button ${i===1?'light':'dark'}`} href={projectLink(offeringContact(item,plan.name))}>Choose {plan.name.toLowerCase()} <ArrowUpRight size={18}/></PhysicsLink><PixelReveal compact label="Make your next move."/>
          </m.article>)}</div>
        </m.div>
        <button disabled={buttonsPending} className="pricing-compare-toggle text-link" onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded} aria-controls="pricing-plan-panel">{expanded?'Show the essentials':'Compare all inclusions'}<ArrowRight size={20}/></button>
        <div className="pricing-scope-note"><strong>Included scope. Clear boundaries.</strong><p>{plans[0].note}</p><p>All prices are in USD, excluding applicable taxes. Delivery windows start after approved content and access are ready. Additional work requires your agreement before it begins.</p></div>
      </div></div>
    </section>
  );
}
