// Build-only publication model. Astro owns writing the documents; no old dist,
// Vite page template, fetch, git history or rebuild timestamp is an input.
import { projects, services } from '../src/content.ts';
import { caseStudyDetails } from '../src/case-study-details.ts';
import { pages, origin, servicePath } from '../src/routes.ts';
import { offerings, offeringLink } from '../src/service-offerings.ts';
import { plansFor } from '../src/pricing-data.ts';
import { specialties } from '../src/showcase-content.ts';
import { clutchProfileUrl, socialProfiles } from '../src/social-links.ts';
import { studioContact, studioLocations, studioLocationRoles, studioLocationSummary, serviceMarkets, mapUrl } from '../shared/studio-locations.ts';
import { markets, marketPath } from '../src/market-index.ts';

const places = studioLocations.map(location => ({
  '@type': 'Place', '@id': `${origin}/locations/#${location.id}`, name: `NasyrTech – ${location.city}`,
  url: `${origin}/locations/#${location.id}`, hasMap: mapUrl(location), description: studioLocationRoles[location.id],
  address: {
    '@type': 'PostalAddress', streetAddress: location.street.join(', '), addressLocality: location.city,
    addressRegion: location.regionCode, addressCountry: location.countryCode,
    ...(location.postalCode ? {postalCode: location.postalCode} : {}),
  },
}));
const areaServed = serviceMarkets.map(name => ({'@type':'Country', name}));
const marketList = {
  '@type': 'ItemList', name: 'Digital services by city', numberOfItems: markets.length,
  itemListElement: markets.map((market, index) => ({
    '@type': 'ListItem', position: index + 1,
    item: {'@type': 'WebPage', '@id': origin + marketPath(market.slug), url: origin + marketPath(market.slug), name: market.city},
  })),
};
const organization = {
  "@context": "https://schema.org", "@type": "Organization", "@id": `${origin}/#organization`,
  name: "NasyrTech", url: `${origin}/`, email: studioContact.email, telephone: studioContact.telephone,
  address: places.map(place => place.address), location: places, areaServed,
  contactPoint: { "@type": "ContactPoint", contactType: "sales", email: studioContact.email, telephone: studioContact.telephone, url: `${origin}/contact/` }, logo: `${origin}/images/nasyrtech-logo.png`, sameAs: [...socialProfiles.map(profile => profile.url), 'https://x.com/NasyrTech', clutchProfileUrl],
  description: `Creative digital agency for branding, websites, apps, games, animation, marketing and custom AI automation. ${studioLocationSummary}`,
  hasOfferCatalog: { "@type": "OfferCatalog", name: "NasyrTech services", itemListElement: services.map(service => ({
    "@type": "OfferCatalog", name: service.title, url: `${origin}/services/${service.id}/`, itemListElement: service.items.map(name => ({
      "@type": "Offer", itemOffered: { "@type": "Service", name, url:origin+offeringLink(service.id,name), provider: { "@id": `${origin}/#organization` } }
    }))
  })) }
};
const packageOffers = item => plansFor(item).map(plan => ({
  '@type':'Offer', name:`${item.title} — ${plan.name}`, price:plan.price, priceCurrency:plan.currency,
  description:[plan.summary,...plan.features,plan.revisions,plan.note].join('. '),
  url:`${origin}/pricing/?category=${services[item.parent].id}&service=${item.slug}#packages`,
  priceSpecification:{'@type':'UnitPriceSpecification',price:plan.price,priceCurrency:plan.currency,unitText:plan.billing==='month'?'month':plan.billing==='setup'?'one-time setup':'project'},
  seller:{'@id':`${origin}/#organization`},
}));

export function headFor(page) {
  const specificOffering=offerings.find(item=>page.path===`/services/${item.slug}/`);
  const market = page.kind === 'market' ? markets[page.index] : undefined;
  const caseProject = page.kind === 'case' ? projects[page.index] : undefined;
  const film = caseProject?.clientFilm;
  const isBoddleCase = page.path === '/case-studies/boddle/';
  const schema = page.kind === "home" ? organization : {
    "@context": "https://schema.org",
    "@type": page.kind === "about" ? "AboutPage" : page.kind === "contact" ? "ContactPage" : ["portfolio","cases","services","pricing","locations","service-areas","resources"].includes(page.kind) ? "CollectionPage" : "WebPage",
    "@id": origin + page.path, url: origin + page.path, name: page.title, description: page.description,
    isPartOf: { "@type": "WebSite", "@id": `${origin}/#website`, name: "NasyrTech", url: `${origin}/` },
    ...(page.kind === 'locations' ? {mainEntity: {'@type':'ItemList', name:'NasyrTech studio addresses', numberOfItems:places.length, itemListElement:places.map((item, index) => ({'@type':'ListItem', position:index+1, item}))}} : {}),
    ...(page.kind === 'service-areas' ? {mainEntity: marketList} : {}),
    ...(page.kind === 'resource-article' ? {mainEntity:{'@type':'Article',headline:page.articleHeadline ?? (page.path === '/resources/choose-first-workflow-automation/' ? 'Which workflow should a small business automate first?' : page.path === '/resources/animated-explainer-brief/' ? 'Plan an animated explainer that gets to the point' : 'How to stop website enquiries falling between the cracks'),description:page.description,image:origin+page.image,datePublished:page.articleDate ?? '2026-11-21',dateModified:page.articleModified ?? page.articleDate ?? '2026-11-21',author:{'@id':`${origin}/#organization`},publisher:{'@id':`${origin}/#organization`},mainEntityOfPage:origin+page.path}} : {}),
    ...(market ? {mainEntity: {
      '@type': 'Service', name: `Digital agency services for ${market.city}`,
      description: page.description, url: origin + page.path,
      serviceType: ['Web design and development', 'Workflow automation', 'Digital marketing', 'Animation and video'],
      provider: {'@id': `${origin}/#organization`},
      areaServed: {'@type': 'City', name: market.city, containedInPlace: {'@type': 'Country', name: market.country}},
    }} : {}),
    ...(page.kind === 'contact' || page.kind === 'about' ? {about:{'@id':`${origin}/#organization`}} : {}),
    ...(page.kind === 'pricing' ? {mainEntity:{'@type':'OfferCatalog',name:'NasyrTech USD service packages',itemListElement:offerings.map(item=>({'@type':'OfferCatalog',name:item.title,url:`${origin}/services/${item.slug}/`,itemListElement:packageOffers(item)}))}} : {}),
    ...(page.kind === "service" ? { mainEntity: { "@type": "Service", name: services[page.index].title, description: services[page.index].description, serviceType: services[page.index].items, provider: { "@id": `${origin}/#organization` } } } : {}),
    ...(page.kind === "specialty" ? { mainEntity: { "@type":"Service", name:specialties[page.index].title, description:specialties[page.index].intro, serviceType:specialties[page.index].focus, provider:{"@id":`${origin}/#organization`} } } : {}),
    ...(page.kind === 'offering' ? {mainEntity:{'@type':'Service',name:offerings[page.index].title,description:offerings[page.index].intro,serviceType:offerings[page.index].scope,provider:{'@id':`${origin}/#organization`},areaServed}} : {}),
    ...(page.kind === "case" ? { mainEntity: {
      "@type": "CreativeWork", name: isBoddleCase ? 'Boddle educational game case study' : page.title.split(" | ")[0].split(" — ")[0],
      description: page.description, image: origin + page.image, creator: { "@id": `${origin}/#organization` },
      creativeWorkStatus: page.projectStatus || "Concept study",
      ...(film ? {video:{'@type':'VideoObject', name:film.label, description:film.description,
        thumbnailUrl:origin+film.poster, contentUrl:origin+film.src, duration:film.duration, uploadDate:'2026-12-03T00:00:00+05:00'}} : {}),
      ...(isBoddleCase ? {url: origin + page.path, about: {'@type':'VideoGame', name:'Boddle', url:page.liveUrl}} : caseProject?.clientFilm || ['beautyline','tesla-cybertruck','cobra-kai'].includes(caseProject?.slug) ? {url:origin+page.path,...(page.liveUrl?{about:{'@type':'WebSite',name:caseProject.name,url:page.liveUrl}}:{})} : page.liveUrl ? {url:page.liveUrl} : {}),
    } } : {}),
  };
  if (schema.mainEntity?.['@type'] === 'Service' && !schema.mainEntity.areaServed) schema.mainEntity.areaServed = areaServed;
  if(specificOffering&&schema.mainEntity) schema.mainEntity.offers=packageOffers(specificOffering);
  // Describe the same real route hierarchy used by navigation; no synthetic locations.
  const website = { "@context": "https://schema.org", "@type": "WebSite", "@id": `${origin}/#website`, url: `${origin}/`, name: "NasyrTech", publisher: { "@id": `${origin}/#organization` } };
  const { hasOfferCatalog, ...organizationIdentity } = organization;
  const additional = page.kind === "home" ? [website] : page.kind === "not-found" ? [] : [organizationIdentity];
  if (page.kind !== "home" && page.kind !== "not-found") {
    const detail = page.kind === 'specialty' ? specialties[page.index] : page.kind === 'offering' ? offerings[page.index] : undefined;
    const crumbs = page.kind === 'specialty' ? [] : [{name: "Home", path: "/"}];
    if (page.path.startsWith("/services/") && page.path !== "/services/") crumbs.push({name: "Services", path: "/services/"});
    if (detail) {
      const family = services[detail.parent];
      crumbs.push({name: family.title, path: servicePath(family.id)});
    }
    if (page.kind === "case") crumbs.push({name: "Case studies", path: "/case-studies/"});
    if (page.kind === "resource-article") crumbs.push({name: "Resources", path: "/resources/"});
    if (market) crumbs.push({name: 'Service areas', path: '/service-areas/'});
    const directoryNames = {locations: "Locations", "service-areas": "Service areas"};
    const name = detail?.title ?? market?.city ?? directoryNames[page.kind] ?? page.title.split(" | ")[0];
    crumbs.push({name, path: page.path});
    additional.push({"@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((crumb, index) => ({"@type": "ListItem", position: index + 1, name: crumb.name, item: origin + crumb.path}))});
  }
  const title = page.title, description = page.description, canonical = origin + page.path;
  const image = origin + (page.image || '/images/generated/nasyrtech-stationery-1440.webp');
  const imageAlt = page.imageAlt || 'NasyrTech’s blue studio stationery and circuit-inspired identity';
  const social = { title, description, url: canonical, image, 'image:alt': imageAlt };
  const twitter = ['locations', 'service-areas', 'market', 'contact', 'resources', 'resource-article'].includes(page.kind)
    ? { 'twitter:title': title, 'twitter:description': description, 'twitter:image': image, 'twitter:image:alt': imageAlt } : {};
  return { title, description, canonical, social, twitter, schemas: [schema, ...additional],
    verification: page.kind === 'home' ? siteVerification : {}, noindex: page.kind === 'not-found' };
}

const siteVerification = {"google-site-verification": "yXYPdtVMEP1OOKLcjRN1HWGfbQjhjI6qth5n3OWbWe0", "msvalidate.01": "5F44C510B44D218C215EE646F305CBE6"};
export const noscriptCSS = ".service-gallery,.hero-motion,.menu-trigger,.cursor-effect,.creative-ticker,.capability-reel,#project-brief{display:none!important}.service-gallery-detail{padding-bottom:36px;border-bottom:1px solid #d6d6d1}";
export const jsonLD = value => JSON.stringify(value).replace(/</g, "\\u003c");

// Use the date of a material page edit. A rebuild alone does not change it.
const contentUpdates = new Map([
  ...Object.keys(caseStudyDetails).map(slug => [`/case-studies/${slug}/`, '2026-12-04']),
  ['/case-studies/wildkard/', '2026-12-07'],
  ['/case-studies/', '2026-12-07'],
  ['/portfolio/', '2026-12-07'],
  ['/labs/', '2026-12-04'],
  ['/', '2026-11-22'],
  ['/about/', '2026-11-22'],
  ['/contact/', '2026-12-03'],
  ['/locations/', '2026-11-22'],
  ['/privacy-policy/', '2026-12-03'],
  ['/terms-and-conditions/', '2026-11-20'],
  ['/services/workflow-automation/', '2026-11-20'],
  ['/services/ai-automation/', '2026-11-20'],
  ['/resources/', '2026-12-11'],
  ['/resources/football-ticketing-website-design/', '2026-11-29'],
  ['/resources/regional-launch-checklist/', '2026-11-22'],
  ['/resources/game-hud-handoff/', '2026-11-22'],
  ['/resources/gtm-engineering-sales-sequences/', '2026-11-22'],
  ['/resources/gtm-engineering-project-scope/', '2026-11-29'],
  ['/resources/website-redesign-handover/', '2026-11-22'],
  ['/resources/tourism-website-redesign/', '2026-11-24'],
  ['/resources/sports-club-website-redesign/', '2026-11-29'],
  ['/services/website-design/', '2026-11-22'],
  ['/services/go-to-market/', '2026-11-22'],
  ['/resources/website-enquiry-handoff/', '2026-11-21'],
  ['/resources/animated-explainer-brief/', '2026-11-21'],
  ['/resources/choose-first-workflow-automation/', '2026-12-11'],
]);
// List selected editorial images already rendered on the canonical page.
// Keep recurring card art, footer assets and responsive variants out.
const sitemapImages = new Map([
  ['/case-studies/boddle/', [
    '/images/projects/boddle-hero-800.webp',
    '/images/projects/boddle-game-1029.webp',
    '/images/projects/boddle-world-1200.webp',
  ]],
  ['/case-studies/microsoft-onenote/', [
    '/images/projects/onenote-notebook.webp',
    '/images/projects/onenote-detail.webp',
  ]],
  ['/resources/3d-airline-seat-map/', [
    '/images/emirates-seat-experience/seat-view.webp',
    '/images/emirates-seat-experience/cabin-plan.webp',
  ]],
  ['/resources/workflow-automation-quote-checklist/', [
    '/images/resources/automation-quote-comparison.webp',
    '/images/resources/automation-quote-review-flow.svg',
  ]],
  ['/services/3d-explainer-videos/', [
    '/images/projects/onenote-explainer.webp',
    '/images/projects/film-philips-1280.webp',
  ]],
]);

export const sitemap = (entries, includeImages = false) => {
  const urls = entries.map(({path, kind, articleModified, articleDate}) => {
    // A guide's explicit editorial revision takes precedence over the older sitemap date.
    const date = articleModified ?? contentUpdates.get(path) ??
      (kind === 'resource-article' ? articleDate : undefined);
    const lastmod = date ? `<lastmod>${date}</lastmod>` : '';
    const images = includeImages ? sitemapImages.get(path) ?? [] : [];
    const imageEntries = images.map(image => `<image:image><image:loc>${origin + image}</image:loc></image:image>`).join('');
    return `  <url><loc>${origin + path}</loc>${lastmod}${imageEntries}</url>`;
  });
  const imageNamespace = includeImages ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${imageNamespace}>\n${urls.join("\n")}\n</urlset>\n`;
};

export const publications = {
  'sitemap.xml': () => sitemap(pages, true),
  'service-areas-sitemap.xml': () => sitemap(pages.filter(page => page.kind === 'service-areas' || page.kind === 'market')),
  'services-sitemap.xml': () => sitemap(pages.filter(page => page.path.startsWith('/services/'))),
  'route-manifest.json': () => JSON.stringify(pages.map(({ path, title, kind }) => ({ path, title, kind })), null, 2),
};
