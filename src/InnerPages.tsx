import LegalPage from './LegalPage';
import { PixelReveal } from './PixelReveal';
import { ScrollArtwork, ArtImage, projectArt, artSrcSet } from './VisualMedia';
import { PenNib, Code, DeviceMobile, Megaphone, FilmStrip, GameController, Circuitry } from '@phosphor-icons/react';
import { useRef } from "react";
import { motion as m, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Asterisk } from "@phosphor-icons/react";
import { AnimatedWords, useSiteMotion } from "./MotionExperience";
import { PhysicsLink } from "./PhysicsControl";
import { BrandLogo } from "./BrandLogo";
import { projects, services, projectAttribution, projectOrder } from "./content";
import { ExpandedPortfolio, ServiceExperience, SpecialtyPage, MotionFilm, ProjectImage } from "./ShowcaseExperience";
import { newConcepts } from "./showcase-content";
import { completedProjects } from './completed-projects';
import { ProjectMedia, WorkflowConcept } from './ProjectMedia';
import { ConceptIdentity } from './ConceptIdentity';
import ServicesGallery from "./ServicesGallery";
import AboutSection from "./AboutSection";
import ProcessSection from "./ProcessSection";
import FAQSection from "./FAQSection";
import ContactSection from "./ContactSection";
import { contactPath, projectPath, servicePath } from "./routes";
import type { Page } from "./routes";
import PricingPage, { OfferingDirectory, OfferingPage } from './CatalogPages';
import { offeringContact, offeringLink, offeringPath, offerings } from './service-offerings';
import LocationsPage, { ContactLocations } from './LocationsPage';
import ServiceAreasPage from './ServiceAreasPage';
import { MarketPage } from './MarketPage';
import { markets } from './market-index';
import { useProjectLink } from './project-market-links';
import { cityNames, studioLocationSummary } from '../shared/studio-locations';
import InteractiveBrand from './InteractiveBrand';
import ResourcesPage, { EnquiryHandoffArticle, ExplainerBriefArticle } from './ResourcesPage';
import FirstWorkflowArticle from './FirstWorkflowArticle';
import RegionalLaunchArticle from './RegionalLaunchArticle';
import GameHudHandoffArticle from './GameHudHandoffArticle';
import GtmEngineeringArticle from './GtmEngineeringArticle';
import WebsiteRedesignHandoverArticle from './WebsiteRedesignHandoverArticle';
import TourismWebsiteArticle from './TourismWebsiteArticle';
import SportsClubWebsiteArticle from './SportsClubWebsiteArticle';

function PageHeading({ first, second, body, ready }: { first: string; second: string; body: string; ready: boolean }) {
  return <section className="inner-hero section">
    <h1><AnimatedWords text={first} play={ready}/><br/><span className="soft-word"><AnimatedWords text={second} play={ready}/></span></h1>
    <div className="inner-hero-bottom"><BrandLogo symbolOnly tone="blue" animated/><p className="inner-lede">{body}</p></div>
  </section>;
}

function ImageStage({ src, alt, logo = false, eager = false, srcSet, position, preserveFrame = false }: { src: string; alt: string; logo?: boolean; eager?: boolean; srcSet?: string; position?: string; preserveFrame?:boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const enabled = useSiteMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  return <div ref={ref} className={`inner-image-stage ${logo ? "is-logo" : ""} ${preserveFrame?'is-site-capture':''}`}>
    <m.img src={src} srcSet={srcSet} sizes={srcSet ? "(max-width: 800px) 100vw, 92vw" : undefined} alt={alt} width="3840" height="2160" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" style={{ y: enabled && !preserveFrame ? y : 0, scale: enabled && !logo && !preserveFrame ? 1.14 : 1, objectPosition:position }}/>
  </div>;
}

function ProjectInvitation({
  href = contactPath(),
  label = "Plan your project",
  title = "Your next big idea.",
  second = "Let’s make it happen.",
}: { href?: string; label?: string; title?: string; second?: string }) {
  const projectLink=useProjectLink();
  return <section className="section page-invitation">
    <h2><AnimatedWords text={title}/><br/><span className="soft-word"><AnimatedWords text={second}/></span></h2>
    <PhysicsLink href={projectLink(href)} className="pill-button dark">{label} <ArrowUpRight size={20}/></PhysicsLink>
  </section>;
}

const projectServices = [[0, 1], [0, 1], [4, 5, 3], [0, 1, 4], ...newConcepts.map(p=>p.related), ...completedProjects.map(p=>p.related)];
const conceptNotes = [
  { challenge: "Make everyday listening feel like a personal statement. The concept asks how a new audio brand could stand out through a recognisable identity, without relying on a long list of technical claims.", application: "A bold packaging direction gives the product a clear presence on a shelf or a screen. The same typography, palette and image language carry into merchandise, campaign layouts and a proposed digital storefront.", takeaway: "One confident visual system, from the first impression to the product in your hands." },
  { challenge: "Create a skincare direction that makes choosing feel simple. The brief explores how restraint, useful product information and tactile materials could bring clarity to a crowded category.", application: "A packaging family and storefront direction share generous spacing and a clear hierarchy. Silver and chalk-white materials create continuity between the physical product and its digital presentation.", takeaway: "A calm, coherent identity that gives the product room to speak." },
  { challenge: "Turn the energy of gaming into a visual world people would want to enter. The concept explores a campaign that feels expressive across static images, motion and interactive touchpoints.", application: "The art direction establishes a language for campaign graphics, proposed motion sequences and interactive experiences. These are exploratory directions; they are not presented as a shipped game or measured campaign.", takeaway: "A visual invitation to participate, built around the energy of play." },
  { challenge: "Connect a broad creative and technology offering through one recognisable identity. The supplied circuit-inspired N and custom wordmark provide the starting point for the NasyrTech experience.", application: "The original mark appears in the opening animation, site navigation, editorial sections and dimensional footer. Royal blue, Archivo typography and repeatable motion connect the identity across the website.", takeaway: "A consistent digital identity with movement built into its expression." },
  ...newConcepts.map(({challenge,application,takeaway})=>({challenge,application,takeaway})),
  ...completedProjects.map(({challenge,application,takeaway})=>({challenge,application,takeaway})),
];


function ServicesPage({ ready }: { ready: boolean }) {
  return <>
    <PageHeading first="Big picture." second="Every little detail." body="Branding, development, marketing and AI. Seven connected disciplines, shaped around the things your business needs next." ready={ready}/>
    <ServicesGallery heading={false}/>
    <OfferingDirectory/><p className="section service-locations-note">Working with NasyrTech from your city? <a className="location-inline" href="/service-areas/">Browse service areas</a> for local project examples and packages, or <a className="location-inline" href="/locations/">find a studio address</a>.</p><FAQSection/><ProjectInvitation/>
  </>;
}

const disciplineIcons=[PenNib,Code,DeviceMobile,Megaphone,FilmStrip,GameController,Circuitry];
function ServicePage({ index, ready }: { index: number; ready: boolean }) {
  const projectLink=useProjectLink();
  const service = services[index], DisciplineIcon=disciplineIcons[index];
  const next = services[(index + 1) % services.length];
  return <>
    <section className="section service-page-hero">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href={projectLink("/services/")}>Services</a><span>/</span><span aria-current="page">{service.title}</span></nav>
      <h1><AnimatedWords text={service.title} play={ready}/><span className="blue-word">.</span></h1>
      <div className="service-hero-grid"><p className="inner-lede">{service.description}</p><PhysicsLink href={projectLink(contactPath(service.id))} className="pill-button dark">Plan a project <ArrowUpRight size={20}/></PhysicsLink></div>
      <div className="service-page-photo"><ImageStage src={`/images/services/${service.image}-1440.webp`} srcSet={[720,1440,2560,3840].map(w=>`/images/services/${service.image}-${w}.webp ${w}w`).join(", ")} alt={service.alt} position={service.position} eager/></div>
    </section>
    <section className="section service-scope"><div><h2><AnimatedWords text="What we"/><br/><span className="soft-word"><AnimatedWords text="can create."/></span></h2><p>{service.preview}</p></div><div className="scope-groups">{service.groups.map(group=><div className="scope-group" key={group.title}><DisciplineIcon size={30} weight="light" aria-hidden="true"/><h3><AnimatedWords text={group.title}/></h3><ul>{group.items.map(item=><li key={item}><a href={projectLink(offeringLink(service.id,item))}>{item}<ArrowUpRight size={14}/></a></li>)}</ul></div>)}</div></section>
    <ServiceExperience index={index}/>
    <ProjectInvitation href={contactPath(service.id)}/>
    <section className="section related-direction"><a href={projectLink(servicePath(next.id))}><h2><AnimatedWords text={next.title}/></h2><ArrowUpRight size={40}/></a><a className="text-link" href={projectLink("/services/")}>View all services <ArrowUpRight size={18}/></a></section>
  </>;
}

function CasesPage({ ready }: { ready: boolean }) {
  const projectLink = useProjectLink();
  return <>
    <PageHeading first="Behind the work." second="Inside the thinking." body="From the first question to a finished experience. Explore websites, apps, games and animation work, alongside our original brand and AI concept studies." ready={ready}/>
    <section className="section case-index" aria-label="Case studies">{projectOrder().map(index=>{const project=projects[index];return <a key={project.name} href={projectLink(projectPath(index))} className="case-index-row pixel-target" data-cursor="READ"><div className="case-index-image"><ProjectImage index={index}/><PixelReveal label={project.status==='completed'?'Explore the project.':'Explore the concept.'}/></div><div className="case-index-copy"><h2><AnimatedWords text={project.name}/></h2><p className="case-category">{project.type}</p><p className="case-index-description">{project.description}</p><span className="case-read">{project.status==='completed'?'Explore the case study':'Explore the concept'} <ArrowUpRight size={22}/></span>{project.status!=='completed'&&<span className="concept-label">{projectAttribution(index)}{project.year&&` / ${project.year}`}</span>}</div></a>;})}</section>
    <ProjectInvitation/>
  </>;
}

function CasePage({ index, ready }: { index:number; ready:boolean }) {
  const projectLink = useProjectLink();
  const project=projects[index], notes=project.challenge?{challenge:project.challenge,application:project.application,takeaway:project.takeaway}:conceptNotes[index], next=(index+1)%projects.length;
  const completed=project.status==='completed';
  const gameInterface = project.slug === 'boddle' ? offerings.find(item => item.slug === 'game-ui-ux') : undefined;
  return <>
    <section className="section case-page-hero">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href={projectLink("/case-studies/")}>Case studies</a><span>/</span><span aria-current="page">{project.name}</span></nav>
      <div className="case-title-row"><h1><AnimatedWords text={project.name} play={ready}/></h1><p>{project.description}</p></div>
      <div className="case-meta"><span>{project.type}</span><span>{projectAttribution(index)}</span>{project.year&&<span>{project.year}</span>}</div>
      {project.liveUrl&&<div className="case-live-link"><PhysicsLink href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="text-link">Explore the live website <ArrowUpRight size={22}/><span className="sr-only"> (opens in a new tab)</span></PhysicsLink><span>{new URL(project.liveUrl).hostname}</span></div>}
    </section>
    {project.websiteMedia||project.embedVideoId?<ProjectMedia key={project.name} project={project}/>:<div className="case-cover"><ImageStage src={project.image} alt={project.alt} srcSet={artSrcSet(projectArt[index])} preserveFrame={completed||Boolean(project.workflow)} eager/></div>}
    <section className="section case-narrative"><aside><h2><AnimatedWords text="The brief."/></h2><p>{project.brief || (index===3?"Our own identity, brought into the digital experience.":"An independent exploration of what a brand could become.")}</p><div className="case-tags">{project.tags.map(tag=><span key={tag}>{tag}</span>)}</div></aside><div><p className="case-lead">{project.body[0]}</p><p>{notes.challenge}</p><h2><AnimatedWords text="The direction."/></h2><p>{project.body[1]}</p><h2><AnimatedWords text={completed?"The delivery.":"The application."}/></h2><p>{notes.application}</p><p className="case-disclosure">{project.body[2]}</p></div></section>
    <ConceptIdentity index={index}/>
    {project.workflow&&<WorkflowConcept kind={project.workflow}/>}
    {project.gallery && <section className="section completed-project-gallery" aria-labelledby="project-gallery-title">
      <div className="section-intro">
        <h2 id="project-gallery-title"><AnimatedWords text="The work."/><br/><span className="soft-word"><AnimatedWords text="In focus."/></span></h2>
        <p>
          Actual published project imagery.<br/>
          {project.sourceUrl && <a href={project.sourceUrl} target="_blank" rel="noopener noreferrer">
            Explore the source <ArrowUpRight size={15}/>
          </a>}
        </p>
      </div>
      <div className="completed-gallery-grid">{project.gallery.map(item=><figure key={item.art}>{item.identity?<div className="completed-identity-frame"><ArtImage name={item.art}/></div>:<ScrollArtwork name={item.art}/>}<figcaption><h3><AnimatedWords text={item.title}/></h3><p>{item.copy}</p></figcaption></figure>)}</div>
      {gameInterface && <p className="case-live-link">
        <a className="text-link" href={projectLink(offeringPath(gameInterface) + "#game-interface-brief")}>Explore the Game UI/UX design brief <ArrowUpRight size={18} aria-hidden="true"/></a>
      </p>}
    </section>}
    {project.film&&<section className="section completed-project-film" aria-label={`${project.name} website footage`}><MotionFilm film={project.film}/><p className="visual-caption">{project.filmCaption}</p></section>}
    {(index===0||index===2||index===9)&&<section className="case-extra-media" aria-label="Original concept motion showcase"><MotionFilm film={index===0?"product":"studio"}/></section>}
    <section className="section case-takeaway"><Asterisk size={54} weight="bold" aria-hidden="true"/><h2><AnimatedWords text={notes.takeaway!}/></h2></section>
    <section className="section case-service-links"><h2><AnimatedWords text="Connect the disciplines."/></h2><div>{(project.related||projectServices[index]).map(i=><a className="directory-row pixel-target" key={services[i].id} href={projectLink(servicePath(services[i].id))}><h3>{services[i].title}</h3><ArrowUpRight size={24}/><PixelReveal compact label="Explore this service."/></a>)}</div></section>
    {gameInterface
      ? <ProjectInvitation title="Have a game interface" second="in mind?" href={offeringContact(gameInterface)} label="Brief a game interface"/>
      : <ProjectInvitation title="A direction for your brand." second="A place to begin."/>}
    <a className="next-case section pixel-target" href={projectLink(projectPath(next))}><div><h2><AnimatedWords text={projects[next].name}/></h2><span>Explore the next project</span><p>{projects[next].description}</p></div><span className="next-case-media"><ProjectImage index={next}/><PixelReveal compact label={projects[next].status==='completed'?'Explore the project.':'Explore the concept.'}/></span><ArrowUpRight size={42}/></a>
  </>;
}

function AboutPage({ ready }: { ready:boolean }) {
  return <>
    <PageHeading first="Independent minds." second="Shared ambition." body="We’re NasyrTech. A creative and technology studio bringing thoughtful design and technical craft to the same table." ready={ready}/>
    <section className="section studio-visual"><ScrollArtwork name="nasyrtech-studio"/><p className="visual-caption">NasyrTech, imagined in space. A brand-environment concept.</p></section><section className="section studio-introduction"><ScrollArtwork name="nasyrtech-stationery" className="studio-brand-art"/><div><h2><AnimatedWords text="One studio."/><br/><span className="soft-word"><AnimatedWords text="Connected thinking."/></span></h2><p>A brand is more than what it looks like. It’s the way a website works, the story a film tells, the conversation a campaign starts and the time a better workflow gives back.</p><p>Our services bring those pieces together. {studioLocationSummary} Find our <a className="location-inline" href="/locations/">addresses in {cityNames}</a>, or work with us remotely.</p><PhysicsLink href="/services/" className="text-link">Explore what we do <ArrowUpRight size={20}/></PhysicsLink></div></section>
    <section className="section brand-world" aria-labelledby="brand-world-title"><div className="section-intro"><h2 id="brand-world-title"><AnimatedWords text="Our identity."/><br/><span className="soft-word"><AnimatedWords text="In every detail."/></span></h2><p>A circuit-inspired mark. A confident blue.<br/>One unmistakable NasyrTech.</p></div><div className="brand-world-grid"><figure><ScrollArtwork name="nasyrtech-merch"/><figcaption><h3><AnimatedWords text="A little studio spirit."/></h3><p>Our identity takes shape in everyday objects: tactile cotton, embroidered details and a signature worth carrying.</p></figcaption></figure><figure><ScrollArtwork name="nasyrtech-packaging"/><figcaption><h3><AnimatedWords text="The first impression."/></h3><p>From the first reveal to the smallest finish, packaging and print share the same attention to material, proportion and clarity.</p></figcaption></figure></div><div className="brand-signature"><InteractiveBrand/><p>Ideas. Identity. Impact.</p><a className="text-link" href="/case-studies/nasyrtech/">Explore our identity study <ArrowUpRight size={20}/></a></div><p className="visual-caption">Original NasyrTech brand-application concepts, created with our supplied logo.</p></section>
    <AboutSection standalone/>
    <ProcessSection/>
    <section className="section studio-collaboration"><h2><AnimatedWords text="Good work starts"/><br/><span className="soft-word"><AnimatedWords text="with a conversation."/></span></h2><div><p>You bring the context: your audience, ambition and the things that need to work better. We bring questions, creative directions and a practical plan for making the right thing.</p><p>Scope, deliverables and feedback points are agreed together. The result should feel like your business, with a clear path from first idea to final handover.</p><PhysicsLink className="pill-button" href="/contact/">Plan your next chapter <ArrowUpRight size={20}/></PhysicsLink></div></section>
  </>;
}

export default function InnerPages({page,ready}:{page:Page;ready:boolean}) {
  const projectLink=useProjectLink();
  if(page.kind==='privacy'||page.kind==='terms')return <LegalPage kind={page.kind} ready={ready}/>;
  if(page.kind==='resources')return <ResourcesPage/>;
  if(page.path==='/resources/regional-launch-checklist/')return <RegionalLaunchArticle/>;
  if(page.path==='/resources/game-hud-handoff/')return <GameHudHandoffArticle/>;
  if(page.path==='/resources/gtm-engineering-sales-sequences/')return <GtmEngineeringArticle/>;
  if(page.path==='/resources/website-redesign-handover/')return <WebsiteRedesignHandoverArticle/>;
  if(page.path==='/resources/tourism-website-redesign/')return <TourismWebsiteArticle/>;
  if(page.path==='/resources/sports-club-website-redesign/')return <SportsClubWebsiteArticle/>;
  if(page.kind==='resource-article')return page.path==='/resources/choose-first-workflow-automation/' ? <FirstWorkflowArticle/> : page.path==='/resources/animated-explainer-brief/' ? <ExplainerBriefArticle/> : <EnquiryHandoffArticle/>;
  if(page.kind==='locations')return <LocationsPage/>;
  if(page.kind==='service-areas')return <ServiceAreasPage/>;
  if(page.kind==='market')return <MarketPage market={markets[page.index!]}/>;
  if(page.kind==='pricing')return <PricingPage ready={ready}/>;
  if(page.kind==='offering')return <OfferingPage index={page.index!} ready={ready}/>;
  if(page.kind==="services")return <ServicesPage ready={ready}/>;
  if(page.kind==="service")return <ServicePage index={page.index!} ready={ready}/>;
  if(page.kind==="portfolio")return <ExpandedPortfolio ready={ready}/>;
  if(page.kind==="specialty")return <SpecialtyPage index={page.index!} ready={ready}/>;
  if(page.kind==="cases")return <CasesPage ready={ready}/>;
  if(page.kind==="case")return <CasePage index={page.index!} ready={ready}/>;
  if(page.kind==="about")return <AboutPage ready={ready}/>;
  if(page.kind==="contact")return <><ContactSection standalone ready={ready}/><ContactLocations/><section className="section contact-art"><ScrollArtwork name="studio"/></section><section className="section contact-next"><h2><AnimatedWords text="A clear place to start."/></h2><div><p>Choose the services you need, describe your idea and send your enquiry. Our team can review your details and help you decide what comes next.</p><p>Looking for a conversation? The studio assistant can also collect a meeting request for our team.</p><a className="text-link" href={projectLink("/services/")}>Not sure where to begin? Explore our services <ArrowUpRight size={20}/></a></div></section><FAQSection/></>;
  return <><PageHeading first="A different direction." second="This page isn’t here." body="The page may have moved, or the address may be incomplete. The studio, services and portfolio are ready to explore." ready={ready}/><div className="section not-found-actions"><PhysicsLink href="/" className="pill-button dark"><ArrowLeft size={19}/>Back to the homepage</PhysicsLink><PhysicsLink href="/services/" className="pill-button">Explore services <ArrowUpRight size={19}/></PhysicsLink></div></>;
}

