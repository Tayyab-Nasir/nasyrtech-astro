import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUpRight, ArrowsOutCardinal, GlobeHemisphereWest, MapTrifold } from '@phosphor-icons/react';
import { AtlasViewport, type AtlasSelection } from '../../AtlasViewport';
import { coordinateLabel, type AtlasMode } from '../../location-cartography';
import { marketCoordinates, marketGeography, marketLabelOffsets, marketMapCities } from '../../market-geography';
import { AnimatedWords } from '../WordMotion';
import { PhysicsLink } from '../../PhysicsControl';
import { marketCountries, marketPath, markets } from '../../market-index';

const sourcePage = () => typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('.service-area-page');
const citationHref = (slug: string) => `https://www.geonames.org/${marketCoordinates[slug].geoname}/`;

export default function ServiceAreaAtlas({ sourcePreview = false }: { sourcePreview?: boolean } = {}) {
  const [mode, setMode] = useState<AtlasMode>(() => sourcePage()?.dataset.atlasMode === 'map' ? 'map' : 'globe');
  const [globeAvailable, setGlobeAvailable] = useState(true);
  const [selected, setSelected] = useState<AtlasSelection<string>>(() => {
    // The source atlas is detached before the live tree is rendered. Its page
    // survives the swap and carries only the visitor's most recent native choice.
    const city = sourcePage()?.dataset.atlasCity;
    return city && markets.some(item => item.slug === city) ? {id: city, visits: 1} : {id: 'toronto', visits: 0};
  });
  const select = useCallback((id: string) => setSelected(previous => ({id, visits: previous.visits + 1})), []);
  const showFlatMap = useCallback(() => { setGlobeAvailable(false); setMode('map'); }, []);
  const market = markets.find(item => item.slug === selected.id)!;
  const point = marketCoordinates[market.slug];
  useEffect(() => {
    if (!sourcePage()?.dataset.atlasMode && (navigator as Navigator & {connection?: {saveData: boolean}}).connection?.saveData) setMode('map');
  }, []);

  const viewport = (kind: AtlasMode) => <AtlasViewport cities={marketMapCities} geography={marketGeography} offsets={marketLabelOffsets}
    name="Service area" mode={kind} selected={selected} onSelect={select} onGlobeUnavailable={showFlatMap}/>;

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
            <button type="button" data-atlas-mode="globe" disabled={!globeAvailable} aria-pressed={mode === 'globe'} onClick={() => setMode('globe')}><GlobeHemisphereWest size={17} aria-hidden="true"/>Globe</button>
            <button type="button" data-atlas-mode="map" aria-pressed={mode === 'map'} onClick={() => setMode('map')}><MapTrifold size={17} aria-hidden="true"/>Flat map</button>
          </div>
          {viewport(mode)}
          {sourcePreview && <template data-atlas-alternate="">{viewport('map')}</template>}
          <div className="atlas-chart-caption"><span className="market-map-control"><ArrowsOutCardinal size={15} aria-hidden="true"/>{mode === 'globe' ? 'Drag to rotate' : 'Select a city'}</span>
            <a className="atlas-point-source" href={citationHref(market.slug)}><span data-atlas-coordinates="">{coordinateLabel(point)}</span> <span>· GeoNames</span><span className="sr-only">, {market.city} coordinates</span></a>
          </div>
        </div>
      </div>
      <div className="market-atlas-index">
        <div className="atlas-select-field market-map-control">
          <label htmlFor="atlas-city">City guide</label>
          <select id="atlas-city" value={selected.id} onChange={event => select(event.target.value)}>
            {marketCountries.map(country => <optgroup key={country} label={country}>
              {markets.filter(item => item.country === country).map(item => <option key={item.slug} value={item.slug}
                data-guide={marketPath(item.slug)} data-focus={item.focus}
                data-coordinates={sourcePreview ? coordinateLabel(marketCoordinates[item.slug]) : undefined}
                data-citation={sourcePreview ? citationHref(item.slug) : undefined}
                data-marker={sourcePreview ? markets.indexOf(item) : undefined}>{item.city}</option>)}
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
