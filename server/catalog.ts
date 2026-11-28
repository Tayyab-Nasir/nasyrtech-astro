import { services, projects } from '../src/content';
import { offerings, offeringPath, pricingPath } from '../src/service-offerings';
import { plansFor } from '../src/pricing-data';
import { projectSlugs } from '../src/routes';
import type { AssistantOffering, Specialist } from '../shared/assistant';

export const catalog: AssistantOffering[] = offerings.map(item => ({
  slug: item.slug, title: item.title, family: services[item.parent].id,
  description: item.intro, href: offeringPath(item),
  pricingHref: pricingPath(services[item.parent].id, item.slug), plans: plansFor(item),
}));
export const catalogBySlug = new Map(catalog.map(item => [item.slug, item]));
export const serviceOverview = services.map(item => ({name: item.title, description: item.description, href: `/services/${item.id}/`}));
export const projectOverview = projects.map((item, index) => ({
  name: item.name, description: item.description, scope: item.type,
  status: item.status, href: `/case-studies/${projectSlugs[index]}/`,
}));

// Specific requests outweigh broad aliases. A generic "redesign" is not
// necessarily a website, and social ads are different from social management.
const aliases: [RegExp, string, number][] = [
  [/\b(website|web site|web design|web development)\b/i, 'website-design', 12],
  [/\b(web site|web design|web development)\b/i, 'website-design', 45],
  [/\b(?:website|web site)\b.{0,80}\b(?:modern|redesign|revamp|refresh|upgrade|rebuild)\b|\b(?:redesign|revamp|refresh|moderni[sz]e|rebuild)\b.{0,80}\b(?:website|web site)\b/i, 'website-design', 65],
  [/\b(shopify|online store|online shop)\b/i, 'shopify-development', 12],
  [/\b(wordpress|webflow)\b/i, 'wordpress-webflow', 35],
  [/\b(logo|logotype|wordmark)\b/i, 'logo-design', 30],
  [/\b(brand guidelines|brand guide|style guide)\b/i, 'brand-guidelines', 45],
  [/\b(brand|branding|identity)\b/i, 'brand-identity', 10],
  [/\b(merchandise|merchandising|merch)\b/i, 'merchandise-design', 45],
  [/\b(seo|search engine|organic traffic)\b/i, 'seo', 20],
  [/\b(technical seo)\b/i, 'technical-seo', 45],
  [/\b(ppc|google ads|adwords|paid search)\b/i, 'google-ads-ppc', 35],
  [/\b(social media|instagram|facebook|linkedin)\b/i, 'social-media-management', 8],
  [/\b(social|facebook|instagram|linkedin)\b.*\b(ad|ads|advertising|paid|ppc)\b|\b(ad|ads|advertising|paid)\b.*\b(social|facebook|instagram|linkedin)\b/i, 'paid-social', 60],
  [/\b(social|facebook|instagram|linkedin)\b.*\b(video|reel)\b.*\b(ad|ads|advertising)\b|\b(video|reel)\b.*\b(ad|ads)\b.*\b(social|facebook|instagram|linkedin)\b/i, 'social-video-ads', 90],
  [/\b(email|cold)\b.*\b(outreach|prospecting)\b|\b(outreach|prospecting)\b.*\b(email|cold)\b/i, 'cold-outreach', 55],
  [/\b(whatsapp|whats app)\b/i, 'whatsapp-automation', 10],
  [/\b(whatsapp|whats app)\b.*\b(bot|bots|chatbot|chatbots)\b|\b(bot|bots|chatbot|chatbots)\b.*\b(whatsapp|whats app)\b/i, 'whatsapp-bots', 60],
  [/\b(chatbot|chatbots|chat bot|chat bots)\b/i, 'ai-chatbots', 15],
  [/^(?!.*\b(?:whatsapp|whats app)\b).*(?:\b(?:chatbot|chatbots|chat bot|chat bots)\b.{0,60}\b(?:shopify|online store|ecommerce|e-commerce)\b|\b(?:shopify|online store|ecommerce|e-commerce)\b.{0,60}\b(?:chatbot|chatbots|chat bot|chat bots)\b)/i, 'ai-chatbots', 55],
  [/\b(voice agent|voice agents|voice bot|voice bots)\b/i, 'ai-voice-agents', 35],
  [/\b(?:voice|phone|telephone)\b.{0,40}\b(?:assistant|agent|bot)\b|\b(?:assistant|agent|bot)\b.{0,40}\b(?:voice|phone|telephone)\b/i, 'ai-voice-agents', 55],
  [/\b(automation|automate|workflow)\b/i, 'workflow-automation', 8],
  [/\b(ecommerce|e-commerce|e commerce|online store|shopify)\b.*\b(automation|automate|automated)\b|\b(automation|automate|automated)\b.*\b(ecommerce|e-commerce|e commerce|online store|shopify)\b/i, 'ecommerce-automation', 60],
  [/\b(?:inventory|stock)\b.{0,60}\b(?:automate|automated|automation|automating|automatically)\b|\b(?:automate|automated|automation|automating|automatically)\b.{0,60}\b(?:inventory|stock)\b/i, 'inventory-automation', 85],
  [/\b(flutter)\b/i, 'flutter-app-development', 45],
  [/\b(mobile app|mobile apps)\b/i, 'mobile-app-development', 35],
  [/\b(app|application|mobile)\b.*\b(ui|ux)\b|\b(ui|ux)\b.*\b(app|application|mobile)\b/i, 'product-discovery', 65],
  [/\b(web app|web apps)\b/i, 'web-app-development', 35],
  [/\b(saas platform|saas product development)\b/i, 'saas-development', 25],
  [/\b(?:saas|software)\b.{0,60}\b(?:explainer|video|videos|demonstration)\b|\b(?:explainer|video|videos|demonstration)\b.{0,60}\b(?:saas|software)\b/i, 'saas-product-videos', 65],
  [/\b(whiteboard)\b.*\b(explainer|explainers)\b|\b(explainer|explainers)\b.*\b(whiteboard)\b/i, 'whiteboard-explainer-videos', 55],
  [/\b(whiteboard)\b/i, 'whiteboard-animation', 10],
  [/^(?!.*\b3d\b).*(?:\b(explainer|explainers)\b.*\b(video|videos)\b|\b(video|videos)\b.*\b(explainer|explainers)\b)/i, 'animated-explainer-videos', 35],
  [/\b(avatar|avatars)\b/i, 'ai-avatar-videos', 40],
  [/\b(3d product|product animation)\b/i, '3d-product-animation', 35],
  [/\b(2d animation)\b/i, '2d-animation', 20],
  [/\b(game|gaming|unity|unreal)\b/i, 'game-development', 10],
];
const stopWords = new Set('the and for with what how can need want your our have a an i my me to of is do does you it that on in are please price pricing package cost compare comparison difference include included includes feature deliverable option plan this these those tell more about which should would could how much looking looking like need help new existing current project service company business design development develop build create make process technical'.split(' '));
function normalise(value:string) {
  return value.toLowerCase().replace(/\be[\s-]?commerce\b/g,'ecommerce').replace(/\bwhats[\s-]+app\b/g,'whatsapp').replace(/[^a-z0-9]+/g,' ').trim();
}
function singular(word:string) {
  if(word==='merchandising'||word==='merch')return 'merchandise';
  if(word.length>4&&word.endsWith('ies'))return `${word.slice(0,-3)}y`;
  if(word.length>3&&word.endsWith('s')&&!/(ss|us|is)$/.test(word))return word.slice(0,-1);
  if(word==='ads')return 'ad';
  return word;
}
function words(value:string) {return normalise(value).split(/\s+/).filter(Boolean).map(singular).filter(word=>!stopWords.has(word)&&(word.length>2||['ai','ui','ux','2d','3d','ad'].includes(word)));}
const titleWords = new Map(catalog.map(item=>[item.slug,new Set(words(`${item.title} ${item.slug}`))]));
const documentFrequency=new Map<string,number>();
for(const tokens of titleWords.values())for(const token of tokens)documentFrequency.set(token,(documentFrequency.get(token)||0)+1);
function scoreText(value:string) {
  const queryWords=[...new Set(words(value))],normal=normalise(value);
  return catalog.map(item=>{
    const title=titleWords.get(item.slug)!;
    let score=0;
    for(const word of queryWords)if(title.has(word))score+=9+6*Math.log((catalog.length+1)/((documentFrequency.get(word)||0)+1));
    const phrase=normalise(item.title);
    if(phrase&&normal.includes(phrase))score+=100;
    for(const [pattern,slug,bonus] of aliases)if(slug===item.slug&&pattern.test(value))score+=bonus;
    return {item,score};
  });
}
function topicText(query:string,history:string|string[]) {
  if(scoreText(query).some(entry=>entry.score>0))return query;
  const turns=Array.isArray(history)?history:[history];
  for(const turn of turns.slice(-4).reverse())if(scoreText(turn).some(entry=>entry.score>0))return turn;
  return query;
}

/** Independently identify clear services in a multi-part visitor request. */
export function explicitCatalogMatches(query:string,history:string|string[]=''):AssistantOffering[] {
  const topic=topicText(query,history);
  // Protect conjunctions inside exact combined offering names before splitting
  // a visitor's request. Other services can still be compared alongside them.
  const escape=(value:string)=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+');
  let protectedTopic=topic;
  for(const item of catalog.filter(item=>/\s(?:&|and)\s/i.test(item.title)).sort((a,b)=>b.title.length-a.title.length)){
    const parts=item.title.split(/\s+(?:&|and)\s+/i).map(escape);
    const pattern=new RegExp(`\\b${parts.join('\\s*(?:&|and)\\s*')}\\b`,'gi');
    protectedTopic=protectedTopic.replace(pattern,match=>match.replace(/\s*(?:&|\band\b)\s*/gi,' \uE000 '));
  }
  const segments=protectedTopic.split(/\s+(?:and|plus|&)\s+|,\s*/i).map(item=>item.replace(/\uE000/g,' & ').trim()).filter(Boolean);
  if(segments.length<2)return [];
  const matches=segments.flatMap((segment,index)=>{
    const ranked=scoreText(segment).filter(entry=>entry.score>0).sort((a,b)=>b.score-a.score);
    if(!ranked.length||(ranked.length>1&&Math.abs(ranked[0].score-ranked[1].score)<1e-9))return [];
    // A website visitor may describe better lead capture as a goal, not as a
    // request to buy a separate lead-generation campaign. Keep an explicitly
    // named lead-generation service eligible for comparisons and handoffs.
    if(ranked[0].item.slug==='lead-generation'&&/\b(?:better|improve|increase|more)\b/i.test(segment)&&/\bleads?\b/i.test(segment)&&!/\blead\s+(?:generation|gen)\b/i.test(segment))return [];
    const request=/\b(?:want|need|require|looking for|would like|help me|seeking|hire|compare)\b/i.test(segment);
    const existing=/\b(?:have|already|existing|current)\b/i.test(segment);
    return [{item:ranked[0].item,index,priority:request?2:existing?-1:0}];
  }).sort((a,b)=>b.priority-a.priority||a.index-b.index);
  const distinct=matches.filter((match,index)=>matches.findIndex(item=>item.item.slug===match.item.slug)===index).map(match=>match.item);
  return distinct.length>1?distinct.slice(0,3):[];
}

export function wantsPackageDetails(value:string):boolean {
  return /\b(pric(?:e|es|ing)|costs?|packages?|plans?|compar(?:e|ison)|difference|includ(?:e|ed|es)|features?|deliverables?|scope|inclusions?|exclusions?|revisions?|delivery|focused|connected|budget|rates?|fees?|investment|how\s+much)\b/i.test(value);
}
export function hasExistingServiceContext(query:string,history:string|string[]=''):boolean {
  return /\b(?:i|we)\s+(?:already\s+)?have\b|\b(?:existing|current)\s+(?:website|site|store|shop|app|platform)\b/i.test(topicText(query,history));
}

export function retrieveCatalog(query: string, page = '/', history: string|string[] = '') {
  let path='/', pageOffering='';
  try {
    const url=new URL(page,'https://nasyrtech.invalid');
    path=url.pathname.endsWith('/')?url.pathname:`${url.pathname}/`;
    pageOffering=url.searchParams.get('service')||'';
  } catch { /* A malformed page hint must not change the catalog. */ }
  let scored=scoreText(query);
  if(!scored.some(entry=>entry.score>0)){
    const turns=Array.isArray(history)?history:[history];
    for(const turn of turns.slice(-4).reverse()){
      const previous=scoreText(turn);
      if(previous.some(entry=>entry.score>0)){scored=previous;break;}
    }
  }
  const hasTopic=scored.some(entry=>entry.score>0);
  const subject=topicText(query,history);
  const gameTopic=/\b(?:game|games|gaming|gameplay)\b/i.test(subject)&&!/\b(?:animation|animated|video|explainer)\b/i.test(subject);
  const animationTopic=/\b(?:animation|animated|video|explainer)\b/i.test(subject)&&!/\b(?:game|games|gaming|gameplay)\b/i.test(subject);
  const only3d=/\b3d\b/i.test(subject)&&/\b(?:animation|animated|video|explainer)\b/i.test(subject)&&!/\b(?:2d|whiteboard)\b/i.test(subject);
  const ranked=scored.map(entry=>({item:entry.item,score:entry.score+((path===entry.item.href||pageOffering===entry.item.slug)?(hasTopic?(entry.score>0?3:0):100):0)}))
    .filter(entry=>!(gameTopic&&entry.item.family==='animation-video')&&!(animationTopic&&entry.item.family==='games-experiences')&&!(only3d&&entry.item.family==='animation-video'&&/\b(?:2d|whiteboard)\b/i.test(entry.item.title)))
    .filter(entry=>entry.score>0).sort((a,b)=>b.score-a.score);
  // An underspecified request such as "an app" should prompt clarification,
  // rather than silently choosing the first equally plausible service.
  const explicit=explicitCatalogMatches(query,history);
  if(!explicit.length&&ranked.length>1&&Math.abs(ranked[0].score-ranked[1].score)<1e-9)return [];
  return [...explicit,...ranked.map(entry=>entry.item).filter(item=>!explicit.some(match=>match.slug===item.slug))].slice(0,3);
}

// Strong aliases identify a specifically requested service, such as inventory
// automation within an online store. Do not collapse explicit comparisons.
export function specificCatalogMatch(query:string,page='/',history:string|string[]=''):AssistantOffering|undefined {
  const explicit=explicitCatalogMatches(query,history);
  if(explicit.length>1&&!hasExistingServiceContext(query,history))return undefined;
  const primary=retrieveCatalog(query,page,history)[0];
  const subject=topicText(query,history);
  return primary&&aliases.some(([pattern,slug,weight])=>slug===primary.slug&&weight>=55&&pattern.test(subject))?primary:undefined;
}

export function specialistFor(family: string): Specialist {
  const map: Record<string,Specialist> = {'branding-design':'designer', 'websites-ecommerce':'developer', 'apps-products':'developer', 'marketing-growth':'marketing', 'animation-video':'animation', 'games-experiences':'developer', 'ai-automation':'ai'};
  return map[family] ?? 'consultant';
}
