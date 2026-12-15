export const base = import.meta.env.BASE_URL.replace(/\/$/, '') + '/';
// Refresh the walkout and its fallback plates together when the model changes.
export const url = (path = '') => base + path + (path.startsWith('art/') ? '?v=floodlights-1' : '');
export const currency = (euros: number) => '€' + euros;

export const fixture = {
  home: 'FC Barcelona',
  away: 'Real Madrid',
  ground: 'Camp Nou',
  date: 'Saturday 12 December 2026',
  shortDate: 'Sat 12 Dec 2026',
  kickOff: '20:45 CET',
  dateTime: '2026-12-12T19:45:00Z',
};

export const stands = [
  { id: 'north', name: 'North Stand', block: 'N12', gate: 'N2', price: 28,
    view: 'Behind the goal', caption: 'Look down the length of the pitch from behind the north goal.' },
  { id: 'east', name: 'East Stand', block: 'E08', gate: 'E1', price: 36,
    view: 'Along the touchline', caption: 'Look across the touchline from the east side of the ground.' },
  { id: 'west', name: 'West Stand', block: 'W04', gate: 'W3', price: 32,
    view: 'Across midfield', caption: 'Face the halfway line and the opposite stand from the west side.' },
] as const;
export type Stand = typeof stands[number];

export type SeatState = 'available' | 'sold' | 'restricted' | 'wheelchair' | 'companion';
export type Seat = { id: string; row: string; number: string; state: SeatState };
const seat = (row: string, number: string, state: SeatState = 'available'): Seat => ({
  id: (row + number).toLowerCase(), row, number, state,
});
export const seats: Seat[] = [
  seat('B', '11'), seat('B', '12'), seat('B', '13', 'sold'), seat('B', '14', 'restricted'),
  seat('C', '11', 'sold'), seat('C', '12'), seat('C', '13'), seat('C', '14'),
  seat('P', '01', 'wheelchair'), seat('P', '02', 'companion'),
];
export const labels: Record<SeatState, string> = {
  available: 'Available', sold: 'Sold out', restricted: 'Restricted view',
  wheelchair: 'Wheelchair space', companion: 'Companion seat',
};
export const selectable = (s: Seat) => s.state !== 'sold' && s.state !== 'companion';
export const fee = 2;
export const discount = 6;
export const allIn = (stand: Stand, s: Seat) => {
  if (s.state === 'companion') return 0;
  return stand.price - (s.state === 'restricted' ? discount : 0);
};
export const seatLabel = (s: Seat) => 'Row ' + s.row + ', ' + (s.state === 'wheelchair' ? 'space ' : 'seat ') + s.number;
export const accessNote = (stand: Stand, s: Seat) => {
  if (s.state === 'wheelchair') return 'Use the level entrance at Gate ' + stand.gate + '. Follow the platform signs to row P in block ' + stand.block + '.';
  return 'Enter through Gate ' + stand.gate + ' and follow signs to block ' + stand.block + '. Steps lead to row ' + s.row + '.';
};
export const railNote = 'A front safety rail partly covers the near edge of the pitch.';
export const seatsUrl = (stand: Stand, s?: Seat) => url('seats/' + stand.id + '/' + (s ? s.id + '/' : ''));
export const passUrl = (stage: 'view' | 'pass', stand: Stand, s: Seat, paired = false) =>
  url(stage + '/' + stand.id + '/' + s.id + (s.state === 'wheelchair' && paired ? '-pair' : '') + '/');

export type Screen = 'fixture' | 'stands' | 'seats' | 'view' | 'pass';
export type Page = { screen: Screen; stand?: Stand; selected?: Seat; paired?: boolean };
export function pages(): Page[] {
  const result: Page[] = [{ screen: 'fixture' }, { screen: 'stands' }];
  for (const stand of stands) {
    result.push({ screen: 'seats', stand });
    for (const selected of seats.filter(selectable)) {
      result.push({ screen: 'seats', stand, selected });
      for (const screen of ['view', 'pass'] as const) {
        result.push({ screen, stand, selected });
        if (selected.state === 'wheelchair') result.push({ screen, stand, selected, paired: true });
      }
    }
  }
  return result;
}
export function pagePath(p: Page) {
  if (p.screen === 'fixture') return undefined;
  if (p.screen === 'stands') return 'stands';
  if (p.screen === 'seats') return seatsUrl(p.stand!, p.selected).slice(base.length, -1);
  return passUrl(p.screen, p.stand!, p.selected!, p.paired).slice(base.length, -1);
}
