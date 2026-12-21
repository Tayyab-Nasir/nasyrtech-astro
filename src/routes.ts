import { specialties } from "./showcase-content";
import { projects, services } from "./content";
import { cityNames } from '../shared/studio-locations';
import { offerings } from './service-offerings';
import { marketPath, markets } from './market-index';
import { marketPhotos } from './market-photos';
import { ticketingGuideModified, ticketingGuidePath, ticketingGuideTitle } from './matchday-content';
import { burgerLabProject } from './burger-lab';

export const origin = "https://www.nasyrtech.com";
export const navigation = [
  { label: "The studio", href: "/about/" },
  { label: "Services", href: "/services/" },
  { label: "Pricing", href: "/pricing/" },
  { label: "Portfolio", href: "/portfolio/" },
  { label: "Case studies", href: "/case-studies/" },
];
export const projectSlugs = projects.map(project => project.slug);
export function projectIndex(slug: string) {
  const index = projectSlugs.indexOf(slug);
  if (index < 0) throw new Error('Unknown project: ' + slug);
  return index;
}
export const projectPath = (index: number) => `/case-studies/${projectSlugs[index]}/`;
export const servicePath = (id: string) => `/services/${id}/`;
export const contactPath = (id?: string) => id ? `/contact/?service=${encodeURIComponent(id)}#project-brief` : "/contact/";

const marketSearchTitles = new Map([
  ['toronto', 'Toronto Web Design & AI Automation | NasyrTech'],
  ['dubai', 'Dubai Web Design & AI Automation | NasyrTech'],
  ['abu-dhabi', 'Abu Dhabi Web Design for Visitor Experiences | NasyrTech'],
  ['new-york', 'NYC Web Design & AI Automation | NasyrTech'],
  ['dallas', 'Dallas Showroom Web Design & Product Animation | NasyrTech'],
]);
const marketSearchDescriptions = new Map([
  ['toronto', 'Scope a Toronto website or automation project with NasyrTech. Review deliverables, project examples and handover requirements before requesting a quote.'],
  ['new-york', 'Plan a New York City website or workflow automation project. Explore NasyrTech services, project examples and a clear path from your brief to a scoped quote.'],
  ['dubai', 'Plan Dubai website, automation and creative projects with NasyrTech. Use the Arabic and English WhatsApp-to-CRM handoff checklist for a sales pilot.'],
]);
const serviceSearchTitles = new Map([
  ['websites-ecommerce', 'Website & E-commerce Development | NasyrTech'],
]);
const serviceSearchDescriptions = new Map([
  ['websites-ecommerce', 'Plan a business website or Shopify store with clear user journeys, responsive layouts and product content. Compare scope and request a project quote.'],
]);
const specialtySearch = new Map([
  ['3d-product-animation', {
    title: '3D Product Animation from CAD | NasyrTech',
    description: 'Plan a 3D product demo from CAD or approved references. See what to supply, compare film and cutdown packages, and download a 30-second shot brief.',
  }],
]);
const offeringSearchTitles = new Map([
  ["ugc-ad-creative", "UGC Ad Creative & Editing | NasyrTech"],
  ['website-design', 'Custom Website Design & Development | NasyrTech'],
  ['walmart-store-design', 'Walmart Brand Shop & Listing Design | NasyrTech'],
  ['ebay-store-design', 'eBay Store Design & Listing Setup | NasyrTech'],
  ['go-to-market', 'Go-to-Market Strategy & Launch Planning | NasyrTech'],
  ['lead-generation', 'Lead Generation Services | NasyrTech'],
  ['game-prototypes', 'Game Prototypes & Interactive Testing | NasyrTech'],
  ['game-ui-ux', 'Game UI/UX Design Services | NasyrTech'],
  ['3d-explainer-videos', '3D Explainer Video Production | NasyrTech'],
  ['whatsapp-automation', 'WhatsApp Business Automation & CRM Handoffs | NasyrTech'],
  ['webgl-threejs', 'WebGL & Three.js Development | NasyrTech'],
]);
const offeringSearchDescriptions = new Map([
  ["ugc-ad-creative", "Turn your creator footage into vertical ads with hooks, scripts, captions and brand graphics. Compare NasyrTech packages for 3, 6 or 10 edits."],
  ['shopify-development', 'Build or redesign a Shopify store with NasyrTech. See the Beautyline storefront and download a launch checklist for URLs, variants, cart and checkout.'],
  ['walmart-store-design', 'Plan a Walmart Brand Shop in Shop Builder, organize product Shelves and refresh Marketplace listings. Compare eligibility and packages for up to 60 listings.'],
  ['ebay-store-design', 'Design or refresh your eBay Store with category navigation, branded artwork, and consistent listings. Compare packages for 10, 30, or 60 listings.'],
  ['content-strategy', 'Get a content audit, buyer-led topic map, editorial calendar and writing briefs from NasyrTech. Download a worked example and compare strategy packages.'],
  ['website-design', 'Plan a custom website or redesign. Download the editable project brief and URL map, and compare NasyrTech’s design and development packages.'],
  ['go-to-market', 'Plan your product launch with NasyrTech. Define target audiences, positioning, channels, campaign briefs and how your team will measure results.'],
  ['3d-explainer-videos', 'Explain products and processes with 3D animation. Compare production scope, review stages and final formats, then brief NasyrTech on your video.'],
  ['whatsapp-automation', 'Plan a WhatsApp Business workflow with CRM routing, Arabic and English test cases, and a human handoff. Download the pilot checklist and compare setup scopes.'],
  ['webgl-threejs', 'Build interactive 3D product and web experiences with responsive controls, accessible fallbacks and a defined performance plan. Discuss your project.'],
  ['game-ui-ux', 'Get game menus, HUDs, UI states and editable Figma files for your development team. Compare scope and review rounds, then discuss your game interface.'],
]);

const caseSearchDescriptions = new Map([
  ['wildkard', 'Explore WildKard, a Shopify streetwear storefront concept with a scroll-led opening, shoppable lookbook, product variants and a live checkout preview.'],
  ['cobra-kai', 'Step into the dojo in The Strike Back. See how the Cobra Kai season-three campaign connects a Unity WebGL fighting game, a trailer and its arcade identity.'],
  ['tesla-cybertruck', 'Explore the Framer Cybertruck showcase. Follow the 3D light-bar reveal into the cargo bed, power features and specifications, with screenshots and film.'],
  ['animation-cashopera', 'How a 61-second CashOpera film explains an airport cash exchange. Follow two travellers from a currency offer in the app to the handover of their notes.'],
  ['animation-petlea', 'A crocodile at the vet and a hamster in training introduce Petlea’s pet directory. See how character illustration and music carry a 33-second film.'],
  ['animation-quality-homes', 'See how a character opening an oven makes ventilation visible in a passive-house documentary. Explore the 3D kitchen, character animation and compositing.'],
  ['animation-mediaone', 'Inside the whiteboard film for MediaOne’s All Screens Video service. See how drawing order and narration help a media buyer compare campaign placements.'],
  ['animation-philips', 'Inside the Philips HealthSuite film. See how a woman pushing a wall, an animated phone and a coaching diagram explain the link between health readings and daily habits.'],
  ['gap', 'Follow Mary from a summer reel to a fitting room in Gap’s retail film. Explore NasyrTech’s Gap.com design and development, campaign creative, social posts and paid media.'],
  ['microsoft-onenote', 'See how NasyrTech used a bicycle build, digital ink and 2D and 3D animation to explain Microsoft OneNote, from a first sticky note to the same page on two devices.'],
  ['beautyline', 'Follow a 10 ml Lalisse serum from the Beautyline shelf to checkout. See how NasyrTech built a Shopify beauty store around ingredients, pack sizes and delivery.'],
  ['nasyrtech', 'See how NasyrTech applied its in-house identity to its website, from the circuit-inspired N and custom lettering to the animated opening and navigation.'],
  ['cdrc', 'Watch the Canadian Design Resource Center website walkthrough and see how NasyrTech connected the brand, architecture portfolio and service pages.'],
]);

export type Page = { path: string; kind: "home" | "about" | "services" | "service" | "specialty" | "offering" | "pricing" | "portfolio" | "labs" | "cases" | "case" | "contact" | "locations" | "service-areas" | "market" | "privacy" | "terms" | "resources" | "resource-article" | "not-found"; title: string; description: string; index?: number; image?: string; imageAlt?: string; projectStatus?: string; liveUrl?: string; articleHeadline?: string; articleDate?: string; articleModified?: string };
export const pages: Page[] = [
  { path: "/", kind: "home", title: "NasyrTech | Branding, Web Development & AI Automation", description: "NasyrTech connects branding, website and app development, animation, digital marketing and AI automation. Explore our services and plan your next project." },
  { path: "/about/", kind: "about", title: "About NasyrTech | A Creative & Technology Studio", description: "Meet NasyrTech: a creative digital agency connecting brand design, development, motion, marketing and AI. Discover our approach to thoughtful digital work." },
  { path: "/services/", kind: "services", title: "Design, Development & AI Services | NasyrTech", description: "Explore NasyrTech services: branding, websites, e-commerce, apps, digital marketing, animation, games and AI automation. Find the right direction for your project." },
  { path: "/pricing/", kind: "pricing", title: "Service Pricing & Packages | NasyrTech", description: "Compare USD prices and package inclusions for branding, websites, apps, SEO, social media, animation, games and AI automation. One-time projects and monthly plans." },
  { path: "/portfolio/", kind: "portfolio", title: "Web, Apps, Games & Animation Portfolio | NasyrTech", description: "Explore Gap’s website and marketing film, the Microsoft OneNote explainer and Beautyline’s store alongside NasyrTech’s app, game and interactive projects." },
  { path: "/labs/", kind: "labs", title: "NasyrTech Labs | Interactive Product Demos", description: "Try Burger Lab, Emirates Cabin Atlas, Matchday Pass and BookieWookie. Explore NasyrTech’s ordering, ticketing and publishing demos.", image: burgerLabProject.image, imageAlt: burgerLabProject.alt },
  { path: "/case-studies/", kind: "cases", title: "Digital, AI & Animation Case Studies | NasyrTech", description: "Read NasyrTech case studies on Gap’s storefront and campaign, the Microsoft OneNote explainer, Beautyline e-commerce, games and interactive experiences." },
  { path: "/contact/", kind: "contact", title: "Contact NasyrTech | Phone, Addresses & Project Enquiries", description: `Contact NasyrTech for project enquiries. Find our U.S., Canadian and GCC headquarters and all listed addresses in ${cityNames}.`, image: "/images/nasyrtech-locations.png", imageAlt: "Map of NasyrTech locations in Canada, the United States and the United Arab Emirates" },
  { path: "/privacy-policy/", kind: "privacy", title: "Privacy Policy | NasyrTech", description: "Learn how NasyrTech handles enquiries, assistant conversations, cookies and personal information, and how to contact us with privacy requests." },
  { path: "/terms-and-conditions/", kind: "terms", title: "Terms and Conditions | NasyrTech", description: "Read NasyrTech's website and project terms, including packages, revisions, payments, deliverables, cancellations and refund requests." },
  { path: "/locations/", kind: "locations", title: "Toronto, Sheridan, Brooklyn & Dubai Locations | NasyrTech", description: "NasyrTech’s regional headquarters are in Brooklyn (U.S.), Toronto (Canada) and Dubai (GCC). Find those addresses and our additional U.S. address in Sheridan, Wyoming.", image: "/images/nasyrtech-locations.png", imageAlt: "NasyrTech locations in Toronto, Sheridan, Brooklyn and Dubai" },
  { path: "/service-areas/", kind: "service-areas", title: "Digital Agency Service Areas & City Guides | NasyrTech", description: "Explore NasyrTech’s web design, workflow automation, marketing and animation services by city, with local project briefs and clear pricing.", image: "/images/markets/service-areas-globe.webp", imageAlt: "NasyrTech service areas on a world globe" },
  { path: "/resources/", kind: "resources", title: "Business Guides & Resources | NasyrTech", description: "Explore practical guides, project briefs and tools for websites, automation and digital work from NasyrTech.", image: "/images/resources/enquiry-handoff.webp", imageAlt: "A blue glass envelope passed between two hands" },
  { path: "/resources/workflow-automation-quote-checklist/", kind: "resource-article", title: "Workflow Automation Quotes: Buyer Checklist | NasyrTech", description: "Scope a two-source CRM lead-routing pilot. Compare one-time setup, recurring costs, duplicate handling, human review and handover before hiring.", image: "/images/resources/automation-quote-comparison.webp", imageAlt: "An operations manager compares a short automation proposal with one that includes review, maintenance and handover", articleHeadline: "Workflow Automation Quotes: A Toronto Buyer’s Checklist", articleDate: "2026-12-11", articleModified: "2026-12-21" },
  { path: "/resources/2d-vs-3d-explainer-videos/", kind: "resource-article", title: "2D vs 3D Explainer Videos: How to Choose | NasyrTech", description: "Choose between 2D, 3D and hybrid explainer videos. Compare NasyrTech’s 3D package prices, scene limits and deliverables before requesting a quote.", image: "/images/resources/2d-vs-3d-explainer.webp", imageAlt: "A flat illustrated product diagram transitions into a dimensional product render", articleHeadline: "2D vs 3D Explainer Videos: How to Choose", articleDate: "2026-12-07", articleModified: "2026-12-21" },
  { path: "/resources/ai-workflow-testing/", kind: "resource-article", title: "AI Workflow Testing Checklist Before Launch | NasyrTech", description: "Use a 14-test checklist for AI workflow acceptance. Test lead routing, duplicates, outages and human approval, then decide whether it is safe to launch.", image: "/images/resources/ai-workflow-testing.webp", imageAlt: "Blue paths carry blank cards through a glass junction while an amber path pauses at an exception marker", articleHeadline: "How to test an AI workflow before you let it handle real enquiries", articleDate: "2026-12-07", articleModified: "2026-12-21" },
  { path: "/resources/dubai-restaurant-launch-marketing/", kind: "resource-article", title: "Dubai Restaurant Launch Marketing Checklist | NasyrTech", description: "Plan a Dubai restaurant launch with an Arabic and English mobile page, three creator ad ideas and a practical test of your booking journey.", image: "/images/resources/dubai-restaurant-launch.webp", imageAlt: "A guest opens a reservation calendar on their phone beside a Dubai restaurant host stand", articleHeadline: "Dubai restaurant launch marketing, from reel to reservation", articleDate: "2026-12-07" },
  { path: "/resources/3d-airline-seat-map/", kind: "resource-article", title: "3D Airline Seat Map Demo & Booking Pilot | NasyrTech", description: "Try an interactive 3D airline seat map and download an eight-case pilot worksheet. Test inventory, fee changes, and booking fallback before launch.", image: "/images/emirates-seat-experience/seat-view.webp", imageAlt: "Cabin Atlas view from A380 suite 1A showing the window, console and entertainment screen", articleHeadline: "Would you pay for this seat? Test a 3D airline seat map", articleDate: "2026-12-02", articleModified: "2026-12-21" },
  { path: "/resources/dubai-mobile-app-scoping/", kind: "resource-article", title: "How to Scope a Mobile App in Dubai | NasyrTech", description: "Plan a useful first app release: compare platforms, list integrations and prepare for testing, launch and ongoing support.", image: "/images/resources/dubai-app-scoping.webp", imageAlt: "A smartphone beside app wireframes and planning notes on a desk", articleHeadline: "How to scope a mobile app for your Dubai business", articleDate: "2026-11-30" },
  { path: "/resources/regional-launch-checklist/", kind: "resource-article", title: "Product Launch Checklist for Regional Markets | NasyrTech", description: "Use this product launch checklist and editable brief to plan localized pages, product demos and lead routing. Test each market before sending traffic.", image: "/images/resources/regional-launch-checklist.webp", imageAlt: "A hand rearranges a blue paper shape across three printed campaign layouts", articleHeadline: "Product launch checklist for regional markets", articleDate: "2026-11-22" },
  { path: "/resources/game-hud-handoff/", kind: "resource-article", title: "Game HUD Design Handoff Checklist | NasyrTech", description: "Plan a Unity HUD handoff for touch and controller. Download a C# scanner reference and a worksheet for input switching, focus and acceptance tests.", image: "/images/resources/game-hud-handoff.webp", imageAlt: "Two printed game HUD layouts and three interface symbol cards on a studio desk", articleHeadline: "Game HUD design handoff checklist", articleDate: "2026-11-22", articleModified: "2026-12-21" },
  { path: "/resources/gtm-engineering-sales-sequences/", kind: "resource-article", title: "GTM Engineering for CRM and Sales Sequences | NasyrTech", description: "Test how CRM deal stages affect queued sales emails. Learn where GTM engineering can prevent duplicate outreach and help reps handle exceptions.", image: "/images/resources/sales-meeting.webp", imageAlt: "A buyer checks her phone while holding a proposal during a sales meeting.", articleHeadline: "What does a GTM engineer do after a buyer says yes?", articleDate: "2026-11-22" },
  { path: "/resources/gtm-engineering-project-scope/", kind: "resource-article", title: "GTM Engineering Project Scope Checklist | NasyrTech", description: "Scope a GTM engineering project with a practical checklist for lead routing, exceptions, acceptance tests and handoff.", image: "/images/resources/gtm-scoping-guide.webp", imageAlt: "A person holds an enquiry card beside a laptop showing a branching workflow diagram", articleHeadline: "How to scope your first GTM engineering project", articleDate: "2026-11-29" },
  { path: "/resources/website-redesign-handover/", kind: "resource-article", title: "Website Redesign Handover Checklist | NasyrTech", description: "Compare website redesign package prices and use NasyrTech’s checklist to plan redirects, CMS training, enquiry testing and launch support.", image: "/images/resources/website-redesign-handover.webp", imageAlt: "Two people pass a notebook over a desk with a website sitemap and laptop", articleHeadline: "Website redesign handover checklist", articleDate: "2026-11-22", articleModified: "2026-12-21" },
  { path: "/resources/tourism-website-redesign/", kind: "resource-article", title: "Tourism Website Redesign: Event to Itinerary | NasyrTech", description: "Plan a tourism website around event discovery, visitor itineraries, accessible pages and measurable partner referrals.", image: "/images/resources/tourism-website.webp", imageAlt: "Illustration of an imaginary riverside town at sunset, with a light trail along the waterfront", articleHeadline: "Tourism website redesign: from event discovery to a useful trip plan", articleDate: "2026-11-24" },
  { path: "/resources/sports-club-website-redesign/", kind: "resource-article", title: "Sports Club Website Redesign Checklist | NasyrTech", description: "Plan a sports club website redesign around registration, schedules, sponsor pages, accessible forms and a CMS your volunteers can manage.", image: "/images/resources/sports-club-cover.webp", imageAlt: "A volunteer checks a phone beside a folded jersey and a fixture sheet at an indoor sports club", articleHeadline: "Sports club website redesign checklist", articleDate: "2026-11-28", articleModified: "2026-11-29" },
  {path:ticketingGuidePath,kind:'resource-article',title:`${ticketingGuideTitle} | NasyrTech`,description:'Compare hosted football ticketing software, a club website integration and a custom booking build. Test seat holds, total prices and matchday entry.',image:'/images/matchday-pass/selection.webp',imageAlt:'Annotated Matchday Pass seat selection showing a restricted-view place in the North Stand',articleHeadline:ticketingGuideTitle,articleDate:'2026-11-29',articleModified:ticketingGuideModified},
  { path: "/resources/website-enquiry-handoff/", kind: "resource-article", title: "How to Prevent Missed Website Enquiries | NasyrTech", description: "Test your website enquiry process, assign follow-up ownership and identify missed handoffs with this practical guide.", image: "/images/resources/enquiry-handoff.webp", imageAlt: "A blue glass envelope passed between two hands" },
  { path: "/resources/choose-first-workflow-automation/", kind: "resource-article", title: "Which Workflow Should You Automate First? | NasyrTech", description: "Compare repetitive tasks using frequency, exceptions, ownership and review risk, then choose a small workflow automation pilot.", image: "/images/resources/choose-first-workflow.webp", imageAlt: "A hand selects a task card for a miniature workflow on a tabletop", articleDate: "2026-11-21", articleModified: "2026-12-11" },
  { path: "/resources/animated-explainer-brief/", kind: "resource-article", title: "Animated Explainer Video Brief Template | NasyrTech", description: "Plan your animated explainer with a practical brief covering audience, message, deliverables, reviews, usage rights and timing.", image: "/images/resources/explainer-brief.webp", imageAlt: "Blank storyboard panels and blue motion shapes on a creative desk" },
  ...markets.map((market, index): Page => ({
    kind: 'market', index, path: marketPath(market.slug),
    title: marketSearchTitles.get(market.slug) ?? `${market.city} Web Design, Automation, Marketing & Animation | NasyrTech`,
    description: marketSearchDescriptions.get(market.slug) ?? market.description,
    image: marketPhotos[market.slug] ? `/images/markets/${market.slug}-1280.webp` : `/images/markets/${market.slug}-atlas.webp`,
    imageAlt: marketPhotos[market.slug]?.alt ?? `Atlas centered on ${market.city}, ${market.country}`,
  })),
  ...services.map((service, index): Page => ({ path: servicePath(service.id), kind: "service", index, title: serviceSearchTitles.get(service.id) ?? (service.id === 'ai-automation' ? 'AI Automation & Agents for Business | NasyrTech' : `${service.title} Services | NasyrTech`), description: serviceSearchDescriptions.get(service.id) ?? service.description, image: `/images/services/${service.image}-1440.webp`, imageAlt: service.alt })),
  ...specialties.map((item,index):Page=>{
    const worksheet = item.slug === 'workflow-automation';
    const search = specialtySearch.get(item.slug);
    return {path:`/services/${item.slug}/`, kind:"specialty", index,
      title: worksheet ? 'Workflow Automation & Savings Calculator | NasyrTech' : search?.title ?? `${item.title} | NasyrTech`,
      description: worksheet ? 'Compare up to three workflows, estimate weekly time saved and see when setup pays back. Plan a workflow automation pilot with NasyrTech.' : search?.description ?? item.intro,
      image: worksheet ? '/images/services/workflow-worksheet-social.webp' : projects[projectIndex(item.project)].image,
      imageAlt: worksheet ? 'Workflow worksheet example showing 1 hour 45 minutes of estimated weekly capacity from routing 25 enquiries' : projects[projectIndex(item.project)].alt};
  }),
  ...offerings.map((item,index):Page=>({path:`/services/${item.slug}/`,kind:'offering',index,title:offeringSearchTitles.get(item.slug) ?? `${item.title} Services | NasyrTech`,description:offeringSearchDescriptions.get(item.slug) ?? item.intro,image:`/images/services/${services[item.parent].image}-1440.webp`,imageAlt:services[item.parent].alt})).filter(page=>!specialties.some(item=>page.path===`/services/${item.slug}/`)),
  ...projects.map((project, index): Page => ({ path: projectPath(index), kind: "case", index, title: project.headline ? `${project.headline} | NasyrTech` : `${project.name} — ${project.slug==='boddle'?'Educational Game Case Study':project.type} | NasyrTech`, description: caseSearchDescriptions.get(projectSlugs[index]) ?? (project.status==='completed'?`${project.name}: ${project.type}. Explore NasyrTech's project contribution, actual published visuals, approach and delivered scope.`:`${project.description} Explore the brief, creative direction and applications behind this original NasyrTech concept study.`), image: project.image, imageAlt: project.alt, projectStatus:project.status==='completed'?'Completed':project.status==='in-house'?'In-house identity':'Concept study',liveUrl:project.liveUrl })),
];
export function resolvePage(path: string): Page {
  const normalized = `/${path.split("?")[0].split("#")[0].split("/").filter(Boolean).join("/")}`;
  const canonical = normalized === "/" ? "/" : `${normalized}/`;
  return pages.find(page => page.path === canonical) ?? { path: "/404/", kind: "not-found", title: "Page Not Found | NasyrTech", description: "Find your next direction. Explore NasyrTech services, portfolio and case studies." };
}
