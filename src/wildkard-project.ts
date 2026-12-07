import type { Project } from './content';

export const wildkardProject: Project = {
  slug: 'wildkard',
  name: 'WildKard',
  headline: 'WildKard, a Shopify storefront for weekly streetwear drops',
  description: 'A streetwear storefront concept with a photo-filled wordmark, a shoppable lookbook and an interactive cart.',
  type: 'Shopify storefront & e-commerce design',
  status: 'concept',
  attribution: 'Original storefront concept',
  year: '2026',
  art: 'wildkard-cover',
  image: '/images/wildkard/cover.webp',
  alt: 'WildKard homepage with streetwear photographs filling the letters of its wordmark',
  demoPath: 'https://wildkard.netlify.app/',
  tags: ['Shopify', 'E-commerce', 'Scroll animation', 'Responsive design'],
  categories: ['Websites', 'UI/UX'],
  related: [1, 2],
  brief: 'Give each weekly streetwear drop the feel of a campaign and make the clothes easy to shop as the campaign unfolds.',
  challenge: 'A shopper can arrive for the photography, a particular colour or a quick look at the price. Each path needs a clear way to choose a size and add the right item to the bag.',
  application: 'The opening leads into the collection, the lookbook links each outfit to its piece, and the catalog offers another way in with product filters.',
  takeaway: 'The same piece stays shoppable from the first photograph through to the bag.',
  body: [
    'WildKard is an independent storefront concept for heavyweight streetwear released in small weekly drops.',
    'A photo-filled wordmark gives way to the collection. Product photography and shopping controls carry through the lookbook and catalog.',
    'The public demo uses sample products and AI-generated imagery. Preview checkout displays an order summary. The Shopify theme includes dedicated product pages and sends shoppers to Shopify Checkout once installed and configured.',
  ],
  gallery: [
    {
      art: 'wildkard-product',
      title: 'Choose the fit and colour',
      copy: 'The product view keeps the size and colour controls above Add to bag. A separate row of thumbnails lets shoppers switch pieces.',
    },
    {
      art: 'wildkard-lookbook',
      title: 'Shop the outfit in the frame',
      copy: 'A hotspot links the laundromat photograph to the Heavy Crewneck in Chalk.',
    },
  ],
};
