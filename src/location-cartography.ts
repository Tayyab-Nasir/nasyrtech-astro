import type { StudioLocation } from '../shared/studio-locations';

export type CityId = StudioLocation['id'];
export type AtlasMode = 'globe' | 'map';
export type Coordinates = { lat: number; lon: number };
export type CanvasSize = { width: number; height: number };
export type AtlasGeography = {
  positions: Readonly<Record<string, Coordinates>>;
  routeStops?: readonly string[];
  world?: boolean;
};
export interface AtlasRenderer {
  draw(size: CanvasSize, view: Coordinates, selected: string): void;
  dispose(): void;
}

// These positions locate the cities. Directions links use the exact postal addresses.
export const positions: Record<CityId, Coordinates> = {
  toronto: { lat: 43.6532, lon: -79.3832 },
  sheridan: { lat: 44.7972, lon: -106.9562 },
  brooklyn: { lat: 40.6782, lon: -73.9442 },
  dubai: { lat: 25.2048, lon: 55.2708 },
};
export const initialView: Coordinates = { lat: 33, lon: -55 };
export const radians = Math.PI / 180;
export const landAsset = '/images/locations/world-land.svg';
export const studioGeography: AtlasGeography = { positions };

export function toSphere({ lat, lon }: Coordinates) {
  const latitude = lat * radians;
  const longitude = lon * radians;
  return [Math.cos(latitude) * Math.sin(longitude), Math.sin(latitude), Math.cos(latitude) * Math.cos(longitude)] as const;
}

export function globeRadius({ width, height }: CanvasSize) {
  return Math.min(width * .437, height * .465);
}

export function flatProjection({ width, height }: CanvasSize, world = false) {
  if (world) {
    const unit = Math.min(width / 369, height / 147);
    return { unit, originX: width / 2, originY: height / 2 + 13 * unit };
  }
  // Frame the four cities, keeping longitude and latitude on the same scale.
  const unit = Math.min(width / 236, height / 112);
  return { unit, originX: width / 2 + 22 * unit, originY: height / 2 + 34 * unit };
}

export function projectCity(id: string, mode: AtlasMode, size: CanvasSize, view: Coordinates, geography = studioGeography) {
  const city = geography.positions[id];
  if (mode === 'map') {
    const { unit, originX, originY } = flatProjection(size, geography.world);
    return { x: originX + city.lon * unit, y: originY - city.lat * unit, visible: true };
  }
  const [x, y, z] = toSphere({ lat: city.lat, lon: city.lon - view.lon });
  const tilt = view.lat * radians, radius = globeRadius(size);
  return {
    x: size.width / 2 + x * radius,
    y: size.height / 2 - (y * Math.cos(tilt) - z * Math.sin(tilt)) * radius,
    visible: y * Math.sin(tilt) + z * Math.cos(tilt) > .035,
  };
}

export function coordinateLabel({ lat, lon }: Coordinates) {
  return `${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'}  /  ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`;
}
