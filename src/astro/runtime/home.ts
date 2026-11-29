import type { ComponentType } from 'react';
import { enhance } from './surface';
import { prepareGallery } from './home-gallery-layout';
import { installHeroEffects } from './hero-effects';
import { prepareHeroControl } from './home-motion-control';

// React's package is CommonJS: a split ESM chunk can expose only its default.
const elementFactory = () => import('react').then(({ default: React }) => React.createElement);

// Only the registration mechanism is static. In particular a hero visit must not
// evaluate the work/service catalogues, or attempt to initialize the 3D scene.
function section(selector: string, load: () => Promise<ComponentType>, when: 'near' | 'now' = 'near') {
  enhance(selector, async () => {
    const [createElement, Component] = await Promise.all([elementFactory(), load()]);
    return () => createElement(Component);
  }, when);
}

const installed = new WeakSet<Element>();
export function installHome(): void {
  if (document.body.dataset.pageKind !== 'home') return;
  const hero = document.querySelector<HTMLElement>('.cinematic-hero');
  // The wrapper is only the installation key; it is never a render target.
  const owner = hero?.closest('main');
  if (!hero || !owner || installed.has(owner)) return;
  installed.add(owner);

  prepareHeroControl(hero);
  installHeroEffects(hero);
  section('#work.case-studies', () => import('../../CaseStudies').then(m => m.default));
  const gallery = document.querySelector('#services.services');
  if (gallery) {
    const handoff = prepareGallery(gallery);
    enhance(gallery, async () => {
      const [createElement, { default: Gallery }] = await Promise.all([
        elementFactory(), import('../../ServicesGallery'),
      ]);
      return () => createElement(Gallery);
    }, 'near', handoff);
  }
  section('#about.about', () => import('../../AboutSection').then(m => m.default));
  section('.signature-section', () => import('../../ScrollSignature').then(m => m.default));
  section('#process.process-band', () => import('../../ProcessSection').then(m => m.default));
  section('#faq.faq-section', () => import('../../FAQSection').then(m => m.default));

}
