import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { analyticsChannelFor } from '../../shared/site-analytics.ts';
import { requestedMarket } from '../../src/market-index.ts';
import { projectLinkFor } from '../../src/project-market-links.ts';
import { offerings, offeringContact, offeringPath, pricingPath } from '../../src/service-offerings.ts';
import { services } from '../../src/content.ts';
import { plansFor } from '../../src/pricing-data.ts';
import { resolvePage } from '../../src/routes.ts';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';

test('the public YouTube profile link has a contact-only campaign label', () => {
  const tags = 'utm_source=youtube&utm_medium=organic_social&utm_campaign=channel_profile';
  const params = new URLSearchParams(tags);
  assert.equal(analyticsChannelFor('/contact/', params), 'channel_profile:youtube');
  assert.equal(analyticsChannelFor('/services/workflow-automation/', params), 'untagged');
  assert.equal(analyticsChannelFor('/contact/', new URLSearchParams()), 'untagged');
  for (const [field, value] of [['utm_source', 'linkedin'], ['utm_medium', 'cpc'], ['utm_campaign', 'unknown']]) {
    const changed = new URLSearchParams(tags);
    changed.set(field, value);
    assert.equal(analyticsChannelFor('/contact/', changed), 'untagged');
    changed.delete(field);
    assert.equal(analyticsChannelFor('/contact/', changed), 'untagged');
  }
  params.append('utm_source', 'youtube');
  assert.equal(analyticsChannelFor('/contact/', params), 'untagged');
});

test('the YouTube demos label applies only to the published Labs link', () => {
  const tags = 'utm_source=youtube&utm_medium=organic_social&utm_campaign=interactive_demos';
  assert.equal(analyticsChannelFor('/labs/', new URLSearchParams(tags)), 'interactive_demos:youtube');
  for (const otherPage of ['/contact/', '/labs/emirates-seat-experience/', '/services/workflow-automation/']) {
    assert.equal(analyticsChannelFor(otherPage, new URLSearchParams(tags)), 'untagged');
  }
  for (const otherTags of [
    '',
    tags.replace('youtube', 'linkedin'),
    tags.replace('organic_social', 'cpc'),
    tags.replace('interactive_demos', 'channel_profile'),
    tags + '&utm_campaign=interactive_demos',
  ]) assert.equal(analyticsChannelFor('/labs/', new URLSearchParams(otherTags)), 'untagged');
});

test('the product launch article tags only its go-to-market enquiry journey', () => {
  const name = 'product_launch_checklist';
  const campaign = {name, source: 'linkedin'};
  const article = '/resources/regional-launch-checklist/';
  const target = '/contact/?service=marketing-growth&offering=go-to-market#project-brief';
  const link = new URL(projectLinkFor(target, undefined, article, campaign), 'https://www.nasyrtech.com');
  const articleQuery = new URLSearchParams('utm_campaign=product_launch_checklist&utm_source=linkedin&utm_medium=organic_social');
  assert.equal(link.searchParams.get('utm_campaign'), name);
  assert.equal(link.searchParams.get('utm_source'), 'linkedin');
  assert.equal(link.hash, '#project-brief');
  assert.equal(analyticsChannelFor(article, articleQuery), name + ':linkedin');
  assert.equal(analyticsChannelFor(link.pathname, link.searchParams), name + ':linkedin');
  assert.equal(analyticsChannelFor('/about/', articleQuery), 'untagged');
  assert.equal(analyticsChannelFor('/contact/', articleQuery), 'untagged');
  assert.equal(projectLinkFor('/contact/?offering=website-design', undefined, article, campaign), '/contact/?offering=website-design');
});

test('a project market follows a named service, pricing selection and exact package through standard links', () => {
  const market = requestedMarket(new URLSearchParams('market=toronto'));
  const item = offerings.find(offer => offer.slug === 'animated-explainer-videos');
  const family = services[item.parent].id;
  const complete = plansFor(item).find(plan => plan.name === 'Complete');
  assert.equal(projectLinkFor(offeringPath(item), market), '/services/animated-explainer-videos/?market=toronto');
  assert.equal(projectLinkFor(pricingPath(family, item.slug), market),
    '/pricing/?category=animation-video&service=animated-explainer-videos&market=toronto#packages');
  assert.equal(projectLinkFor(offeringContact(item, complete.name), market),
    '/contact/?service=animation-video&offering=animated-explainer-videos&package=Complete&market=toronto#project-brief');
});

test('city context is opt-in, independent of untrusted query values and limited to project destinations', () => {
  const singapore = requestedMarket(new URLSearchParams('market=singapore'));
  for (const path of ['/service-areas/toronto/#animation', '/locations/#brooklyn', '/privacy-policy/', '/terms-and-conditions/', '/about/', '#project-brief', 'https://www.example.test/case-studies/', '//external.test/contact/', 'mailto:contact@example.test']) {
    assert.equal(projectLinkFor(path, singapore), path);
  }
  for (const source of ['', 'market=outside', 'service=toronto', 'market=https%3A%2F%2Fexample.test']) {
    assert.equal(projectLinkFor('/pricing/#packages', requestedMarket(new URLSearchParams(source))), '/pricing/#packages');
  }
  assert.equal(projectLinkFor('/contact/?market=toronto#project-brief', singapore), '/contact/?market=singapore#project-brief');
});

test('the redesign campaign keeps its source, city and exact package on the website design journey', () => {
  const market = requestedMarket(new URLSearchParams('market=toronto'));
  const item = offerings.find(offer => offer.slug === 'website-design');
  const family = services[item.parent].id;
  const landing = offeringPath(item);
  const checkLink = (path, currentPath) => {
    const url = new URL(projectLinkFor(path, market, currentPath, 'linkedin'), 'https://www.example.test');
    assert.equal(url.searchParams.get('market'), 'toronto');
    assert.equal(url.searchParams.get('utm_source'), 'linkedin');
    assert.equal(url.searchParams.get('utm_medium'), 'organic_social');
    assert.equal(url.searchParams.get('utm_campaign'), 'website_redesign_brief');
    return url;
  };
  const pricing = checkLink(pricingPath(family, item.slug), landing);
  assert.equal(pricing.searchParams.get('service'), 'website-design');
  assert.equal(pricing.hash, '#packages');
  const contact = checkLink(offeringContact(item, 'Complete'), pricing.pathname);
  assert.equal(contact.searchParams.get('offering'), 'website-design');
  assert.equal(contact.searchParams.get('package'), 'Complete');
  assert.equal(contact.hash, '#project-brief');
  assert.equal(analyticsChannelFor(landing, contact.searchParams), 'website_redesign_brief:linkedin');
  assert.equal(analyticsChannelFor(contact.pathname, contact.searchParams), 'website_redesign_brief:linkedin');
  assert.equal(analyticsChannelFor(pricing.pathname, pricing.searchParams), 'untagged');
  for (const [field, value] of [['offering', 'workflow-automation'], ['utm_source', 'unknown'], ['utm_medium', 'paid_social'], ['utm_campaign', 'first-workflow']]) {
    const query = new URLSearchParams(contact.searchParams);
    query.set(field, value);
    assert.equal(analyticsChannelFor(contact.pathname, query), field === 'utm_campaign' ? 'linkedin' : 'untagged');
  }
  assert.equal(projectLinkFor('/contact/?offering=workflow-automation', market, landing, 'linkedin'),
    '/contact/?offering=workflow-automation&market=toronto');
  assert.equal(projectLinkFor('/contact/#faq', market, '/contact/', 'linkedin'), '#faq');
});

test('the redesign article attributes tagged visits and carries source to design enquiries', () => {
  const landing = '/resources/website-redesign-handover/';
  const tags = 'utm_source=linkedin&utm_medium=organic_social&utm_campaign=website_redesign_brief';
  const query = new URLSearchParams(tags);
  const channel = 'website_redesign_brief:linkedin';
  assert.equal(analyticsChannelFor(landing, query), channel);
  assert.equal(analyticsChannelFor('/resources/website-enquiry-handoff/', query), 'untagged');
  assert.equal(analyticsChannelFor(landing, new URLSearchParams(tags.replace('linkedin', 'unknown'))), 'untagged');

  const origin = 'https://www.example.test';
  for (const path of ['/services/website-design/#website-redesign-brief', '/contact/?offering=website-design#project-brief']) {
    const link = new URL(projectLinkFor(path, undefined, landing, 'linkedin'), origin);
    for (const [name, value] of query) assert.equal(link.searchParams.get(name), value);
    assert.equal(link.hash, new URL(path, origin).hash);
    assert.equal(analyticsChannelFor(link.pathname, link.searchParams), channel);
  }
});

test('the published Threads checklist preview joins the redesign journey without accepting unrelated tags', () => {
  const query = new URLSearchParams('utm_source=threads&utm_medium=organic_social&utm_campaign=redesign_checklist');
  assert.equal(analyticsChannelFor('/services/website-design/', query), 'website_redesign_brief:threads');
  query.set('utm_source', 'linkedin');
  assert.equal(analyticsChannelFor('/services/website-design/', query), 'untagged');
  query.set('utm_source', 'threads');
  query.set('utm_medium', 'paid_social');
  assert.equal(analyticsChannelFor('/services/website-design/', query), 'untagged');
});

test('a guide’s case study, portfolio and contact links keep the current city and clean canonical routes', () => {
  const market = requestedMarket(new URLSearchParams('market=toronto'));
  const casePath = '/case-studies/' + market.caseSlug + '/';
  for (const path of [casePath, '/case-studies/', '/portfolio/', '/contact/']) {
    const link = projectLinkFor(path, market);
    assert.equal(link, path + '?market=toronto');
    assert.equal(resolvePage(link).path, path);
    assert.equal(projectLinkFor(path), path);
  }
  const vancouver = requestedMarket(new URLSearchParams('market=vancouver'));
  assert.equal(projectLinkFor(casePath + '?market=toronto', vancouver), casePath + '?market=vancouver');
});

test('the footer FAQ and same-document brief retain the selected city and fragment', () => {
  const toronto = requestedMarket(new URLSearchParams('market=toronto'));
  const faq = new URL(projectLinkFor('/contact/#faq', toronto), 'https://www.example.test');
  assert.equal(faq.search, '?market=toronto');
  assert.equal(faq.hash, '#faq');
  assert.equal(resolvePage(faq.pathname + faq.search).path, '/contact/');
  const form = new URL('https://www.example.test/contact/?service=animation-video&package=Complete&market=toronto#project-brief');
  const packageFaq = new URL(projectLinkFor('/contact/#faq', toronto, form.pathname), form);
  assert.equal(packageFaq.search, form.search);
  assert.equal(packageFaq.hash, '#faq');
  const brief = new URL(projectLinkFor('/contact/#project-brief', toronto, packageFaq.pathname), packageFaq);
  assert.equal(brief.search, packageFaq.search);
  assert.equal(brief.hash, '#project-brief');
});

test('city guides pre-render their featured work and FAQ handoffs, and the contact FAQ links to its own form', async t => {
  const server = await createServer({
    configFile: false, plugins: [react()], appType: 'custom',
    server: { middlewareMode: true, ws: false, watch: null },
    ssr: { noExternal: ['gsap'] },
  });
  t.after(() => server.close());
  const { render } = await server.ssrLoadModule('/tests/astro/legacy/entry-server.tsx');
  const { markets } = await server.ssrLoadModule('/src/market-index.ts');
  for (const { slug, caseSlug } of markets) {
    const html = render('/service-areas/' + slug + '/');
    assert(html.includes('data-cursor="READ" href="/case-studies/' + caseSlug + '/?market=' + slug + '"'), slug);
    assert(html.includes('href="/contact/?market=' + slug + '#faq"'), slug);
    assert(html.includes('href="/privacy-policy/"'), slug);
    assert(html.includes('href="/locations/#toronto"'), slug);
    assert.equal(html.includes('id="reconciliation-example"'), slug === 'toronto', slug);
    if (slug === 'toronto') {
      const animationCard = html.match(/<article[^>]*id="animation"[\s\S]*?<\/article>/)?.[0];
      assert(animationCard?.includes('href="#reconciliation-example"'));
      assert(html.includes('href="/videos/toronto-reconciliation.mp4"'));
      assert.doesNotMatch(html, /<(?:video|source|link)\b[^>]*(?:src|href)="\/videos\/toronto-reconciliation\.mp4"/i);
      assert.match(html, /href="\/downloads\/toronto-reconciliation-production-brief\.txt"[^>]*\bdownload\b/);
      assert(html.includes('CAD 1,250') && html.includes('CAD 1,215') && html.includes('CAD 35'));
    }
  }
  const contact = render('/contact/');
  assert.match(contact, /<form\b[^>]*id="project-brief"[^>]*tabindex="-1"/i);
  assert.match(contact, /<section\b[^>]*id="faq"[^>]*tabindex="-1"/i);
  assert.match(contact, /href="#faq"/);
  assert.match(contact, /href="#project-brief"[^>]*>Plan your project/);
});

test('the editable Toronto brief preserves the selected animation service in its buyer links', async () => {
  const brief = await readFile(new URL('../../public/downloads/toronto-reconciliation-production-brief.txt', import.meta.url), 'utf8');
  const market = requestedMarket(new URLSearchParams('market=toronto'));
  const item = offerings.find(offer => offer.slug === 'animated-explainer-videos');
  const selections = [offeringPath(item), pricingPath(services[item.parent].id, item.slug), offeringContact(item)];
  for (const path of selections) assert(brief.includes('https://www.nasyrtech.com' + projectLinkFor(path, market)));
  assert(brief.includes('https://www.nasyrtech.com/service-areas/toronto/#reconciliation-example'));
});
