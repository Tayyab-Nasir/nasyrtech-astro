import { clientCaseStudies } from './client-case-studies';
import { addedCompletedProjects } from './project-expansion';
export type CompletedProject = {
  slug: string; name: string; description: string; type: string; image: string; alt: string;
  tags: string[]; body: string[]; challenge: string; application: string; takeaway: string;
  related: number[]; categories: string[]; status: 'completed'; attribution: string;
  liveUrl?: string; demoPath?: string; headline?: string; brief: string; gallery?: { art: string; title: string; copy: string; identity?: boolean }[];
  clientFilm?: { src:string; poster:string; captions:string; label:string; description:string; duration:string };
  technologyNote?: string;
  film?: 'tesla' | 'cdrc'; filmCaption?: string;
  art?: string; year?: string; sourceUrl?: string; embedVideoId?: string; workflow?: 'whatsapp' | 'email';
  websiteMedia?: { walkthrough:string; fullImage:string; captured:string };
};

export const completedProjects: CompletedProject[] = [
  ...clientCaseStudies,
  {
    slug: 'tesla-cybertruck', name: 'Cybertruck 3D', description: 'The vehicle becomes the experience.',
    type: 'Website design, development & 3D motion', image: '',
    alt: 'Actual Cybertruck showcase homepage with the rendered 3D vehicle, illuminated light bar and product interface',
    tags: ['Website design', 'Development', '3D modeling', 'Animation', 'Motion graphics'],
    status: 'completed', attribution: 'Published Framer concept / PRODIGI-Studios',
    liveUrl: 'https://tesla-3d.framer.website/',
    art: 'cybertruck-web', websiteMedia: {walkthrough:'/videos/cybertruck-homepage-walkthrough.mp4',fullImage:'/images/projects/cybertruck-full-homepage.webp',captured:'10 October 2026'},
    brief: 'Create a complete digital experience around the Cybertruck, with a 3D vehicle model and motion built into the story.',
    body: [
      'A completed Cybertruck project bringing web design, development, 3D vehicle modeling, animation and motion graphics into one immersive product experience.',
      'The vehicle leads the opening: a dark scene, a precise beam of light and a changing camera angle. Scroll connects that 3D presentation to product photography, capability chapters, the interior, Powershare and specifications.',
      'Delivered scope: website design and development, 3D vehicle presentation, animation and motion graphics. A responsive product experience with movement built into its visual storytelling.',
    ],
    challenge: 'Give a complex product a coherent story. The design needed to connect a dramatic 3D introduction with readable information, clear navigation and a responsive experience.',
    application: 'A working Framer website brings the vehicle model, scroll-driven scenes, motion graphics, product chapters, feature imagery and FAQs together. The screenshots and footage below come directly from the completed site.',
    takeaway: 'A product story you can move through.', related: [1, 4, 5],
    categories: ['Websites', 'UI/UX', 'Motion & video'],
    gallery: [
      { art: 'cybertruck-scroll', title: 'A different perspective.', copy: 'The live 3D vehicle changes angle as the visitor moves through the opening. Actual website capture.' },
      { art: 'cybertruck-detail', title: 'From form to function.', copy: 'Vehicle imagery from the website carries the story into capability, utility and product detail.' },
    ],
    film: 'tesla', filmCaption: 'Actual vehicle footage used on the completed website. The interactive 3D scene can be explored on the live site.',
  },
  {
    slug: 'cdrc', name: 'CDRC', description: 'A considered identity. A connected digital presence.',
    type: 'Branding, website design, development & SEO', image: '',
    alt: 'Actual CDRC architecture and interior design homepage with the brand emblem, editorial headline and cinematic architecture imagery',
    tags: ['Branding', 'Website design', 'Development', 'SEO'],
    status: 'completed', attribution: 'Client project / NasyrTech',
    liveUrl: 'https://cdrc-design-studio.netlify.app/',
    art: 'cdrc-web', websiteMedia: {walkthrough:'/videos/cdrc-homepage-walkthrough.mp4',fullImage:'/images/projects/cdrc-full-homepage.webp',captured:'10 October 2026'},
    brief: 'Bring Canadian Design Resource Center’s brand, architecture portfolio and services together in a complete digital presence.',
    body: [
      'A completed branding, website design, development and SEO project for Canadian Design Resource Center. The experience connects the studio’s identity with its architecture, interiors and design expertise.',
      'A cinematic opening, generous editorial typography and a warm material palette give the work room to speak. The CDRC emblem and wordmark connect the navigation, project stories, service chapters and contact journey.',
      'Delivered scope: branding, website design and development, and SEO foundations. Architecture and interior images are content from CDRC’s own portfolio; NasyrTech’s work is the brand and digital experience. No ranking, traffic or lead-growth figures are claimed.',
    ],
    challenge: 'Make a broad design practice easy to understand without reducing it to a list of services. The identity, portfolio, expertise and contact paths needed to feel like one considered experience.',
    application: 'The finished website includes the studio story, project listings and detail pages, expertise, process and contact. Responsive layouts, descriptive page titles, semantic content, internal navigation and indexing foundations support the SEO work.',
    takeaway: 'The same care, from identity to interaction.', related: [0, 1, 3],
    categories: ['Branding', 'Websites', 'UI/UX', 'Marketing'],
    gallery: [
      { art: 'cdrc-work', title: 'Space for the work.', copy: 'Actual website capture of CDRC’s selected-project presentation, connecting the studio’s interiors to detailed project stories.' },
      { art: 'cdrc-identity', title: 'One recognizable signature.', copy: 'The CDRC emblem and wordmark anchor the identity across the finished digital experience.', identity: true },
      { art: 'cdrc-interior', title: 'Materials. Light. Character.', copy: 'Project photography from CDRC’s website. Architectural design is presented as the studio’s work.' },
    ],
    film: 'cdrc', filmCaption: 'The actual CDRC website film combines supplied architecture footage with the studio’s logo animation. HD playback is the default, with the original 4K version available.',
  },
  ...addedCompletedProjects,
];
