import { CityLocation, IMAGE_COUNT } from '../../const';
import { adaptEditOfferToServer, adaptNewOfferToServer } from '../../adapters';
import type { Offer } from '../../types/types';
import { fetchOffer, fetchOffers, fetchPremiumOffers, postFavorite } from '../action';
import { siteData } from './site-data';

const OFFER: Offer = {
  id: '507f1f77bcf86cd799439011',
  title: 'Flat by the canal',
  description: 'A quiet flat in Amsterdam.',
  city: { name: 'Amsterdam', location: CityLocation.Amsterdam },
  location: CityLocation.Amsterdam,
  previewImage: 'https://example.com/preview.jpg',
  images: Array.from({ length: IMAGE_COUNT }, (_, index) => `https://example.com/${index}.jpg`),
  type: 'apartment',
  bedrooms: 2,
  maxAdults: 3,
  price: 180,
  goods: ['Breakfast'],
  rating: 1,
  host: { name: 'Host', email: 'host@example.com', avatarUrl: '', isPro: false },
  isFavorite: false,
  isPremium: true,
};

const REQUEST_ID = 'request';
const { reducer } = siteData;

test('create and edit send the full gallery without server-managed fields', () => {
  const created = adaptNewOfferToServer(OFFER);
  const edited = adaptEditOfferToServer(OFFER);
  expect(created.images).toEqual(OFFER.images);
  expect(edited.images).toEqual(OFFER.images);
  expect(edited).not.toHaveProperty('postDate');
  expect(created).not.toHaveProperty('rating');
  expect(created).not.toHaveProperty('isFavorite');
  expect(created.city.location).toEqual({ latitude: 52.370216, longitude: 4.895168 });
});

test('a new rating and favorite status stay in sync across the detail page and lists', () => {
  const { id } = OFFER;
  const listed = reducer(undefined, fetchOffers.fulfilled([OFFER], REQUEST_ID, undefined));
  const loading = reducer(listed, fetchOffer.pending(REQUEST_ID, id));
  const loaded = reducer(loading, fetchOffer.fulfilled(OFFER, REQUEST_ID, id));
  const premium = reducer(loaded, fetchPremiumOffers.fulfilled([OFFER], REQUEST_ID, OFFER.city.name));
  const favorite = { ...OFFER, isFavorite: true };
  const add = postFavorite.fulfilled(favorite, REQUEST_ID, { id, status: 1 });
  const saved = reducer(reducer(premium, add), add);
  expect(saved.favoriteOffers).toEqual([favorite]);
  expect(saved.premiumOffers[0].isFavorite).toBe(true);

  const refreshing = reducer(saved, fetchOffer.pending(REQUEST_ID, id));
  expect(refreshing.isOfferLoading).toBe(false);
  const rated = { ...favorite, rating: 5 };
  const updated = reducer(refreshing, fetchOffer.fulfilled(rated, REQUEST_ID, id));
  expect(updated.offer).toEqual(rated);
  expect(updated.offers).toEqual([rated]);
  expect(updated.premiumOffers).toEqual([rated]);
  expect(updated.favoriteOffers).toEqual([rated]);
});
