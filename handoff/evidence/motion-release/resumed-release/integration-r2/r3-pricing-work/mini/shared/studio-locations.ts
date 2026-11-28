export const studioContact = {
  phone: '+1 (307) 337-9229',
  telephone: '+13073379229',
  email: 'contact@nasyrtech.com',
} as const;

export const studioLocations = [
  {
    id: 'toronto', city: 'Toronto', region: 'Ontario', country: 'Canada', countryCode: 'CA',
    street: ['1235 Bay St.'], localityLine: 'Toronto, ON M5R 3K4', regionCode: 'ON', postalCode: 'M5R 3K4',
  },
  {
    id: 'sheridan', city: 'Sheridan', region: 'Wyoming', country: 'United States', countryCode: 'US',
    street: ['30 N Gould St Ste R'], localityLine: 'Sheridan, WY 82801', regionCode: 'WY', postalCode: '82801',
  },
  {
    id: 'brooklyn', city: 'Brooklyn', region: 'New York', country: 'United States', countryCode: 'US',
    street: ['One Pierrepont Plaza', '195 Cadman Plz W, 12th Floor'], localityLine: 'Brooklyn, NY 11201', regionCode: 'NY', postalCode: '11201',
  },
  {
    id: 'dubai', city: 'Dubai', region: 'Dubai', country: 'United Arab Emirates', countryCode: 'AE',
    street: ['Pinnacle Building, 99 Street 1, Office 512', 'Sheikh Zayed Rd, Al Barsha First, Al Barsha'], localityLine: 'Dubai', regionCode: 'Dubai', postalCode: '',
  },
] as const;

export const studioLocationRoles = {
  brooklyn: 'U.S. headquarters',
  toronto: 'Canada headquarters',
  dubai: 'GCC headquarters',
  sheridan: 'Additional U.S. address',
} as const;

export const studioLocationSummary = 'NasyrTech’s U.S. headquarters is in Brooklyn, New York. Toronto is our Canadian headquarters, and Dubai is our GCC headquarters. We also list a U.S. address in Sheridan, Wyoming.';

export type StudioLocation = (typeof studioLocations)[number];
export const cityNames = studioLocations.map(location => location.city).join(', ').replace(/, ([^,]+)$/, ' and $1');

export function addressText(location: StudioLocation) {
  return [...location.street, location.localityLine, location.country].join(', ');
}

export function mapUrl(location: StudioLocation) {
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(addressText(location));
}

// These are project markets. Only the four supplied addresses represent locations.
export const serviceMarkets = [
  'Canada', 'United States', 'United Kingdom', 'Australia', 'United Arab Emirates',
  'Saudi Arabia', 'Bahrain', 'Kuwait', 'Oman', 'Qatar',
  'Singapore', 'Malaysia', 'Indonesia', 'Philippines', 'Thailand', 'Vietnam',
] as const;
