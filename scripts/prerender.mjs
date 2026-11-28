import { createServer } from "vite";
import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { dirname } from "node:path";
import react from '@vitejs/plugin-react';

// Build real, readable documents for every route. Native links keep direct
// navigation, refresh, browser history and no-JavaScript navigation intact.
const server = await createServer({ configFile:false, plugins:[react()], server: { middlewareMode: true }, appType: "custom", ssr: { noExternal: ["gsap"] } });
const escape = value => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
try {
  const { render, services, specialties, offerings, offeringLink, plansFor, pages, resolvePage, origin } = await server.ssrLoadModule("/src/entry-server.tsx");
  const { socialProfiles } = await server.ssrLoadModule("/src/social-links.ts");
  const { studioContact, studioLocations, studioLocationRoles, studioLocationSummary, serviceMarkets, mapUrl } = await server.ssrLoadModule('/shared/studio-locations.ts');
  const { markets, marketPath } = await server.ssrLoadModule('/src/market-index.ts');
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
  const template = await readFile("dist/client/index.html", "utf8");
  const artifacts = await readdir('dist/client/assets');
  const pageScripts = { home:artifacts.find(name=>/^HomePage-.*\.js$/.test(name)), inner:artifacts.find(name=>/^InnerPages-.*\.js$/.test(name)) };
  const innerStyles = artifacts.filter(name=>/^InnerPages-.*\.css$/.test(name));
  const latinFont = artifacts.find(name=>/^archivo-latin-wght-normal-.*\.woff2$/.test(name));
  if (!template.includes('<div id="root"></div>')) throw new Error("Expected clean Vite output before prerendering.");
  const organization = {
    "@context": "https://schema.org", "@type": "Organization", "@id": `${origin}/#organization`,
    name: "NasyrTech", url: `${origin}/`, email: studioContact.email, telephone: studioContact.telephone,
    address: places.map(place => place.address), location: places, areaServed,
    contactPoint: { "@type": "ContactPoint", contactType: "sales", email: studioContact.email, telephone: studioContact.telephone, url: `${origin}/contact/` }, logo: `${origin}/images/nasyrtech-logo.png`, sameAs: [...socialProfiles.map(profile => profile.url), 'https://x.com/NasyrTech'],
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
  for (const page of [...pages, resolvePage("/404/")]) {
    const html = render(page.path);
    if (!html.includes("<h1") || /^<div[^>]*inert=/.test(html)) throw new Error(`Unreadable route: ${page.path}`);
    const specificOffering=offerings.find(item=>page.path===`/services/${item.slug}/`);
    const market = page.kind === 'market' ? markets[page.index] : undefined;
    const isBoddleCase = page.path === '/case-studies/boddle/';
    const schema = page.kind === "home" ? organization : {
      "@context": "https://schema.org",
      "@type": page.kind === "about" ? "AboutPage" : page.kind === "contact" ? "ContactPage" : ["portfolio","cases","services","pricing","locations","service-areas","resources"].includes(page.kind) ? "CollectionPage" : "WebPage",
      "@id": origin + page.path, url: origin + page.path, name: page.title, description: page.description,
      isPartOf: { "@type": "WebSite", "@id": `${origin}/#website`, name: "NasyrTech", url: `${origin}/` },
      ...(page.kind === 'locations' ? {mainEntity: {'@type':'ItemList', name:'NasyrTech studio addresses', numberOfItems:places.length, itemListElement:places.map((item, index) => ({'@type':'ListItem', position:index+1, item}))}} : {}),
      ...(page.kind === 'service-areas' ? {mainEntity: marketList} : {}),
      ...(page.kind === 'resource-article' ? {mainEntity:{'@type':'Article',headline:page.articleHeadline ?? (page.path === '/resources/choose-first-workflow-automation/' ? 'Which workflow should a small business automate first?' : page.path === '/resources/animated-explainer-brief/' ? 'Plan an animated explainer that gets to the point' : 'How to stop website enquiries falling between the cracks'),description:page.description,image:origin+page.image,datePublished:page.articleDate ?? '2026-11-21',dateModified:page.articleDate ?? '2026-11-21',author:{'@id':`${origin}/#organization`},publisher:{'@id':`${origin}/#organization`},mainEntityOfPage:origin+page.path}} : {}),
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
        "@type": "CreativeWork", name: isBoddleCase ? 'Boddle educational game case study' : page.title.split(" — ")[0],
        description: page.description, image: origin + page.image, creator: { "@id": `${origin}/#organization` },
        creativeWorkStatus: page.projectStatus || "Concept study",
        ...(isBoddleCase ? {url: origin + page.path, about: {'@type':'VideoGame', name:'Boddle', url:page.liveUrl}} : page.liveUrl ? {url:page.liveUrl} : {}),
      } } : {}),
    };
    if (schema.mainEntity?.['@type'] === 'Service' && !schema.mainEntity.areaServed) schema.mainEntity.areaServed = areaServed;
    if(specificOffering&&schema.mainEntity) schema.mainEntity.offers=packageOffers(specificOffering);
    let result = template
      .replace('<div id="root"></div>', () => `<div id="root">${html}</div>`)
      .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escape(page.title)}</title>`)
      .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/, () => `<meta name="description" content="${escape(page.description)}" />`)
      .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/, () => `<link rel="canonical" href="${origin + page.path}" />`)
      .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,"\\u003c")}</script>`);
    for (const [key,value] of Object.entries({ title:page.title, description:page.description, url:origin+page.path, image:origin+(page.image || "/images/vora-audio.webp"), "image:alt":page.imageAlt || "NasyrTech VORA audio concept: black headphones and blue packaging" })) {
      result = result.replace(new RegExp(`<meta\\s+property="og:${key}"\\s+content="[^"]*"\\s*\\/>`), () => `<meta property="og:${key}" content="${escape(value)}" />`);
    }
    if (['locations', 'service-areas', 'market', 'contact', 'resources', 'resource-article'].includes(page.kind)) {
      const preview = {'twitter:title':page.title, 'twitter:description':page.description, 'twitter:image':origin+page.image, 'twitter:image:alt':page.imageAlt};
      result = result.replace('</head>', Object.entries(preview).map(([name,content]) => `<meta name="${name}" content="${escape(content)}" />`).join('') + '</head>');
    }
    if (page.kind === "home") result = result.replace("</head>", '<meta name="google-site-verification" content="yXYPdtVMEP1OOKLcjRN1HWGfbQjhjI6qth5n3OWbWe0" /><meta name="msvalidate.01" content="5F44C510B44D218C215EE646F305CBE6" /></head>');
    if (page.kind === "not-found") result = result.replace("</head>", '<meta name="robots" content="noindex,follow" /></head>');
    // Describe the same real route hierarchy used by navigation; no synthetic locations.
    const website = { "@context": "https://schema.org", "@type": "WebSite", "@id": `${origin}/#website`, url: `${origin}/`, name: "NasyrTech", publisher: { "@id": `${origin}/#organization` } };
    const { hasOfferCatalog, ...organizationIdentity } = organization;
    const additional = page.kind === "home" ? [website] : page.kind === "not-found" ? [] : [organizationIdentity];
    if (page.kind !== "home" && page.kind !== "not-found") {
      const crumbs = [{name: "Home", path: "/"}];
      if (page.path.startsWith("/services/") && page.path !== "/services/") crumbs.push({name: "Services", path: "/services/"});
      if (page.kind === "case") crumbs.push({name: "Case studies", path: "/case-studies/"});
      if (page.kind === "resource-article") crumbs.push({name: "Resources", path: "/resources/"});
      if (market) crumbs.push({name: 'Service areas', path: '/service-areas/'});
      const directoryNames = {locations: "Locations", "service-areas": "Service areas"};
      const name = market?.city ?? directoryNames[page.kind] ?? page.title.split(" | ")[0];
      crumbs.push({name, path: page.path});
      additional.push({"@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((crumb, index) => ({"@type": "ListItem", position: index + 1, name: crumb.name, item: origin + crumb.path}))});
    }
    result = result.replace('</head>', additional.map(item => `<script type="application/ld+json">${JSON.stringify(item).replace(/</g,"\\u003c")}</script>`).join('') + '</head>');
    // Style server-rendered media immediately, including before JavaScript arrives.
    const routeAssets = `${page.kind==='home'?'':innerStyles.map(name=>`<link rel="stylesheet" href="/assets/${name}" />`).join('')}<link rel="modulepreload" href="/assets/${page.kind==='home'?pageScripts.home:pageScripts.inner}" />${latinFont?`<link rel="preload" as="font" href="/assets/${latinFont}" type="font/woff2" crossorigin />`:''}`;
    result=result.replace('</head>',`${routeAssets}</head>`);
    if (market || page.kind === 'service-areas') {
      // Resolve the responsive image against the mobile viewport before the
      // preload scanner chooses a candidate for the hero.
      const heroPreload = result.match(/<link rel="preload" as="image" [^>]*fetchPriority="high"[^>]*>/i)?.[0];
      if (heroPreload) result = result.replace(heroPreload, '').replace(/<meta name="viewport"[^>]*>/, viewport => viewport + heroPreload);
    }
    const out = page.kind === "not-found" ? "dist/client/404.html" : page.path === "/" ? "dist/client/index.html" : `dist/client${page.path}index.html`;
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, result);
  }
  // Use the date of a material page edit. A rebuild alone does not change it.
  const contentUpdates = new Map([
    ['/', '2026-11-22'],
    ['/about/', '2026-11-22'],
    ['/contact/', '2026-11-22'],
    ['/locations/', '2026-11-22'],
    ['/privacy-policy/', '2026-11-20'],
    ['/terms-and-conditions/', '2026-11-20'],
    ['/services/workflow-automation/', '2026-11-20'],
    ['/services/ai-automation/', '2026-11-20'],
    ['/resources/', '2026-11-22'],
    ['/resources/regional-launch-checklist/', '2026-11-22'],
    ['/resources/game-hud-handoff/', '2026-11-22'],
    ['/resources/gtm-engineering-sales-sequences/', '2026-11-22'],
    ['/resources/website-redesign-handover/', '2026-11-22'],
    ['/resources/tourism-website-redesign/', '2026-11-24'],
    ['/resources/sports-club-website-redesign/', '2026-11-28'],
    ['/services/website-design/', '2026-11-22'],
    ['/services/go-to-market/', '2026-11-22'],
    ['/resources/website-enquiry-handoff/', '2026-11-21'],
    ['/resources/animated-explainer-brief/', '2026-11-21'],
    ['/resources/choose-first-workflow-automation/', '2026-11-21'],
  ]);
  const sitemap = entries => {
    const urls = entries.map(({path}) => {
      const date = contentUpdates.get(path);
      const lastmod = date ? `<lastmod>${date}</lastmod>` : '';
      return `  <url><loc>${origin + path}</loc>${lastmod}</url>`;
    });
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
  };
  await writeFile("dist/client/sitemap.xml", sitemap(pages));
  await writeFile("dist/client/service-areas-sitemap.xml", sitemap(pages.filter(page => page.kind === 'service-areas' || page.kind === 'market')));
  await writeFile("dist/client/services-sitemap.xml", sitemap(pages.filter(page => page.path.startsWith('/services/'))));
  await writeFile("dist/client/route-manifest.json", JSON.stringify(pages.map(({path,title,kind})=>({path,title,kind})),null,2));
  console.log(`Pre-rendered ${pages.length} pages and a 404 document; ${services.length} service categories, ${services.reduce((n,s)=>n+s.items.length,0)} offerings.`);
} finally { await server.close(); }
