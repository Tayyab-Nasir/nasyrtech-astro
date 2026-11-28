import { addressText, cityNames, studioContact, studioLocations } from '../shared/studio-locations';
import { faqs } from '../src/faq-data';
import { pricingFaqs } from '../src/pricing-faq-data';

export type SiteAnswer = {id:'process'|'start'|'markets'|'locations'|'contact';question:string;answer:string;href:string;sourceTitle:string};

// Share the published copy with the assistant so an edit to the site's FAQ is
// reflected in the answers rather than creating a second business policy.
const process=faqs.find(item=>item.id==='process')!;
const start=faqs.find(item=>item.id==='start')!;
const markets=pricingFaqs.find(item=>item.id==='markets')!;
export const siteAnswers:SiteAnswer[]=[
  {id:'process',question:process.question,answer:process.answer,href:'/contact/#faq',sourceTitle:'Our process'},
  {id:'start',question:start.question,answer:start.answer,href:'/contact/#faq',sourceTitle:'Starting a project'},
  {id:'markets',question:markets.title,answer:markets.copy,href:'/pricing/',sourceTitle:'Markets and pricing'},
];

export function findStudioContactAnswer(query: string): SiteAnswer | undefined {
  const text = query.trim().toLowerCase();
  const serviceQuery = /\b(?:design|redesign|build|develop|marketing|advertising|campaigns?|automate|automation|pricing|packages?)\b/.test(text);
  if (!serviceQuery && (/\b(?:(?:your|nasyrtech(?:['’]s)?|studio|business|office|contact)\s+(?:phone(?:\s+number)?|telephone|number|email(?:\s+address)?|contact details)|(?:phone|telephone|contact) number|how (?:can|do) i (?:reach|contact|call|email) you)\b/.test(text)
    || /^(?:phone|email)(?: address| number)?[?.! ]*$/.test(text))) {
    return {id:'contact', question:'How can I reach NasyrTech?', answer:`Call NasyrTech at ${studioContact.phone} or email ${studioContact.email} about your project.`, href:'/contact/', sourceTitle:'Contact NasyrTech'};
  }
  const asksLocation = /\b(?:where (?:are you|is nasyrtech|can i find (?:you|nasyrtech))|where(?:['’]s| is| are) (?:your|the) (?:studio|offices?|addresses?|locations?)|your (?:mailing |street |office |studio |business )?(?:address(?:es)?|locations?|offices?)|(?:office|studio|street|mailing) address|(?:do you have|is there) an? (?:office|location))\b/.test(text);
  const matches = studioLocations.filter(location => text.includes(location.city.toLowerCase()) || text.includes(location.region.toLowerCase()) || (location.id === 'brooklyn' && /\bnyc\b/.test(text)) || (location.countryCode === 'US'
    ? /\b(?:usa|united states|american)\b/i.test(query) || /\bUS\b/.test(query) : text.includes(location.country.toLowerCase()) || (location.countryCode === 'AE' && /\buae\b/.test(text))));
  const cityQuery = matches.length > 0 && !serviceQuery && (/\b(?:address(?:es)?|locations?|office|directions)\b/.test(text) || matches.some(location => text === location.city.toLowerCase()));
  if (!asksLocation && !cityQuery && !/^(?:locations?|address(?:es)?)[?.! ]*$/.test(text)) return undefined;
  const selected = matches.length === 1 ? matches[0] : undefined;
  return {
    id:'locations', question:'Where is NasyrTech located?',
    answer: matches.length ? matches.map(location => `${addressText(location)}.`).join(' ') : `NasyrTech has addresses in ${cityNames}. Our locations page includes the street address and map for each city.`,
    href: selected ? `/locations/#${selected.id}` : '/locations/', sourceTitle: selected ? `${selected.city} address` : 'NasyrTech locations',
  };
}

/** Recognize narrow general questions without taking over a service request. */
export function findSiteAnswer(query:string):SiteAnswer|undefined {
  const studioAnswer = findStudioContactAnswer(query);
  if (studioAnswer) return studioAnswer;
  const text=query.toLowerCase();
  const processQuestion=/\b(process|approach|stages|phases|steps)\b/.test(text)
    && /\b(your|you|nasyrtech|project|design|development|build|work|how)\b/.test(text)
    && !/\b(automation|automate|automating|automated|workflow|whatsapp|chatbot|pricing|price|prices|cost|costs|package|packages|plans?|quote|billing|fees?)\b/.test(text);
  if(processQuestion)return siteAnswers.find(item=>item.id==='process');
  const startQuestion=/\b(start|started|begin|beginning|kick[ -]?off)\b/.test(text)
    && /\b(how|where|what|can|project|nasyrtech|you)\b/.test(text)
    && !/\b(timeline|delivery|schedule|deadline|price|prices|pricing|cost|costs|package|packages|plans?|quote|billing|fees?)\b/.test(text);
  if(startQuestion)return siteAnswers.find(item=>item.id==='start');
  const marketQuestion=(/\b(countr(?:y|ies)|markets?|regions?|locations?|abroad|overseas|international(?:ly)?|worldwide|global(?:ly)?|australia|australian|aus|canada|canadian|gcc|usa|uk|united states|united kingdom|dubai|uae|saudi|qatar|bahrain|kuwait|oman|southeast asia|singapore|malaysia|indonesia|philippines|thailand|vietnam)\b|\bthe us\b/i.test(query)||/\bUS\b/.test(query))
    && /\b(work|serve|available|clients?|customers?|business(?:es)?|people|countries|markets|regions|locations)\b/.test(text)
    && !/\b(design|redesign|develop|build|advertis\w*|campaign|seo|package|pricing|prices?|cost|quote)\b/.test(text);
  if(marketQuestion)return siteAnswers.find(item=>item.id==='markets');
  return undefined;
}
