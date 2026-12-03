import { FilmPlayer } from './astro/runtime/inner-film';
import { filmDetails, type FilmKind } from './astro/runtime/inner-film-data.server';
import { publishedArt } from './astro/runtime/inner-art-props.server';
import UseCaseStage from './astro/runtime/inner-use-case';
import ServiceProcess from './astro/runtime/inner-method';
import CapabilityPanel from './astro/runtime/inner-capability';
import SpecificFaq from './astro/runtime/inner-specific-faq';
import PortfolioPiece from './astro/runtime/inner-portfolio-piece';
import PortfolioExhibition from './astro/runtime/inner-exhibition';
export { ServiceProcess };
import { buyerQuestions } from './buyer-questions';
import { ServiceMarketExamples } from './ServiceMarketExamples';
import { useProjectLink } from './project-market-links';
import { WorkflowWorksheet } from './WorkflowWorksheet';
import { WidgetSlot } from './astro/WidgetSlot';
import { websiteRedesignBriefPath } from './WebsiteRedesignBrief';
import { ArrowUpRight, Check } from '@phosphor-icons/react';
import { AnimatedWords } from './MotionExperience';
import { PhysicsLink } from './PhysicsControl';
import { projects, services, projectAttribution, projectOrder } from './content';
import { projectPath, projectIndex, contactPath } from './routes';
import { portfolioCategories, serviceStories, specialties, specialtyPath } from './showcase-content';
import { offerings, offeringContact, pricingPath } from './service-offerings';
import { plansFor, priceSummary } from './pricing-data';
import { PixelReveal } from './PixelReveal';
import { ArtImage, projectArt } from './VisualMedia';

export function MotionFilm({compact=false,film='cdrc'}:{compact?:boolean;film?:FilmKind}) {
  return <FilmPlayer compact={compact} detail={filmDetails[film]}/>;
}

export function ProjectImage({index,eager=false,wide=false}:{index:number;eager?:boolean;wide?:boolean}) {
  return <ArtImage name={projectArt[index]} eager={eager} wide={wide}/>;
}

function AnimationPortfolio() {
  return <div className="animation-collection"><div className="portfolio-exhibition-grid">{projects.map((p,i)=>p.categories?.includes('Motion & video')&&p.status==='completed'?<PortfolioCard key={p.name} index={i}/>:null)}</div><p className="concept-disclosure">Animation and motion work for NasyrTech clients. Explore the visual direction, storytelling and finished project imagery.</p></div>;
}

export function portfolioEntry(index:number) {
  const project=projects[index];
  return {href:projectPath(index), image:publishedArt(projectArt[index]), name:project.name, type:project.type, status:project.status,
    ...(project.status==='completed'?{}:{attribution:projectAttribution(index),year:project.year}), categories:project.categories,
    ...(project.clientFilm?{clientFilm:project.clientFilm}:{}),
    ...(project.demoPath?{demoPath:project.demoPath,slug:project.slug}:{})};
}
export function PortfolioCard({index,eager=false}:{index:number;eager?:boolean}) {
  return <PortfolioPiece card={portfolioEntry(index)} eager={eager}/>;
}

export function ExpandedPortfolio({ready}:{ready:boolean}) {
  const projectLink = useProjectLink();
  return <>
    <section className="section portfolio-intro"><h1><AnimatedWords text="Ideas in action." play={ready}/><br/><span className="soft-word"><AnimatedWords text="Possibilities on show." play={ready}/></span></h1><div><p>Brand worlds. Digital products. Stories in motion. Explore completed websites and original work across the NasyrTech studio.</p><p className="concept-note">Completed projects, our own identity and clearly labeled concept studies.</p></div></section>
    <PortfolioExhibition cards={projectOrder().map(portfolioEntry)} categories={portfolioCategories}/>
    <section className="section page-invitation"><h2><AnimatedWords text="Your next chapter."/><br/><span className="soft-word"><AnimatedWords text="Let’s create it."/></span></h2><PhysicsLink className="pill-button dark" href={projectLink("/contact/")}>Plan your project <ArrowUpRight size={20}/></PhysicsLink></section>
  </>;
}

const readableService = (value:string) => value.toLowerCase().replace(/\b(ai|ui\/ux|2d|3d|saas)\b/g, acronym=>acronym==='saas'?'SaaS':acronym.toUpperCase());

export function ServiceFaq({index,slug}:{index:number;slug?:string}) {
  const story=serviceStories[index], specialty=specialties.find(s=>s.slug===slug);
  const offering=offerings.find(item=>item.slug===slug);
  const items=specialty?[{title:`What is included in ${readableService(specialty.title)}?`,copy:specialty.detail},...(offering?[{title:'What are the package prices?',copy:`${plansFor(offering).map(plan=>`${plan.name}: ${priceSummary(plan)}`).join('; ')}. Each package has defined deliverables and review rounds. Compare the complete inclusions on our pricing page. ${plansFor(offering)[0].note}`}]:[]),...(buyerQuestions[slug ?? ''] ?? []),...story.faqs]:story.faqs;
  return <SpecificFaq subject={readableService(specialty?.title||services[index].title)} items={items}/>;
}

export function ServiceExperience({index,slug}:{index:number;slug?:string}) {
  const projectLink=useProjectLink();
  const current=slug && offerings.find(item=>item.slug===slug);
  const enquiry=current?offeringContact(current):contactPath(services[index].id);
  const story=serviceStories[index],related=specialties.filter(s=>s.parent===index&&s.slug!==slug);
  const destinations:Record<number,(string|null)[]>={2:["ui-ux-design",null,"mobile-app-development"],3:[null,"social-media-marketing",null],4:["animated-explainer-videos","3d-product-animation","motion-graphics"],6:["generative-ai-development","ai-chatbots-voice-agents","workflow-automation"]};
  return <>
    <section className="section service-pricing-link"><PhysicsLink className="pill-button" href={projectLink(pricingPath(services[index].id,slug))}>Compare service packages <ArrowUpRight size={20}/></PhysicsLink>
      {!slug && services[index].id === 'ai-automation' && <a className="text-link" href={projectLink("/services/workflow-automation/#time-savings")}>Compare workflows in the time-savings worksheet <ArrowUpRight size={18}/></a>}
      {!slug && services[index].id === 'websites-ecommerce' && <a className="text-link redesign-brief-related" href={projectLink(websiteRedesignBriefPath)}>Get the website redesign brief <ArrowUpRight size={18} aria-hidden="true"/></a>}
    </section>
    <section className="section service-capabilities"><div className="service-story-intro"><h2><AnimatedWords text={story.promise}/></h2><p>{story.intro}</p></div><div className="capability-panels">{story.features.map((feature,i)=><CapabilityPanel key={feature.title} {...feature} index={i} service={index} href={destinations[index]?.[i]&&destinations[index][i]!==slug?specialtyPath(destinations[index][i]!):enquiry}/>)}</div></section>
    {related.length>0&&<section className="section specialist-directory"><div><h2><AnimatedWords text="Find your focus."/></h2><p>Explore the services in more detail.</p></div><div>{related.map(item=><a className="specialist-link pixel-target" href={projectLink(specialtyPath(item.slug))} key={item.slug}><h3>{item.title}</h3><ArrowUpRight size={22}/><PixelReveal compact label="Explore this service."/></a>)}</div></section>}
    <UseCaseStage story={story}/><ServiceProcess story={story}/>
    <div className="service-tool-tape" aria-label="Areas and tools considered for the project"><div>{[0,1].map(copy=><div key={copy} aria-hidden={copy===1?true:undefined}>{story.tools.map(tool=><span key={tool}>{tool}<i/></span>)}</div>)}</div></div>
    <section className="section service-selected-work"><div className="section-intro"><h2><AnimatedWords text="See the possibilities." eager/></h2><a className="text-link" href={projectLink("/portfolio/")}>Explore all work <ArrowUpRight size={20}/></a></div><p className="selected-work-note">Selected project work and original concepts.</p>{index===4&&<AnimationPortfolio/>}<div className="related-project-grid">{story.projects.slice(0,2).map(slug=><PortfolioCard key={slug} index={projectIndex(slug)}/>)}</div></section>
    <ServiceMarketExamples family={services[index].id} offering={slug}/>
    <ServiceFaq index={index} slug={slug}/>
  </>;
}

export function SpecialtyPage({index,ready}:{index:number;ready:boolean}) {
  const projectLink=useProjectLink();
  const item=specialties[index],parent=services[item.parent];
  const offering=offerings.find(entry=>entry.slug===item.slug);
  const enquiry=offering?offeringContact(offering):contactPath(parent.id);
  return <><section className="section specialty-hero"><nav className="breadcrumbs" aria-label="Breadcrumb"><a href={projectLink("/services/")}>Services</a><span>/</span><a href={projectLink(`/services/${parent.id}/`)}>{parent.title}</a><span>/</span><span aria-current="page">{item.title}</span></nav><h1><AnimatedWords text={item.title} play={ready}/><span className="blue-word">.</span></h1><div className="service-hero-grid"><p className="inner-lede">{item.intro}</p><PhysicsLink href={projectLink(enquiry)} className="pill-button dark">Plan a project <ArrowUpRight size={20}/></PhysicsLink></div><div className="specialty-cover">{item.slug==='motion-graphics'?<MotionFilm compact film="cdrc"/>:item.slug==='3d-product-animation'?<MotionFilm compact film="tesla"/>:<ProjectImage index={projectIndex(item.project)} eager wide/>}</div></section>
    {item.slug === 'workflow-automation' && <WidgetSlot fallback={<WorkflowWorksheet contact={enquiry}/>}/>}
    <section className="section specialty-focus"><div><h2><AnimatedWords text={item.first}/><br/><span className="soft-word"><AnimatedWords text={item.second}/></span></h2><p>{item.detail}</p>{item.slug === 'workflow-automation' && <a className="text-link" href="/resources/choose-first-workflow-automation/">Choose your first workflow automation <ArrowUpRight size={18} aria-hidden="true"/></a>}</div><ul>{item.focus.map(t=><li key={t}><Check size={20}/><span>{t}</span></li>)}</ul></section>
    <ServiceExperience index={item.parent} slug={item.slug}/><section className="section page-invitation"><h2><AnimatedWords text="Ready to begin?"/><br/><span className="soft-word"><AnimatedWords text="Let’s shape the idea."/></span></h2><PhysicsLink className="pill-button dark" href={projectLink(enquiry)}>Create your project brief <ArrowUpRight size={20}/></PhysicsLink></section></>;
}
