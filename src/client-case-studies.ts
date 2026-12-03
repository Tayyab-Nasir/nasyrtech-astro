import type { CompletedProject } from './completed-projects';

export const clientCaseStudies: CompletedProject[] = [
  {
    slug: 'gap', name: 'Gap', art: 'gap-storefront', image: '', status: 'completed',
    type: 'E-commerce website, social & paid media', attribution: 'Client project / NasyrTech',
    description: 'From the campaign to the clothes.',
    alt: 'Gap’s storefront with two views of a green knit outfit below the department navigation',
    liveUrl: 'https://www.gap.com/', related: [1, 3, 4], categories: ['Websites', 'Marketing', 'Motion & video'],
    tags: ['E-commerce development', 'Social media', 'Paid advertising', 'Marketing film'],
    brief: 'Design and build a storefront where shoppers can follow a collection they saw in a campaign or go straight to the clothes they came to buy.',
    body: [
      'NasyrTech designed and developed Gap.com and created social posts, paid advertising and a retail marketing film for Gap. For the website, we designed for shoppers following a look from a campaign and for people coming back for a familiar pair of jeans.',
      'We paired full-length outfit photography with close-ups so a shopper can see both the silhouette and the texture of a piece. The department navigation stays above the campaign imagery. A visitor can explore the featured collection, jump to Baby & Toddler or Accessories, or use search to find a specific item.',
      'The gallery pairs a view of Gap.com with a still from our retail marketing film. In the film, an illustrated shopper starts on the Banana Republic mobile storefront and continues the journey in a store.',
    ],
    challenge: 'A seasonal promotion needs room to tell a story. It also needs to leave the everyday shopping tools within reach, especially on a phone where a single photograph can fill the screen.',
    application: 'We built responsive layouts for campaign features and department links. Search, account access and the shopping bag sit in the store header. Skip links take keyboard users straight to navigation, the bag or the main page content. Those details let a shopper move from browsing to buying at their own pace.',
    takeaway: 'Give a shopper a way to follow the look.',
    clientFilm: {src:'/videos/gap-campaign.mp4', poster:'/images/projects/gap-campaign.webp', captions:'/videos/gap-campaign.en.vtt', label:'Gap retail marketing film', duration:'PT4M52S', description:'The Future of Commerce follows an illustrated shopper from the Banana Republic mobile experience into a store and back online.'},
    gallery: [
      {art:'gap-storefront', title:'The collection comes first.', copy:'A full-length look and a closer detail share the same feature. The department navigation stays in view above the photography.'},
      {art:'gap-detail', title:'From mobile to the store.', copy:'A shopper meets an associate in the store. The film follows the same journey from a mobile selection to a review and a wardrobe.'},
    ],
    technologyNote: 'NasyrTech used Next.js, React and Tailwind CSS to build Gap.com’s responsive storefront. Akamai helps deliver product imagery and other assets close to shoppers. Optimizely supports testing variations of the shopping experience, and New Relic helps the team monitor page performance.',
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
