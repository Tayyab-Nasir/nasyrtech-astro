import HomeHero, { type HomeHeroProps } from './astro/runtime/home-hero';
import CreativeTicker from './astro/runtime/home-ticker';
import CaseStudies from './CaseStudies';
import ServicesGallery from './ServicesGallery';
import AboutSection from './AboutSection';
import ScrollSignature from './ScrollSignature';
import ProcessSection from './ProcessSection';
import FAQSection from './FAQSection';
import ContactSection from './ContactSection';

// Build-time composition only. The contact form is supplied by Astro's original widget slot.
export default function HomePage(props: HomeHeroProps) {
  return <>
    <HomeHero {...props} />
    <CreativeTicker />
    <CaseStudies />
    <ServicesGallery />
    <AboutSection />
    <ScrollSignature />
    <ProcessSection />
    <FAQSection />
    <ContactSection />
  </>;
}
