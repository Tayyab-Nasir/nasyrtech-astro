import type { CompletedProject } from './completed-projects';

export const emiratesProject: Omit<CompletedProject, 'status'> & {status:'concept'} = {
  slug: 'emirates-seat-experience',
  name: 'Emirates Cabin Atlas',
  headline: 'Choosing an A380 seat in three dimensions',
  description: 'An independent airline seat booking concept by NasyrTech. Explore both decks of an Emirates A380 and see the cabin from a selected seat.',
  type: 'Airline seat booking & interactive 3D design',
  image: '/images/emirates-seat-experience/a380-dawn-wide.webp',
  alt: 'An Emirates A380 above morning clouds in the Cabin Atlas seat booking concept',
  art: 'emirates-aircraft', status: 'concept', attribution: 'Independent concept by NasyrTech', year: '2026',
  demoPath: '/labs/emirates-seat-experience/',
  gallery: [
    {art:'emirates-cabin-plan',title:'Inside Business Class',copy:'A cutaway of six selectable rows. Available seats open at passenger eye height.'},
    {art:'emirates-seat-view',title:'The Business Class window',copy:'An illustrative 360° panorama complements the modeled view from seat 9A.'},
  ],
  categories: ['Websites','UI/UX','Apps'], related: [1,2],
  tags: ['Airline booking','Seat maps','3D interaction'],
  brief: 'Help a passenger understand where a seat sits in the aircraft and what they would see from it before confirming their choice.',
  body: [
    'Cabin Atlas follows one illustrative flight from Dubai to London Heathrow. A passenger starts outside the A380, opens the aircraft in a cutaway view and chooses between four cabins on two decks.',
    'Each of the twenty selectable seats has an AI-generated, photorealistic 360° panorama and a position in the shared three-dimensional cabin. A passenger can enter the same seat from the overhead model or the keyboard-accessible seat map, turn toward the window or aisle and review the selection fee.',
    'NasyrTech created Cabin Atlas as an independent design study. Emirates has no affiliation with the project. The prototype uses a representative set of rows, illustrative cabin geometry and simulated fees. Its sample boarding pass has no travel validity.',
  ],
  challenge: 'A row and a letter locate a seat on paper. They say little about the view past a suite partition, the distance to a window or the position of the aisle.',
  application: 'The review keeps the flight, cabin, seat and fee together. A passenger can change the selection before confirmation and print a sample boarding pass afterwards.',
  takeaway: 'Keep the seat number and its physical position connected through booking.',
};
