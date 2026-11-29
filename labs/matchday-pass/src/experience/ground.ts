import { url } from '../fixture';
export type StandId = 'north' | 'east' | 'west';
export const sightlinePath = (stand: string, seat: string) => url('art/sightlines/' + stand + '-' + seat + '.webp');
