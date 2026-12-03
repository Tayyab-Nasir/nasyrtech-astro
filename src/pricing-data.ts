import type { Offering } from './service-offerings';
import { standardPackageFeatures } from './package-guarantees';

type Three<T> = readonly [T, T, T];
export type Billing = 'project' | 'month' | 'setup';
export const planNames = ['Focused', 'Complete', 'Connected'] as const;
export type PlanName = typeof planNames[number];
export type ServicePlan = { name: PlanName; price: number; currency: 'USD'; billing: Billing; summary: string; features: string[]; delivery: string; revisions: string; note: string };
type Profile = { billing: Billing; scope: Three<string>; delivery: Three<string>; shared: readonly string[]; upgrades: readonly [readonly string[], readonly string[]]; note: string };

// Reference-informed package scopes. Amounts are NasyrTech's listed USD prices,
// not a claim that promotional offers establish a statistical industry average.
const designNote = 'Digital design files included. Printing, manufacturing and shipping are not included.';
const buildNote = 'Client supplies approved content and access. Hosting, domains, paid plugins and third-party subscriptions are not included.';
const marketingNote = 'Management and creative fees only. Advertising spend, software subscriptions and purchased media are not included. Results are not guaranteed.';
const filmNote = 'The package covers one approved script in one language, licensed stock music and MP4 exports. Live filming and extra languages are separate.';
const aiNote = 'For supported APIs and client-approved data. Model usage, telephony, messaging and software subscriptions are billed by their providers; ongoing maintenance is not included.';
function scope(billing: Billing, units: Three<string>, delivery: Three<string>, shared: readonly string[], upgrades: Profile['upgrades'], note: string): Profile {
  return { billing, scope: units, delivery, shared, upgrades, note };
}
const profiles = {
  strategy: scope('project', ['One brand / one priority audience', 'One brand / up to 3 audience segments', 'One brand / up to 5 segments and 2 markets'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Discovery workshop','Competitor and audience research','Positioning, value proposition and messaging document'], [['Customer personas and messaging hierarchy'],['Launch messaging and implementation workshop']], 'Includes the strategy document and workshops in the selected scope. Visual identity design and campaign production are separate.'),
  identity: scope('project', ['Logo, palette and typography', 'Full identity system', 'Identity and rollout assets'], ['2–3 weeks','3–4 weeks','4–6 weeks'], ['Primary logo and alternate lockup','Color and typography specifications','Editable vector files and brand asset folder'], [['20-page brand guide','Business card and email signature'],['40-page extended guide','6 social templates and 3 merchandise mockups']], designNote),
  logo: scope('project', ['One final logo with alternate lockup and icon', 'Logo and mini brand guide', 'Logo, usage guide and social assets'], ['5–7 business days','7–10 business days','10–15 business days'], ['Brand discovery and visual research','Primary logo, alternate lockup and icon','SVG, EPS, PDF, PNG and JPG exports'], [['Color and typography mini-guide','Business card and email signature'],['12-page logo usage guide','4 social profile and cover assets']], designNote),
  guidelines: scope('project', ['Up to 12 pages / existing identity', 'Up to 25 pages / existing identity', 'Up to 40 pages / existing identity'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Logo usage, spacing and minimum size','Color, typography and layout rules','Editable source and digital brand guide'], [['Photography and graphic style rules','4 application examples'],['Tone-of-voice and accessibility guidance','8 application examples and team walkthrough']], 'Requires an existing approved logo and identity. New logo design and printing are not included.'),
  packaging: scope('project', ['1 product / 1 packaging format', '3 products / 1 packaging family', '6 products / up to 2 packaging formats'], ['1–2 weeks','2–3 weeks','3–5 weeks'], ['Artwork on supplier-provided dielines','Print-ready files and 3D presentation mockups'], [['Variant color and information system'],['Production artwork checklist and supplier handover']], 'Supplier dielines and approved label text required. Structural engineering, regulatory review, printing and physical samples are not included.'),
  stationery: scope('project', ['3 stationery items', '6 print or stationery items', '10 coordinated print items'], ['5–7 business days','1–2 weeks','2–3 weeks'], ['Existing-brand visual adaptation','Business card, letterhead and envelope','Print-ready PDF and editable artwork'], [['Email signature and presentation cover'],['Print specification sheet and organized asset library']], designNote),
  brochure: scope('project', ['4-page brochure or 2 promotional layouts', '8-page brochure and 3 promotional layouts', '16-page brochure and 6 promotional layouts'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Layout direction and image placement','Client-supplied approved copy','Print-ready and digital PDF exports'], [['Reusable layout styles'],['Digital presentation adaptation and print checklist']], designNote),
  merchandise: scope('project', ['2 merchandise items / 1 finished design each', '4 coordinated merchandise items', '8 coordinated merchandise items'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Brand artwork adapted to product templates','Placement and color specifications','Production artwork and presentation mockups'], [['Light and dark product variants'],['Campaign collection board and supplier handover']], designNote),
  socialAssets: scope('project', ['6 branded templates / 1 platform', '12 branded templates / 2 platforms', '24 branded templates / 3 platforms'], ['5–7 business days','1–2 weeks','2–3 weeks'], ['Profile and cover assets','Editable Canva or Figma templates','Typography, color and safe-area guidance'], [['Feed and story adaptations'],['Campaign launch set and template training']], 'Template design only; social posting, management and photography are not included.'),
  artDirection: scope('project', ['1 campaign / 1 finished direction', '1 campaign / 2 finished directions', '2 finished campaign directions / rollout system'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Creative brief and reference research','Moodboard, palette and composition rules','3 key visual mockups per direction'], [['Channel adaptation guidelines'],['Production treatment and creative handover workshop']], 'Creative direction and mockups only. Final photography, filming and production are not included.'),
  website: scope('project', ['Up to 5 unique website pages', 'Up to 10 pages with CMS or blog', 'Up to 20 pages with 2 integrations'], ['2–3 weeks','3–5 weeks','5–8 weeks'], ['Custom responsive design and development','Contact form and basic analytics setup','Page titles, metadata, sitemap and accessibility checks','Mobile speed test and image optimization before launch'], [['CMS training and blog templates','30-day defect correction'],['Content migration for up to 20 pages','60-day defect correction and launch walkthrough']], buildNote),
  ux: scope('project', ['Up to 5 unique screen designs', 'Up to 10 screens and 1 user journey', 'Up to 20 screens and 3 user journeys'], ['1–2 weeks','2–3 weeks','3–5 weeks'], ['User-flow and wireframe planning','Responsive desktop and mobile layouts','Editable Figma files and developer handover'], [['Clickable prototype and reusable components'],['5 moderated usability sessions','Interaction states and design documentation']], 'Design and research only; development is not included. Usability participants are client-provided.'),
  landing: scope('project', ['1 landing page / up to 6 sections', '1 landing page / up to 10 sections', '3 landing pages / up to 8 sections each'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Responsive design and development','Conversion-focused layout and lead form','Page metadata and analytics event setup','Mobile speed and indexability checks before launch'], [['2 visual variants for the main CTA','CRM connection through one supported connector'],['Reusable campaign components','A/B testing setup; traffic supplied by client']], buildNote),
  commerce: scope('project', ['Store / up to 10 products and 5 pages', 'Store / up to 50 products and 10 pages', 'Store / up to 100 products and 15 pages'], ['2–3 weeks','3–5 weeks','5–7 weeks'], ['Responsive storefront and product templates','Payment and shipping configuration','Catalog setup, basic SEO and store training','Mobile speed, indexability and product image checks before launch'], [['Collections, reviews and email platform setup','30-day defect correction'],['2 supported operations integrations','60-day defect correction and migration checklist']], buildNote + ' Payment processing and app fees are separate.'),
  marketplace: scope('project', ['1 store / up to 10 product listings', '1 store / up to 30 product listings', '1 store / up to 60 product listings'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Store branding within platform features','Listing titles, descriptions and image layouts','Store navigation and seller handover'], [['Category and promotion templates'],['Variation setup and listing quality review']], 'Requires an approved seller account and client product data. Platform approval, seller fees, photography and inventory operations are not included.'),
  productPages: scope('project', ['1 product-page template / 5 products', '2 product templates / 15 products', '3 product templates / 30 products'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Product detail hierarchy and responsive layout','Feature, comparison and trust modules','Implementation in one existing supported store'], [['Reusable product blocks'],['Variant and cross-sell layout with conversion event setup']], buildNote + ' Product photography and long-form copywriting are not included.'),
  contentOps: scope('month', ['Up to 4 content updates per month', 'Up to 10 content updates per month', 'Up to 20 content updates per month'], ['Monthly delivery','Monthly delivery','Monthly delivery'], ['Updates in one existing CMS','Client-approved text and images','Formatting, link checks and change log'], [['Blog publishing and metadata review'],['Monthly content inventory and broken-link review']], 'An update means one existing page or article of up to 1,000 words. Writing, redesign, hosting and development are not included.'),
  performance: scope('project', ['Audit and fixes for 3 page templates', 'Audit and fixes for 6 page templates', 'Audit and fixes for 10 page templates'], ['5–7 business days','1–2 weeks','2–3 weeks'], ['Core Web Vitals and loading audit','Image, font and asset-delivery improvements','Before/after report on agreed test pages'], [['JavaScript and caching review'],['Third-party script review and monitoring setup']], 'For one existing website. Hosting migrations, major rebuilds and guaranteed performance scores are not included.'),
  technicalSeo: scope('project', ['Technical audit / up to 25 URLs', 'Audit and fixes / up to 100 URLs', 'Audit and fixes / up to 300 URLs'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Crawl, indexation and sitemap review','Canonical, redirect and metadata checks','Prioritized technical SEO report'], [['Schema and internal-link improvements','Implementation on one supported site'],['Migration or multilingual technical checklist','Search Console monitoring setup']], 'For an existing website. Focused delivers the audit and a fix list. Complete and Connected also include fixes on one supported site. Ongoing SEO and content creation are separate.'),
  integration: scope('setup', ['1 supported API integration / 2 actions', '2 integrations / up to 6 actions', '4 integrations / up to 12 actions'], ['1–2 weeks','2–3 weeks','3–5 weeks'], ['Data mapping and authentication setup','Error handling and integration testing','Documentation and handover'], [['Logging and retry handling'],['Staging environment and monitoring alerts']], 'Existing documented APIs and credentials required. Third-party fees, undocumented APIs and new platform development are not included.'),
  discovery: scope('project', ['1 product / 1 core user journey', '1 product / 3 core user journeys', '1 product / 5 core user journeys'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Discovery workshop and requirements brief','User flows and prioritized feature backlog','Low-fidelity wireframes and delivery roadmap'], [['5 stakeholder interviews and MVP boundaries'],['Prototype validation and implementation workshop']], 'Research and planning only. Product development and recruitment of external research participants are not included.'),
  prototype: scope('project', ['Clickable prototype / up to 8 screens', 'Clickable prototype / up to 16 screens', 'Clickable prototype / up to 30 screens'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['One core product flow and interaction map','High-fidelity Figma screen designs','Clickable transitions and editable source files'], [['2 additional flows and interface states'],['5 usability sessions and design handover guide']], 'Design prototype only; backend, live data and production development are not included. Test participants are client-provided.'),
  designSystem: scope('project', ['15 core interface components', '30 components and 10 screen patterns', '50 components and 20 screen patterns'], ['2–3 weeks','3–4 weeks','4–6 weeks'], ['Color, typography and spacing tokens','Reusable Figma component library','Component states and accessibility guidance'], [['Responsive variants and usage examples'],['Developer documentation and team workshop']], 'Design system in Figma; coded component libraries and full product design are not included.'),
  webApp: scope('project', ['MVP / up to 8 screens and 3 features', 'Product / up to 15 screens and 6 features', 'Product / up to 25 screens and 10 features'], ['5–7 weeks','8–12 weeks','12–16 weeks'], ['Responsive UI design and application build','Authentication and database setup','Functional testing, deployment and source handover'], [['Admin panel and 2 supported API integrations','30-day defect correction'],['Role-based access and 4 integrations','60-day defect correction and operational documentation']], buildNote + ' A feature is one agreed user workflow; major legacy migrations are not included.'),
  mobileApp: scope('project', ['MVP / 8 screens / 1 platform', 'App / 15 screens / iOS and Android', 'App / 25 screens / iOS and Android'], ['6–8 weeks','10–14 weeks','14–20 weeks'], ['Custom UI and core app development','Authentication and 1 supported API connection','Device testing and store-submission preparation'], [['Backend and admin dashboard','2 API connections and push notifications','30-day defect correction'],['4 API connections and role-based access','60-day defect correction and release documentation']], buildNote + ' App store accounts and fees are separate; store approval is controlled by the platform.'),
  saas: scope('project', ['SaaS MVP / 8 screens / 1 user role', 'SaaS / 15 screens / 2 user roles', 'SaaS / 25 screens / 4 user roles'], ['6–8 weeks','10–14 weeks','14–20 weeks'], ['Responsive application and database','Authentication and product onboarding','QA, deployment and source handover'], [['Subscription billing integration and admin tools','2 integrations and 30-day defect correction'],['Tenant access controls and 4 integrations','60-day defect correction and monitoring setup']], buildNote + ' Payment processing, cloud usage and compliance certification are not included.'),
  dashboard: scope('project', ['5 screens / 1 data source', '10 screens / 3 data sources', '15 screens / 5 data sources'], ['3–5 weeks','5–8 weeks','8–12 weeks'], ['Responsive dashboard UI and development','Charts, filters and access controls','Data connection, testing and source handover'], [['CSV exports and 2 user roles','30-day defect correction'],['Scheduled reports and 4 user roles','60-day defect correction and handover training']], buildNote + ' Requires documented data sources; data warehouse construction is not included.'),
  testing: scope('project', ['1 app / 10 test scenarios / 2 devices', '1 app / 30 scenarios / 4 devices', '1 app / 60 scenarios / 6 devices'], ['5–7 business days','1–2 weeks','2–3 weeks'], ['Functional and user-journey QA','Reproducible issue report with severity','One retest of resolved issues'], [['API and responsive-layout checks'],['Regression plan and release-readiness report']], 'Testing and reporting only. Code fixes, security penetration testing and certification are not included.'),
  seo: scope('month', ['10 target keywords / 5 optimized pages', '20 keywords / 10 optimized pages', '40 keywords / 20 optimized pages'], ['Monthly delivery','Monthly delivery','Monthly delivery'], ['Keyword research and technical SEO review','On-page optimization and internal links','Monthly traffic, ranking and work report'], [['2 SEO articles per month, up to 1,000 words each','Competitor tracking and monthly review call'],['4 SEO articles per month, up to 1,000 words each','Content refresh and outreach prospect research']], marketingNote + ' Article quantities are total, not additive. Paid link placement is not included.'),
  social: scope('month', ['1 platform / 12 posts per month', '2 platforms / 20 posts per month', '3 platforms / 30 posts per month'], ['Monthly delivery','Monthly delivery','Monthly delivery'], ['Content calendar, captions and branded designs','Scheduling and monthly performance report','Community monitoring, 20 minutes per business day'], [['4 short-form edits using supplied footage','Monthly strategy review'],['8 short-form edits total using supplied footage','Community monitoring, 40 minutes per business day total']], marketingNote + ' Post quantities are total across platforms; live filming and 24-hour moderation are not included.'),
  socialMarketing: scope('month', ['1 platform / 12 posts / 1 campaign', '2 platforms / 20 posts / 2 campaigns', '3 platforms / 30 posts / 3 campaigns'], ['Monthly delivery','Monthly delivery','Monthly delivery'], ['Audience and channel strategy','Monthly creative calendar and publishing','Campaign measurement and monthly review'], [['4 supplied-footage reel edits','Conversion tracking for one destination'],['8 reel edits total and audience testing','Weekly performance checks']], marketingNote + ' Post and reel quantities are total across platforms. Ad management is a separate package.'),
  contentStrategy: scope('project', ['1 audience / 1 channel / 30-day plan', '2 audiences / 3 channels / 90-day plan', '3 audiences / 5 channels / 180-day plan'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Content and competitor audit','Messaging themes and keyword opportunities','Editorial calendar and content briefs'], [['6 detailed article or campaign briefs'],['12 detailed briefs total and team workshop']], 'Strategy and briefs only. Publishing, ongoing channel management and finished content production are not included.'),
  paid: scope('month', ['1 ad platform / up to 2 campaigns', '2 platforms / up to 5 campaigns', '3 platforms / up to 8 campaigns'], ['Monthly delivery','Monthly delivery','Monthly delivery'], ['Account audit, campaign setup and tracking review','Weekly bid, audience and creative optimization','Monthly spend and conversion report'], [['4 ad creative variants per month','Monthly optimization call'],['8 creative variants total per month','Weekly performance summary and remarketing setup']], marketingNote + ' Covers up to $3,000 / $10,000 / $25,000 monthly ad spend respectively; spend is paid directly to the ad platforms.'),
  creative: scope('project', ['6 static ad designs / 1 campaign', '12 static designs / 2 campaigns', '24 static designs / 3 campaigns'], ['5–7 business days','1–2 weeks','2–3 weeks'], ['Audience, hook and offer planning','Copy and visual design for approved claims','2 aspect-ratio exports per design'], [['Creative testing matrix'],['3 short motion adaptations, up to 10 seconds each']], 'Creative production only. Ad spend, campaign management, filming and purchased stock are not included.'),
  reporting: scope('month', ['1 channel / 1 dashboard / 2 campaigns', '3 channels / 1 dashboard / 5 campaigns', '5 channels / 2 dashboards / 8 campaigns'], ['Monthly delivery','Monthly delivery','Monthly delivery'], ['Data and conversion-tracking review','Weekly optimization recommendations','Monthly performance report and review call'], [['Cross-channel comparison and attribution review'],['Weekly performance summaries and experiment backlog']], marketingNote + ' Reporting and optimization on existing campaigns; new campaign creative and landing-page builds are not included.'),
  email: scope('month', ['2 campaigns per month / 1 audience', '4 campaigns / 2 audiences / 1 flow', '8 campaigns / 3 audiences / 3 flows'], ['Monthly delivery','Monthly delivery','Monthly delivery'], ['Email copy, template design and scheduling','Client-provided permission-based list','Deliverability checks and monthly performance report'], [['One automation flow of up to 3 emails','Subject-line testing'],['3 flows total, up to 3 emails each','Segmentation and monthly optimization call']], marketingNote + ' Existing email platform required. Contact acquisition and guaranteed inbox placement are not included.'),
  outreach: scope('month', ['1 sequence / 3 emails / 1 audience', '2 sequences / 3 emails each / 2 audiences', '4 sequences / 4 emails each / 3 audiences'], ['Monthly delivery','Monthly delivery','Monthly delivery'], ['Offer positioning and outreach copy','Client-approved contacts and suppression rules','Sequence setup, reply routing and monthly report'], [['Personalization fields and 2 copy variants'],['CRM routing and weekly performance review']], marketingNote + ' Sending infrastructure and contact data are client-provided. No guaranteed meetings, replies or deliverability.'),
  gtm: scope('project', ['1 offer / 1 audience / 30-day launch plan', '1 offer / 3 audiences / 90-day launch plan', '2 offers / 3 audiences / 180-day rollout plan'], ['2–3 weeks','3–4 weeks','4–6 weeks'], ['Market, competitor and audience research','Positioning, channel mix and launch milestones','Campaign briefs and measurement framework'], [['Sales messaging and funnel blueprint'],['Experiment roadmap and team launch workshop']], 'Strategy and launch planning only; media buying, development and ongoing execution are separate packages.'),
  leads: scope('month', ['1 channel / 1 offer / 1 lead funnel', '2 channels / 2 offers / 2 lead funnels', '3 channels / 3 offers / 3 lead funnels'], ['Monthly delivery','Monthly delivery','Monthly delivery'], ['Audience and qualification criteria','Campaign management using existing lead pages','Lead routing, CRM handoff and monthly report'], [['4 ad or outreach creative variants'],['8 creative variants total and weekly review']], marketingNote + ' Existing lead pages and CRM required; no guaranteed lead volume, sales or purchased contact lists.'),
  cro: scope('month', ['1 funnel / 2 page audits / 1 test', '2 funnels / 5 page audits / 2 tests', '3 funnels / 10 page audits / 4 tests'], ['Monthly delivery','Monthly delivery','Monthly delivery'], ['Analytics and user-journey review','Prioritized hypotheses and experiment briefs','Test measurement and monthly findings report'], [['Copy and layout variants within existing templates'],['Cross-device review and weekly experiment check']], 'Test counts are per month and depend on available traffic. A/B testing subscriptions, major builds and guaranteed uplift are not included.'),
  animation2d: scope('project', ['1 original 2D film / up to 30 seconds', '1 original 2D film / up to 60 seconds', '1 original 2D film / up to 90 seconds'], ['2–3 weeks','3–4 weeks','4–6 weeks'], ['Script, storyboard and visual direction','Custom illustrated scenes and animation','Music, sound mix and HD video export'], [['One English voiceover and caption file'],['One 15-second cutdown and 2 aspect ratios','4K master for vector-led production']], filmNote),
  whiteboard: scope('project', ['1 whiteboard explainer / 30 seconds', '1 whiteboard explainer / 60 seconds', '1 whiteboard explainer / 90 seconds'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Explainer script and drawing sequence','Original illustrated whiteboard scenes','Drawing animation, music and HD export'], [['One English voiceover and captions'],['One 15-second cutdown and vertical adaptation']], filmNote),
  explainer3d: scope('project', ['1 3D film / 20 seconds / 1 simple scene', '1 3D film / 40 seconds / 3 scenes', '1 3D film / 60 seconds / 5 scenes'], ['3–4 weeks','4–6 weeks','6–8 weeks'], ['Script and storyboard','Modeling, lighting and camera animation','Sound mix and HD rendered film'], [['One English voiceover and captions'],['4K master and one 15-second cutdown']], filmNote + ' Up to 1 / 3 / 5 simple models respectively; complex character rigging and fluid simulations are not included.'),
  motion: scope('project', ['1 motion graphics film / 30 seconds', '1 motion graphics film / 60 seconds', '1 motion graphics film / 90 seconds'], ['2–3 weeks','3–4 weeks','4–5 weeks'], ['Storyboard and brand styleframes','Typography, graphic and transition animation','Music, sound mix and HD master'], [['Caption file and 2 aspect ratios'],['One 15-second cutdown and reusable motion toolkit']], filmNote),
  product3d: scope('project', ['1 product / 15-second film / 3 stills', '1 product / 30-second film / 6 stills', '2 products / 60-second film / 10 stills'], ['2–3 weeks','3–5 weeks','5–7 weeks'], ['Product modeling from supplied references','Materials, studio lighting and camera movement','HD render and product-feature titles'], [['4K master and one 10-second cutdown'],['Exploded view for one product and 2 aspect ratios']], filmNote + ' Simple hard-surface products; engineering CAD, complex simulations and detailed character models are not included.'),
  saasVideo: scope('project', ['1 SaaS film / 30 seconds / 3 UI scenes', '1 SaaS film / 60 seconds / 6 UI scenes', '1 SaaS film / 90 seconds / 10 UI scenes'], ['2–3 weeks','3–4 weeks','4–6 weeks'], ['Product narrative, script and storyboard','UI capture or recreation from supplied designs','Interface animation, music and HD export'], [['One English voiceover and captions'],['One 15-second cutdown and 2 aspect ratios']], filmNote + ' Approved product access or Figma files required.'),
  demoVideo: scope('project', ['1 demonstration / up to 60 seconds', '1 demonstration / up to 120 seconds', '3 demonstrations / up to 60 seconds each'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Demo journey and approved script','Editing client footage or software capture','Motion titles, music and HD export'], [['One English voiceover and captions'],['2 aspect ratios and 3 short cutdowns']], filmNote + ' Physical product footage must be supplied; filming is not included.'),
  promo: scope('project', ['1 promotional edit / 30 seconds', '1 promotional edit / 60 seconds', '1 campaign film / 90 seconds plus 2 cutdowns'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Campaign concept and script','Client footage with licensed stock inserts','Editing, graphic overlays, music and HD export'], [['One English voiceover and captions'],['3 aspect ratios and campaign export pack']], filmNote),
  ugc: scope('project', ['3 creator-style ads / 15–30 seconds each', '6 ads / 15–30 seconds each', '10 ads / 15–30 seconds each'], ['5–7 business days','1–2 weeks','2–3 weeks'], ['Hook and script variants','Editing client-supplied creator footage','Captions, brand overlays and vertical exports'], [['2 opening-hook versions per ad'],['Square adaptations and creative testing matrix']], 'Editing and scripts only. Creator hiring, filming, talent fees, usage rights and ad spend are not included.'),
  avatar: scope('project', ['2 presenter videos / 60 seconds each', '5 presenter videos / 60 seconds each', '10 presenter videos / 60 seconds each'], ['5–7 business days','1–2 weeks','2–3 weeks'], ['Approved script editing and pronunciation review','One licensed avatar and voice in one language','Brand background, captions and HD exports'], [['2 aspect ratios and title templates'],['Reusable presenter layout and organized content library']], 'Standard licensed avatar and voice; custom likeness capture, additional languages and third-party platform subscriptions are not included.'),
  videoAds: scope('project', ['3 video ads / up to 15 seconds each', '6 video ads / up to 30 seconds each', '10 video ads / up to 30 seconds each'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Hook, offer and storyboard planning','Brand motion and supplied-footage editing','Captions and vertical delivery files'], [['Square exports and hook variations'],['Horizontal exports and creative testing matrix']], filmNote + ' Ad spend and campaign management are not included.'),
  commercial: scope('project', ['1 animated commercial / 15 seconds', '1 animated commercial / 30 seconds', '1 animated commercial / 60 seconds'], ['2–3 weeks','3–4 weeks','4–6 weeks'], ['Campaign concept, script and storyboard','Original 2D scenes and brand animation','Music, sound mix and HD master'], [['One English voiceover and 2 aspect ratios'],['Two 15-second cutdowns and 4K vector master']], filmNote + ' Broadcast clearance and media placement are not included.'),
  gameConcept: scope('project', ['1 developed game concept / 1 core mechanic', '1 developed game concept / 3 mechanics and progression', '1 developed game concept / 5 mechanics and world outline'], ['1–2 weeks','2–3 weeks','3–4 weeks'], ['Audience, platform and competitor research','Core loop, controls and rules document','Prototype brief and production priorities'], [['Game design document and economy outline'],['Level examples and team design workshop']], 'Design documents only; playable development, production art and online multiplayer are not included.'),
  gameplay: scope('project', ['1 play loop / 3 encounter designs', '3 play loops / 6 encounter designs', '5 play loops / 10 encounter designs'], ['1–2 weeks','2–3 weeks','3–5 weeks'], ['Mechanics, challenge and reward definitions','Control and feedback rules','Balance spreadsheet and playtest plan'], [['Progression and level pacing document'],['Economy model and handover workshop']], 'Gameplay design only; programming, production assets and live balancing operations are not included.'),
  gameUI: scope('project', ['6 game interface screens', '12 screens and HUD states', '20 screens and 2 input adaptations'], ['1–2 weeks','2–3 weeks','3–5 weeks'], ['Player journeys and menu structure','Original interface designs and icon set','Editable Figma source and export assets'], [['Clickable flow and component library'],['Controller and touch adaptations with handover guide']], 'Design only; engine implementation and gameplay art are not included.'),
  gamePrototype: scope('project', ['1 mechanic / 1 playable test level', '3 mechanics / 3 test levels', '5 mechanics / 5 test levels'], ['2–3 weeks','3–5 weeks','5–7 weeks'], ['Single-platform playable prototype','Basic input, feedback and placeholder art','Playtest findings and source handover'], [['Progression and basic menu system'],['Save state and production-readiness roadmap']], 'Prototype quality, one target platform. Final production assets, multiplayer, monetization and store publishing are not included.'),
  gameDev: scope('project', ['2D game / 1 mechanic / 3 levels', '2D game / 3 mechanics / 10 levels', '3D vertical slice / 3 mechanics / 5 levels'], ['4–6 weeks','8–12 weeks','12–18 weeks'], ['One target platform and core gameplay build','Menus, input and basic licensed asset integration','QA, optimized build and source handover'], [['Save system and 30-day defect correction'],['Custom scene assembly and 60-day defect correction']], 'Bounded small-game production, not a full open-world game. Online multiplayer, bespoke character art, ongoing operations and engine fees are not included.'),
  browserGame: scope('project', ['1 browser mini-game / 3 levels', '1 browser game / 8 levels', '1 browser game / 15 levels'], ['3–4 weeks','5–7 weeks','7–10 weeks'], ['Responsive keyboard and touch controls','Game implementation and asset optimization','Browser QA, hosted build and source handover'], [['Local save and simple score system'],['One supported leaderboard integration','30-day defect correction']], buildNote + ' One core game mechanic; real-time multiplayer and server operations are not included.'),
  mobileGame: scope('project', ['2D mini-game / 5 levels / 1 platform', '2D game / 15 levels / iOS and Android', '2D game / 30 levels / iOS and Android'], ['5–7 weeks','8–12 weeks','12–16 weeks'], ['Touch controls, core loop and game menus','Basic licensed asset integration and device QA','Store-submission preparation and source handover'], [['Save state and one ad or purchase integration'],['One leaderboard integration and 30-day defect correction']], buildNote + ' One core mechanic; custom character art, real-time multiplayer and store fees are not included.'),
  gameTesting: scope('project', ['1 game / 10 scenarios / 2 devices', '1 game / 30 scenarios / 4 devices', '1 game / 60 scenarios / 6 devices'], ['5–7 business days','1–2 weeks','2–3 weeks'], ['Gameplay, controls and progression checks','Performance observations and issue report','One retest of resolved issues'], [['Balance and accessibility review'],['Regression plan and release checklist']], 'QA and reporting only. Bug fixes, console certification and external playtester recruitment are not included.'),
  brandGame: scope('project', ['1 branded mini-game / 1 mechanic', '1 campaign game / 3 levels', '1 campaign game / 8 levels'], ['3–4 weeks','5–7 weeks','7–10 weeks'], ['Campaign concept and branded interface','Browser-based touch and keyboard interaction','Basic event tracking and source handover'], [['Lead-form connection and local score'],['One leaderboard integration and campaign variants']], buildNote + ' No paid prizes, contest administration or real-time multiplayer.'),
  webgl: scope('project', ['1 interactive scene / 1 supplied 3D model', '3 scenes / up to 3 supplied models', '5 scenes / up to 5 supplied models'], ['2–3 weeks','4–6 weeks','6–8 weeks'], ['Three.js scene, lighting and camera controls','Responsive interaction and asset optimization','Accessible static fallback and browser QA'], [['Scroll sequence and 3 interaction hotspots'],['5 hotspots total and product variant controls','30-day defect correction']], buildNote + ' Ready-to-use models required; original complex modeling and full configurator backends are not included.'),
  gamification: scope('project', ['1 journey / progress and badges', '3 journeys / points, badges and milestones', '5 journeys / points, badges and rewards'], ['2–3 weeks','4–6 weeks','6–8 weeks'], ['Behavior mapping and reward rules','UI design and implementation in one existing app','Event tracking, testing and handover'], [['Admin-editable goals and progress reporting'],['One supported rewards integration and evaluation guide']], buildNote + ' Rewards funding, full app rebuilds and live operations are not included.'),
  aiCustom: scope('setup', ['1 use case / evaluated proof of concept', '1 production workflow / 2 integrations', '3 production workflows / 4 integrations'], ['2–3 weeks','5–8 weeks','8–12 weeks'], ['Use-case and data assessment','Prototype with representative evaluation','Documentation, permissions and human review rules'], [['Deployment, logging and monitoring','30-day defect correction'],['Role-based access and recovery paths','60-day defect correction and team training']], aiNote + ' Existing foundation models; training new foundation models is not included.'),
  chatbot: scope('setup', ['1 website assistant / up to 25 documents', '1 assistant / 100 documents / 2 integrations', '2 channels / 250 documents / 4 integrations'], ['1–2 weeks','3–4 weeks','4–6 weeks'], ['Conversation design and approved knowledge setup','Grounded answers and human escalation','Evaluation set, installation and handover'], [['CRM or helpdesk connection and usage logging','30-day defect correction'],['Role-based access and monitoring alerts','60-day defect correction and team training']], aiNote + ' Document cap: 20 pages each; no training on unapproved data.'),
  voice: scope('setup', ['1 voice agent / 1 call flow / 1 number', '1 agent / 3 call flows / 2 integrations', '2 agents / 5 call flows / 4 integrations'], ['2–3 weeks','3–5 weeks','5–7 weeks'], ['Voice script and approved knowledge setup','One language, supported telephony integration','Human escalation, call testing and handover'], [['Booking or CRM connection and call summaries'],['Role-based access, monitoring and recovery','30-day defect correction']], aiNote + ' Client provides eligible phone numbers and approved calling permissions.'),
  assistant: scope('setup', ['1 assistant / 1 task / 1 tool connection', '1 assistant / 3 tasks / 3 connections', '2 assistants / 5 tasks / 5 connections'], ['2–3 weeks','4–6 weeks','6–8 weeks'], ['Task design and approved knowledge','Access controls and human approval steps','Evaluation, documentation and handover'], [['Usage logging and failure recovery'],['Admin controls and monitoring alerts','30-day defect correction']], aiNote),
  aiWorkflow: scope('setup', ['1 AI workflow / 2 systems / 5 steps', '3 AI workflows / 4 systems / 15 total steps', '6 AI workflows / 6 systems / 30 total steps'], ['1–2 weeks','3–4 weeks','4–6 weeks'], ['Process mapping and one AI task per workflow','Approved data, triggers and tool connections','Human review, test cases and handover'], [['Retries, logs and monitoring alerts'],['Operational dashboard and 30-day defect correction']], aiNote),
  workflow: scope('setup', ['1 workflow / 2 systems / 5 steps', '3 workflows / 4 systems / 15 total steps', '6 workflows / 6 systems / 30 total steps'], ['1–2 weeks','2–3 weeks','3–5 weeks'], ['Process mapping and supported connectors','Data validation and documented test cases','Error notification and operational handover'], [['Retries, logs and reconciliation rules'],['Monitoring dashboard and 30-day defect correction']], aiNote + ' Each step is one trigger, action or condition; custom connector development is separate.'),
  whatsapp: scope('setup', ['1 WhatsApp flow / 5 steps / 1 connection', '3 flows / 15 total steps / 3 connections', '6 flows / 30 total steps / 5 connections'], ['1–2 weeks','2–3 weeks','3–5 weeks'], ['Conversation mapping and approved templates','Supported WhatsApp Business connection','Human handoff, test cases and documentation'], [['CRM routing and delivery logs'],['Monitoring alerts and 30-day defect correction']], aiNote + ' Approved WhatsApp Business account required; Meta controls account and template approval.'),
  dataSync: scope('setup', ['2 systems / 1 entity / one-way sync', '3 systems / 3 entities / two-way sync', '5 systems / 5 entities / two-way sync'], ['1–2 weeks','3–4 weeks','4–6 weeks'], ['Source-of-truth and field mapping','Supported API integration and validation','Reconciliation checks and handover'], [['Conflict rules, retry logs and scheduled sync'],['Monitoring dashboard and 30-day defect correction']], aiNote + ' Migration of up to 1,000 / 5,000 / 10,000 clean records respectively.'),
  generative: scope('setup', ['1 generative AI use case / prototype', '1 deployed application / 2 integrations', '3 use cases / 4 integrations'], ['3–4 weeks','6–8 weeks','8–12 weeks'], ['Approved knowledge and retrieval design','LLM application with representative evaluation','Permissions, human review and source handover'], [['Responsive UI, logging and admin controls','30-day defect correction'],['Role-based access and monitoring','60-day defect correction and team training']], aiNote + ' Existing foundation models; bespoke model training is not included.'),
  conversation: scope('setup', ['1 chatbot plus 1 voice flow / shared knowledge', 'Text and voice / 3 flows / 2 integrations', '2 text channels and voice / 5 flows / 4 integrations'], ['3–4 weeks','5–7 weeks','7–10 weeks'], ['Conversation design and approved knowledge','Supported text and telephony connections','Human handoff, evaluation and documentation'], [['CRM connection, conversation summaries and logs'],['Monitoring alerts and 30-day defect correction']], aiNote + ' One language; eligible telephony and messaging accounts required.'),
} as const satisfies Record<string, Profile>;

type PriceEntry = readonly [keyof typeof profiles, Three<number>];
// Every service has an explicit price and scope assignment. No category fallback
// can silently present logo deliverables on an app, game or AI service.
export const pricingCatalog = {
  'brand-strategy':['strategy',[499,999,1799]],
  'brand-identity':['identity',[799,1499,2999]],
  'logo-design':['logo',[199,399,799]],
  'brand-guidelines':['guidelines',[399,799,1499]],
  'packaging-design':['packaging',[399,999,1799]],
  'print-stationery':['stationery',[199,399,699]],
  'brochure-design':['brochure',[249,499,999]],
  'merchandise-design':['merchandise',[249,499,999]],
  'social-media-brand-assets':['socialAssets',[199,399,699]],
  'art-direction':['artDirection',[499,999,1999]],
  'website-design':['website',[1499,2499,4999]],
  'ui-ux-design':['ux',[699,1299,2499]],
  'landing-page-design':['landing',[499,899,1799]],
  'wordpress-webflow':['website',[999,1999,3499]],
  'shopify-development':['commerce',[1499,2999,4999]],
  'walmart-store-design':['marketplace',[399,799,1499]],
  'ebay-store-design':['marketplace',[349,699,1299]],
  'ecommerce-product-pages':['productPages',[399,799,1499]],
  'content-management':['contentOps',[199,399,699]],
  'website-performance':['performance',[299,599,999]],
  'technical-seo':['technicalSeo',[399,799,1499]],
  'store-integrations':['integration',[499,1199,2499]],
  'product-discovery':['discovery',[799,1499,2499]],
  'interactive-prototypes':['prototype',[699,1499,2499]],
  'design-systems':['designSystem',[999,1999,3499]],
  'web-app-development':['webApp',[4999,9999,19999]],
  'mobile-app-development':['mobileApp',[4999,9999,19999]],
  'ios-android-apps':['mobileApp',[5999,11999,24999]],
  'saas-development':['saas',[5999,12999,24999]],
  'api-integrations':['integration',[499,1499,2999]],
  'dashboard-development':['dashboard',[1999,4999,9999]],
  'app-testing':['testing',[399,899,1799]],
  'flutter-app-development':['mobileApp',[4999,9999,19999]],
  'seo':['seo',[499,899,1499]],
  'social-media-marketing':['socialMarketing',[499,899,1499]],
  'social-media-management':['social',[399,799,1299]],
  'content-strategy':['contentStrategy',[399,799,1499]],
  'google-ads-ppc':['paid',[499,899,1499]],
  'paid-social':['paid',[499,899,1499]],
  'ad-creative':['creative',[249,499,999]],
  'campaign-optimization':['reporting',[349,699,1199]],
  'email-marketing':['email',[399,799,1299]],
  'cold-outreach':['outreach',[499,999,1799]],
  'go-to-market':['gtm',[799,1499,2999]],
  'lead-generation':['leads',[699,1299,1999]],
  'conversion-optimization':['cro',[499,999,1799]],
  '2d-animation':['animation2d',[499,999,1499]],
  'whiteboard-animation':['whiteboard',[349,699,999]],
  'whiteboard-explainer-videos':['whiteboard',[399,799,1199]],
  '3d-explainer-videos':['explainer3d',[1499,2999,4999]],
  'motion-graphics':['motion',[499,999,1799]],
  '3d-product-animation':['product3d',[799,1499,2999]],
  'saas-product-videos':['saasVideo',[699,1299,1999]],
  'product-demo-videos':['demoVideo',[399,799,1499]],
  'promotional-videos':['promo',[499,999,1799]],
  'ugc-ad-creative':['ugc',[299,599,999]],
  'ai-avatar-videos':['avatar',[199,499,899]],
  'social-video-ads':['videoAds',[399,799,1299]],
  'animated-explainer-videos':['animation2d',[599,1199,1799]],
  'animated-commercials':['commercial',[699,1299,2499]],
  'game-concepts':['gameConcept',[499,999,1999]],
  'gameplay-design':['gameplay',[699,1499,2999]],
  'game-ui-ux':['gameUI',[699,1499,2499]],
  'game-prototypes':['gamePrototype',[1499,3499,5999]],
  'game-development':['gameDev',[3999,9999,19999]],
  'browser-games':['browserGame',[1999,4999,8999]],
  'mobile-games':['mobileGame',[4999,9999,17999]],
  'game-testing':['gameTesting',[399,899,1799]],
  'playable-brand-experiences':['brandGame',[1999,4499,7999]],
  'webgl-threejs':['webgl',[999,2499,4999]],
  'gamification':['gamification',[1499,3499,5999]],
  'custom-ai-solutions':['aiCustom',[2499,9999,19999]],
  'ai-chatbots':['chatbot',[999,2499,4999]],
  'ai-voice-agents':['voice',[1499,3499,6999]],
  'ai-assistants':['assistant',[1499,3999,7999]],
  'workflow-automation':['aiWorkflow',[799,1999,3999]],
  'business-process-automation':['workflow',[499,1299,2499]],
  'whatsapp-automation':['whatsapp',[699,1499,2999]],
  'whatsapp-bots':['whatsapp',[799,1799,3499]],
  'inventory-automation':['workflow',[799,1799,3499]],
  'ecommerce-automation':['workflow',[799,1999,3999]],
  'customer-support-workflows':['workflow',[699,1499,2999]],
  'data-synchronization':['dataSync',[799,1999,3999]],
  'generative-ai-development':['generative',[3499,9999,19999]],
  'ai-chatbots-voice-agents':['conversation',[2499,4999,8999]],
} as const satisfies Record<string, PriceEntry>;

const serviceDetails: Record<string, string> = {
  'animated-explainer-videos': 'One additional 6-second teaser edited from your main film',
  'whiteboard-explainer-videos': 'One-page illustrated PDF guide and three reusable stills from your film',
  'ios-android-apps': 'Native platform implementation and platform-specific release checks',
  'google-ads-ppc': 'Search keyword groups, negative keywords and Google Ads conversion tracking',
  'paid-social': 'Audience segments, feed placements and social ad tracking',
  'shopify-development': 'Shopify theme sections, collections and checkout settings',
  'wordpress-webflow': 'Build in your choice of WordPress or Webflow',
  'walmart-store-design': 'Walmart listing attributes and seller-ready image layouts',
  'ebay-store-design': 'eBay storefront categories and reusable listing layout',
  'flutter-app-development': 'Flutter application source and platform build instructions',
  'whatsapp-bots': 'Approved FAQ responses, intent routing and fallback to a person',
  'inventory-automation': 'Stock events, low-stock alerts and reconciliation rules',
  'ecommerce-automation': 'Order status, fulfillment and customer-update workflows',
  'customer-support-workflows': 'Support routing, order lookup and escalation rules',
};

// Higher tiers replace lower quantity caps instead of displaying both amounts.
const connectedReplacements: Partial<Record<keyof typeof profiles, Record<string, string | null>>> = {
  identity: { '20-page brand guide': null },
  seo: { '2 SEO articles per month, up to 1,000 words each': null },
  social: { '4 short-form edits using supplied footage': null, 'Community monitoring, 20 minutes per business day': null },
  socialMarketing: { '4 supplied-footage reel edits': null },
  paid: { '4 ad creative variants per month': null },
  email: { 'One automation flow of up to 3 emails': null },
  leads: { '4 ad or outreach creative variants': null },
  webApp: { 'Admin panel and 2 supported API integrations': 'Admin panel' },
  mobileApp: { '2 API connections and push notifications': 'Push notifications' },
  saas: { '2 integrations and 30-day defect correction': null },
  dashboard: { 'CSV exports and 2 user roles': 'CSV exports' },
};

function includedFeatures(key: keyof typeof profiles, tier: number): string[] {
  const profile: Profile = profiles[key];
  let features: string[] = [...(tier > 1 ? profile.upgrades[1] : []), ...(tier > 0 ? profile.upgrades[0] : []), ...profile.shared];
  if(key==='mobileApp'&&tier>0) features=features.map(feature=>feature==='Authentication and 1 supported API connection'?'Authentication and supported API connections':feature);
  if(tier===2){
    const replacements=connectedReplacements[key]??{};
    features=features.flatMap(feature=>Object.hasOwn(replacements,feature)?(replacements[feature]?[replacements[feature]!]:[]):[feature]);
    if(features.some(feature=>feature.includes('60-day defect correction'))) features=features.filter(feature=>!feature.includes('30-day defect correction'));
  }
  return features;
}

// A concept is an option to review. Finished deliverable counts stay in the package scope.
const conceptUnits: Partial<Record<keyof typeof profiles, string>> = {
  strategy: 'positioning concepts', identity: 'visual identity concepts', logo: 'original logo concepts',
  guidelines: 'sample guide layouts', packaging: 'packaging concepts for the lead product',
  stationery: 'stationery design concepts', brochure: 'brochure layout concepts',
  merchandise: 'design concepts for the lead item', socialAssets: 'template design concepts',
  artDirection: 'initial visual concepts', website: 'homepage design concepts', landing: 'landing page design concepts',
  commerce: 'storefront concepts', marketplace: 'storefront layout concepts', productPages: 'product layout concepts',
  ux: 'interface concepts for the key screen', prototype: 'key-screen concepts', designSystem: 'component style concepts',
  social: 'content concepts', socialMarketing: 'campaign concepts', creative: 'campaign concepts',
  paid: 'ad concepts', contentStrategy: 'editorial concepts', email: 'email creative concepts', outreach: 'message concepts',
  animation2d: 'style-frame concepts', whiteboard: 'illustration style concepts', explainer3d: 'style-frame concepts',
  motion: 'motion style concepts', product3d: 'lighting and framing concepts', saasVideo: 'storyboard concepts',
  demoVideo: 'storyboard concepts', promo: 'storyboard concepts', ugc: 'creative hook concepts',
  avatar: 'presentation concepts', videoAds: 'ad hook concepts', commercial: 'storyboard concepts',
  gameConcept: 'initial game concepts', gameplay: 'gameplay concepts', gameUI: 'interface concepts for the key screen',
  gamePrototype: 'core-loop concepts', brandGame: 'playable campaign concepts', webgl: 'scene concepts',
};

function reviewDeliverable(key: keyof typeof profiles, tier: number): string {
  const unit = conceptUnits[key];
  const billing = profiles[key].billing;
  if (unit) {
    const count = tier + (['identity', 'logo', 'packaging', 'artDirection'].includes(key) ? 3 : 2);
    return count + ' ' + unit + (billing === 'month' ? ' per month' : '');
  }
  if (billing === 'month') return (tier + 2) + ' prioritized actions in each monthly report';
  if (['technicalSeo', 'performance', 'discovery', 'gtm', 'cro'].includes(key)) {
    return (tier + 2) + ' prioritized next steps with implementation notes';
  }
  return [3, 5, 8][tier] + ' documented acceptance checks at handover';
}

const extendedFilmScope: Record<string, string> = {
  'animated-explainer-videos': 'plus a 6-second teaser',
  'whiteboard-explainer-videos': 'plus an illustrated PDF guide and three stills',
};

export function plansFor(item: Offering): ServicePlan[] {
  const entry: PriceEntry | undefined = pricingCatalog[item.slug as keyof typeof pricingCatalog];
  if (!entry) throw new Error(`Missing pricing for ${item.slug}`);
  const profile: Profile = profiles[entry[0]];
  return planNames.map((name, i) => ({
    name, price: entry[1][i], currency: 'USD', billing: profile.billing,
    summary: [profile.scope[i], extendedFilmScope[item.slug]].filter(Boolean).join(' · '), delivery: profile.delivery[i],
    revisions: (i + 3) + (profile.billing === 'month' ? ' review rounds per month' : ' review rounds'),
    features: [reviewDeliverable(entry[0], i), ...(serviceDetails[item.slug] ? [serviceDetails[item.slug]] : []), ...includedFeatures(entry[0],i), ...standardPackageFeatures],
    note: profile.note,
  }));
}
export const money = (amount: number) => '$' + amount.toLocaleString('en-US');
export const billingLabel = (billing: Billing) => billing === 'month' ? 'USD / month' : billing === 'setup' ? 'USD / one-time setup' : 'USD / one-time project';
export const priceSummary = (plan: ServicePlan) => `${money(plan.price)} ${billingLabel(plan.billing)}`;
export function requestedPlan(item: Offering, name: string | null) { return plansFor(item).find(plan => plan.name === name); }
