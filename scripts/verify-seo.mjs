import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { runnerImport } from "vite";
import { parseFragment } from "parse5";
import { checkInitialCaseCss } from "./check-initial-case-css.mjs";

async function readDocument(file) {
  const source = await readFile(file, "utf8");
  // Parser-time pricing code contains HTML strings for subsequent choices.
  // Only actual markup and structured data count toward crawlable elements.
  return source.replace(/(<script\b[^>]*>)([\s\S]*?)<\/script>/gi, (whole, tag) =>
    /\btype="application\/ld\+json"/i.test(tag) ? whole : tag + '</script>');
}
const html = await readDocument("dist/client/index.html");
const documents = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
const organization = documents.find(item => item["@type"] === "Organization");
const clutchProfileUrl = 'https://clutch.co/profile/nasyrtech';
assert(organization?.sameAs.includes(clutchProfileUrl), 'Organization links to the canonical Clutch profile');
assert((await readDocument('dist/client/about/index.html')).includes(`href="${clutchProfileUrl}"`), 'About page exposes the Clutch profile link');
const faq = documents.find(item => item["@type"] === "FAQPage");
assert.equal(organization.hasOfferCatalog.itemListElement.length, 7);
assert.equal(faq.mainEntity.length, 9);
assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
assert(!/<div id="root"><\/div>/.test(html), "Initial HTML must contain the homepage.");
assert(!html.includes('id="showcase"') && !html.includes("Good is expected."), "Removed second section must not remain in the initial HTML.");
assert(html.includes('href="#work"'), "Hero discovery link must target the featured work.");
assert.equal((html.match(/class="hero-service-pair"/g) || []).length, 4);
assert(/<div data-motion="off">/.test(html), "The pre-rendered content root must remain readable.");
const required = ["brand guidelines", "packaging design", "merchandise design", "Shopify store design", "Walmart storefront", "eBay store design", "Web app design", "Mobile app design", "game development", "whiteboard animation", "3D product animation", "3D explainer videos", "SaaS product videos", "UGC ad creative", "AI avatar videos", "Google Ads", "email marketing", "cold outreach", "go-to-market strategy", "lead generation", "custom AI solutions", "AI chatbots", "AI voice agents", "WhatsApp bots", "inventory automation", "e-commerce automation"];
for (const term of required) assert(html.toLowerCase().includes(term.toLowerCase()), `Missing crawlable service: ${term}`);
const ids = [...html.matchAll(/id="(service-copy-[^"]+)"[^>]*>/g)];
assert.equal(ids.length, 7);
for (const match of ids) assert(!/\shidden(?:=|\s|>)/.test(match[0]), `Static service copy must be visible: ${match[1]}`);
const schemaOfferings = organization.hasOfferCatalog.itemListElement.reduce((n, category) => n + category.itemListElement.length, 0);
assert.equal(schemaOfferings, 81);
for (const image of ["branding-design", "websites-ecommerce", "apps-products", "marketing-growth", "animation-video", "games-experiences", "ai-automation"]) {
  for (const width of [720,1440,2560,3840]) await access(`dist/client/images/services/${image}-${width}.webp`);
}
console.log("SEO output verified: one H1/canonical, 7 readable service sections, 81 offerings, 9 FAQs, valid JSON-LD, all responsive images.");

const routes = JSON.parse(await readFile("dist/client/route-manifest.json", "utf8"));
const marketRoutes = routes.filter(route => route.kind === 'market');
assert.equal(routes.length - marketRoutes.length, 147, "Expected published non-market pages including the automation quote guide.");
assert.equal(marketRoutes.length, 41);
for (const slug of ['toronto', 'vancouver', 'new-york', 'sheridan', 'san-francisco', 'los-angeles', 'austin', 'washington-dc', 'chicago', 'boston', 'seattle', 'dallas', 'houston', 'denver', 'miami', 'dubai', 'london', 'sydney']) {
  assert(marketRoutes.some(route => route.path === `/service-areas/${slug}/`), `Missing city guide: ${slug}`);
}
const torontoPath = '/services/explainer-videos-toronto/';
const pageHtml = new Map(await Promise.all(routes.map(async route => [route.path, await readDocument(`dist/client${route.path}index.html`)])));
const quotePath = '/resources/workflow-automation-quote-checklist/';
const quoteGuide = pageHtml.get(quotePath);
assert(quoteGuide?.includes('Workflow Automation Quotes: A Toronto Buyer’s Checklist') && quoteGuide.includes('"@type":"Article"'), 'Automation quote guide has its headline and article metadata');
assert(pageHtml.get('/resources/')?.includes(`href="${quotePath}"`) && pageHtml.get('/resources/choose-first-workflow-automation/')?.includes(`href="${quotePath}"`), 'Automation quote guide is linked from the directory and related guide');
assert(quoteGuide.includes('/downloads/automation-quote-comparison.csv') && quoteGuide.includes('/images/resources/automation-quote-review-flow.svg'), 'Automation quote guide exposes the worksheet and routing diagram');
for (const asset of ['downloads/automation-quote-comparison.csv', 'images/resources/automation-quote-review-flow.svg', 'images/resources/automation-quote-comparison.webp']) await access(`dist/client/${asset}`);
for (const [path, image] of [
  ['/resources/2d-vs-3d-explainer-videos/', '/images/resources/2d-vs-3d-explainer.webp'],
  ['/resources/ai-workflow-testing/', '/images/resources/ai-workflow-testing.webp'],
  ['/resources/dubai-restaurant-launch-marketing/', '/images/resources/dubai-restaurant-launch.webp'],
]) {
  assert(pageHtml.get(path)?.includes(image), `${path}: article image`);
  assert(pageHtml.get('/resources/')?.includes(`href="${path}"`), `${path}: resource directory link`);
  await access(`dist/client${image}`);
}
assert(pageHtml.get('/resources/ai-workflow-testing/')?.includes('/downloads/ai-workflow-acceptance-checklist.csv'), 'Workflow guide links to its checklist');
await access('dist/client/downloads/ai-workflow-acceptance-checklist.csv');
const airlineGuidePath = '/resources/3d-airline-seat-map/';
const airlineGuide = pageHtml.get(airlineGuidePath);
assert(airlineGuide.includes('/labs/emirates-seat-experience/'), 'Airline guide links to the live demo');
assert(airlineGuide.includes('/images/emirates-seat-experience/seat-view.webp'), 'Airline guide shows the seat view');
assert(airlineGuide.includes('/images/emirates-seat-experience/cabin-plan.webp'), 'Airline guide shows the cabin plan');
const airlineWorksheet = '/downloads/airline-seat-map-pilot-checklist.csv';
assert(airlineGuide.includes(`href="${airlineWorksheet}" download`), 'Airline guide offers a direct pilot worksheet download');
await access(`dist/client${airlineWorksheet}`);
const airlineSandbox = '/downloads/airline-seat-checkout-sandbox/';
assert(airlineGuide.includes(`href="${airlineSandbox}"`), 'Airline guide links directly to the checkout sandbox');
assert(pageHtml.get('/resources/').includes(airlineGuidePath), 'Resources directory links to the airline guide');
const dubaiAppPath = '/resources/dubai-mobile-app-scoping/';
const dubaiApp = pageHtml.get(dubaiAppPath);
assert(dubaiApp && dubaiApp.includes('/services/mobile-app-development/'), 'Dubai guide links to app service');
assert(dubaiApp.includes('/images/resources/dubai-app-scoping.webp'), 'Dubai guide includes its image');
assert(pageHtml.get('/resources/').includes(dubaiAppPath), 'Resources directory links to Dubai guide');
for (const [source, guide] of [
  ['/case-studies/emirates-seat-experience/', airlineGuidePath],
  ['/services/mobile-app-development/', dubaiAppPath],
  ['/services/animated-explainer-videos/', '/resources/animated-explainer-brief/'],
]) {
  assert(pageHtml.get(source)?.includes(`href="${guide}"`), `${source} links to its practical guide`);
  assert(pageHtml.get(guide)?.includes(`href="${source}"`), `${guide} links back to ${source}`);
}
const astroVersion = JSON.parse(await readFile("node_modules/astro/package.json", "utf8")).version;
const generator = `<meta name="generator" content="Astro v${astroVersion}">`;
for (const [path, document] of pageHtml) {
  assert.equal(document.split(generator).length - 1, 1, `${path}: Astro generator metadata`);
  assert(!/<script\b[^>]*(?:id="__NEXT_DATA__"|src="[^"]*\/_next\/static\/)/i.test(document), `${path}: unexpected Next.js script`);
}
for (const {path, kind} of routes) {
  const document = pageHtml.get(path);
  assert(document.includes('<meta name="robots" content="max-image-preview:large">'), `${path}: large search image previews`);
  const socialType = kind === "resource-article" ? "article" : "website";
  assert(document.includes(`<meta property="og:type" content="${socialType}">`), `${path}: Open Graph page type`);
}
// Article is nested in the WebPage node, rather than a separate script.
const resourceSitemap = await readFile('dist/client/sitemap.xml', 'utf8');
for (const {path, kind} of routes) {
  if (kind !== 'resource-article') continue;
  const document = pageHtml.get(path);
  const canonical = 'https://www.nasyrtech.com' + path;
  const schemas = [...document.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1]));
  const article = schemas.find(node => node.mainEntity?.['@type'] === 'Article')?.mainEntity;
  assert(article?.headline && article?.datePublished && article?.dateModified, `${path}: article metadata`);
  assert.equal(article.mainEntityOfPage, canonical, `${path}: article canonical`);
  const visibleRevision = document.match(/Updated\s+<time datetime="(\d{4}-\d{2}-\d{2})">/)?.[1];
  if (visibleRevision) assert.equal(article.dateModified, visibleRevision, `${path}: article edit date must match the visible revision`);
  const entry = resourceSitemap.split('</url>').find(node => node.includes(`<loc>${canonical}</loc>`));
  assert(entry?.includes(`<lastmod>${article.dateModified}</lastmod>`), `${path}: sitemap date must match the article edit date`);
}
const notFound = await readDocument("dist/client/404.html");
assert.equal(notFound.split(generator).length - 1, 1, "404: Astro generator metadata");
console.log(`Astro ${astroVersion} generator verified on all public pages and the 404.`);
const tourismGuide = pageHtml.get('/resources/tourism-website-redesign/');
const gtmScopePath = '/resources/gtm-engineering-project-scope/';
const gtmScope = pageHtml.get(gtmScopePath);
assert(pageHtml.get('/resources/')?.includes(`href="${gtmScopePath}"`) && pageHtml.get('/resources/gtm-engineering-sales-sequences/')?.includes(`href="${gtmScopePath}"`), 'GTM scope guide must be linked from resources and the related article.');
assert(gtmScope?.includes('/images/resources/gtm-scoping-guide.webp') && gtmScope.includes('"@type":"Article"') && gtmScope.includes('Copy and complete this one-page brief'), 'GTM scope guide must include its image, article metadata and worksheet.');
await access('dist/client/images/resources/gtm-scoping-guide.webp');
assert(pageHtml.get('/resources/')?.includes('href="/resources/tourism-website-redesign/"') && tourismGuide?.includes('/images/resources/tourism-website.webp') && tourismGuide.includes('"@type":"Article"') && tourismGuide.includes('imaginary destination'), 'Tourism guide must be linked, illustrated and expose article metadata.');
await access('dist/client/images/resources/tourism-website.webp');
const sportsPath = '/resources/sports-club-website-redesign/';
const sportsGuide = pageHtml.get(sportsPath);
const ticketingPath = '/resources/football-ticketing-website-design/';
const matchdayCasePath = '/case-studies/matchday-pass/';
const matchdayDemoPath = '/labs/matchday-pass/';
const emiratesDemoPath = '/labs/emirates-seat-experience/';
const burgerDemoPath = '/labs/burger-lab/';
const burgerCasePath = '/case-studies/burger-lab/';
const bookieDemoPath = '/labs/bookiewookie/';
const bookieCasePath = '/case-studies/bookiewookie/';
const wildkardCasePath = '/case-studies/wildkard/';
const wildkardDemoUrl = 'https://wildkard.netlify.app/';
assert(pageHtml.get('/portfolio/').includes(`href="${wildkardDemoUrl}"`), 'The portfolio must link to the WildKard demo.');
assert(pageHtml.get('/case-studies/').includes(`href="${wildkardCasePath}"`), 'The case study index must include WildKard.');
assert(pageHtml.get(wildkardCasePath)?.includes(`href="${wildkardDemoUrl}"`), 'The WildKard case study must link to its demo.');
for (const path of [burgerDemoPath, matchdayDemoPath, emiratesDemoPath, bookieDemoPath]) {
  assert(pageHtml.get('/labs/')?.includes(`href="${path}"`), `Labs must link to ${path}.`);
}
assert(pageHtml.get('/portfolio/').includes(`href="${burgerDemoPath}"`), 'The portfolio must link to Burger Lab.');
assert(pageHtml.get('/case-studies/').includes(`href="${burgerCasePath}"`), 'The case study index must include Burger Lab.');
assert(pageHtml.get(burgerCasePath)?.includes(`href="${burgerDemoPath}"`), 'The Burger Lab study must link to its demo.');
assert(pageHtml.get('/portfolio/').includes(`href="${bookieDemoPath}"`), 'The portfolio must link to the BookieWookie demo.');
assert(pageHtml.get('/case-studies/').includes(`href="${bookieCasePath}"`), 'The case-study directory must list BookieWookie.');
assert(pageHtml.get(bookieCasePath)?.includes(`href="${bookieDemoPath}"`), 'The BookieWookie study must link to its demo.');
const bookieDemo = await readFile('dist/client/labs/bookiewookie/index.html', 'utf8');
assert(bookieDemo.includes('noindex,follow') && bookieDemo.includes('Download EPUB'), 'The standalone demo must offer export and stay out of search.');
const burgerDemo = await readFile('dist/client/labs/burger-lab/index.html', 'utf8');
assert(burgerDemo.includes('/labs/burger-lab/assets/') && burgerDemo.includes('Burger Lab'), 'Burger Lab must serve its own app bundle under Labs.');
for (const file of ['cover.webp','cover-640.webp','menu.webp','builder.webp','viewer.webp','checkout.webp']) {
  await access(`dist/client/images/burger-lab/${file}`);
}
assert(pageHtml.get('/portfolio/').includes(`href="${emiratesDemoPath}"`), 'Portfolio must link to Cabin Atlas.');
assert(pageHtml.get('/case-studies/emirates-seat-experience/')?.includes(`href="${emiratesDemoPath}"`), 'The concept study must open its demo.');
assert(pageHtml.get('/portfolio/').includes(`href="${matchdayDemoPath}"`), 'Portfolio must link to the demo.');
assert(pageHtml.get('/case-studies/').includes(`href="${matchdayCasePath}"`), 'Case-study directory must include Matchday Pass.');
assert(pageHtml.get('/resources/').includes(`href="${ticketingPath}"`) && sportsGuide.includes(`href="${ticketingPath}"`), 'The ticketing guide must be linked.');
const ticketingGuide = pageHtml.get(ticketingPath);
assert(ticketingGuide.includes('id="keep-integrate-or-build"') && ticketingGuide.includes('href="/downloads/football-ticketing-platform-checklist.csv" download=""'),
  'The ticketing guide must have its platform comparison and editable checklist.');
for (const [path, schemaType] of [[matchdayCasePath,'CreativeWork'],[ticketingPath,'Article']]) {
  const document=pageHtml.get(path);
  const schemas=[...document.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match=>JSON.parse(match[1]));
  assert(schemas.some(item=>item.mainEntity?.['@type']===schemaType));
  assert(!document.includes('"@type":"Event"'), `${path}: simulated fixture must not be an Event`);
}
assert(pageHtml.get('/resources/')?.includes(`href="${sportsPath}"`) && sportsGuide?.includes('<h1>Sports club website redesign checklist</h1>') && sportsGuide.includes('/images/resources/sports-club-cover.webp') && sportsGuide.includes('"@type":"Article"'), 'Sports club guide must be linked, illustrated and expose article metadata.');
await access('dist/client/images/resources/sports-club-cover.webp');
assert(pageHtml.get('/resources/')?.includes('href="/resources/website-enquiry-handoff/"'), 'Resources hub must link to the guide.');
const guide = pageHtml.get('/resources/website-enquiry-handoff/');
assert(guide?.includes('/images/resources/enquiry-handoff.webp') && guide.includes('application/ld+json') && guide.includes('"@type":"Article"'), 'Guide must expose its image and article metadata.');
await access('dist/client/images/resources/enquiry-handoff.webp');
const explainerGuide = pageHtml.get('/resources/animated-explainer-brief/');
assert(pageHtml.get('/resources/')?.includes('href="/resources/animated-explainer-brief/"') && explainerGuide?.includes('/images/resources/explainer-brief.webp') && explainerGuide.includes('"@type":"Article"') && explainerGuide.includes('href="/services/animated-explainer-videos/"'), 'Explainer guide must be linked, illustrated and linked to its service.');
await access('dist/client/images/resources/explainer-brief.webp');
const workflowGuide = pageHtml.get('/resources/choose-first-workflow-automation/');
assert(pageHtml.get('/resources/')?.includes('href="/resources/choose-first-workflow-automation/"') && workflowGuide?.includes('/images/resources/choose-first-workflow.webp') && workflowGuide.includes('"@type":"Article"') && workflowGuide.includes('href="/services/workflow-automation/"'), 'Workflow guide must be linked, illustrated and linked to its service.');
await access('dist/client/images/resources/choose-first-workflow.webp');
const launchPath = '/resources/regional-launch-checklist/';
const launchArticle = pageHtml.get(launchPath);
assert(pageHtml.get('/resources/')?.includes('href="' + launchPath + '"'), 'Resources hub must link to the launch checklist.');
assert(launchArticle?.includes('<h1>Product launch checklist for regional markets</h1>') && launchArticle.includes('"@type":"Article"'), 'Launch checklist must expose its heading and structured data.');
const launchService = pageHtml.get('/services/go-to-market/');
assert(launchService?.includes('href="' + launchPath + '"') && launchArticle.includes('href="/services/go-to-market/"'), 'The launch checklist and go-to-market service must link to each other.');
for (const asset of ['/downloads/regional-launch-brief.txt', '/images/resources/regional-launch-checklist.webp']) {
  assert(launchArticle.includes(asset), 'Launch checklist must link its asset: ' + asset);
  await access('dist/client' + asset);
}
const redesignPath = '/resources/website-redesign-handover/';
const hudPath = '/resources/game-hud-handoff/';
const hudGuide = pageHtml.get(hudPath);
assert(hudGuide?.includes('<h1>Game HUD design handoff checklist</h1>') && hudGuide.includes('"@type":"Article"'), 'The HUD guide must expose its heading and article metadata.');
for (const path of ['/resources/', '/services/game-ui-ux/']) {
  assert(pageHtml.get(path)?.includes('href="' + hudPath + '"'), path + ' must link to the HUD guide.');
}
for (const asset of ['/downloads/game-hud-state-matrix.csv', '/images/resources/game-hud-handoff.webp']) {
  assert(hudGuide.includes(asset), 'The HUD guide must link its asset: ' + asset);
  await access('dist/client' + asset);
}
const gamePilot = '/downloads/game-ui-ux-pilot-scorecard.csv';
for (const path of [hudPath, '/services/game-ui-ux/']) {
  assert(pageHtml.get(path)?.includes('href="' + gamePilot + '" download'), path + ': editable pilot acceptance scorecard');
}
await access('dist/client' + gamePilot);
const redesignGuide = pageHtml.get(redesignPath);
assert(redesignGuide?.includes('<h1>Website redesign handover checklist</h1>'), 'Redesign handover must render its own article.');
assert(redesignGuide.includes('"headline":"Website redesign handover checklist"') && redesignGuide.includes('"datePublished":"2026-11-22"'), 'Redesign article metadata must match the page.');
for (const path of ['/resources/', '/services/website-design/']) {
  assert(pageHtml.get(path)?.includes('href="' + redesignPath + '"'), path + ' must link to the redesign guide.');
}
for (const path of ['/downloads/website-redesign-brief.txt', '/downloads/website-redesign-url-map.csv', '/images/resources/website-redesign-handover.webp']) {
  assert(redesignGuide.includes(path), 'Redesign guide must link its asset: ' + path);
  await access('dist/client' + path);
}

assert(!pageHtml.has(torontoPath), 'Removed Toronto explainer page must not be in the route manifest.');
await assert.rejects(access(`dist/client${torontoPath}index.html`), { code: 'ENOENT' });
for (const path of ['/privacy-policy/', '/terms-and-conditions/']) {
  const legalPage = pageHtml.get(path);
  assert(legalPage && legalPage.includes('class="legal-content"'), path + ': readable legal content');
  assert(legalPage.includes('href="mailto:contact@nasyrtech.com"'), path + ': legal contact');
  assert(html.includes('href="' + path + '"'), path + ': linked from the homepage');
}
const privacyNotice = pageHtml.get('/privacy-policy/');
for (const id of ['analytics', 'worksheet', 'information-we-collect', 'how-we-use-information', 'studio-assistant', 'cookies-and-storage', 'sharing-information', 'retention', 'your-rights', 'security-and-transfers', 'privacy-contact']) {
  assert(privacyNotice?.includes('id="' + id + '"'), 'Privacy section: ' + id);
}
const servicesIndex = pageHtml.get('/services/');
assert(!servicesIndex.includes('Find your') && !servicesIndex.includes('next direction.'), 'Removed services directory must not return.');
assert.equal((servicesIndex.match(/data-service-family=/g) || []).length, 7, 'All seven service families must appear in the bento index.');
assert.equal((servicesIndex.match(/<a\b[^>]*class="[^"]*\bservice-bento-link\b[^"]*"/g) || []).length, 85, 'All specific offerings must remain crawlable bento links.');
const titles = new Set();
const base = "https://www.nasyrtech.com";
let checkedLinks = 0;
for (const route of routes) {
  const document = pageHtml.get(route.path);
  assert.equal(document.includes('class="service-scroll-sequence'), route.path === '/', `${route.path}: service slider belongs on the homepage`);
  assert.equal((document.match(/<h1[\s>]/g) || []).length, 1, `${route.path}: one H1`);
  assert.equal((document.match(/rel="canonical"/g) || []).length, 1, `${route.path}: one canonical`);
  assert(document.includes(`href="${base}${route.path}"`), `${route.path}: correct canonical`);
  const title = document.match(/<title>(.*?)<\/title>/)?.[1];
  assert(title && !titles.has(title), `${route.path}: unique title`);
  titles.add(title);
  assert(!document.includes('<div id="root"></div>'), `${route.path}: readable initial content`);
  const footer = document.slice(document.indexOf('<footer'));
  assert(footer.includes('href="/privacy-policy/"') && footer.includes('href="/terms-and-conditions/"'), route.path + ': legal pages in footer');
  assert(!document.includes('We do not use analytics on this site.'), route.path + ': current analytics notice');
  assert(!document.includes('Allow anonymous usage counts?'), `${route.path}: retired analytics prompt absent`);
  assert.equal(document.includes('class="counts-settings"'), route.path === '/privacy-policy/', `${route.path}: analytics controls only on the privacy policy`);
  const footerEnquiry = document.match(/<a[^>]*class="lucky-brand"[^>]*href="([^"]+)"/)?.[1];
  const cityContext = route.kind === 'market' ? '?market=' + route.path.split('/')[2] : '';
  assert.equal(footerEnquiry, '/contact/' + cityContext, `${route.path}: footer enquiry context`);
  const ids = [...document.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size, `${route.path}: unique element IDs`);
  for (const match of document.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(match[1]);
  for (const match of document.matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
    const url = new URL(match[1].replaceAll("&amp;", "&"), base + route.path);
    if (url.origin !== base) continue;
    if (/\.(mp4|vtt|webp|png|svg|pdf|txt|csv|xlsx)$/.test(url.pathname)) {
      await access(`dist/client${url.pathname}`);
      checkedLinks++;
      continue;
    }
    const target = url.pathname.startsWith(matchdayDemoPath) || [emiratesDemoPath, burgerDemoPath, bookieDemoPath, airlineSandbox].includes(url.pathname)
      ? await readDocument(`dist/client${url.pathname}index.html`)
      : pageHtml.get(url.pathname);
    assert(target, `${route.path}: missing destination ${url.pathname}`);
    if (url.hash) assert(target.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), `${route.path}: missing fragment ${url.pathname}${url.hash}`);
    checkedLinks++;
  }
}
const sitemap = await readFile("dist/client/sitemap.xml", "utf8");
const serviceSitemap = await readFile("dist/client/service-areas-sitemap.xml", "utf8");
assert.deepEqual([...serviceSitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname).sort(),
  ['/service-areas/', ...marketRoutes.map(route => route.path)].sort());
const catalogSitemap = await readFile("dist/client/services-sitemap.xml", "utf8");
assert(sitemap.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'));
const imagePages = new Set();
const listedImages = new Set();
for (const [ , pageUrl, entry ] of sitemap.matchAll(/<url><loc>([^<]+)<\/loc>([^\n]*)<\/url>/g)) {
  const images = [...entry.matchAll(/<image:image><image:loc>([^<]+)<\/image:loc><\/image:image>/g)];
  if (!images.length) continue;
  const path = new URL(pageUrl).pathname;
  assert(!imagePages.has(path), `Duplicate image sitemap page: ${path}`);
  imagePages.add(path);
  const document = pageHtml.get(path);
  assert(document && !document.includes('<meta name="robots" content="noindex'), `Non-indexable image landing page: ${path}`);
  const initialImages = [...document.matchAll(/<img\b[^>]*>/g)].map(([img]) => img.match(/\ssrc="([^"]+)"/)?.[1]);
  for (const [ , imageUrl ] of images) {
    const url = new URL(imageUrl);
    assert.equal(url.href, base + url.pathname);
    assert(url.pathname.startsWith('/images/'), `Unexpected image sitemap URL: ${url.href}`);
    assert(initialImages.includes(url.pathname), `Missing initial HTML image: ${path} → ${url.pathname}`);
    assert(!listedImages.has(url.href), `Duplicate sitemap image: ${url.href}`);
    listedImages.add(url.href);
    await access('dist/client' + url.pathname);
  }
}
assert.equal(imagePages.size, 5);
assert.equal(listedImages.size, 11);
assert(![serviceSitemap, catalogSitemap].some(document => document.includes('<image:')));
assert((await readDocument(`dist/client${airlineSandbox}index.html`)).includes('<meta name="robots" content="noindex">'),
  'The checkout sandbox has a noindex directive.');
for (const path of [matchdayDemoPath, emiratesDemoPath, burgerDemoPath, bookieDemoPath, airlineSandbox]) {
  assert(![sitemap, serviceSitemap, catalogSitemap].some(xml => xml.includes(path)), `${path} remains outside public sitemaps.`);
}
for (const document of [sitemap, serviceSitemap, catalogSitemap]) {
  for (const match of document.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const url = new URL(match[1]);
    assert(!url.search && !url.hash, 'Sitemap entries must be canonical pages: ' + url);
  }
}
assert.deepEqual([...catalogSitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname).sort(),
  routes.filter(route => route.path.startsWith('/services/')).map(route => route.path).sort());
for (const path of ['/services/animated-explainer-videos/', '/services/inventory-automation/', '/services/websites-ecommerce/']) {
  const html = pageHtml.get(path);
  assert(html?.includes('id="service-market-heading"') && /href="\/service-areas\/[^/]+\/#(?:website|automation|marketing|animation)"/.test(html),
    path + ' must link to a matching service section in a city guide.');
}
assert(!sitemap.includes(torontoPath), "Removed Toronto explainer page must not be in the sitemap.");
for (const route of routes) assert(sitemap.includes(`<loc>${base}${route.path}</loc>`));
assert((await readFile("dist/client/404.html", "utf8")).includes('content="noindex,follow"'));
console.log(`Routes verified: ${routes.length} unique documents, ${checkedLinks} internal links, sitemap and 404.`);

assert.equal(routes.filter(route=>route.kind==='specialty').length,12);
assert.equal(routes.filter(route=>route.kind==='case').length,25);
assert(sitemap.includes(`<loc>${base}${wildkardCasePath}</loc><lastmod>2026-12-07</lastmod>`), 'The WildKard case must carry its publication date.');
assert(sitemap.includes(`<loc>${base}${bookieCasePath}</loc><lastmod>2026-12-04</lastmod>`), 'BookieWookie’s case must carry its publication date.');
for(const slug of ['relay','lumen','vora','play-shift','signal','kinetic','animation-straightsource']) {
  assert(!pageHtml.has(`/case-studies/${slug}/`));
  for(const [path, html] of pageHtml) assert(!html.includes(`/case-studies/${slug}/`) && !html.includes(`/images/generated/${slug}-`), `${path} links retired work`);
  for(const family of ['generated','portfolio']) for(const width of [720,1440,2560,3840]) {
    await assert.rejects(access(`dist/client/images/${family}/${slug}-${width}.webp`),{code:'ENOENT'});
  }
}
for(const route of routes.filter(route=>['service','specialty','offering'].includes(route.kind))) {
  const document=pageHtml.get(route.path);
  assert(document.includes('application/ld+json'), `${route.path}: structured data`);
  assert(document.includes('FAQPage'), `${route.path}: service-specific questions`);
  assert(document.includes('contact/?service='), `${route.path}: preselected brief destination`);
}
for(const concept of ['forme','orbit','pulse','brandkit','animation','studio','nasyrtech-studio','nasyrtech-stationery','nasyrtech-merch','nasyrtech-packaging']) {
  for(const width of [720,1440,2560,3840]) await access(`dist/client/images/generated/${concept}-${width}.webp`);
}
for(const film of ['material']) for(const quality of ['hd','4k']) await access(`dist/client/videos/nasyrtech-${film}-${quality}.mp4`);
for(const withdrawn of ['videos/nasyrtech-explainer-hd.mp4','videos/nasyrtech-explainer-4k.mp4','videos/nasyrtech-explainer-mobile-hd.mp4','videos/nasyrtech-explainer-mobile-4k.mp4','images/ai-explainer-poster.webp','images/ai-explainer-mobile-poster.webp']) {
  await assert.rejects(access(`dist/client/${withdrawn}`), {code:'ENOENT'}, `Withdrawn media must not ship: ${withdrawn}`);
}
assert(pageHtml.get('/portfolio/').includes('FastestVPN')&&pageHtml.get('/portfolio/').includes('Zoox')&&pageHtml.get('/portfolio/').includes('/case-studies/animation-philips/'));
assert(!pageHtml.get('/portfolio/').includes('portfolio-film-after-work')&&!pageHtml.get('/portfolio/').includes('NasyrTech / motion reel'),'Portfolio closing reel must be removed.');
for(const [route,document] of pageHtml) {
 assert(!/personal (?:project|work|animation|authorship)|\bFRAG\b|Liquid Animations|Watch on Vimeo/i.test(document),`${route}: removed attribution must not ship`);
 assert(!/<a\b[^>]*href="[^"]*(?:vimeo\.com|frag-games|liquidanimations)/i.test(document),`${route}: no external watch or publisher links`);
}
for(const category of organization.hasOfferCatalog.itemListElement)for(const offer of category.itemListElement){const destination=new URL(offer.itemOffered.url).pathname;assert(pageHtml.has(destination),`Missing dedicated service page: ${offer.itemOffered.name}`);assert(html.includes(`href="${destination}"`),`Homepage offering must be linked: ${offer.itemOffered.name}`);}
for(const slug of ['logo-design','website-design','google-ads-ppc','flutter-app-development','ai-chatbots','ai-voice-agents','whatsapp-automation','seo'])assert(pageHtml.has(`/services/${slug}/`),`Required service ${slug}`);
assert.equal(routes.filter(r=>r.kind==='offering').length,73);
const pricing=pageHtml.get('/pricing/');assert(pricing.includes('USD / one-time project')&&pricing.includes('Focused')&&pricing.includes('Complete')&&pricing.includes('Connected'),'Priced package cards must be present.');assert.equal((pricing.match(/id="pricing-category-/g)||[]).length,7);assert(pricing.includes('package=Focused')&&pricing.includes('package=Complete')&&pricing.includes('package=Connected'),'Package choices must enter the brief.');
for(const [route,document] of pageHtml) assert(!/custom[- ]quote/i.test(document),`${route}: obsolete custom-quote pricing must not ship`);
const packageSchema=JSON.parse([...pricing.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)][0][1]).mainEntity;
assert.equal(packageSchema['@type'],'OfferCatalog');assert.equal(packageSchema.itemListElement.length,85,'Every specific service must have numeric prices');
let pricedPackages=0;
for(const category of packageSchema.itemListElement){
 const packagePrices=category.itemListElement;
 assert.equal(packagePrices.length,3,`${category.name}: three package levels`);
 let previous=0;
 for(const offer of packagePrices){
  assert.equal(offer.priceCurrency,'USD');assert(Number.isFinite(offer.price)&&offer.price>previous,`${offer.name}: valid ascending USD price`);previous=offer.price;
  assert(['month','project','one-time setup'].includes(offer.priceSpecification.unitText),`${offer.name}: billing period`);
  assert(offer.description.length>150,`${offer.name}: defined package scope`);pricedPackages++;
 }
 const destination=new URL(category.url).pathname;
 const document=pageHtml.get(destination);assert(document,`${category.name}: dedicated service document`);
 const serviceSchema=[...document.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match=>JSON.parse(match[1])).find(item=>item.mainEntity?.['@type']==='Service');
 assert.deepEqual(serviceSchema.mainEntity.offers.map(offer=>[offer.price,offer.priceCurrency,offer.priceSpecification.unitText]),packagePrices.map(offer=>[offer.price,offer.priceCurrency,offer.priceSpecification.unitText]),`${destination}: service prices must match pricing catalog`);
}
assert.equal(pricedPackages,255);
for(const [slug,billing] of [['seo','month'],['social-media-management','month'],['website-design','project'],['2d-animation','project'],['ai-chatbots','one-time setup']]) {
 const category=packageSchema.itemListElement.find(item=>new URL(item.url).pathname===`/services/${slug}/`);
 assert(category.itemListElement.every(offer=>offer.priceSpecification.unitText===billing),`${slug}: correct billing cadence`);
}
console.log(`Pricing verified: ${pricedPackages} numeric USD packages across 85 services; correct billing periods and matching service-page offers.`);
for (const [slug, live] of [['tesla-cybertruck','https://tesla-3d.framer.website/'],['cdrc','https://cdrc-design-studio.netlify.app/']]) {
  const page = pageHtml.get(`/case-studies/${slug}/`);
  assert(page.includes(`href="${live}"`), `${slug}: live project destination`);
  assert(page.includes('"creativeWorkStatus":"Completed"'), `${slug}: truthful completed-work schema`);
  assert(!page.includes('An independent exploration of what a brand could become.'), `${slug}: no concept-only brief`);
}
for (const [path, page] of pageHtml) {
  if (!path.startsWith('/case-studies/') || path === '/case-studies/') continue;
  if (path === '/case-studies/burger-lab/') {
    assert(!page.includes('id="case-workflow"'), 'Burger Lab retains its own case study');
    continue;
  }
  assert.match(page, /<h2 id="case-workflow">/, `${path}: project workflow is visible in the HTML`);
  assert.match(page, /id="case-application">[^<]+<\/p>/, `${path}: project application is readable without JavaScript`);
  const workflow = page.split('id="case-workflow"')[1].split('id="case-technology"')[0];
  assert((workflow.match(/<h3>/g) || []).length >= 3, `${path}: the workflow follows at least three concrete steps`);
  assert.match(page, /<h2 id="case-technology">/, `${path}: production or prototype detail is visible`);
  assert.match(page, /<h2 id="case-industry">/, `${path}: industry takeaway is visible`);
}
const actualMedia = JSON.parse(await readFile('assets/completed-projects/manifest.json','utf8'));
for (const asset of actualMedia) for (const file of asset.outputs) { await access(file.replace(/^public\//,'dist/client/')); await access(file.replace(/^public\//,'dist/client/')+'.json'); }
for (const file of ['project-cybertruck-hd.mp4','project-cdrc-hd.mp4','project-cdrc-4k.mp4']) await access(`dist/client/videos/${file}`);
for(const document of pageHtml.values()) assert(!document.includes('AI workflow / explainer concept')&&!document.includes('Less busywork. More momentum.'), 'Withdrawn explainer must not remain on any route.');
assert(pageHtml.get('/services/animated-explainer-videos/').includes('/case-studies/animation-philips/'));
assert(!html.includes('class="reel-tabs"')&&!html.includes('id="possibilities"'), 'Withdrawn homepage capability carousel must be absent.');
assert.deepEqual([...html.matchAll(/class="study-card[^"]*"[^>]*data-project="([^"]+)"/g)].map(match=>match[1]), ['CDRC','Zoox','Boddle','Philips'], 'Homepage must feature exactly the four selected client projects in order.');
const ancestors=[];
for(const match of html.matchAll(/<\/?([a-z][a-z0-9-]*)\b[^>]*>/g)) {
 const tag=match[1], markup=match[0];
 if(markup.startsWith('</')) { const index=ancestors.findLastIndex(node=>node.tag===tag); if(index>=0)ancestors.splice(index); continue; }
 if(markup.includes('class="service-copy-collection"')) assert(ancestors.some(node=>node.markup.includes('class="service-scroll-sticky"')), 'Service sub-services and actions must be inside the sticky sequence.');
 if(!['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'].includes(tag)&&!markup.endsWith('/>'))ancestors.push({tag,markup});
}
const studioPage=pageHtml.get('/about/');
assert(!studioPage.includes('studio-material')&&!studioPage.includes('mixkit.co')&&!studioPage.includes('Material in motion'), 'Removed Studio material video must be absent.');
for(const [route,document] of pageHtml) for(const card of document.matchAll(/<a[^>]*class="(?:study-card|portfolio-piece|case-index-row)[^"]*"[^>]*>[\s\S]*?<\/a>/g)) {
 assert(!/Client (?:project|animation)\s*\/\s*NasyrTech/.test(card[0]), `${route}: client attribution must not obscure project cards`);
}
for(const slug of ['fastestvpn','zoox','boddle','cobra-kai','whatsapp-workflow','email-outreach','animation-cashopera','animation-petlea','animation-philips','animation-quality-homes','animation-mediaone']) {
 const page=pageHtml.get(`/case-studies/${slug}/`);
 assert(page,`Missing required case ${slug}`);
 assert(!/<iframe\b/.test(page),`${slug}: third-party content must load only after activation`);
 assert(!/<video\b[^>]*src=/.test(page),`${slug}: new media must not preload before activation`);
 if(slug.startsWith('animation-')) assert(page.includes('Watch the film')&&page.includes('Play the film'),`${slug}: client film playback must be available inside the case study`);
}
for(const slug of ['gap','microsoft-onenote','beautyline']) {
 const path='/case-studies/'+slug+'/', document=pageHtml.get(path);
 assert(document && pageHtml.get('/portfolio/').includes(path) && pageHtml.get('/case-studies/').includes(path), 'New project missing: '+slug);
 for(const match of document.matchAll(/(?:src|poster)="(\/(?:videos|images\/projects)\/[^"]+)"/g)) await access('dist/client'+match[1]);
 if(slug!=='beautyline') {
  assert(document.includes('"VideoObject"') && document.includes('kind="captions"') && document.includes('preload="none"'),slug+' case film');
  assert(!pageHtml.get('/portfolio/').includes('class="portfolio-film"'),slug+' portfolio card opens its case directly');
  const playerPath='/api/project-films/'+(slug==='gap'?'gap-campaign':'onenote-explainer')+'.mp4';
  assert(document.includes('<source src="'+playerPath+'"'),slug+' seekable case video');
  const crawlRules = await readFile('dist/client/robots.txt','utf8');
  assert(crawlRules.split(/\r?\n/).includes('Allow: '+playerPath+'$'),slug+' public playback crawl exception');
 }
}
for(const name of ['cybertruck','cdrc','fastestvpn','zoox']) {
 const slug=name==='cybertruck'?'tesla-cybertruck':name;
 const page=pageHtml.get(`/case-studies/${slug}/`);
 assert(page.includes('Watch the walkthrough')&&page.includes('Full homepage')&&page.includes('Live website'),`${slug}: all three accepted media views`);
 await access(`dist/client/videos/${name}-homepage-walkthrough.mp4`);
 await access(`dist/client/images/projects/${name}-full-homepage.webp`);
 const capture=JSON.parse(await readFile(`assets/project-captures/${name}/capture.json`,'utf8'));
 assert(capture.frames.length>80,`${slug}: genuine source scroll sequence retained`);
}
for(const slug of ['whatsapp-workflow','email-outreach']) {
 const page=pageHtml.get(`/case-studies/${slug}/`);
 assert(page.includes('Synthetic')||page.includes('synthetic'),`${slug}: sample data disclosure`);
 assert(page.includes('concept')&&page.includes('Replay'),`${slug}: interactive original concept`);
 assert(!page.includes('class="section local-film"')&&!page.includes('Play the film'),`${slug}: closing film section must be removed`);
 await checkInitialCaseCss(slug, page, path=>readFile('dist/client'+path,'utf8'));
}
for(const file of ['videos/whatsapp-workflow-hd.mp4','videos/whatsapp-workflow-4k.mp4','videos/email-outreach-hd.mp4','images/projects/whatsapp-film-poster.webp','images/projects/email-outreach-film-poster.webp']) await access(`dist/client/${file}`);
for(const [route,document] of pageHtml) {
 for(const match of document.matchAll(/<(?:img|video)\b[^>]*(?:src|poster)="(\/[^"?]+)"/g)) await access(`dist/client${match[1]}`).catch(()=>assert.fail(`${route}: missing media ${match[1]}`));
}
console.log(`Catalog verified: 81 linked offerings, 85 specific service pages, ${routes.filter(route=>route.kind==='case').length} case studies, priced packages, four captured walkthroughs, five embedded films, two captioned project films and seven service slides. Removed attribution, external watch links and portfolio closing reel do not ship.`);
const inboxDocument=await readFile('server/inbox-html.ts','utf8');
assert(/<meta name="robots" content="noindex, nofollow">/.test(inboxDocument),'The private inbox must request exclusion from search.');
await assert.rejects(access('dist/client/assistant-inbox/index.html'),{code:'ENOENT'},'The inbox shell must be served by the Worker so its security headers apply.');
assert(!sitemap.includes('/assistant-inbox/'),'The private inbox must not appear in the public sitemap.');
await access('dist/client/assistant-inbox/inbox.js');
await access('dist/client/assistant-inbox/inbox.css');
console.log('Private inbox excluded from the sitemap and marked noindex.');

// SEO identity and hierarchy regression coverage, November 2026.
const serviceDetailPaths = new Set(routes.filter(route => ['offering','specialty'].includes(route.kind)).map(route => route.path));
for (const [path, document] of pageHtml) {
  const schemas = [...document.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
  const org = schemas.find(item => item['@type'] === 'Organization');
  assert.equal(org.email, 'contact@nasyrtech.com', `${path}: contact identity`);
  assert.equal(org.contactPoint.url, `${base}/contact/`);
  if (path === '/') {
    assert(schemas.some(item => item['@type'] === 'WebSite' && item['@id'] === `${base}/#website`));
  } else {
    const crumbs = schemas.find(item => item['@type'] === 'BreadcrumbList');
    assert(crumbs && crumbs.itemListElement.length >= 2, `${path}: route hierarchy`);
    crumbs.itemListElement.forEach((crumb, index) => {
      assert.equal(crumb.position, index + 1);
      assert(pageHtml.has(new URL(crumb.item).pathname), `${path}: existing breadcrumb route`);
    });
    assert.equal(crumbs.itemListElement.at(-1).item, base + path);
    if (serviceDetailPaths.has(path)) {
      const nav = document.match(/<nav\b[^>]*aria-label="Breadcrumb"[^>]*>([\s\S]*?)<\/nav>/i);
      assert(nav, `${path}: breadcrumb navigation`);
      const trail = parseFragment(nav[1]).childNodes.filter(node => node.tagName === 'a' ||
        node.attrs?.some(attr => attr.name === 'aria-current' && attr.value === 'page'));
      const expected = trail.map(node => ({
        name: node.childNodes.map(child => child.value).join('').trim(),
        item: base + (node.attrs.find(attr => attr.name === 'href')?.value ?? path),
      }));
      assert.deepEqual(crumbs.itemListElement.map(({name,item}) => ({name,item})), expected, `${path}: breadcrumb names and destinations must match the visible trail`);
    }
  }
}
const placeNodes = studioPage => [...studioPage.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
const locationPage = pageHtml.get('/locations/');
const contactPage = pageHtml.get('/contact/');
const addresses = placeNodes(locationPage).find(item => item['@type'] === 'CollectionPage').mainEntity.itemListElement.map(entry => entry.item);
assert.deepEqual(addresses.map(place => place.address.addressLocality), ['Toronto','Sheridan','Brooklyn','Dubai']);
const serviceAreaPage = pageHtml.get('/service-areas/');
function verifyMobileHeroPreload(document, path) {
  const viewport = document.indexOf('<meta name="viewport"');
  const preload = document.search(/<link rel="preload" as="image" [^>]*fetchPriority="high"[^>]*>/i);
  assert(viewport >= 0 && preload > viewport && preload < document.indexOf('</head>'), `${path}: viewport must precede the responsive hero preload`);
}
verifyMobileHeroPreload(serviceAreaPage, '/service-areas/');
const directory = placeNodes(serviceAreaPage).find(item => item['@type'] === 'CollectionPage');
assert.equal(directory.mainEntity['@type'], 'ItemList');
const marketItems = directory.mainEntity.itemListElement;
assert.equal(directory.mainEntity.numberOfItems, marketRoutes.length);
assert.deepEqual(marketItems.map(entry => new URL(entry.item.url).pathname).sort(), marketRoutes.map(route => route.path).sort());
const directoryBody = serviceAreaPage.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
const cityDescriptions = new Set();
const cityTitlePilot = new Map([
  ['toronto', 'Toronto Web Design & AI Automation | NasyrTech'],
  ['dubai', 'Dubai Web Design & AI Automation | NasyrTech'],
  ['abu-dhabi', 'Abu Dhabi Web Design for Visitor Experiences | NasyrTech'],
  ['new-york', 'NYC Web Design & AI Automation | NasyrTech'],
  ['dallas', 'Dallas Showroom Web Design & Product Animation | NasyrTech'],
]);
const { module: { plansFor, priceSummary } } = await runnerImport('/src/pricing-data.ts');
for (const {path} of marketRoutes) {
  const cityPage = pageHtml.get(path);
  verifyMobileHeroPreload(cityPage, path);
  const body = cityPage.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
  const declarations = placeNodes(cityPage);
  const page = declarations.find(item => item['@type'] === 'WebPage');
  const service = page.mainEntity;
  const slug = path.split('/')[2];
  const guideTitle = cityTitlePilot.get(slug) ?? `${service.areaServed.name} Web Design, Automation, Marketing & Animation | NasyrTech`;
  assert.equal(page.name, guideTitle, `${path}: city guide schema title`);
  const htmlTitle = guideTitle.replaceAll('&', '&amp;');
  for (const tag of [`<title>${htmlTitle}</title>`, `property="og:title" content="${htmlTitle}"`, `name="twitter:title" content="${htmlTitle}"`]) {
    assert(cityPage.includes(tag), `${path}: expected guide title in ${tag}`);
  }
  assert(directoryBody.includes(`href="${path}"`), `${path}: visible, crawlable city link from directory`);
  assert.equal(service['@type'], 'Service');
  assert.equal(service.provider['@id'], base + '/#organization');
  assert.equal(service.areaServed['@type'], 'City');
  assert.equal(service.areaServed.containedInPlace['@type'], 'Country');
  assert.equal(service.serviceType.length, 4);
  assert(!service.address && !service.areaServed.address, `${path}: service areas must not create studio addresses`);
  const crumbs = declarations.find(item => item['@type'] === 'BreadcrumbList').itemListElement;
  assert.deepEqual(crumbs.map(crumb => crumb.name), ['Home', 'Service areas', service.areaServed.name], path);
  assert.equal(crumbs[1].item, base + '/service-areas/');
  assert(body.includes('href="/service-areas/"'), `${path}: visible parent directory breadcrumb`);
  assert(!cityDescriptions.has(page.description) && page.description.includes(service.areaServed.name), `${path}: distinct local description`);
  cityDescriptions.add(page.description);
  const metaDescription = cityPage.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1];
  assert.equal(metaDescription, page.description.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;'), path);
  assert(!/<meta\b[^>]*\bname="robots"[^>]*\bnoindex/i.test(cityPage), `${path}: indexable city guide`);
  for (const [id, family] of Object.entries({ website: 'websites-ecommerce', automation: 'ai-automation', marketing: 'marketing-growth', animation: 'animation-video' })) {
    const card = body.match(new RegExp(`<article\\b[^>]*\\bid="${id}"[^>]*>([\\s\\S]*?)<\\/article>`))?.[1];
    assert(card, `${path}: ${id} service card`);
    const links = [...card.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(match => new URL(match[1].replaceAll('&amp;', '&'), base + path));
    const brief = links.find(link => link.pathname === '/contact/' && link.searchParams.get('service') === family && link.searchParams.get('market') === slug && link.hash === '#project-brief');
    const offering = brief?.searchParams.get('offering');
    assert(offering && links.some(link => link.pathname === `/services/${offering}/` && link.searchParams.get('market') === slug),
      `${path}: ${id} named detail link keeps the selected city and offering`);
    const cityBriefs = pageHtml.get(`/services/${offering}/`)
      ?.match(/<section\b[^>]*class="[^"]*\bservice-market-examples\b[^"]*"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert(cityBriefs?.includes(`href="${path}#${id}"`), `${path}: ${offering} links back to the ${id} city brief`);
    assert(links.some(link => link.pathname === '/pricing/' && link.searchParams.get('service') === offering && link.searchParams.get('market') === slug), `${path}: ${id} pricing keeps city and offering`);
    const focused = plansFor({ slug: offering })[0];
    assert(card.includes(`aria-label="From ${priceSummary(focused)}. Compare `), `${path}: ${offering} starting price and billing`);
    const details = card.match(/<details\b[^>]*>([\s\S]*?)<\/details>/)?.[1];
    assert(details?.includes('<summary>What the starting price includes'), `${path}: ${offering} accessible starting-package disclosure`);
    const terms = [...details.matchAll(/<dt>([^<]+)<\/dt>\s*<dd>([^<]+)<\/dd>/g)].map(([, label, value]) => [label, value.replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#x27;', "'")]);
    assert.deepEqual(terms, [['Deliverable', focused.summary], ['Estimated delivery', focused.delivery], ['Reviews', focused.revisions]],
      `${path}: ${offering} starting terms match the Focused plan`);
  }
  assert(/<h3\b[^>]*>[^<]+\?<\/h3>\s*<p>[^<]+<\/p>/.test(body), `${path}: visible buyer question and answer`);
  assert(/class="market-source" href="https:\/\//.test(body), `${path}: published local context source`);
  const image = new URL(cityPage.match(/property="og:image" content="([^"]+)"/)[1]).pathname;
  assert([`/images/markets/${slug}-1280.webp`, `/images/markets/${slug}-atlas.webp`].includes(image), path);
  if (image.endsWith('-atlas.webp')) {
    const mobileImage = `/images/markets/${slug}-atlas-800.webp`;
    assert(body.includes(`${mobileImage} 800w`) && body.includes(`${image} 1200w`), `${path}: responsive atlas image`);
    await access(`dist/client${mobileImage}`);
  }
  assert(cityPage.includes(`property="og:image" content="${base}${image}"`) && cityPage.includes(`name="twitter:image" content="${base}${image}"`), `${path}: social previews`);
  await access(`dist/client${image}`);
}
const streetChecks = ['1235 Bay St.', '30 N Gould St Ste R', '195 Cadman Plz W, 12th Floor', '99 Street 1, Office 512'];
for (const [index,place] of addresses.entries()) {
  const fragment = new URL(place.url).hash.slice(1);
  assert(locationPage.includes(`id="${fragment}"`));
  assert(place.address.streetAddress.includes(streetChecks[index]));
  const map = new URL(place.hasMap);
  assert.equal(map.hostname, 'www.google.com');
  assert(map.searchParams.get('query').includes(place.address.streetAddress));
  for (const document of [contactPage, locationPage]) {
    const visible = document.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    assert(visible.includes(streetChecks[index]));
    assert(visible.includes(place.hasMap.replaceAll('&','&amp;')));
  }
}
for (const [path, document] of pageHtml) {
  const org = placeNodes(document).find(item => item['@type'] === 'Organization');
  assert.equal(org.telephone, '+13073379229', path);
  assert.equal(org.contactPoint.telephone, org.telephone, path);
  assert.deepEqual(org.address, addresses.map(place => place.address), path);
  assert(document.includes('href="tel:+13073379229"'), path);
  if (['offering','specialty','service'].includes(routes.find(route => route.path === path).kind)) {
    const service = placeNodes(document).find(item => item.mainEntity?.['@type'] === 'Service').mainEntity;
    for (const market of ['Canada','United States','United Arab Emirates']) assert(service.areaServed.some(item => item.name === market), path);
  }
}
for (const place of addresses) {
  const city = new URL(place.url).hash.slice(1);
  for (const width of [640,1200]) {
    const photo = '/images/locations/'+city+'-'+width+'.webp';
    assert(locationPage.includes(photo), 'Missing city photograph '+photo);
    await access('dist/client'+photo);
  }
}
assert(locationPage.includes('aria-label="Choose a studio location"'));
await access('dist/client/images/locations/world-land.svg');
await access('dist/client/images/locations/globe-poster.webp');
await access('dist/client/images/locations/globe-poster-512.webp');
assert(locationPage.includes('globe-poster-512.webp 512w') && serviceAreaPage.includes('globe-poster-512.webp 512w'));
await access('dist/client/images/nasyrtech-locations.png');
assert.equal(sitemap.split('<loc>'+base+'/locations/</loc>').length, 2);
assert(locationPage.includes('property="og:image" content="'+base+'/images/nasyrtech-locations.png"'));
console.log('Locations verified across the directory, Contact, all public footers, service markets, sitemap and structured addresses.');
assert.equal(sitemap.split('<loc>'+base+'/service-areas/</loc>').length, 2);
assert(serviceAreaPage.includes('property="og:image" content="'+base+'/images/markets/service-areas-globe.webp"'));
console.log(`Service areas verified: ${marketRoutes.length} city guides, reciprocal service links, city-preserving enquiries and packages, social previews and breadcrumbs.`);
const robots = await readFile('dist/client/robots.txt', 'utf8');
const assistantGuide = await readFile('dist/client/llms.txt', 'utf8');
assert(assistantGuide.startsWith('# NasyrTech\n\n> '));
const guidePaths = new Set();
for (const line of assistantGuide.split('\n').filter(line => line.startsWith('- '))) {
  const link = line.match(/^- \[[^\]]+\]\(([^)\s]+)\)(?:: \S.*)?$/);
  assert(link, `Invalid Markdown link in llms.txt: ${line}`);
  const url = new URL(link[1]);
  assert.equal(url.origin, base);
  assert.equal(url.href, base + url.pathname);
  assert(!guidePaths.has(url.pathname), `Repeated llms.txt destination: ${url.pathname}`);
  guidePaths.add(url.pathname);
  if (!pageHtml.has(url.pathname)) {
    assert(['/downloads/website-redesign-brief.txt','/sitemap.xml','/llms-full.txt'].includes(url.pathname), `Unpublished llms.txt destination: ${url.pathname}`);
    await access('dist/client' + url.pathname);
  }
}
for (const path of ['/services/','/pricing/','/case-studies/','/resources/','/locations/','/service-areas/','/contact/','/llms-full.txt']) assert(guidePaths.has(path));
console.log(`llms.txt verified with ${guidePaths.size} public destinations.`);
const expandedGuide = (await readFile('dist/client/llms-full.txt', 'utf8')).replace(/\r\n/g, '\n');
assert(expandedGuide.startsWith('# NasyrTech\n\n> '));
for (const [, destination] of expandedGuide.matchAll(/\]\(([^)\s]+)\)/g)) {
  const url = new URL(destination);
  assert.equal(url.href, base + url.pathname);
  assert(pageHtml.has(url.pathname) || url.pathname === '/sitemap.xml', `Unpublished llms-full.txt destination: ${url.pathname}`);
}
assert(robots.includes(`Sitemap: ${base}/sitemap.xml`));
assert(robots.includes(`Sitemap: ${base}/services-sitemap.xml`));
assert(robots.includes('Disallow: /api/') && robots.includes('Disallow: /assistant-inbox'));
console.log('SEO identity, website entity, breadcrumb hierarchy and crawl directives verified.');

// Buyer-focused answers must be visible and match FAQ JSON-LD on the real route.
const buyerRoutes=['website-design','landing-page-design','shopify-development','walmart-store-design','ebay-store-design','ecommerce-product-pages','workflow-automation','custom-ai-solutions','ai-chatbots','ai-voice-agents','whatsapp-automation','go-to-market','content-strategy','3d-product-animation'];
for(const slug of buyerRoutes){
  const document=pageHtml.get(`/services/${slug}/`);
  assert(document,`${slug}: buyer route exists`);
  const schemas=[...document.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match=>JSON.parse(match[1]));
  const questions=schemas.filter(item=>item['@type']==='FAQPage').flatMap(item=>item.mainEntity);
  assert(questions.length>=6,`${slug}: specific buyer questions rendered`);
  for(const question of questions){
    const escaped=question.acceptedAnswer.text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;');
    assert(document.includes(escaped),`${slug}: structured answer also visible`);
  }
  assert(document.includes(`offering=${slug}`),`${slug}: enquiry preserves the selected offering`);
}
console.log(`${buyerRoutes.length} high-intent buyer pages verified: visible answers, matching FAQ schema and offering-preserving enquiry links.`);
const productFilm = pageHtml.get('/services/3d-product-animation/');
assert(productFilm.includes('href="/downloads/3d-product-animation-shot-brief.csv" download'));
assert(productFilm.includes('href="/case-studies/tesla-cybertruck/"'));
assert(productFilm.includes('<title>3D Product Animation from CAD | NasyrTech</title>'));
const whatsappPilot = pageHtml.get('/services/whatsapp-automation/');
const dubaiPilot = pageHtml.get('/service-areas/dubai/');
for (const html of [whatsappPilot, dubaiPilot]) {
  assert(html.includes('href="/downloads/whatsapp-crm-handoff-checklist.csv" download'));
}
assert(whatsappPilot.includes('href="/case-studies/whatsapp-workflow/"'));
assert(dubaiPilot.includes('offering=whatsapp-automation&amp;market=dubai#project-brief'));
const contentStrategyPage = pageHtml.get('/services/content-strategy/');
assert(contentStrategyPage.includes('href="/downloads/content-strategy-brief.csv" download'));
assert(pageHtml.get('/resources/regional-launch-checklist/').includes('href="/services/content-strategy/"'));
await access('dist/client/downloads/content-strategy-brief.csv');
const worksheetPage = pageHtml.get('/services/workflow-automation/');
assert(worksheetPage.includes('id="time-savings"') && worksheetPage.includes('first pilot') && worksheetPage.includes('2.3 weeks'));
assert(worksheetPage.includes('property="og:image" content="' + base + '/images/services/workflow-worksheet-social.webp"'));
assert(pageHtml.get('/services/ai-automation/').includes('href="/services/workflow-automation/#time-savings"'));
assert(pageHtml.get('/services/ai-automation/').includes('<title>AI Automation &amp; Agents for Business | NasyrTech</title>'), 'AI automation page title');
await access('dist/client/images/services/workflow-worksheet-social.webp');
for (const asset of ['/videos/first-workflow.mp4','/videos/first-workflow.vtt','/images/services/first-workflow-poster.webp']) {
  assert(worksheetPage.includes(asset));
  await access('dist/client' + asset);
}
