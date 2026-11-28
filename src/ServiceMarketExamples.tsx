import { ArrowUpRight, CaretDown } from '@phosphor-icons/react';
import { services } from './content';
import { marketBriefs } from './market-briefs';
import { marketPath, markets } from './market-index';
import { AnimatedWords } from './MotionExperience';
import { useRequestedMarket } from './project-market-links';
import { offerings } from './service-offerings';

const offerFamilies = new Map(offerings.map(item => [item.slug, services[item.parent].id]));
const examples = markets.flatMap(market =>
  Object.entries(marketBriefs[market.slug].services).map(([section, service]) => ({
    market, section, offering: service.slug, relatedOffering: service.relatedSlug, family: offerFamilies.get(service.slug),
  })),
);

type CityExample = (typeof examples)[number];

function CityBriefLinks({ items }: { items: CityExample[] }) {
  return <ul>{items.map(({ market, section }) => <li key={market.slug}>
    <a href={marketPath(market.slug) + '#' + section}><span>{market.city}</span>
      <strong>{market.focus}</strong><ArrowUpRight size={22} aria-hidden="true"/></a>
  </li>)}</ul>;
}

export function ServiceMarketExamples({ family, offering }: { family: string; offering?: string }) {
  const selected = useRequestedMarket();
  const matches = examples.filter(example => offering
    ? example.offering === offering || example.relatedOffering === offering
    : example.family === family);
  const cities = new Map<string, CityExample>();
  for (const example of matches) {
    if (!cities.has(example.market.slug)) cities.set(example.market.slug, example);
  }
  if (!cities.size) return null;

  const preferred = selected && cities.get(selected.slug);
  const allCities = [...cities.values()];
  const ranked = preferred ? [preferred, ...allCities.filter(example => example !== preferred)] : allCities;

  const countries = new Set<string>();
  // Show distinct markets first. Reuse a country only when there are fewer than three.
  const firstPerCountry = ranked.filter(({ market }) => {
    if (countries.has(market.country)) return false;
    countries.add(market.country);
    return true;
  });
  const featured = [...new Set([...firstPerCountry, ...ranked])].slice(0, 3);
  const remaining = allCities.filter(example => !featured.includes(example))
    .sort((a, b) => a.market.city.localeCompare(b.market.city, 'en'));

  return <section className="section service-market-examples" data-inner-market-order={JSON.stringify(allCities.map(({market})=>[market.slug,market.country]))} aria-labelledby="service-market-heading">
    <div className="section-intro">
      <h2 id="service-market-heading"><AnimatedWords text="Project briefs by city"/></h2>
      <a className="text-link" href="/service-areas/#markets">All city guides <ArrowUpRight size={18} aria-hidden="true"/></a>
    </div>
    <CityBriefLinks items={featured}/>
    {remaining.length > 0 && <details className="service-market-more">
      <summary>{remaining.length} more city {remaining.length === 1 ? 'brief' : 'briefs'} <CaretDown size={18} aria-hidden="true"/></summary>
      <CityBriefLinks items={remaining}/>
    </details>}
  </section>;
}
