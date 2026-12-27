import {Location} from './location.type.js';

export const CITY_LOCATIONS = {
  Paris: {latitude: 48.85661, longitude: 2.351499},
  Cologne: {latitude: 50.938361, longitude: 6.959974},
  Brussels: {latitude: 50.846557, longitude: 4.351697},
  Amsterdam: {latitude: 52.370216, longitude: 4.895168},
  Hamburg: {latitude: 53.550341, longitude: 10.000654},
  Dusseldorf: {latitude: 51.225402, longitude: 6.776314},
} as const;
export const CITY_NAMES = Object.keys(CITY_LOCATIONS);

export type City = {
  name: string;
  location: Location;
};

export function hasCityCoordinates(city: City): boolean {
  if (!city || !CITY_NAMES.includes(city.name)) {
    return false;
  }
  const expected = CITY_LOCATIONS[city.name as keyof typeof CITY_LOCATIONS];
  return city.location?.latitude === expected.latitude && city.location?.longitude === expected.longitude;
}
