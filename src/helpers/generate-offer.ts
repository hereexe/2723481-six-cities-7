import {MockOffer} from '../types/mock-offer.type.js';
import {Facility, Offer} from '../types/offer.type.js';
import {OfferConstraint} from '../shared/modules/offer/offer.constants.js';
import {getRandomBoolean, getRandomFloat, getRandomInteger, getRandomItem, getRandomItems} from './random.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DAYS_AGO = 7;

export function generateOffer(templates: MockOffer[]): Offer {
  const template = getRandomItem(templates);

  return {
    ...template,
    postDate: new Date(Date.now() - getRandomInteger(0, MAX_DAYS_AGO * DAY_MS)),
    images: getRandomItems(template.images, template.images.length),
    isPremium: getRandomBoolean(),
    isFavorite: getRandomBoolean(),
    rating: getRandomFloat(OfferConstraint.Rating.Min, OfferConstraint.Rating.Max),
    rooms: getRandomInteger(OfferConstraint.Rooms.Min, OfferConstraint.Rooms.Max),
    guests: getRandomInteger(OfferConstraint.Guests.Min, OfferConstraint.Guests.Max),
    price: getRandomInteger(OfferConstraint.Price.Min, OfferConstraint.Price.Max),
    facilities: getRandomItems(Object.values(Facility)),
    commentsCount: 0
  };
}
