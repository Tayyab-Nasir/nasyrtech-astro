import ServiceAreaAtlas from './astro/runtime/inner-area-atlas';
import CityDirectory from './astro/runtime/inner-city-directory';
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

export default function ServiceAreasPage() {
  return <div className="service-area-page"><ServiceAreaAtlas sourcePreview/><CityDirectory/></div>;
}