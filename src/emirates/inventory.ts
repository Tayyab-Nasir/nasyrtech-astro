export type CabinId = 'first' | 'business' | 'premium' | 'economy';
export type Deck = 'upper' | 'main';
export type SeatPosition = 'Window' | 'Aisle' | 'Middle';
export type Cabin = {
  id: CabinId;
  name: string;
  deck: Deck;
  layout: string;
  rows: number[];
  columns: string[][];
  x: number[];
  z: number;
  pitch: number;
  width: number;
  fee: number;
  feature: string;
  detail: string;
  color: string;
};

export const cabins: Cabin[] = [
  { id: 'first', name: 'First Class', deck: 'upper', layout: '1–2–1',
    rows: [1, 2, 3, 4], columns: [['A', 'E', 'F', 'K']], x: [-2.38, -.77, .77, 2.38], z: -20.5, pitch: 2.42,
    width: .76, fee: 450, feature: 'Private suite', detail: 'A high partition and a personal console frame each suite.', color: '#ab724e' },
  { id: 'business', name: 'Business Class', deck: 'upper', layout: '1–2–1',
    rows: [7, 8, 9, 10, 11, 12], columns: [['A', 'E', 'F', 'K'], ['B', 'D', 'G', 'J']], x: [-2.38, -.73, .73, 2.38], z: -4.9, pitch: 1.79,
    width: .56, fee: 240, feature: 'Lie-flat seat', detail: 'Staggered pods give every seat a path to the aisle.', color: '#9c5260' },
  { id: 'premium', name: 'Premium Economy', deck: 'main', layout: '2–4–2',
    rows: [35, 36, 37, 38, 39, 40], columns: [['A', 'B', 'D', 'E', 'F', 'G', 'J', 'K']], x: [-2.75, -2.03, -1.04, -.35, .35, 1.04, 2.03, 2.75], z: -19.8, pitch: 1.17,
    width: .495, fee: 135, feature: 'Deep recline', detail: 'Wide armrests separate paired window seats and a central bank of four.', color: '#9a7950' },
  { id: 'economy', name: 'Economy', deck: 'main', layout: '3–4–3',
    rows: [54, 55, 56, 57, 58, 59], columns: [['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K']], x: [-2.91, -2.36, -1.81, -.86, -.29, .29, .86, 1.81, 2.36, 2.91], z: -2.8, pitch: .98,
    width: .46, fee: 65, feature: 'Classic recline', detail: 'Three-seat window groups flank a central bank of four.', color: '#627777' },
];

export type Seat = {
  id: string;
  row: number;
  letter: string;
  cabin: Cabin;
  x: number;
  z: number;
  position: SeatPosition;
  available: boolean;
};

const availablePlaces = new Set('1A 2K 3E 7A 9A 9F 10J 12G 35A 36B 37K 38E 40G 54A 54C 55G 56K 57E 58H 59K'.split(' '));
export const deckLabel = (deck: Deck) => deck === 'upper' ? 'Upper deck' : 'Main deck';
export const floorY = (deck: Deck) => deck === 'upper' ? 2.67 : 0;
export const byCabin = (id: string) => cabins.find(cabin => cabin.id === id);

function buildRow(cabin: Cabin, row: number, index: number): Seat[] {
  const cols = cabin.columns[index % cabin.columns.length];
  return cols.flatMap((letter, col) => {
    // The fourth row of First Class has two window suites.
    if (cabin.id === 'first' && row === 4 && (letter === 'E' || letter === 'F')) return [];
    const id = row + letter;
    const outer = col === 0 || col === cols.length - 1;
    const aisle = cabin.columns[0].length === 4 ||
      (cabin.id === 'economy' ? [2, 3, 6, 7] : [1, 2, 5, 6]).includes(col);
    let x = cabin.x[col];
    if (cabin.id === 'business' && index % 2) x += x < 0 ? .22 : -.22;
    const position = outer && !(cabin.id === 'business' && index % 2) ? 'Window' : aisle ? 'Aisle' : 'Middle';
    return [{ id, letter, row, cabin, x, z: cabin.z + index * cabin.pitch, position, available: availablePlaces.has(id) }];
  });
}

export const seats = cabins.flatMap(cabin => cabin.rows.flatMap((row, index) => buildRow(cabin, row, index)));
export const seatById = new Map(seats.map(seat => [seat.id, seat]));
export const seatsIn = (id: CabinId) => seats.filter(seat => seat.cabin.id === id);
const originalCabinViews = new Set(['1A', '7A', '35A', '54A']);
export function panoramaUrl(seat: Seat) {
  const file = originalCabinViews.has(seat.id) ? 'panorama-' + seat.cabin.id : 'pano-' + seat.id.toLowerCase();
  return '/images/emirates-seat-experience/' + file + '.webp';
}
export function initialHeading(seat: Seat) {
  // Start where the passenger can read the room: windows and side consoles
  // from the outer seats, or the aisle and adjacent seats from an inside seat.
  if (seat.position === 'Window') {
    const angle = seat.cabin.id === 'business' ? .51 : .90;
    return Math.sign(seat.x) * angle;
  }
  if (seat.position === 'Aisle') return ['B', 'C', 'F', 'G'].includes(seat.letter) ? .93 : -.93;
  return -.72;
}
export const money = (value: number) => 'AED ' + value;
export const flight = { number: 'EK 003', from: 'Dubai', to: 'London Heathrow', fromCode: 'DXB', toCode: 'LHR', depart: '14:00', arrive: '17:55', duration: '7h 55m' };
