import type { ComponentType } from 'react';
import { enhance } from './surface';
import { own, method, specificFaq, exhibition, workflow } from './inner-first-input';
import type { PortfolioEntry } from './inner-portfolio-piece';
import type { FilmDetail } from './inner-film';
import type { OriginalArt } from './inner-photo';
import type { ProjectPresentation } from './inner-project-media';
import { prepareCaseMedia } from './inner-case-arrival';
import { installUseCase } from './inner-use-case-controls';

// Everything below a loader is local to that surface. Even React's element
// factory is deferred: reading a city guide or article needs no React root.
function bind<P extends object>(main: Element, selector: string, load: () => Promise<ComponentType<P>>,
  props: (el: HTMLElement) => P, when: 'now'|'near'|'intent' = 'near') {
  for (const el of main.querySelectorAll<HTMLElement>(selector)) {
    if (el.closest('astro-island') || el.querySelector('astro-island')) continue;
    enhance(el, async () => {
      const [{default: React}, Component] = await Promise.all([import('react'), load()]);
      // Read the original node just before its first live render: a visitor may
      // already have opened a native disclosure while the component was loading.
      let data: P | undefined;
      return () => React.createElement(Component, data ??= props(el));
    }, when);
  }
}
// A native button may be activated immediately after the installer starts but
// before its specific module arrives. Keep default text entry, submit, anchors
// and modified navigation untouched; replay only these explicit local buttons.
function native(main: HTMLElement, selector: string, install: () => Promise<void>) {
  const pending: HTMLButtonElement[]=[];
  const early=(event: MouseEvent)=>{const b=event.target instanceof Element?event.target.closest<HTMLButtonElement>(selector):null;
    if(!b||b.disabled||event.defaultPrevented)return;
    if(pending.length<16)pending.push(b);event.preventDefault();event.stopImmediatePropagation();};
  main.addEventListener('click',early,true);
  void install().then(()=>{main.removeEventListener('click',early,true);for(const b of pending)if(b.isConnected)b.click();},()=>main.removeEventListener('click',early,true));
}
const none = () => ({});
function art(el: HTMLElement): OriginalArt {
  const img=el.querySelector('img')!;
  return {className:img.className||undefined,src:img.getAttribute('src')!,srcSet:img.getAttribute('srcset')!,sizes:img.sizes,
    alt:img.alt,width:Number(img.getAttribute('width')),height:Number(img.getAttribute('height'))};
}
const entry = (el: HTMLElement): PortfolioEntry => ({...JSON.parse(el.dataset.innerCard!),image:art(el)});

export function installInner(): void {
  const kind = document.body.dataset.pageKind;
  const main = document.getElementById('main');
  if (!main || !kind || kind === 'home') return;
  if (main.querySelector('.case-index-row,.case-service-links .directory-row,.next-case,.specialist-link,.location-postcard,.service-media-clip,.service-bento-art,.offering-directory-link,.inner-image-stage,.scroll-artwork,.market-work .project-parallax,.inner-hero-bottom .brand-logo')) {
    void import('./inner-art').then(m => m.installArt(main));
  }
  if (kind === 'locations') {
    bind(main,'.locations-intro',() => import('../../StudioAtlas').then(m=>m.default),none,'now');
    void import('./inner-location-motion').then(m=>m.installLocationMotion(main));
  }
  if (kind === 'service-areas') {
    bind(main,'.market-atlas-intro',() => import('./inner-area-atlas').then(m=>m.default),none,'now');
    bind(main,'.city-directory',() => import('./inner-city-directory').then(m=>m.default),none,'now');
  }
  if (kind === 'portfolio') {
    own(main,'.portfolio-exhibition',root=>exhibition(root,(grid,els,filter)=>{
      const cards=els.map(entry);
      enhance(grid,async()=>{const [{default:React},{PortfolioGrid}]=await Promise.all([import('react'),import('./inner-exhibition')]);
        return ()=>React.createElement(PortfolioGrid,{cards,filter});},'now');
    }));
  }
  if (kind === 'services' || kind === 'contact') {
    native(main,'#faq .faq-item button',() => import('./inner-standard-faq').then(m=>m.installStandardFaq(main)));
  }
  if (kind === 'services') {
    native(main,'#services .service-rail,#services .service-sequence-mobile-controls button',() => import('./inner-gallery').then(m=>m.installServiceGallery(main)));
  }
  if (kind === 'services' || kind === 'offering') {
    native(main,'.catalog-family-filters button',() => import('./inner-directory').then(m=>m.installDirectory(main)));
  }
  if (kind === 'service' || kind === 'specialty' || kind === 'offering') {
    own(main,'.service-method',section=>{
      method(section);
      bind(section,'.method-rail',()=>import('./inner-method').then(m=>m.LiveMethodRail),()=>({section}));
    });
    bind(main,'[data-inner-card]',() => import('./inner-portfolio-piece').then(m=>m.default),el=>({card:entry(el),eager:el.querySelector('img')?.loading==='eager'}));
    if (main.querySelector('[data-inner-market-order]') && new URLSearchParams(location.search).has('market')) {
      void import('./inner-markets').then(m=>m.installMarketExamples(main));
    }
  }
  if (kind === 'service' || kind === 'specialty') {
    bind(main,'[data-inner-capability]',() => import('./inner-capability').then(m=>m.default),el=>JSON.parse(el.dataset.innerCapability!));
    own(main,'.use-case-stage',installUseCase);
    own(main,'.specific-faq',specificFaq);
    // Production: the worksheet is a real, in-place hydrated Astro island. A
    // build-only/standalone component fixture may still supply bare source HTML.
    if (!main.querySelector('astro-island #time-savings')) bind(main,'#time-savings.workflow-worksheet',() => import('../../WorkflowWorksheet').then(m=>m.WorkflowWorksheet),el=>({contact:el.dataset.innerContact!}),location.hash==='#time-savings'?'now':'near');
  }
  if (kind === 'offering') {
    bind(main,'.game-brief-watch',() => import('./inner-game-watch').then(m=>m.default),el=>({initialOpen:(el as HTMLDetailsElement).open}));
    void import('./inner-scope').then(m=>m.installScope(main));
  }
  if (kind === 'specialty' || kind === 'case') {
    bind(main,'.motion-film',() => import('./inner-film').then(m=>m.FilmPlayer),el=>({detail:JSON.parse(el.dataset.innerFilm!) as FilmDetail,compact:el.classList.contains('is-compact')}));
  }
  if (kind === 'case') {
    own(main,'[data-inner-media]',el=>prepareCaseMedia(el,async()=>{
      const {hydrateProjectMedia}=await import('./inner-project-media-client');
      return ()=>hydrateProjectMedia(el,{project:JSON.parse(el.dataset.innerMedia!) as ProjectPresentation,art:art(el)});
    }));
    own(main,'[data-inner-workflow]',workflow);
    if (main.querySelector('.concept-identity')) void import('./inner-concept').then(m=>m.installConceptIdentity(main));
  }
  if (kind === 'about') {
    bind(main,'.brand-signature .brand-object',() => import('../../InteractiveBrand').then(m=>m.default),none);
    bind(main,'#process.process-band',() => import('../../ProcessSection').then(m=>m.default),none);
  }
  if (kind === 'market' && main.querySelector('.market-film-play')) {
    void import('./inner-toronto').then(m=>m.installTorontoFilm(main));
  }
}
