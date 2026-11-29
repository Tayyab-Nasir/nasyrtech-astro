import { useEffect, useRef } from 'react';
import { Asterisk, ArrowUpRight, EnvelopeSimple, MapPin, Phone } from '@phosphor-icons/react';
import gsap from 'gsap';
import { mapUrl, studioContact, studioLocations, studioLocationRoles, studioLocationSummary } from '../shared/studio-locations';
import type { StudioLocation } from '../shared/studio-locations';
import { services } from './content';
import { servicePath } from './routes';
import { AnimatedWords, RollingLink, useSiteMotion } from './MotionExperience';
import { PhysicsLink } from './PhysicsControl';
import { PixelReveal } from './PixelReveal';
import StudioAtlas from './StudioAtlas';
import './locations.css';

const photographAlt = {
  toronto: 'The CN Tower and Toronto skyline across Lake Ontario at dusk',
  sheridan: 'The red Sheridan Iron Works sign above historic brick buildings in Sheridan, Wyoming',
  brooklyn: 'The Manhattan Bridge framed by brick buildings on a street in DUMBO, Brooklyn',
  dubai: 'The Burj Khalifa above illuminated highways and towers in downtown Dubai',
};

function PostalAddress({location}: {location: StudioLocation}) {
  return <address>{[...location.street, location.localityLine, location.country].map(line => <span key={line}>{line}</span>)}</address>;
}

function MapLink({location}: {location: StudioLocation}) {
  return <a className="location-map-link" href={mapUrl(location)} aria-label={`Open ${location.city} address in Google Maps`}><MapPin size={18} aria-hidden="true"/>Open in Maps</a>;
}

export function ContactLocations() {
  return <section className="section contact-locations" aria-labelledby="contact-locations-title">
    <div className="contact-locations-heading"><h2 id="contact-locations-title">Our locations<span>.</span></h2><a className="location-inline" href="/locations/">Explore the studio map</a></div>
    <div className="contact-locations-grid">{studioLocations.map(location => <article key={location.id}>
      <h3><a href={`/locations/#${location.id}`}>{location.city}</a></h3>
      <p>{studioLocationRoles[location.id]}</p>
      <PostalAddress location={location}/><MapLink location={location}/>
    </article>)}</div>
  </section>;
}

export function CityMarquee() {
  const strip=useRef<HTMLDivElement>(null), enabled=useSiteMotion();
  useEffect(()=>{
    if(!enabled||!strip.current)return;
    const context=gsap.context(()=>{
      gsap.fromTo('.location-ticker-track',{x:0},{x:()=>-Math.min(window.innerWidth*.55,650),ease:'none',
        scrollTrigger:{trigger:strip.current,start:'top bottom',end:'bottom top',scrub:.5,invalidateOnRefresh:true}});
    },strip);
    return ()=>context.revert();
  },[enabled]);
  return <div ref={strip} className="location-ticker" aria-hidden="true"><div className="location-ticker-track">
    {[0,1,2].map(copy=><div className="location-ticker-copy" key={copy}>{studioLocations.map(city=><span key={city.id}>{city.city}<Asterisk weight="bold"/></span>)}</div>)}
  </div></div>;
}

export function LocationDirectory() {
  const directory=useRef<HTMLElement>(null), enabled=useSiteMotion();
  useEffect(()=>{
    if(!enabled||!directory.current)return;
    const context=gsap.context(()=>{
      for(const card of directory.current!.querySelectorAll('.location-address-card')){
        gsap.from(card,{y:26,duration:.7,ease:'power3.out',clearProps:'transform',scrollTrigger:{trigger:card,start:'top 96%',once:true}});
      }
    },directory);
    return ()=>context.revert();
  },[enabled]);
  return <section ref={directory} id="addresses" className="section locations-directory" aria-labelledby="locations-addresses-heading">
    <div className="directory-heading"><h2 id="locations-addresses-heading"><AnimatedWords text="Our addresses."/></h2>
      <div className="location-contact-lines">
        <a href={`tel:${studioContact.telephone}`}><Phone size={19} aria-hidden="true"/>{studioContact.phone}</a>
        <a href={`mailto:${studioContact.email}`}><EnvelopeSimple size={19} aria-hidden="true"/>{studioContact.email}</a>
      </div>
    </div>
    <div className="locations-address-grid">{studioLocations.map(location=><article className="location-address-card" id={location.id} key={location.id} tabIndex={-1}>
      <a className="location-postcard pixel-target" href={mapUrl(location)} aria-label={`Open the ${location.city} address in Google Maps`} aria-describedby={`address-${location.id}`} data-cursor="MAP">
        <div className="location-photo"><img src={`/images/locations/${location.id}-640.webp`}
          srcSet={`/images/locations/${location.id}-640.webp 640w, /images/locations/${location.id}-1200.webp 1200w`}
          sizes="(max-width: 650px) 94vw, (max-width: 1699px) 46vw, 760px" alt={photographAlt[location.id]} width="1200" height="750" loading="lazy" decoding="async"/>
          <PixelReveal label="Open in Maps" compact/>
        </div>
        <div className="location-card-copy"><div><p className="location-region">{studioLocationRoles[location.id]}</p>
          <h3><AnimatedWords text={location.city}/></h3><div id={`address-${location.id}`}><PostalAddress location={location}/></div>
        </div><span className="location-directions"><MapPin size={20} aria-hidden="true"/><span>Directions</span></span></div>
      </a>
    </article>)}</div>
  </section>;
}

export default function LocationsPage() {
  return <div className="locations-page">
    <StudioAtlas/>
    <LocationDirectory/>
    <CityMarquee/>
    <section className="section locations-services" aria-labelledby="locations-services-heading"><div>
      <h2 id="locations-services-heading"><AnimatedWords text="Working with"/><br/><span><AnimatedWords text="NasyrTech."/></span></h2>
      <p>{studioLocationSummary}</p>
      <p>Explore remote projects in North America, the UK, Australia, the Gulf and Southeast Asia. <a className="location-inline" href="/service-areas/">Browse our service areas</a> for examples and pricing in your city.</p>
      <PhysicsLink className="text-link" href="/contact/#project-brief">Start a project <ArrowUpRight size={18} aria-hidden="true"/></PhysicsLink>
    </div><div className="locations-catalog">
      <h3>Which services can I request from my city?</h3>
      <p>The same service catalog is available across our locations, from logo design and Shopify stores to SEO, paid advertising and AI workflow automation.</p>
      <ul>{services.map(service => <li key={service.id}><RollingLink href={servicePath(service.id)}>{service.title}</RollingLink></li>)}</ul>
      <a className="location-inline" href="/pricing/">Compare service packages in USD</a>
    </div></section>
  </div>;
}
