import { icons, projectsByFamily, startingPoints, gameInterfaceStory, Questions, OfferingDirectory } from "./CatalogSections";
import { WidgetSlot } from './astro/WidgetSlot';
import scopeStyles from './pricing-scope.css?raw';
import PricingConfigurator from './astro/PricingConfigurator';
import { buyerQuestions } from './buyer-questions';
import { ServiceMarketExamples } from './ServiceMarketExamples';

import { motion as m } from 'framer-motion';
import { ArrowUpRight } from '@phosphor-icons/react';
import { services } from './content';
import { AnimatedWords, useSiteMotion } from './MotionExperience';
import { PhysicsLink } from './PhysicsControl';
import { ScrollArtwork, serviceArt } from './VisualMedia';
import { PortfolioCard, ServiceProcess } from './ShowcaseExperience';
import { serviceStories } from './showcase-content';
import { servicePath, projectIndex } from './routes';
import { offerings, offeringContact, pricingPath } from './service-offerings';

import { plansFor, priceSummary } from './pricing-data';

import { pricingFaqs } from './pricing-faq-data';
import { useProjectLink } from './project-market-links';
import { GameInterfaceBrief } from './GameInterfaceBrief';
import { WebsiteRedesignBrief, websiteRedesignBriefPath } from './WebsiteRedesignBrief';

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
        {item.slug === '3d-explainer-videos' && <a className="text-link redesign-brief-related" href="/resources/2d-vs-3d-explainer-videos/">Compare 2D, 3D and hybrid explainer videos <ArrowUpRight size={19} aria-hidden="true"/></a>}
        {item.slug === 'wordpress-webflow' && <a className="text-link redesign-brief-related" href={projectLink(websiteRedesignBriefPath)}>Plan your redesign and URL migration <ArrowUpRight size={19} aria-hidden="true"/></a>}
      </div>
      <div className="offering-scope-grid">{item.scope.map((scope,i)=><m.div key={scope} whileHover={enabled?{y:-5}:undefined} transition={{type:'spring',stiffness:160,damping:21}}><span>0{i+1}<Icon size={26} weight="light"/></span><h3><AnimatedWords text={scope}/></h3></m.div>)}</div>
    </section>
    {isGameInterface && <GameInterfaceBrief item={item}/>}
    {isWebsiteDesign && <WebsiteRedesignBrief item={item}/>}
    <ServiceProcess story={story}/>
    <section className="section offering-work"><div className="section-intro"><h2><AnimatedWords text="See the thinking."/><br/><span className="soft-word"><AnimatedWords text="Explore the work."/></span></h2><p>Relevant projects from the NasyrTech portfolio.<br/>Each case study brings the approach into focus.</p></div><div className="portfolio-exhibition-grid">{projectsByFamily[item.parent].map(project=><PortfolioCard key={project} index={projectIndex(project)}/>)}</div></section>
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
    <style>{scopeStyles}</style><section className="section pricing-hero"><span className="catalog-kicker">Packages / built around your ambition</span><h1><AnimatedWords text="The right scope." play={ready}/><br/><span className="soft-word"><AnimatedWords text="A clear price." play={ready}/></span></h1><div><p>Choose the work you need, then compare three packages.<br/>Each price includes the listed deliverables and review rounds.</p><span>Prices in USD.<br/>Project, monthly or one-time setup fees.</span></div></section>
    <WidgetSlot fallback={<PricingConfigurator/>}/>
    <section className="section pricing-custom"><span className="catalog-kicker">Have a bigger picture in mind?</span><h2><AnimatedWords text="Connect the services."/><br/><AnimatedWords text="Build your next chapter."/></h2><p>Branding to launch. Product to campaign. AI to everyday operations.<br/>Choose your packages. We’ll connect the delivery.</p><PhysicsLink href={projectLink("/services/#service-directory")} className="pill-button light">Explore every service <ArrowUpRight size={21}/></PhysicsLink></section>
    <Questions items={faqs} label="Prices, package scope, delivery and working together."/>
  </>;
}
