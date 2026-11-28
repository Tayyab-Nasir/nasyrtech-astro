import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, ArrowsOutCardinal, GlobeHemisphereWest, MagnifyingGlass, MapTrifold } from '@phosphor-icons/react';
import { AtlasViewport, type AtlasSelection } from './AtlasViewport';
import { coordinateLabel, type AtlasMode } from './location-cartography';
import { marketCoordinates, marketGeography, marketLabelOffsets, marketMapCities } from './market-geography';
import { AnimatedWords } from './MotionExperience';
import { PhysicsLink } from './PhysicsControl';
import { marketCountries, marketPath, markets } from './market-index';
import './locations.css';
import './service-areas.css';

export function MarketHeroImage({ slug, alt, atlas = false }: { slug: string; alt: string; atlas?: boolean }) {
  const base = '/images/markets/' + slug;
  const width = atlas ? 1200 : 1280;
  const source = atlas ? `${base}-atlas.webp` : `${base}-1280.webp`;
  const candidates = atlas
    ? `${base}-atlas-800.webp 800w, ${source} 1200w`
    : [640, 800, 1280].map(size => `${base}-${size}.webp ${size}w`).join(', ');
  return <img
    className="market-hero-photo"
    src={source}
    srcSet={candidates}
    sizes="(max-width: 760px) 92vw, 54vw"
    width={width} height={width * 5 / 8} fetchPriority="high" alt={alt}
  />;
}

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

function CityDirectory() {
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

function ServiceAreaAtlas() {
  const [mode, setMode] = useState<AtlasMode>('globe');
  const [globeAvailable, setGlobeAvailable] = useState(true);
  const [selected, setSelected] = useState<AtlasSelection<string>>({id: 'toronto', visits: 0});
  const select = useCallback((id: string) => setSelected(previous => ({id, visits: previous.visits + 1})), []);
  const showFlatMap = useCallback(() => { setGlobeAvailable(false); setMode('map'); }, []);
  const market = markets.find(item => item.slug === selected.id)!;
  const point = marketCoordinates[market.slug];
  useEffect(() => {
    if ((navigator as Navigator & {connection?: {saveData: boolean}}).connection?.saveData) setMode('map');
  }, []);

  return <section className="section locations-page locations-intro market-atlas-intro" aria-labelledby="service-atlas-title">
    <nav className="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span aria-current="page">Service areas</span></nav>
    <div className="atlas-board">
      <div className="atlas-main">
        <div className="atlas-copy"><h1 id="service-atlas-title"><AnimatedWords text="Services"/><br/> <em><AnimatedWords text="by city."/></em></h1>
          <p>Find a project example for your city. Work with NasyrTech remotely on website design, automation, digital marketing or animation.</p>
          <PhysicsLink className="atlas-address-cta" href="#markets"><ArrowDown size={18} weight="bold" aria-hidden="true"/>Find your city</PhysicsLink>
        </div>
        <div className="atlas-chart">
          <div className="atlas-tools market-map-control" role="group" aria-label="Map view">
            <button type="button" disabled={!globeAvailable} aria-pressed={mode === 'globe'} onClick={() => setMode('globe')}><GlobeHemisphereWest size={17} aria-hidden="true"/>Globe</button>
            <button type="button" aria-pressed={mode === 'map'} onClick={() => setMode('map')}><MapTrifold size={17} aria-hidden="true"/>Flat map</button>
          </div>
          <AtlasViewport cities={marketMapCities} geography={marketGeography} offsets={marketLabelOffsets} name="Service area"
            mode={mode} selected={selected} onSelect={select} onGlobeUnavailable={showFlatMap}/>
          <div className="atlas-chart-caption"><span className="market-map-control"><ArrowsOutCardinal size={15} aria-hidden="true"/>{mode === 'globe' ? 'Drag to rotate' : 'Select a city'}</span>
            <a className="atlas-point-source" href={'https://www.geonames.org/' + point.geoname + '/'}>{coordinateLabel(point)} <span>· GeoNames</span><span className="sr-only">, {market.city} coordinates</span></a>
          </div>
        </div>
      </div>
      <div className="market-atlas-index">
        <div className="atlas-select-field market-map-control">
          <label htmlFor="atlas-city">City guide</label>
          <select id="atlas-city" value={selected.id} onChange={event => select(event.target.value)}>
            {marketCountries.map(country => <optgroup key={country} label={country}>
              {markets.filter(item => item.country === country).map(item => <option key={item.slug} value={item.slug}>{item.city}</option>)}
            </optgroup>)}
          </select>
        </div>
        <div className="atlas-guide-preview">
          <div aria-live="polite" aria-atomic="true"><span>{market.city} / {market.country}</span><strong>{market.focus}</strong></div>
          <PhysicsLink className="atlas-guide-link" href={marketPath(market.slug)} aria-label={'Explore guide for ' + market.city}>Explore guide <ArrowUpRight size={19} aria-hidden="true"/></PhysicsLink>
        </div>
      </div>
    </div>
    <div className="market-atlas-footnote">
      <a className="atlas-directory-link" href="/locations/">Studio locations <ArrowUpRight size={16} aria-hidden="true"/></a>
      <small>Coastlines by <a href="https://www.naturalearthdata.com/">Natural Earth</a>. City points by <a href="https://www.geonames.org/">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>).</small>
    </div>
    <noscript><style>{'.market-atlas-intro .market-map-control,.market-atlas-intro .atlas-pin{display:none}.market-atlas-intro .atlas-guide-preview{grid-column:1/-1}'}</style></noscript>
  </section>;
}

export default function ServiceAreasPage() {
  return <div className="service-area-page"><ServiceAreaAtlas/><CityDirectory/></div>;
}
