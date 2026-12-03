// Related briefs share a pricing tab. Each scope retains its original price, URL and enquiry ID.
type PricingGroup = { title: string; scopes: readonly (readonly [slug: string, label: string])[] };

const groups: PricingGroup[] = [
  { title: 'Website design & builds', scopes: [
    ['website-design', 'Custom website'], ['wordpress-webflow', 'WordPress or Webflow site'], ['landing-page-design', 'Campaign landing page'],
  ] },
  { title: 'Existing website audits', scopes: [
    ['website-performance', 'Speed audit & fixes'], ['technical-seo', 'Technical SEO audit'],
  ] },
  { title: 'Marketplace storefronts', scopes: [
    ['walmart-store-design', 'Walmart storefront'], ['ebay-store-design', 'eBay storefront'],
  ] },
  { title: 'Mobile app development', scopes: [
    ['mobile-app-development', 'Mobile app build'], ['flutter-app-development', 'Shared Flutter codebase'], ['ios-android-apps', 'Native iOS or Android build'],
  ] },
  { title: 'Social media', scopes: [
    ['social-media-marketing', 'Publishing & campaign strategy'], ['social-media-management', 'Publishing & community management'],
  ] },
  { title: 'Ad campaign management', scopes: [
    ['google-ads-ppc', 'Google Ads'], ['paid-social', 'Paid social'],
  ] },
  { title: '2D animated explainers', scopes: [
    ['2d-animation', 'Main film'], ['animated-explainer-videos', 'Main film + 6-second teaser'],
  ] },
  { title: 'Whiteboard animation', scopes: [
    ['whiteboard-animation', 'Main film'], ['whiteboard-explainer-videos', 'Main film + illustrated PDF guide'],
  ] },
  { title: 'WhatsApp automation', scopes: [
    ['whatsapp-automation', 'Triggered messages & follow-up'], ['whatsapp-bots', 'Interactive support bot'],
  ] },
  { title: 'Business workflow automation', scopes: [
    ['business-process-automation', 'Internal handoffs'], ['inventory-automation', 'Stock & inventory'],
    ['ecommerce-automation', 'Store orders & fulfilment'], ['customer-support-workflows', 'Order lookup & support routing'],
  ] },
];

const bySlug = new Map(groups.flatMap(group => group.scopes.map(([slug]) => [slug, group] as const)));
export const pricingGroupFor = (slug: string) => bySlug.get(slug);
export const pricingTabSlug = (slug: string) => bySlug.get(slug)?.scopes[0][0] ?? slug;
export const isPricingTab = (slug: string) => pricingTabSlug(slug) === slug;

const scopeDescriptions: Record<string, string> = {
  'website-design': 'Build a custom website. Every tier includes responsive layouts, page metadata, a sitemap and a mobile speed check before launch.',
  'wordpress-webflow': 'Launch in WordPress or Webflow so your team can manage content. Page metadata, a sitemap and mobile speed checks are part of the build.',
  'landing-page-design': 'Give a campaign its own destination. The package covers page design, development, a lead form and launch checks. Ad spend is separate.',
  'website-performance': 'Improve a website that is already live. We measure the agreed templates, fix loading issues and show the before-and-after results.',
  'technical-seo': 'Find crawl and indexing issues on an existing website. Focused gives you the audit and fix list. Complete and Connected include implementation.',
  '2d-animation': 'Turn one message into an illustrated 2D film. Choose a length below. Each tier includes a script, a storyboard and the finished animation.',
  'animated-explainer-videos': 'Get the same 2D film plus a separate six-second edit to introduce it on social media or in an ad.',
  'whiteboard-animation': 'Explain a process through a narrated or text-led drawing sequence. Compare film length, voiceover and export formats below.',
  'whiteboard-explainer-videos': 'Get the same whiteboard film plus a one-page illustrated PDF and three stills your audience can refer to afterwards.',
};

export const pricingIntroduction = (offer: {slug:string; intro:string}) => scopeDescriptions[offer.slug] ?? offer.intro;

const scopeTitles: Record<string,string> = {
  'landing-page-design': 'Campaign landing page', 'website-performance': 'Speed audit for an existing website',
  'technical-seo': 'Technical SEO audit for an existing website',
  '2d-animation': '2D animated explainer', 'animated-explainer-videos': '2D animated explainer with teaser',
  'whiteboard-animation': 'Whiteboard film', 'whiteboard-explainer-videos': 'Whiteboard film with illustrated guide',
};
export const pricingTitle = (offer: {slug:string; title:string}) => scopeTitles[offer.slug] ?? offer.title;
