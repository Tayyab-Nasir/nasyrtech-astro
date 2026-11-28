import { WidgetSlot } from './astro/WidgetSlot';
import PricingConfigurator from './astro/PricingConfigurator';
import { buyerQuestions } from './buyer-questions';
import { ServiceMarketExamples } from './ServiceMarketExamples';
import { useState } from 'react';
import { motion as m } from 'framer-motion';
import { ArrowUpRight, PenNib, Code, DeviceMobile, Megaphone, FilmStrip, GameController, Circuitry, MagnifyingGlass, Plus } from '@phosphor-icons/react';
import { services } from './content';
import { AnimatedWords, useSiteMotion } from './MotionExperience';
import { PhysicsLink } from './PhysicsControl';
import { ScrollArtwork, serviceArt } from './VisualMedia';
import { PortfolioCard, ServiceProcess } from './ShowcaseExperience';
import { serviceStories } from './showcase-content';
import { servicePath } from './routes';
import { offerings, offeringPath, offeringContact, pricingPath } from './service-offerings';
import { PixelReveal } from './PixelReveal';
import { plansFor, priceSummary } from './pricing-data';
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
  return <section className="section offering-directory" data-inner-search={JSON.stringify(Object.fromEntries(offerings.filter(item=>parent===undefined||item.parent===parent).map(item=>[item.slug,item.intro])))} id="service-directory" aria-labelledby="offering-directory-title"><div className="section-intro"><h2 id="offering-directory-title"><AnimatedWords text="Every service."/><br/><span className="soft-word"><AnimatedWords text="A clear direction."/></span></h2><p>Find the exact expertise your project needs.<br/>Explore the scope, process and possibilities.</p></div>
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

export default function PricingPage({ready}:{ready:boolean}) {
  const projectLink=useProjectLink();
  const faqs=pricingFaqs;
  return <>
    <section className="section pricing-hero"><span className="catalog-kicker">Packages / built around your ambition</span><h1><AnimatedWords text="The right scope." play={ready}/><br/><span className="soft-word"><AnimatedWords text="A clear price." play={ready}/></span></h1><div><p>Choose a service. Compare the possibilities.<br/>Clear USD pricing. Defined deliverables. Your next move.</p><span>One-time projects & monthly programs.<br/>For ambitious clients worldwide.</span></div></section>
    <WidgetSlot fallback={<PricingConfigurator/>}/>
    <section className="section pricing-custom"><span className="catalog-kicker">Have a bigger picture in mind?</span><h2><AnimatedWords text="Connect the services."/><br/><AnimatedWords text="Build your next chapter."/></h2><p>Branding to launch. Product to campaign. AI to everyday operations.<br/>Choose your packages. We’ll connect the delivery.</p><PhysicsLink href={projectLink("/services/#service-directory")} className="pill-button light">Explore every service <ArrowUpRight size={21}/></PhysicsLink></section>
    <Questions items={faqs} label="Prices, package scope, delivery and working together."/>
  </>;
}
