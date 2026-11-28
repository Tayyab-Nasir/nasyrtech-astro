import type { ComponentType } from 'react';
import { enhance } from './surface';
import { prepareGallery } from './home-gallery-layout';
import { prepareHeroControl } from './home-motion-control';

// React's package is CommonJS: a split ESM chunk can expose only its default.
const elementFactory = () => import('react').then(({ default: React }) => React.createElement);

// Only the registration mechanism is static. In particular a hero visit must not
// evaluate the work/service catalogues, or attempt to initialize the 3D scene.
function section(selector: string, load: () => Promise<ComponentType>) {
  enhance(selector, async () => {
    const [createElement, Component] = await Promise.all([elementFactory(), load()]);
    return () => createElement(Component);
  }, 'near');
}

const installed = new WeakSet<Element>();
export function installHome(): void {
  if (document.body.dataset.pageKind !== 'home') return;
  const hero = document.querySelector('.cinematic-hero');
  // The wrapper is only the installation key; it is never a render target.
  const owner = hero?.closest('main');
  if (!hero || !owner || installed.has(owner)) return;
  installed.add(owner);

  prepareHeroControl(hero);
  enhance(hero, async () => {
    const [createElement, { default: Hero }, { toggleMotion }] = await Promise.all([
      elementFactory(), import('./home-hero'), import('./state'),
    ]);
    return ({ intro, motion }) => createElement(Hero, { intro, motion, toggleMotion });
  }, 'now');

  section('.creative-ticker', () => import('./home-ticker').then(m => m.default));
  section('#work.case-studies', () => import('../../CaseStudies').then(m => m.default));
  const gallery = document.querySelector('#services.services');
  if (gallery) {
    const handoff = prepareGallery(gallery);
    enhance(gallery, async () => {
      try {
        const [createElement, { default: Gallery }] = await Promise.all([
          elementFactory(), import('../../ServicesGallery'),
        ]);
        handoff();
        return () => createElement(Gallery);
      } catch (error) {
        handoff(true); // Failed enhancement must not hide the static service directory.
        throw error;
      }
    }, 'near');
  }
  section('#about.about', () => import('../../AboutSection').then(m => m.default));
  section('.signature-section', () => import('../../ScrollSignature').then(m => m.default));
  section('#process.process-band', () => import('../../ProcessSection').then(m => m.default));
  section('#faq.faq-section', () => import('../../FAQSection').then(m => m.default));

  // Never replace #contact, its grid, or the form. These three word groups are
  // the only source React controls outside the original Astro form island here.
  for (const group of document.querySelectorAll('#contact-heading .animated-words')) {
    const text = group.querySelector(':scope > .sr-only')?.textContent;
    if (!text) continue;
    enhance(group, async () => {
      const [createElement, { AnimatedWords }] = await Promise.all([
        elementFactory(), import('../WordMotion'),
      ]);
      return () => createElement(AnimatedWords, { text });
    }, 'near');
  }
}
