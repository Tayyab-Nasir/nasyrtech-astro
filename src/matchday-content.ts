import type { CompletedProject } from './completed-projects';

export const matchdayDemoPath = '/labs/matchday-pass/';
export const matchdayCasePath = '/case-studies/matchday-pass/';
export const ticketingGuidePath = '/resources/football-ticketing-website-design/';
export const ticketingGuideTitle = 'Football Ticketing Website Design: A Matchday Checklist for Clubs';
export const ticketingGuideModified = '2026-12-21';
export const ticketingEnquiry = '/contact/?service=websites-ecommerce&offering=website-design#project-brief';

export const matchdayProject: Omit<CompletedProject, 'status'> & { status: 'concept' } = {
  slug: 'matchday-pass',
  name: 'Matchday Pass',
  headline: 'Designing a Mobile-First Football Ticketing Experience',
  description: 'How NasyrTech designed and tested seat selection, pitch views and gate directions for a simulated football fixture at Camp Nou.',
  type: 'Football ticketing website & interaction design',
  status: 'concept',
  attribution: 'Concept by NasyrTech',
  year: '2026',
  art: 'matchday-fixture',
  image: '/images/matchday-pass/fixture.webp',
  alt: 'Matchday Pass opens inside a simulated players’ tunnel for FC Barcelona against Real Madrid at Camp Nou',
  demoPath: matchdayDemoPath,
  categories: ['Websites', 'UI/UX', 'Apps'],
  related: [1],
  tags: ['Ticketing', 'Seat selection', 'Matchday entry'],
  brief: 'Explore how a first-time stadium visitor could choose a seat and find an entrance using a simulated matchday journey.',
  body: [
    'A seat number answers one question. A supporter choosing on a phone also needs to know what they will see, whether a companion can sit with them and how to reach that row. We built Matchday Pass around a simulated FC Barcelona v Real Madrid fixture to follow those decisions through to the gate.',
    'The fixture opens inside the players’ tunnel. Scrolling moves the camera to the west touchline at halfway, then lifts it above the stadium so a supporter can choose a block. Selecting a chair moves the camera to its mapped position. From there, the supporter can turn towards either goal, look back into the stand or inspect a rail before opening the price breakdown.',
    'This independent concept uses a simulated match, stadium layout, seat inventory, prices and confirmations. It is not affiliated with either club. A club rollout would need venue-verified sightlines and access routes, an inventory system, payments and a turnstile integration. The prototype collects no personal details and issues no admission credential.',
  ],
  challenge: 'On a small map, adjacent dots can represent very different purchases. In the North Stand, one place has a rail in its sightline. A wheelchair space has a companion seat alongside it. Neither distinction is clear from a dot alone.',
  application: 'The seat list and map use the same identifiers. Sold-out places keep a text label, a restricted seat explains the rail, and the accessible platform offers an adjacent companion place. The review carries those choices forward with the all-in price. The confirmation adds the gate and access note a supporter would need on arrival.',
  takeaway: 'Keep the gate and access note with the seat details.',
};
