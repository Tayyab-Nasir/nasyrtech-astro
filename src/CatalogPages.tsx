import { buyerQuestions } from './buyer-questions';
import { ServiceMarketExamples } from './ServiceMarketExamples';
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { motion as m } from 'framer-motion';
import { ArrowUpRight, ArrowRight, Check, PenNib, Code, DeviceMobile, Megaphone, FilmStrip, GameController, Circuitry, MagnifyingGlass, Plus } from '@phosphor-icons/react';
import { services } from './content';
import { AnimatedWords, useSiteMotion } from './MotionExperience';
import { PhysicsLink } from './PhysicsControl';
import { ScrollArtwork, serviceArt } from './VisualMedia';
import { PortfolioCard, ServiceProcess } from './ShowcaseExperience';
import { serviceStories } from './showcase-content';
import { servicePath } from './routes';
import { offerings, offeringPath, offeringContact, pricingPath } from './service-offerings';
import type { Offering } from './service-offerings';
import { PixelReveal } from './PixelReveal';
import { plansFor, money, billingLabel, priceSummary } from './pricing-data';
import ServicesBento from './ServicesBento';
import { pricingFaqs } from './pricing-faq-data';
import { useProjectLink } from './project-market-links';
import { GameInterfaceBrief } from './GameInterfaceBrief';
import { WebsiteRedesignBrief, websiteRedesignBriefPath } from './WebsiteRedesignBrief';

const icons=[PenNib,Code,DeviceMobile,Megaphone,FilmStrip,GameController,Circuitry];
const projectsByFamily=[[11,0],[11,10],[12,13],[11,7],[18,20],[14,15],[16,17]];
const startingPoints=[
  'Your business story, audience, existing brand files and the applications you need. For print work, include the supplier’s dimensions and production requirements.',
  'Your business goals, sitemap or product collection, brand assets and existing platform details. We also review how your team will edit the content after launch.',
  'The core user journey, required features, current systems and target devices. Existing prototypes, API documentation and release priorities help shape the first scope.',
  'Your offer, priority markets, current channels and campaign objectives. Access to relevant performance data helps establish a useful baseline before planning activity.',
  'Your audience, message, product references, intended placements and preferred visual direction. Duration, aspect ratios, language and sound requirements shape the production plan.',
  'Your audience, target platform, core mechanic and visual references. Existing game assets or prototypes help us define the next useful production stage.',
  'The workflow you want to improve, representative examples, current systems and approved data access. We identify the task owner and practical evaluation criteria together.',
];
const gameInterfaceStory = {
  intro: 'We design the screens a player uses to start, make a choice, and understand what the game did in response. You receive editable Figma source and interface assets for your development team. Engine implementation and gameplay art are scoped separately.',
  startingPoint: 'Share a current screen or sketch, the decision it needs to support, the target device and input, and what the game should remember after that action. A short recording of the existing flow helps if you have one.',
  steps: [
    {title:'Map the player decision',copy:'Choose a specific flow and identify what the player needs to know before acting. Agree the target screen size and input with your team.'},
    {title:'Design the screen states',copy:'Design the menu, HUD or feedback states in the chosen scope. Label what stays visible, changes, or receives focus when the player acts.'},
    {title:'Review against the brief',copy:'Check the screens against the agreed player flow in your package’s review rounds. Complete and Connected include a clickable flow for that review.'},
    {title:'Hand off the Figma files',copy:'Share editable Figma source, interface assets and the state notes your development team needs to implement the flow.'},
  ],
  faqs: [
    {title:'How do you handle different input methods?',copy:'We agree the target device and input before designing. The Connected package includes controller and touch adaptations. If you need keyboard navigation, share your focus order and key conventions when you brief the work.'},
    {title:'Does Game UI/UX include building the screens in my engine?',copy:'Game UI/UX covers the interface design and handoff. Your development team receives editable Figma source and export assets. Engine implementation and gameplay art can be scoped as separate work.'},
  ],
};

function Questions({items,label}:{items:{title:string;copy:string}[];label:string}) {
  return <section className="section catalog-faq"><div><h2><AnimatedWords text="Good questions."/><br/><span className="soft-word"><AnimatedWords text="Clear answers."/></span></h2><p>{label}</p></div><div>{items.map((item,i)=><details key={item.title} open={i===0}><summary>{item.title}<Plus size={22}/></summary><p>{item.copy}</p></details>)}</div><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'FAQPage',mainEntity:items.map(item=>({'@type':'Question',name:item.title,acceptedAnswer:{'@type':'Answer',text:item.copy}}))}).replace(/</g,'\\u003c')}}/></section>;
}

export function OfferingDirectory({parent}:{parent?:number}) {
  const projectLink=useProjectLink();
  const [family,setFamily]=useState(parent??-1),[query,setQuery]=useState('');
  const filtered=offerings.filter(item=>(family===-1||item.parent===family)&&`${item.title} ${item.intro}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="section offering-directory" id="service-directory" aria-labelledby="offering-directory-title"><div className="section-intro"><h2 id="offering-directory-title"><AnimatedWords text="Every service."/><br/><span className="soft-word"><AnimatedWords text="A clear direction."/></span></h2><p>Find the exact expertise your project needs.<br/>Explore the scope, process and possibilities.</p></div>
    <div className="catalog-directory-controls">{parent===undefined&&<div className="catalog-family-filters" aria-label="Filter service categories">{[{title:'All services',index:-1},...services.map((s,index)=>({title:s.title,index}))].map(item=><button key={item.index} aria-pressed={family===item.index} onClick={()=>setFamily(item.index)}>{item.title}</button>)}</div>}<label className="catalog-search"><MagnifyingGlass size={21}/><span className="sr-only">Find a service</span><input type="search" placeholder="Find a service" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
    <p className="catalog-result-count" role="status">{filtered.length} {filtered.length===1?'service':'services'}</p>{parent===undefined?<ServicesBento items={filtered}/>:<div className="offering-directory-grid">{services.map((service,index)=>{const visible=filtered.filter(item=>item.parent===index);const Icon=icons[index];return visible.length>0?<div key={service.id}><h3><Icon size={22}/>{service.title}</h3>{visible.map(item=><a className="offering-directory-link pixel-target" href={projectLink(offeringPath(item))} key={item.slug}><span>{item.title}</span><ArrowUpRight size={19}/><PixelReveal compact label="Find your focus."/></a>)}</div>:null;})}</div>}{!filtered.length&&<p className="catalog-empty">No matching service. Try a broader term or <a href={projectLink("/contact/")}>plan a custom project</a>.</p>}
  </section>;
}

export function OfferingPage({index,ready}:{index:number;ready:boolean}) {
  const item=offerings[index],family=services[item.parent],Icon=icons[item.parent],enabled=useSiteMotion();
  const isGameInterface = item.slug === 'game-ui-ux';
  const isWebsiteDesign = item.slug === 'website-design';
  const story = isGameInterface ? gameInterfaceStory : serviceStories[item.parent];
  const projectLink=useProjectLink();
  const servicePlans=plansFor(item);
  const focused = servicePlans[0];
  const faqs=[{title:`What does ${item.title.toLowerCase()} include?`,copy:`${item.intro} The scope can include ${item.scope.map(s=>s.toLowerCase()).join(', ')}. Each package lists its deliverable limits and review stages.`},{title:'What do you need from us to start?',copy:isGameInterface ? gameInterfaceStory.startingPoint : startingPoints[item.parent]},{title:'How is the project priced?',copy:`${item.title} packages are ${servicePlans.map(plan=>`${plan.name}: ${priceSummary(plan)}`).join('; ')}. Compare the package limits, included deliverables and review rounds on our pricing page. ${focused.note}`},...(buyerQuestions[item.slug] ?? []),...(isGameInterface ? gameInterfaceStory.faqs : story.faqs.slice(1,3))];
  return <>
    <section className="section offering-hero"><nav className="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href={projectLink("/services/")}>Services</a><span>/</span><a href={projectLink(servicePath(family.id))}>{family.title}</a><span>/</span><span aria-current="page">{item.title}</span></nav><div className="offering-eyebrow"><Icon size={22}/><span>{family.title} / NasyrTech</span></div><h1><AnimatedWords text={item.title} play={ready}/><span className="blue-word">.</span></h1><div className="offering-hero-bottom"><p className="inner-lede">{item.intro}</p><div><PhysicsLink className="pill-button dark" href={projectLink(offeringContact(item))}>Plan this project <ArrowUpRight size={20}/></PhysicsLink><PhysicsLink className="text-link" href={projectLink(pricingPath(family.id,item.slug))}>Explore packages <ArrowUpRight size={19}/></PhysicsLink></div></div><div className="offering-visual"><ScrollArtwork name={serviceArt[item.parent]}/><span>{family.preview}</span></div></section>
    <section className="section offering-scope">
      <div>
        <span className="catalog-kicker">The deliverables</span>
        <h2><AnimatedWords text="A focused brief."/><br/><span className="soft-word"><AnimatedWords text="A useful outcome."/></span></h2>
        <p>{story.intro}</p>
        {isWebsiteDesign && <a className="text-link redesign-brief-related" href="#website-redesign-brief">Get the website redesign brief <ArrowUpRight size={19} aria-hidden="true"/></a>}
        {item.slug === 'go-to-market' && <a className="text-link redesign-brief-related" href="/resources/regional-launch-checklist/">Get the product launch checklist <ArrowUpRight size={19} aria-hidden="true"/></a>}
        {item.slug === 'go-to-market' && <a className="text-link redesign-brief-related" href="/resources/gtm-engineering-sales-sequences/">How GTM engineering connects your CRM and sales sequences <ArrowUpRight size={19} aria-hidden="true"/></a>}
        {item.slug === 'wordpress-webflow' && <a className="text-link redesign-brief-related" href={projectLink(websiteRedesignBriefPath)}>Plan your redesign and URL migration <ArrowUpRight size={19} aria-hidden="true"/></a>}
      </div>
      <div className="offering-scope-grid">{item.scope.map((scope,i)=><m.div key={scope} whileHover={enabled?{y:-5}:undefined} transition={{type:'spring',stiffness:160,damping:21}}><span>0{i+1}<Icon size={26} weight="light"/></span><h3><AnimatedWords text={scope}/></h3></m.div>)}</div>
    </section>
    {isGameInterface && <GameInterfaceBrief item={item}/>}
    {isWebsiteDesign && <WebsiteRedesignBrief item={item}/>}
    <ServiceProcess story={story}/>
    <section className="section offering-work"><div className="section-intro"><h2><AnimatedWords text="See the thinking."/><br/><span className="soft-word"><AnimatedWords text="Explore the work."/></span></h2><p>Relevant projects from the NasyrTech portfolio.<br/>Each case study brings the approach into focus.</p></div><div className="portfolio-exhibition-grid">{projectsByFamily[item.parent].map(project=><PortfolioCard key={project} index={project}/>)}</div></section>
    <section className="section offering-package-callout"><Icon size={45} weight="light"/><div><h2><AnimatedWords text="The right scope for you."/></h2>{isGameInterface ? <p>{focused.name} covers {focused.summary.toLowerCase()} for {priceSummary(focused)}, with editable Figma files and export assets. The estimated delivery window is {focused.delivery}.</p> : <p>Packages from {priceSummary(focused)}. Compare the deliverables, production stages and review rounds, then choose your next move.</p>}</div><PhysicsLink href={projectLink(pricingPath(family.id,item.slug))} className="pill-button">Compare packages <ArrowUpRight size={20}/></PhysicsLink></section>
    <ServiceMarketExamples family={family.id} offering={item.slug}/>
    <Questions items={faqs} label={`About ${item.title.toLowerCase()}, the scope and where to start.`}/><OfferingDirectory parent={item.parent}/>
    <section className="section page-invitation"><h2><AnimatedWords text="Your next move."/><br/><span className="soft-word"><AnimatedWords text="Let’s shape it."/></span></h2><PhysicsLink href={projectLink(offeringContact(item))} className="pill-button dark">Start with your brief <ArrowUpRight size={20}/></PhysicsLink></section>
  </>;
}

function initialSelection(){
  if(typeof window==='undefined')return {family:0,slug:offerings[0].slug};
  const query=new URLSearchParams(window.location.search),requested=offerings.find(i=>i.slug===query.get('service'));
  const family=requested?.parent??Math.max(0,services.findIndex(s=>s.id===query.get('category')));
  return {family,slug:requested?.slug??offerings.find(i=>i.parent===family)!.slug};
}
function arrowTabs(event:KeyboardEvent<HTMLButtonElement>,index:number,count:number,choose:(index:number)=>void){
  const next=event.key==='ArrowRight'?(index+1)%count:event.key==='ArrowLeft'?(index+count-1)%count:event.key==='Home'?0:event.key==='End'?count-1:null;
  if(next===null)return;event.preventDefault();choose(next);const buttons=event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');buttons?.[next]?.focus();buttons?.[next]?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});
}

export default function PricingPage({ready}:{ready:boolean}) {
  const [selection,setSelection]=useState({family:0,slug:offerings[0].slug}),[expanded,setExpanded]=useState(false),enabled=useSiteMotion();
  const projectLink=useProjectLink();
  useEffect(() => {
    setSelection(initialSelection());
  }, []);
  const categoryTabs=useRef<HTMLDivElement>(null),serviceTabs=useRef<HTMLDivElement>(null);
  const family=services[selection.family],familyOffers=offerings.filter(item=>item.parent===selection.family),item=familyOffers.find(i=>i.slug===selection.slug)??familyOffers[0],Icon=icons[selection.family],plans=plansFor(item);
  useEffect(()=>{for(const container of [categoryTabs.current,serviceTabs.current]){if(!container||container.scrollWidth<=container.clientWidth)continue;const selected=container.querySelector<HTMLButtonElement>('[aria-selected="true"]');if(selected)container.scrollTo({left:selected.offsetLeft-(container.clientWidth-selected.offsetWidth)/2,behavior:enabled?'smooth':'instant'});}},[selection,enabled]);
  function select(next:Offering){setSelection({family:next.parent,slug:next.slug});setExpanded(false);if(typeof window!=='undefined')window.history.replaceState(null,'',projectLink(pricingPath(services[next.parent].id,next.slug)));}
  const faqs=pricingFaqs;
  return <>
    <section className="section pricing-hero"><span className="catalog-kicker">Packages / built around your ambition</span><h1><AnimatedWords text="The right scope." play={ready}/><br/><span className="soft-word"><AnimatedWords text="A clear price." play={ready}/></span></h1><div><p>Choose a service. Compare the possibilities.<br/>Clear USD pricing. Defined deliverables. Your next move.</p><span>One-time projects & monthly programs.<br/>For ambitious clients worldwide.</span></div></section>
    <section className="section pricing-configurator" id="packages" aria-labelledby="packages-title"><div className="pricing-section-label"><h2 id="packages-title">Find your package</h2><span>01 / Choose your direction</span></div><div ref={categoryTabs} className="pricing-category-tabs" role="tablist" aria-label="Service categories">{services.map((s,index)=>{const TabIcon=icons[index];return <button key={s.id} id={`pricing-category-${index}`} role="tab" tabIndex={selection.family===index?0:-1} aria-selected={selection.family===index} aria-controls="pricing-service-panel" onKeyDown={e=>arrowTabs(e,index,services.length,i=>select(offerings.find(o=>o.parent===i)!))} onClick={()=>select(offerings.find(o=>o.parent===index)!)}><TabIcon size={23}/><span>{s.title}</span></button>;})}</div>
      <div id="pricing-service-panel" role="tabpanel" aria-labelledby={`pricing-category-${selection.family}`}><div className="pricing-section-label"><span>02 / Choose your service</span><a className="text-link" href={projectLink(servicePath(family.id))}>Explore {family.title.toLowerCase()} <ArrowUpRight size={17}/></a></div><div ref={serviceTabs} className="pricing-service-tabs" role="tablist" aria-label={`${family.title} services`}>{familyOffers.map((offer,i)=><button key={offer.slug} role="tab" id={`pricing-service-${offer.slug}`} tabIndex={item.slug===offer.slug?0:-1} aria-selected={item.slug===offer.slug} aria-controls="pricing-plan-panel" onKeyDown={e=>arrowTabs(e,i,familyOffers.length,n=>select(familyOffers[n]))} onClick={()=>select(offer)}>{offer.title}</button>)}</div>
      <div role="tabpanel" id="pricing-plan-panel" aria-labelledby={`pricing-service-${item.slug}`}>
        <m.div key={item.slug} initial={enabled?{opacity:0,y:15}:false} animate={{opacity:1,y:0}} transition={{duration:.3}}>
          <div className="pricing-selected-service"><div><Icon size={32} weight="light"/><h3><AnimatedWords text={item.title}/></h3></div><p>{item.intro}</p><a className="text-link" href={projectLink(offeringPath(item))}>See the service <ArrowUpRight size={17}/></a></div>
          <div className="pricing-plan-grid">{plans.map((plan,i)=><m.article key={plan.name} className={`pricing-plan ${i===1?'is-featured':''} pixel-target`} whileHover={enabled?{y:-7}:undefined} transition={{type:'spring',stiffness:170,damping:22}}>
            <div className="pricing-plan-top"><span>0{i+1} / {i===0?'One priority':i===1?'The full picture':'More possibilities'}</span>{i===1&&<span className="pricing-plan-badge">Recommended</span>}</div>
            <h4>{plan.name}</h4><p className="pricing-fit">{plan.summary}</p>
            <div className="pricing-quote"><strong>{money(plan.price)}</strong><span>{billingLabel(plan.billing)}</span></div>
            <div className="pricing-plan-details"><span>{plan.delivery}</span><span>{plan.revisions}</span></div>
            <ul>{plan.features.slice(0,expanded?plan.features.length:4).map(feature=><li key={feature}><Check size={17}/><span>{feature}</span></li>)}</ul>
            <PhysicsLink className={`pill-button ${i===1?'light':'dark'}`} href={projectLink(offeringContact(item,plan.name))}>Choose {plan.name.toLowerCase()} <ArrowUpRight size={18}/></PhysicsLink><PixelReveal compact label="Make your next move."/>
          </m.article>)}</div>
        </m.div>
        <button className="pricing-compare-toggle text-link" onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded} aria-controls="pricing-plan-panel">{expanded?'Show the essentials':'Compare all inclusions'}<ArrowRight size={20}/></button>
        <div className="pricing-scope-note"><strong>Included scope. Clear boundaries.</strong><p>{plans[0].note}</p><p>All prices are in USD, excluding applicable taxes. Delivery windows start after approved content and access are ready. Additional work requires your agreement before it begins.</p></div>
      </div></div>
    </section>
    <section className="section pricing-custom"><span className="catalog-kicker">Have a bigger picture in mind?</span><h2><AnimatedWords text="Connect the services."/><br/><AnimatedWords text="Build your next chapter."/></h2><p>Branding to launch. Product to campaign. AI to everyday operations.<br/>Choose your packages. We’ll connect the delivery.</p><PhysicsLink href={projectLink("/services/#service-directory")} className="pill-button light">Explore every service <ArrowUpRight size={21}/></PhysicsLink></section>
    <Questions items={faqs} label="Prices, package scope, delivery and working together."/>
  </>;
}
