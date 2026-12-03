import type { CompletedProject } from './completed-projects';

export const clientCaseStudies: CompletedProject[] = [
  {
    slug: 'gap', name: 'Gap', art: 'gap-storefront', image: '', status: 'completed',
    type: 'E-commerce website, social & paid media', attribution: 'Client project / NasyrTech',
    description: 'From the campaign to the clothes.',
    alt: 'Gap’s storefront with two views of a green knit outfit below the department navigation',
    liveUrl: 'https://www.gap.com/', related: [1, 3, 4], categories: ['Websites', 'Marketing', 'Motion & video'],
    tags: ['E-commerce development', 'Social media', 'Paid advertising', 'Marketing film'],
    brief: 'Build Gap’s e-commerce website and carry the brand into social posts, paid advertising and film.',
    body: [
      'A shopper can meet Gap in a social post, an ad or the store itself. NasyrTech built Gap.com, created social posts and ran paid media advertising. We also produced a retail marketing film for Gap.',
      'On the storefront, collection photography shows how a piece wears. Department links, new arrivals and product categories give someone looking for a particular item a shorter route. Those two ways of shopping sit side by side.',
      'The film is a separate piece of campaign work. Its illustrated shopping journey includes a Banana Republic mobile storefront. The gallery also shows the public Gap.com experience.',
    ],
    challenge: 'Someone arriving from a campaign may recognise a look before they know its product name. Someone returning to buy jeans already knows where they want to go. Both need a useful next step.',
    application: 'The work spans the retail website, organic social publishing, paid media and a finished marketing film. Explore the store to follow a collection into the catalogue, or watch the film to see how a retail journey is told in motion.',
    takeaway: 'Give a shopper a way to follow the look.',
    clientFilm: {src:'/videos/gap-campaign.mp4', poster:'/images/projects/gap-campaign.webp', captions:'/videos/gap-campaign.en.vtt', label:'Gap retail marketing film', duration:'PT4M52S', description:'The Future of Commerce follows an illustrated shopper from the Banana Republic mobile experience into a store and back online.'},
    gallery: [
      {art:'gap-storefront', title:'The collection comes first.', copy:'A full-length look and a closer detail share the same feature. The department navigation stays in view above the photography.'},
      {art:'gap-detail', title:'From mobile to the store.', copy:'A shopper meets an associate in the store. The film follows the same journey from a mobile selection to a review and a wardrobe.'},
    ],
    technologyNote: 'Wappalyzer identified Next.js 16.4.1 and React on the public Gap.com storefront on December 3, 2026. It also detected Tailwind CSS, Akamai, Optimizely and New Relic.',
  },
  {
    slug: 'microsoft-onenote', name: 'Microsoft OneNote', art: 'onenote-explainer', image:'', status:'completed',
    type: '2D & 3D animated product explainer', attribution: 'Client animation / NasyrTech',
    description: 'One minute inside a digital notebook.',
    alt: 'A dimensional purple OneNote logo above a softly textured white surface',
    related: [4], categories: ['Motion & video'], tags: ['2D animation', '3D animation', 'Product explainer'],
    brief: 'Introduce Microsoft OneNote in a 60-second animated film that makes organising a notebook easy to picture.',
    body: [
      'A bicycle project gives this Microsoft OneNote explainer something concrete to organise. A checklist and a marked-up diagram show what someone might actually put on a notebook page.',
      'NasyrTech combined flat interface animation with dimensional objects. Sticky notes and the purple OneNote mark establish the product’s visual language. The interface then shows how sections and pages keep different parts of a project together.',
      'The film moves from the parts checklist to a wider view of the notebook on different devices.',
    ],
    challenge: 'An empty notebook can hold almost anything. In one minute, a recognisable project gives that idea a shape a viewer can follow.',
    application: 'The finished one-minute sequence brings the notebook, its page structure and an annotated example together. A viewer can see both where a note belongs and what can live inside it.',
    takeaway: 'A checklist and a drawing make a notebook real.',
    clientFilm: {src:'/videos/onenote-explainer.mp4', poster:'/images/projects/onenote-explainer.webp', captions:'/videos/onenote-explainer.en.vtt', label:'Microsoft OneNote explainer', duration:'PT1M', description:'A 60-second 2D and 3D animation follows a bicycle project from handwritten measurements to a parts checklist in Microsoft OneNote.'},
    gallery: [
      {art:'onenote-notebook',title:'OneNote in three dimensions.',copy:'The film places a notebook inside a dimensional workspace, then moves closer to the pages where the project takes shape.'},
      {art:'onenote-detail',title:'Inside the notebook.',copy:'A frame from the explainer shows how notes, drawings and project information come together on screen.'},
    ],
  },
  {
    slug:'beautyline', name:'Beautyline', art:'beautyline-storefront', image:'', status:'completed',
    type:'E-commerce website development', attribution:'Client project / NasyrTech',
    description:'Many brands. Two clear ways to shop.',
    alt:'Beautyline’s Australian storefront with brand and category navigation above its skincare feature',
    liveUrl:'https://beautyline.com.au/', related:[1], categories:['Websites','UI/UX'],
    tags:['E-commerce development','Catalogue navigation','Product discovery'],
    brief:'Build an online store for Beautyline’s health, wellness and beauty range, with clear routes from discovery to purchase.',
    body:[
      'Beautyline sells health, wellness and personal-care products from Sydney. NasyrTech built its e-commerce storefront. The catalogue serves shoppers who remember a brand name and shoppers who only know the kind of product they need.',
      'The alphabetical brand directory gives a returning customer a direct route to familiar products. A shopper who starts with skincare can narrow the search to cleansers, serums or moisturisers.',
      'The gallery shows the published Australian store. Open the storefront to explore its catalogue and product information.',
    ],
    challenge:'Health products, skincare, baby care and household items share one store. Asking every customer to browse that range in the same order would make a familiar item unnecessarily hard to find.',
    application:'Six top-level departments organise the catalogue. From a department or brand, shoppers can browse products, inspect an individual item and add it to their cart. Delivery information is visible from the storefront.',
    takeaway:'Let people shop by what they need or by the name they remember.',
    gallery:[
      {art:'beautyline-detail',title:'Shop by department.',copy:'Six photographic category tiles give visitors a way into the range, from skin care and beauty to food and honey.'},
      {art:'beautyline-product',title:'From browsing to choosing.',copy:'The Lalisse serum page brings the product photo and description together with a quantity selector and the Add to cart control.'},
    ],
  },
];
