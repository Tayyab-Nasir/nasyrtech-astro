import { clientCaseStudies } from './client-case-studies';
import { completedMedia } from './completed-media';
import { expansionMedia } from './expansion-media';
import { addedCompletedProjects, expansionProjects } from './project-expansion';
import { matchdayProject } from './matchday-content';
import { emiratesProject } from './emirates-project';
import { burgerLabProject } from './burger-lab';
import { bookieWookieProject } from './bookiewookie-project';
const sourceMedia: Record<string, { width:number; height:number; widths:number[]; src?:string }> = {
  ...completedMedia,...expansionMedia,
  'gap-storefront': {width:1440,height:960,widths:[640,1440],src:'/images/projects/gap-storefront.webp'},
  'gap-detail': {width:1280,height:720,widths:[640,1280],src:'/images/projects/gap-detail.webp'},
  'onenote-notebook': {width:1280,height:720,widths:[640,1280],src:'/images/projects/onenote-notebook.webp'},
  'gap-campaign': {width:1280,height:720,widths:[640,1280],src:'/images/projects/gap-campaign.webp'},
  'onenote-explainer': {width:1280,height:720,widths:[640,1280],src:'/images/projects/onenote-explainer.webp'},
  'onenote-detail': {width:1280,height:720,widths:[640,1280],src:'/images/projects/onenote-detail.webp'},
  'beautyline-storefront': {width:1536,height:900,widths:[640,1536],src:'/images/projects/beautyline-storefront.webp'},
  'beautyline-detail': {width:1536,height:927,widths:[640,1536],src:'/images/projects/beautyline-detail.webp'},
  'beautyline-product': {width:1536,height:930,widths:[640,1536],src:'/images/projects/beautyline-product.webp'},
  'matchday-fixture': {width:1440,height:810,widths:[1440],src:matchdayProject.image},
  'emirates-aircraft': {width:1672,height:941,widths:[1672],src:emiratesProject.image},
  'emirates-cabin-plan': {width:1440,height:900,widths:[1440],src:'/images/emirates-seat-experience/cabin-plan.webp'},
  'emirates-seat-view': {width:1440,height:900,widths:[1440],src:'/images/emirates-seat-experience/seat-view.webp'},
  'burger-lab-cover': {width:1440,height:900,widths:[640,1440],src:burgerLabProject.image},
  'bookiewookie-cover': {width:1440,height:900,widths:[1440],src:bookieWookieProject.image},
  'bookiewookie-design': {width:1440,height:900,widths:[1440],src:'/images/bookiewookie/design.webp'},
  'bookiewookie-proof': {width:1440,height:900,widths:[1440],src:'/images/bookiewookie/proof.webp'},
  'wildkard-cover': {width:1440,height:900,widths:[640,1440],src:'/images/wildkard/cover.webp'},
  'wildkard-product': {width:1440,height:900,widths:[640,1440],src:'/images/wildkard/product.webp'},
  'wildkard-lookbook': {width:1440,height:900,widths:[640,1440],src:'/images/wildkard/lookbook.webp'},
};
export const isSourceArt=(name:string)=>Boolean(sourceMedia[name]);
export const serviceArt = ['brandkit','orbit','pulse','gap-campaign','animation','boddle-game','whatsapp-workflow'];
export const artworkAlt: Record<string,string> = {
  'bookiewookie-cover': bookieWookieProject.alt,
  'bookiewookie-design': 'BookieWookie design options for cover colour and reading layout alongside a green cover proof',
  'bookiewookie-proof': 'BookieWookie proof with the chapter word count and download buttons for EPUB and print',
  'wildkard-product': 'WildKard’s Everyday Hoodie product view with size buttons, colour swatches, Add to bag and a thumbnail strip',
  'wildkard-lookbook': 'WildKard’s laundromat lookbook photograph with the Heavy Crewneck hotspot open',
  'gap-detail':'Illustrated shopper talking to an associate in a clothing store in Gap’s retail film',
  'onenote-notebook':'An open OneNote notebook on multiple devices inside a dimensional purple set',
  'gap-campaign':'An illustrated shopper beside a Banana Republic Summer Picks screen in the Gap retail marketing film',
  'onenote-detail':'A bicycle diagram with handwritten measurements beside a parts checklist in Microsoft OneNote',
  'beautyline-detail':'Six Beautyline departments presented as photographic tiles, including Health & Wellness and Food & Honey',
  'beautyline-product':'Boxed Lalisse serum beside its Australian dollar price, quantity selector and Add to cart button',
  'emirates-cabin-plan':'The Cabin Atlas Business Class model shows four staggered columns, two aisles and a window along each side.',
  'emirates-seat-view':'Passenger-eye 3D view from First Class seat 1A, looking toward the suite screen and the aircraft windows.',
  'nasyrtech-studio': 'NasyrTech circuit N and custom wordmark in royal blue and brushed metal in a conceptual studio interior',
  'nasyrtech-stationery': 'NasyrTech logo on royal-blue presentation folders, textured business cards, letterhead and a navy notebook',
  'nasyrtech-merch': 'NasyrTech branded navy T-shirt, royal-blue tote and cap, and a silver bottle with the circuit N logo',
  'nasyrtech-packaging': 'NasyrTech royal-blue welcome box with foil logo, embossed notebook, printed card and brushed-metal pen',
  forme: 'FORME silver and chalk-white skincare packaging on travertine with royal-blue silk',
  brandkit: 'Royal-blue stationery, textured paper, silver cards and a navy tote in a brand application concept',
  orbit: 'ORBIT e-commerce concept presented on a laptop beside outdoor products on a limestone plinth',
  pulse: 'PULSE mobile wellness app concept displayed on three graphite phones with blue exercise accessories',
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
  const delivery = media.widths.find(w=>w>=width) || media.width;
  if (media.src) return delivery === media.width ? media.src : media.src.replace('.webp', `-${delivery}.webp`);
  return `/images/projects/${name}-${delivery}.webp`;
};
export const artSrcSet = (name: string) => (sourceMedia[name]?.widths || [720,1440,2560,3840]).map(w => `${artSrc(name,w)} ${w}w`).join(', ');
export const artDimensions = (name:string) => sourceMedia[name] || {width:3840,height:2160};
for(const p of [...clientCaseStudies,...addedCompletedProjects,...expansionProjects])artworkAlt[p.art!]=p.alt;
Object.assign(artworkAlt,{'cybertruck-web':artworkAlt.cybertruck,'cdrc-web':artworkAlt.cdrc,'fastestvpn-app':'Actual FastestVPN mobile app interface published on its website','fastestvpn-devices':'Actual FastestVPN multi-device product artwork','zoox-ride':'Published Zoox passenger and robotaxi product photograph','zoox-technology':'Actual Zoox robotaxi technology illustration','zoox-app-1':'Actual Zoox rider app preview from Google Play','zoox-app-2':'Actual Zoox rider app interface from Google Play','zoox-app-3':'Actual Zoox rider journey screen from Google Play','cobra-kai-game':'Cobra Kai arcade game view',
  'boddle-game':'Boddle burger-order screen with two checked ingredients, an arrow over the cheese, a timer and a coin counter',
  'boddle-world':'Boddle learning screen with four illustrated baseball bats, video controls and answer choices with speaker buttons',
});
