import { markets } from './market-index';
import type { AtlasGeography, Coordinates } from './location-cartography';

// City reference points from the GeoNames gazetteer (CC BY 4.0). Each record
// links to its source in the atlas. Postal addresses use the studio directory.
export const marketCoordinates: Record<string, Coordinates & { geoname: number }> = {
  'abu-dhabi': { lat: 24.45118, lon: 54.39696, geoname: 292968 },
  'austin': { lat: 30.26715, lon: -97.74306, geoname: 4671654 },
  'bangkok': { lat: 13.75398, lon: 100.50144, geoname: 1609350 },
  'birmingham': { lat: 52.48142, lon: -1.89983, geoname: 2655603 },
  'boston': { lat: 42.35843, lon: -71.05977, geoname: 4930956 },
  'brisbane': { lat: -27.46794, lon: 153.02809, geoname: 2174003 },
  'calgary': { lat: 51.05011, lon: -114.08529, geoname: 5913490 },
  'chicago': { lat: 41.85003, lon: -87.65005, geoname: 4887398 },
  'dallas': { lat: 32.78306, lon: -96.80667, geoname: 4684888 },
  'denver': { lat: 39.73915, lon: -104.9847, geoname: 5419384 },
  'doha': { lat: 25.28545, lon: 51.53096, geoname: 290030 },
  'dubai': { lat: 25.07725, lon: 55.30927, geoname: 292223 },
  'edinburgh': { lat: 55.95206, lon: -3.19648, geoname: 2650225 },
  'george-town': { lat: 5.41123, lon: 100.33543, geoname: 1735106 },
  'ho-chi-minh-city': { lat: 10.82302, lon: 106.62965, geoname: 1566083 },
  'houston': { lat: 29.76328, lon: -95.36327, geoname: 4699066 },
  'jakarta': { lat: -6.21462, lon: 106.84513, geoname: 1642911 },
  'jeddah': { lat: 21.49012, lon: 39.18624, geoname: 105343 },
  'kuala-lumpur': { lat: 3.1412, lon: 101.68653, geoname: 1735161 },
  'kuwait-city': { lat: 29.367, lon: 47.97429, geoname: 285787 },
  'london': { lat: 51.50853, lon: -0.12574, geoname: 2643743 },
  'los-angeles': { lat: 34.05223, lon: -118.24368, geoname: 5368361 },
  'manama': { lat: 26.22787, lon: 50.58565, geoname: 290340 },
  'manchester': { lat: 53.48095, lon: -2.23743, geoname: 2643123 },
  'manila': { lat: 14.6042, lon: 120.9822, geoname: 1701668 },
  'melbourne': { lat: -37.814, lon: 144.96332, geoname: 2158177 },
  'miami': { lat: 25.77427, lon: -80.19366, geoname: 4164138 },
  'montreal': { lat: 45.50884, lon: -73.58781, geoname: 6077243 },
  'muscat': { lat: 23.58413, lon: 58.40778, geoname: 287286 },
  'new-york': { lat: 40.71427, lon: -74.00597, geoname: 5128581 },
  'ottawa': { lat: 45.41117, lon: -75.69812, geoname: 6094817 },
  'perth': { lat: -31.95224, lon: 115.8614, geoname: 2063523 },
  'riyadh': { lat: 24.68773, lon: 46.72185, geoname: 108410 },
  'san-francisco': { lat: 37.77493, lon: -122.41942, geoname: 5391959 },
  'seattle': { lat: 47.60621, lon: -122.33207, geoname: 5809844 },
  'sheridan': { lat: 44.79719, lon: -106.95618, geoname: 5838198 },
  'singapore': { lat: 1.28967, lon: 103.85007, geoname: 1880252 },
  'sydney': { lat: -33.86785, lon: 151.20732, geoname: 2147714 },
  'toronto': { lat: 43.65333, lon: -79.38389, geoname: 6167865 },
  'vancouver': { lat: 49.24966, lon: -123.11934, geoname: 6173331 },
  'washington-dc': { lat: 38.89511, lon: -77.03637, geoname: 4140963 },
};

export const marketGeography: AtlasGeography = {
  positions: Object.fromEntries(markets.map(market => [market.slug, marketCoordinates[market.slug]])),
  routeStops: ['toronto', 'vancouver', 'london', 'dubai', 'singapore', 'sydney'].filter(slug => markets.some(market => market.slug === slug)),
  world: true,
};
export const marketMapCities = markets.map(({ slug, city }) => ({ id: slug, city }));
export const marketLabelOffsets: Record<string, [number, number]> = {
  toronto: [17, 30], vancouver: [-13, -22], london: [14, -25],
  dubai: [16, 18], singapore: [-15, 25], sydney: [15, 24],
};
