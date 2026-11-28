import { Browser, FlowArrow, Megaphone, FilmSlate } from '@phosphor-icons/react';
import { studioLocations } from '../shared/studio-locations';
import { projects, services } from './content';
import { AnimatedWords, ParallaxImage, RollingLink } from './MotionExperience';
import { PhysicsLink } from './PhysicsControl';
import { PixelReveal } from './PixelReveal';
import { coordinateLabel } from './location-cartography';
import { marketCoordinates } from './market-geography';
import { MarketHeroImage } from './ServiceAreasPage';
import { TorontoReconciliation } from './TorontoReconciliation';
import { marketBriefs, type MarketBrief } from './market-briefs';
import { type Market, withProjectMarket } from './market-index';
import { marketPhotos } from './market-photos';
import { plansFor, priceSummary } from './pricing-data';
import { offeringContact, offeringPath, offerings, pricingPath } from './service-offerings';

const capabilities = [
  { key: 'website', title: 'Website design & development', Icon: Browser },
  { key: 'automation', title: 'Workflow automation', Icon: FlowArrow },
  { key: 'marketing', title: 'Digital marketing', Icon: Megaphone },
  { key: 'animation', title: 'Animation & video', Icon: FilmSlate },
] as const;

function ServiceChoice({ market, brief, capability }: {
  market: Market; brief: MarketBrief; capability: (typeof capabilities)[number];
}) {
  const { key, title, Icon } = capability;
  const useCase = brief.services[key];
  const item = offerings.find(offering => offering.slug === useCase.slug)!;
  const related = useCase.relatedSlug && offerings.find(offering => offering.slug === useCase.relatedSlug);
  const focusedPlan = plansFor(item)[0];
  return <article className="market-service" id={key} aria-labelledby={key + '-heading'}>
    <Icon size={30} weight="regular" aria-hidden="true"/>
    <h3 id={key + '-heading'}>{title}</h3>
    <p>{useCase.text}</p>
    <a className="market-offering-link" href={withProjectMarket(offeringPath(item), market)}>{item.title}</a>
    {market.slug === 'toronto' && key === 'animation' &&
      <a className="market-film-jump location-inline" href="#reconciliation-example">Watch the four-second reconciliation example</a>}
    <div className="market-service-actions">
      <a href={withProjectMarket(pricingPath(services[item.parent].id, item.slug), market)}
        aria-label={'From ' + priceSummary(focusedPlan) + '. Compare ' + item.title + ' packages'}>
        From {priceSummary(focusedPlan)}
      </a>
      <a href={withProjectMarket(offeringContact(item), market)} aria-label={'Brief this service for ' + market.city + ' (' + item.title + ')'}>Brief this service</a>
    </div>
    <details className="market-package">
      <summary>What the starting price includes<span className="sr-only">{' for ' + item.title}</span></summary>
      <dl>
        <dt>Deliverable</dt><dd>{focusedPlan.summary}</dd>
        <dt>Estimated delivery</dt><dd>{focusedPlan.delivery}</dd>
        <dt>Reviews</dt><dd>{focusedPlan.revisions}</dd>
      </dl>
    </details>
    {related && <a className="market-offering-link" href={withProjectMarket(offeringPath(related), market)}>{related.title}</a>}
  </article>;
}

export function MarketPage({ market }: { market: Market }) {
  const brief = marketBriefs[market.slug];
  const photo = marketPhotos[market.slug];
  const point = marketCoordinates[market.slug];
  const project = projects.find(entry => entry.slug === market.caseSlug)!;
  const studio = studioLocations.find(location => location.id === (market.slug === 'new-york' ? 'brooklyn' : market.slug));
  const enquiry = withProjectMarket('/contact/#project-brief', market);
  const animation = market.slug === 'toronto' && offerings.find(item => item.slug === brief.services.animation.slug);

  return <div className="service-area-page">
    <section className="section market-intro city-intro">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <a href="/">Home</a><span>/</span><a href="/service-areas/">Service areas</a><span>/</span><span aria-current="page">{market.city}</span>
      </nav>
      <div className="market-hero"><div className="market-heading">
        <h1><AnimatedWords text="Digital services"/> <strong><AnimatedWords text={'in ' + market.city + '.'}/></strong></h1>
        <p>{market.description}</p>
        <div className="market-actions"><PhysicsLink className="market-button" href={enquiry}>Start a project</PhysicsLink>
          <RollingLink className="location-inline" href="#services">Explore services</RollingLink></div>
      </div><figure className="market-figure">
        {photo ? <>
          <MarketHeroImage slug={market.slug} alt={photo.alt}/>
          <figcaption>Cropped photo by <a href={photo.source}>{photo.author}</a> (<a href={photo.licenseUrl}>{photo.license}</a>)</figcaption>
        </> : <>
          <MarketHeroImage slug={market.slug} atlas alt={'Atlas centered on ' + market.city + ', ' + market.country}/>
          <figcaption>{market.city} city coordinates · {coordinateLabel(point)} · <a href={'https://www.geonames.org/' + point.geoname + '/'}>GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)</figcaption>
        </>}
      </figure></div>
    </section>
    <section className="section market-example" aria-labelledby="example-title">
      <div className="market-example-copy">
        <p className="market-label">Example project brief</p>
        <h2 id="example-title"><AnimatedWords text={brief.headline}/></h2>
        <p>{brief.context}</p><p>{brief.scenario}</p>
        <a className="market-source" href={brief.source.url}>{brief.source.label}</a>
      </div>
      <figure className="market-work">
        <a className="pixel-target" data-cursor="READ" href={withProjectMarket('/case-studies/' + market.caseSlug + '/', market)}>
          <div className="market-project-frame"><ParallaxImage src={project.image} alt={project.alt}/><PixelReveal label="Explore the case study" compact/></div>
          <span className="market-work-caption">{project.name}<small>{project.status === 'concept' ? 'Studio concept' : 'Portfolio project'} / {project.type}</small></span>
        </a>
      </figure>
    </section>
    <section className="section market-services" id="services" aria-labelledby="market-services-heading">
      <h2 id="market-services-heading"><AnimatedWords text={'Services in ' + market.city}/></h2>
      <p className="market-section-copy">Commission a single service or combine them in one brief. Each starting price links to the full package scope.</p>
      <div className="market-service-grid">{capabilities.map(capability =>
        <ServiceChoice key={capability.key} capability={capability} market={market} brief={brief}/>)}</div>
    </section>
    {animation && <TorontoReconciliation enquiry={withProjectMarket(offeringContact(animation), market)}/>}
    <section className="section market-planning" aria-labelledby="planning-title">
      <div><h2 id="planning-title"><AnimatedWords text="Before you brief us"/></h2><h3>{brief.question}</h3><p>{brief.answer}</p></div>
      <div className="market-checklist"><h3>What to send</h3><ul>{brief.checklist.map(item => <li key={item}>{item}</li>)}</ul>
        <a className="market-button" href={enquiry}>Start a project</a></div>
    </section>
    <section className="section market-delivery" aria-label="Working with the studio">
      {studio ? <div><h2>Our {studio.city} studio</h2><a className="location-inline" href={'/locations/#' + studio.id}>View the studio address and directions</a></div>
        : <div><h2>Working with us from {market.city}</h2><p>We work with {market.city} teams remotely. Include your preferred time zone and who will review the work in your project enquiry.</p></div>}
      <a className="location-inline" href="/service-areas/#markets">Browse all service areas</a>
    </section>
  </div>;
}
