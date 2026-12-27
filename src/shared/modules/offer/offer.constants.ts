export const OfferLimit = {
  Default: 60,
  Premium: 3,
} as const;

export const OfferConstraint = {
  Title: {Min: 10, Max: 100},
  Description: {Min: 20, Max: 1024},
  Rooms: {Min: 1, Max: 8},
  Guests: {Min: 1, Max: 10},
  Price: {Min: 100, Max: 100000},
  Latitude: {Min: -90, Max: 90},
  Longitude: {Min: -180, Max: 180},
  Rating: {Min: 1, Max: 5, Scale: 10},
  Images: 6,
  MinFacilities: 1,
} as const;

export const IMAGE_URL_OPTIONS = {
  protocols: ['http', 'https'],
  'require_protocol': true,
  'require_tld': false,
};
