import type { City, Comment, Location, NewOffer, Offer, Type, User } from './types/types';

export type BackendUserType = 'regular' | 'pro';

export type BackendUser = {
  id: string;
  name: string;
  email: string;
  avatarPath: string;
  type: BackendUserType;
};

export type BackendLoginResponse = {
  token: string;
  user: BackendUser;
};

export type BackendOfferSummary = {
  id: string;
  title: string;
  postDate: string;
  city: City;
  previewImage: string;
  isPremium: boolean;
  isFavorite: boolean;
  rating: number;
  type: Type;
  price: number;
  commentsCount: number;
  location: Location;
};

export type BackendOffer = BackendOfferSummary & {
  description: string;
  images: string[];
  rooms: number;
  guests: number;
  facilities: string[];
  author: BackendUser;
};

export type BackendComment = {
  id: string;
  text: string;
  postDate: string;
  rating: number;
  author: BackendUser;
};

export type CreateOfferPayload = {
  title: string;
  description: string;
  postDate: string;
  city: City;
  previewImage: string;
  images: string[];
  isPremium: boolean;
  type: Type;
  rooms: number;
  guests: number;
  price: number;
  facilities: string[];
  location: Location;
};

export type UpdateOfferPayload = Partial<CreateOfferPayload>;

const EMPTY_USER: User = {
  name: '',
  email: '',
  avatarUrl: '',
  isPro: false,
};

const IMAGES_COUNT = 6;

const normalizeImages = (previewImage: string, images?: string[]): string[] => {
  if (images && images.length === IMAGES_COUNT) {
    return images;
  }

  return Array.from({ length: IMAGES_COUNT }, (_, index) => images?.[index] || previewImage);
};

export const adaptUserToClient = (user: BackendUser): User => ({
  name: user.name,
  email: user.email,
  avatarUrl: user.avatarPath,
  isPro: user.type === 'pro',
});

export const adaptOfferToClient = (offer: BackendOffer | BackendOfferSummary): Offer => {
  const fullOffer = offer as Partial<BackendOffer>;

  return {
    id: offer.id,
    price: offer.price,
    rating: offer.rating,
    title: offer.title,
    isPremium: offer.isPremium,
    isFavorite: offer.isFavorite,
    city: offer.city,
    location: offer.location,
    previewImage: offer.previewImage,
    type: offer.type,
    bedrooms: fullOffer.rooms ?? 1,
    description: fullOffer.description ?? '',
    goods: fullOffer.facilities ?? [],
    host: fullOffer.author ? adaptUserToClient(fullOffer.author) : EMPTY_USER,
    images: fullOffer.images ?? (offer.previewImage ? [offer.previewImage] : []),
    maxAdults: fullOffer.guests ?? 1,
  };
};

export const adaptCommentToClient = (comment: BackendComment): Comment => ({
  id: comment.id,
  comment: comment.text,
  date: comment.postDate,
  rating: comment.rating,
  user: adaptUserToClient(comment.author),
});

export const adaptNewOfferToServer = (offer: NewOffer): CreateOfferPayload => ({
  title: offer.title,
  description: offer.description,
  postDate: new Date().toISOString(),
  city: offer.city,
  previewImage: offer.previewImage,
  images: normalizeImages(offer.previewImage),
  isPremium: offer.isPremium,
  type: offer.type,
  rooms: offer.bedrooms,
  guests: offer.maxAdults,
  price: offer.price,
  facilities: offer.goods,
  location: offer.location,
});

export const adaptEditOfferToServer = (offer: Offer): UpdateOfferPayload => ({
  title: offer.title,
  description: offer.description,
  city: offer.city,
  previewImage: offer.previewImage,
  images: normalizeImages(offer.previewImage, offer.images),
  isPremium: offer.isPremium,
  type: offer.type,
  rooms: offer.bedrooms,
  guests: offer.maxAdults,
  price: offer.price,
  facilities: offer.goods,
  location: offer.location,
});
