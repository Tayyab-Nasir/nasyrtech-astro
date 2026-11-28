import { commonwealthMarkets } from './markets-commonwealth';
import { gccSeaMarkets } from './markets-gcc-sea';
import { serviceMarkets } from '../shared/studio-locations';

export const marketCountries = serviceMarkets;

export type Market = {
  slug: string;
  city: string;
  region: string;
  country: (typeof marketCountries)[number];
  focus: string;
  description: string;
  caseSlug: string;
};

export const markets: Market[] = [
  {
    slug: "toronto", city: "Toronto", region: "Ontario", country: "Canada",
    focus: "Financial software demos", caseSlug: "animation-cashopera",
    description: "Bring a financial product to market in Toronto with a clear website, automated demo enquiries, buyer guides and an animated explainer.",
  },
  {
    slug: "vancouver", city: "Vancouver", region: "British Columbia", country: "Canada",
    focus: "VFX reels & production bids", caseSlug: "animation-philips",
    description: "Help producers find the right work in a Vancouver VFX reel. Explore portfolio websites, bid intake, search campaigns and animation for production teams.",
  },
  {
    slug: "austin", city: "Austin", region: "Texas", country: "United States",
    focus: "Hardware evaluation kits", caseSlug: "animation-philips",
    description: "Plan a hardware launch in Austin with a product website, evaluation-kit requests, technical marketing and animation that shows the board in use.",
  },
  {
    slug: "boston", city: "Boston", region: "Massachusetts", country: "United States",
    focus: "Research instrument demos", caseSlug: "animation-straightsource",
    description: "Give lab buyers a way to evaluate an instrument. Explore websites, demo routing, marketing and product animation for Boston research suppliers.",
  },
  {
    slug: "chicago", city: "Chicago", region: "Illinois", country: "United States",
    focus: "Wholesale food samples", caseSlug: "whatsapp-workflow",
    description: "Help wholesale buyers evaluate a Chicago food line with a trade website, sample-request workflow, marketing materials and animated product guides.",
  },
  {
    slug: "dallas", city: "Dallas", region: "Texas", country: "United States",
    focus: "Trade showroom enquiries", caseSlug: "animation-quality-homes",
    description: "Turn a Dallas showroom visit into a fixture specification with a searchable website, sample follow-up, trade marketing and product animation.",
  },
  {
    slug: "denver", city: "Denver", region: "Colorado", country: "United States",
    focus: "Outdoor gear fit guides", caseSlug: "cdrc",
    description: "Help outdoor shoppers choose gear in Denver. Compare store design, product enquiry automation, search marketing and animated fit demonstrations.",
  },
  {
    slug: "houston", city: "Houston", region: "Texas", country: "United States",
    focus: "Project cargo quotations", caseSlug: "animation-straightsource",
    description: "Help a shipper request a project cargo quote in Houston with a freight website, enquiry routing, search campaigns and animated handling diagrams.",
  },
  {
    slug: "los-angeles", city: "Los Angeles", region: "California", country: "United States",
    focus: "Production reels & bookings", caseSlug: "animation-mediaone",
    description: "Connect a Los Angeles production reel to a working booking enquiry with web design, producer handoffs, campaign copy and animated reel titles.",
  },
  {
    slug: "miami", city: "Miami", region: "Florida", country: "United States",
    focus: "Flower orders & substitutions", caseSlug: "whatsapp-workflow",
    description: "Make flower orders easier to confirm in Miami with an availability page, substitution approvals, seasonal marketing and short animated product guides.",
  },
  {
    slug: "new-york", city: "New York City", region: "New York", country: "United States",
    focus: "Fabrication & finish samples", caseSlug: "animation-quality-homes",
    description: "Help architects specify a Brooklyn-made piece. Explore New York City websites, sample-request automation, search marketing and 3D product animation.",
  },
  {
    slug: "san-francisco", city: "San Francisco", region: "California", country: "United States",
    focus: "Software buyer evaluations", caseSlug: "fastestvpn",
    description: "Support software evaluations in San Francisco with a technical product website, demo handoffs, buyer-focused marketing and an animated product tour.",
  },
  {
    slug: "seattle", city: "Seattle", region: "Washington", country: "United States",
    focus: "Vessel repair estimates", caseSlug: "animation-straightsource",
    description: "Give vessel operators a clearer repair estimate in Seattle. Scope service websites, work request routing, search marketing and maintenance animation.",
  },
  {
    slug: "sheridan", city: "Sheridan", region: "Wyoming", country: "United States",
    focus: "Made-to-measure commissions", caseSlug: "cdrc",
    description: "Scope a Sheridan maker’s storefront, custom-order workflow, search marketing and fit videos around the details a buyer needs before commissioning a piece.",
  },
  {
    slug: "washington-dc", city: "Washington, DC", region: "District of Columbia", country: "United States",
    focus: "Association meeting registration", caseSlug: "animation-mediaone",
    description: "Plan a Washington, DC association event with a registration website, attendee workflows, delegate marketing and a short animated programme guide.",
  },
  {
    slug: "london", city: "London", region: "England", country: "United Kingdom",
    focus: "Merchant payment demos", caseSlug: "animation-cashopera",
    description: "Help a merchant evaluate a payment product in London. Plan a demo website, enquiry routing, buyer content and a short animation of a refund.",
  },
  {
    slug: "dubai", city: "Dubai", region: "United Arab Emirates", country: "United Arab Emirates",
    focus: "Exhibition samples & follow-up", caseSlug: "email-outreach",
    description: "Carry a Dubai trade-show conversation into a sample request with a buyer website, enquiry automation, exhibitor marketing and product animation.",
  },
  {
    slug: "sydney", city: "Sydney", region: "New South Wales", country: "Australia",
    focus: "Conference delegate registration", caseSlug: "animation-petlea",
    description: "Help overseas delegates plan a Sydney workshop. Scope the registration website, attendee handoffs, conference marketing and animated arrival guides.",
  },
  ...commonwealthMarkets,
  ...gccSeaMarkets,
];

export const marketPath = (slug: string) => '/service-areas/' + slug + '/';

export function requestedMarket(query: URLSearchParams) {
  const slug = query.get('market');
  return slug ? markets.find(market => market.slug === slug) : undefined;
}

export function withProjectMarket(path: string, market?: Market) {
  if (!market) return path;
  const [target, fragment] = path.split('#');
  const [pathname, search] = target.split('?');
  const query = new URLSearchParams(search);
  query.set('market', market.slug);
  return pathname + '?' + query + (fragment ? '#' + fragment : '');
}
