import type { Project } from './content';

export const burgerLabDemoPath = '/labs/burger-lab/';
export const burgerLabCasePath = '/case-studies/burger-lab/';

export const burgerLabProject: Project = {
  slug: 'burger-lab',
  name: 'Burger Lab',
  headline: 'Burger Lab, from the first layer to checkout',
  description: 'A mobile-first restaurant ordering concept. Build a burger in 3D, choose pickup or delivery, and track a sample order.',
  type: 'Restaurant ordering app & interactive 3D design',
  status: 'concept',
  attribution: 'NasyrTech Labs concept',
  year: '2026',
  art: 'burger-lab-cover',
  image: '/images/burger-lab/cover.webp',
  alt: 'Burger Lab on three phone screens showing the house menu, custom burger builder and delivery checkout',
  demoPath: burgerLabDemoPath,
  tags: ['Restaurant ordering', 'Web & mobile apps', 'Interactive 3D'],
  categories: ['Websites', 'Apps', 'UI/UX'],
  related: [1, 2],
  brief: 'Make a custom food order easy to understand on a phone, from the first ingredient to the moment it reaches the kitchen.',
  body: [
    'A customizable menu asks customers to make several decisions on a small screen. They need to see what’s in the burger, what each change costs, and how they’ll get the meal. Burger Lab brings those decisions into a single ordering flow.',
    'Customers can start with a house burger or build their own. Each ingredient appears in the stack and on the receipt, where it can be removed independently. The 3D view rotates the assembled burger and separates the layers for inspection. Wine-red surfaces, gold lettering and frosted navigation carry the burger counter’s identity through the experience.',
    'Burger Lab is an independent NasyrTech Labs concept for quick-service restaurants and other food businesses. The interactive demo uses sample details and simulates order progress in the browser.',
  ],
  challenge: 'The same choices also have to make sense to someone preparing the order. The ingredient sequence, quantities and delivery instructions need to reach the kitchen together.',
  application: 'Pickup and delivery share one checkout. The app shows the delivery fee before confirmation and carries the same items and total into the tracking ticket. The full prototype also includes a kitchen queue, plus accounts for saved recipes, addresses and order history.',
  takeaway: 'Keep the customer’s choices clear from the builder to the kitchen.',
};

export const burgerLabScreens = [
  { file: 'menu', title: 'Choose a house burger', alt: 'Mobile menu with the Lab Classic, its price, and Add to bag and Customize controls', detail: 'Browse house burgers, search by item or ingredient, and add fries or a shake.' },
  { file: 'builder', title: 'Build the stack', alt: 'Ingredient tray beneath a custom stack showing bacon, tomato, lettuce and cheddar', detail: 'Tap an ingredient to add it. The stack, quantities and itemized total update together.' },
  { file: 'viewer', title: 'Inspect the layers', alt: 'Exploded 3D burger with separated toppings and buttons to rotate or close up the stack', detail: 'Rotate the burger or spread its layers to check what went into the order.' },
  { file: 'checkout', title: 'Choose pickup or delivery', alt: 'Mobile checkout with delivery selected and a fee shown in the order total', detail: 'Review the bag and delivery fee before placing a sample order.' },
];
