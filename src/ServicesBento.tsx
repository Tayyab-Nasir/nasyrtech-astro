import { motion as m } from 'framer-motion';
import { ArrowUpRight, PenNib, Code, DeviceMobile, Megaphone, FilmStrip, GameController, Circuitry } from '@phosphor-icons/react';
import { services } from './content';
import { AnimatedWords, RollingLink, useSiteMotion } from './MotionExperience';
import { PixelReveal } from './PixelReveal';
import { offeringPath } from './service-offerings';
import type { Offering } from './service-offerings';
import { useProjectLink } from './project-market-links';
import { servicePath } from './routes';

const icons = [PenNib, Code, DeviceMobile, Megaphone, FilmStrip, GameController, Circuitry];

/** A browsable index: every offering remains a real, crawlable link. */
export default function ServicesBento({ items }: { items: Offering[] }) {
  const projectLink = useProjectLink();
  const enabled = useSiteMotion();
  return <div className="service-bento-grid">{services.map((service, index) => {
    const visible = items.filter(item => item.parent === index), Icon = icons[index];
    if (!visible.length) return null;
    return <m.article key={service.id} className={`service-bento-card bento-family-${index}`} data-service-family={service.id}
      initial={enabled ? { y: 24 } : false} whileInView={{ y: 0 }} viewport={{ once: true, amount: .12 }}
      transition={{ duration: enabled ? .65 : 0, ease: [.22, 1, .36, 1] }}>
      <a href={projectLink(servicePath(service.id))} className="service-bento-art pixel-target" aria-label={`Explore ${service.title}`}>
        <img src={`/images/services/${service.image}-1440.webp`} srcSet={[720, 1440, 2560, 3840].map(w => `/images/services/${service.image}-${w}.webp ${w}w`).join(', ')}
          sizes="(max-width: 760px) 92vw, (max-width: 1100px) 46vw, 60vw" width="3840" height="2160" alt={service.alt} loading="lazy" decoding="async"/>
        <span className="service-bento-number" aria-hidden="true">0{index + 1} / 07</span>
        <span className="service-bento-icon" aria-hidden="true"><Icon size={32} weight="light"/></span>
        <PixelReveal label={service.preview}/>
      </a>
      <div className="service-bento-content">
        <div className="service-bento-heading"><h3><AnimatedWords text={service.title}/></h3><a href={projectLink(servicePath(service.id))} className="service-bento-overview" aria-label={`View ${service.title} overview`}><ArrowUpRight size={24}/></a></div>
        <p>{service.preview}</p>
        <div className="service-bento-links" aria-label={`${service.title} offerings`}>{visible.map(item => <RollingLink key={item.slug} href={projectLink(offeringPath(item))} className="service-bento-link" end={<ArrowUpRight size={17} aria-hidden="true"/>}>{item.title}</RollingLink>)}</div>
        <span className="service-bento-count">{visible.length} connected {visible.length === 1 ? 'service' : 'services'}<span aria-hidden="true">+</span></span>
      </div>
    </m.article>;
  })}</div>;
}
