import { useRef, useState } from 'react';
import { ArrowUpRight, MagnifyingGlass } from '@phosphor-icons/react';
import { AnimatedWords } from '../WordMotion';
import { marketCountries, marketPath, markets } from '../../market-index';

const cityAliases: Record<string, string> = {
  'new-york': 'Brooklyn NYC',
  'los-angeles': 'LA',
  'san-francisco': 'SF Bay Area',
  'washington-dc': 'Washington DC',
  toronto: 'GTA Greater Toronto Area',
  'george-town': 'Penang Georgetown',
  'kuala-lumpur': 'KL',
  'ho-chi-minh-city': 'Saigon HCMC',
};

const countryAliases: Record<string, string> = {
  'United States': 'US USA America',
  'United Kingdom': 'UK Great Britain',
  'United Arab Emirates': 'UAE Gulf GCC',
  'Saudi Arabia': 'KSA Gulf GCC',
  Qatar: 'Gulf GCC', Kuwait: 'Gulf GCC', Bahrain: 'Gulf GCC', Oman: 'Gulf GCC',
};

const searchText = (text: string) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replaceAll('.', '').replace(/[^a-z0-9]+/g, ' ').trim();
const countryAnchor = (country: string) => 'markets-' + country.toLowerCase().replaceAll(' ', '-');

export default function CityDirectory() {
  const [query, setQuery] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const terms = searchText(query).split(' ').filter(Boolean);
  const matches = markets.filter(market => {
    const text = searchText([
      market.city, market.region, market.country, market.focus, market.description,
      cityAliases[market.slug], countryAliases[market.country],
    ].join(' '));
    return terms.every(term => /^(us|usa|uk|uae|la|sf|dc|nyc|gta|kl|ksa|gcc)$/.test(term)
      ? text.split(' ').includes(term)
      : text.includes(term));
  });
  const groups = marketCountries.map(country => ({
    country,
    cities: matches.filter(market => market.country === country),
  })).filter(group => group.cities.length > 0);

  return <section id="markets" className="section city-directory" aria-labelledby="city-directory-heading">
    <div className="directory-sidebar">
      <h2 id="city-directory-heading"><AnimatedWords text="Find your city."/></h2>
      <div className="directory-filter" role="search" aria-label="Filter service areas">
        <label htmlFor="market-search">Search the directory</label>
        <div>
          <MagnifyingGlass size={20} aria-hidden="true"/>
          <input id="market-search" type="search" ref={searchInput} placeholder="City, region or industry"
            value={query} onChange={event => setQuery(event.target.value)}/>
        </div>
      </div>
      <noscript><style>{'.service-area-page .directory-filter { display: none; }'}</style></noscript>
      {groups.length > 0 && <nav aria-label="Markets by country" className="directory-country-nav">
        {groups.map(({ country }) => <a href={'#' + countryAnchor(country)} key={country}>{country}</a>)}
      </nav>}
      <p className="directory-count" role="status">
        {terms.length ? `${matches.length} matching ${matches.length === 1 ? 'city' : 'cities'}` : `${markets.length} cities across ${marketCountries.length} countries`}
      </p>
    </div>
    <div className="directory-groups">
      {groups.map(({ country, cities }) => <section className="directory-country" key={country} aria-labelledby={countryAnchor(country)}>
        <h3 id={countryAnchor(country)}>{country}</h3>
        <ul>{cities.map(market => <li key={market.slug}>
          <a href={marketPath(market.slug)}><strong>{market.city}</strong><span>{market.focus}</span><ArrowUpRight className="directory-city-arrow" size={18} aria-hidden="true"/></a>
        </li>)}</ul>
      </section>)}
      {!matches.length && <div className="directory-empty">
        <h3>No matching cities</h3>
        <p>Try a different place or industry, or <a href="/contact/#project-brief">ask about a project in your city</a>.</p>
        <button type="button" onClick={() => { setQuery(''); searchInput.current?.focus(); }}>Show all cities</button>
      </div>}
    </div>
  </section>;
}
