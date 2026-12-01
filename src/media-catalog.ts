import { completedMedia } from './completed-media';
import { expansionMedia } from './expansion-media';
import { addedCompletedProjects, expansionProjects } from './project-expansion';
import { matchdayProject } from './matchday-content';
import { emiratesProject } from './emirates-project';
const sourceMedia: Record<string, { width:number; height:number; widths:number[]; src?:string }> = {
  ...completedMedia,...expansionMedia,
  'matchday-fixture': {width:1440,height:810,widths:[1440],src:matchdayProject.image},
  'emirates-aircraft': {width:1672,height:941,widths:[1672],src:emiratesProject.image},
  'emirates-cabin-plan': {width:1440,height:900,widths:[1440],src:'/images/emirates-seat-experience/cabin-plan.webp'},
  'emirates-seat-view': {width:1440,height:900,widths:[1440],src:'/images/emirates-seat-experience/seat-view.webp'},
};
export const isSourceArt=(name:string)=>Boolean(sourceMedia[name]);
export const projectArt = ['vora','forme','play','nasyrtech-stationery','orbit','pulse','relay','signal','lumen','kinetic','cybertruck-web','cdrc-web',...addedCompletedProjects.map(p=>p.art!),...expansionProjects.map(p=>p.art!)];
export const serviceArt = ['brandkit','orbit','pulse','signal','animation','play','relay'];
export const artworkAlt: Record<string,string> = {
  'emirates-cabin-plan':'The Cabin Atlas Business Class model shows four staggered columns, two aisles and a window along each side.',
  'emirates-seat-view':'A Business Class cabin panorama shows the screen, walnut console and aircraft window while seat 9A is selected.',
  'nasyrtech-studio': 'NasyrTech circuit N and custom wordmark in royal blue and brushed metal in a conceptual studio interior',
  'nasyrtech-stationery': 'NasyrTech logo on royal-blue presentation folders, textured business cards, letterhead and a navy notebook',
  'nasyrtech-merch': 'NasyrTech branded navy T-shirt, royal-blue tote and cap, and a silver bottle with the circuit N logo',
  'nasyrtech-packaging': 'NasyrTech royal-blue welcome box with foil logo, embossed notebook, printed card and brushed-metal pen',
  vora: 'VORA black over-ear headphones and textured royal-blue packaging in a cinematic product scene',
  forme: 'FORME silver and chalk-white skincare packaging on travertine with royal-blue silk',
  play: 'Cobalt handheld game console in an original architectural game world with chrome and lime accents',
  brandkit: 'Royal-blue stationery, textured paper, silver cards and a navy tote in a brand application concept',
  orbit: 'ORBIT e-commerce concept presented on a laptop beside outdoor products on a limestone plinth',
  pulse: 'PULSE mobile wellness app concept displayed on three graphite phones with blue exercise accessories',
  relay: 'Glass AI core connecting document panels and server modules through illuminated blue data paths',
  signal: 'SIGNAL royal-blue billboard and campaign installation in a modern architectural plaza',
  lumen: 'LUMEN SaaS planning interface on a desktop and tablet in a refined product workspace',
  kinetic: 'Sculptural metallic M and dimensional cobalt ribbons in a cinematic motion-design scene',
  animation: 'An animation production desk with storyboard frames, character sketches and a dimensional product scene',
  studio: 'An art-directed creative workspace with material samples, design books and a blue workstation',
  cybertruck: 'Actual Cybertruck showcase homepage with the rendered 3D vehicle, illuminated light bar and product interface',
  'cybertruck-scroll': 'Actual Cybertruck website capture showing the changing 3D vehicle angle and Built Different chapter',
  'cybertruck-detail': 'Cybertruck vehicle detail imagery used on the completed independent showcase website',
  'cybertruck-film': 'A frame from the actual vehicle footage used on the Cybertruck showcase website',
  cdrc: 'Actual CDRC architecture and interior design homepage with its emblem, editorial headline and cinematic architecture imagery',
  'cdrc-work': 'Actual CDRC website capture showing the selected interior project collection and brand navigation',
  'cdrc-identity': 'CDRC emblem and Canadian Design Resource Center wordmark used in the completed website branding',
  'cdrc-interior': 'London residence interior photograph from the CDRC website portfolio',
  'cdrc-film': 'Architecture still from the actual CDRC website film',
};
export const artSrc = (name: string, width = 1440) => {
  const media = sourceMedia[name];
  if (!media) return `/images/generated/${name}-${width}.webp`;
  if (media.src) return media.src;
  const delivery = media.widths.find(w=>w>=width) || media.width;
  return `/images/projects/${name}-${delivery}.webp`;
};
export const artSrcSet = (name: string) => (sourceMedia[name]?.widths || [720,1440,2560,3840]).map(w => `${artSrc(name,w)} ${w}w`).join(', ');
export const artDimensions = (name:string) => sourceMedia[name] || {width:3840,height:2160};
for(const p of [...addedCompletedProjects,...expansionProjects])artworkAlt[p.art!]=p.alt;
Object.assign(artworkAlt,{'cybertruck-web':artworkAlt.cybertruck,'cdrc-web':artworkAlt.cdrc,'fastestvpn-app':'Actual FastestVPN mobile app interface published on its website','fastestvpn-devices':'Actual FastestVPN multi-device product artwork','zoox-ride':'Published Zoox passenger and robotaxi product photograph','zoox-technology':'Actual Zoox robotaxi technology illustration','zoox-app-1':'Actual Zoox rider app preview from Google Play','zoox-app-2':'Actual Zoox rider app interface from Google Play','zoox-app-3':'Actual Zoox rider journey screen from Google Play','cobra-kai-game':'Cobra Kai arcade game view',
  'boddle-game':'Boddle burger-order screen with two checked ingredients, an arrow over the cheese, a timer and a coin counter',
  'boddle-world':'Boddle learning screen with four illustrated baseball bats, video controls and answer choices with speaker buttons',
});
