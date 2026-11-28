import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowsOutCardinal, GlobeHemisphereWest, MapTrifold, MapPin } from '@phosphor-icons/react';
import { studioLocations } from '../shared/studio-locations';
import { AnimatedWords } from './MotionExperience';
import { PhysicsLink } from './PhysicsControl';
import { coordinateLabel, positions, studioGeography } from './location-cartography';
import type { AtlasMode, CityId } from './location-cartography';
import { AtlasViewport, type AtlasSelection } from './AtlasViewport';

const labelOffsets: Record<CityId, [number, number]> = {
  toronto: [18,-36], sheridan: [-22,-12], brooklyn: [22,30], dubai: [19,-23],
};
export default function StudioAtlas() {
  const [mode,setMode]=useState<AtlasMode>('globe');
  const [globeAvailable,setGlobeAvailable]=useState(true);
  const [selected,setSelected]=useState<AtlasSelection<CityId>>({id:'toronto',visits:0});
  const select=useCallback((id:CityId)=>setSelected(old=>({id,visits:old.visits+1})),[]);
  const flatFallback=useCallback(()=>{setGlobeAvailable(false);setMode('map');},[]);
  useEffect(()=>{
    if((navigator as Navigator & {connection?:{saveData:boolean}}).connection?.saveData)setMode('map');
    const followHash=()=>{const item=studioLocations.find(location=>'#'+location.id===window.location.hash);if(item)select(item.id);};
    followHash();window.addEventListener('hashchange',followHash);
    return ()=>window.removeEventListener('hashchange',followHash);
  },[select]);
  const location=studioLocations.find(item=>item.id===selected.id)!;
  return <section className="section locations-intro" aria-labelledby="locations-title">
    <nav className="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span aria-current="page">Locations</span></nav>
    <div className="atlas-board">
      <div className="atlas-main">
        <div className="atlas-copy"><h1 id="locations-title"><AnimatedWords text="Studio"/><br/><em><AnimatedWords text="locations."/></em></h1>
          <p>Find NasyrTech in Canada, the United States and the United Arab Emirates. Choose a city to explore.</p>
          <PhysicsLink className="atlas-address-cta" href={'#'+selected.id}><MapPin size={19} weight="bold" aria-hidden="true"/>View {location.city} address</PhysicsLink>
        </div>
        <div className="atlas-chart">
          <div className="atlas-tools" role="group" aria-label="Map view">
            <button type="button" disabled={!globeAvailable} aria-pressed={mode==='globe'} onClick={()=>setMode('globe')}><GlobeHemisphereWest size={17} aria-hidden="true"/>Globe</button>
            <button type="button" aria-pressed={mode==='map'} onClick={()=>setMode('map')}><MapTrifold size={17} aria-hidden="true"/>Flat map</button>
          </div>
          <AtlasViewport cities={studioLocations} geography={studioGeography} offsets={labelOffsets} name="Studio" mode={mode} selected={selected} onSelect={select} onGlobeUnavailable={flatFallback}/>
          <div className="atlas-chart-caption"><span><ArrowsOutCardinal size={15} aria-hidden="true"/>{mode==='globe'?'Drag to rotate':'Select a city'}</span><span aria-label={location.city+' city coordinates'}>{coordinateLabel(positions[selected.id])}</span></div>
        </div>
      </div>
      <nav className="atlas-selector" aria-label="Choose a studio location">
        {studioLocations.map(item=><a key={item.id} href={'#'+item.id} aria-current={item.id===selected.id?'location':undefined}
          onClick={e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();select(item.id);}}>
          <span className="atlas-city-name">{item.city}</span><span className="atlas-city-code">{item.countryCode==='US'?'US / '+item.regionCode:item.countryCode}</span>
        </a>)}
      </nav>
    </div>
    <a className="atlas-directory-link" href="#addresses"><ArrowDown size={16} aria-hidden="true"/>All addresses</a>
  </section>;
}
