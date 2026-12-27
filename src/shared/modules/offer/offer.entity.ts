import {isURL} from 'class-validator';
import {HydratedDocument, model, Schema, Types} from 'mongoose';
import {CITY_NAMES, hasCityCoordinates} from '../../../types/city.type.js';
import {Facility, HousingType, Offer} from '../../../types/offer.type.js';
import {IMAGE_URL_OPTIONS, OfferConstraint} from './offer.constants.js';

export type OfferEntity = Omit<Offer, 'author' | 'isFavorite'> & {
  author: Types.ObjectId;
  ratingTotal: number;
  createdAt: Date;
  updatedAt: Date;
};
export type OfferDocument = HydratedDocument<OfferEntity>;

function getIntegerField(range: {Min: number; Max: number}) {
  return {type: Number, min: range.Min, max: range.Max, required: true, validate: Number.isInteger};
}

function isImageUrl(value: string): boolean {
  return isURL(value, IMAGE_URL_OPTIONS);
}

const locationSchema = new Schema({
  latitude: {type: Number, required: true, min: OfferConstraint.Latitude.Min, max: OfferConstraint.Latitude.Max},
  longitude: {type: Number, required: true, min: OfferConstraint.Longitude.Min, max: OfferConstraint.Longitude.Max},
}, {_id: false});
const citySchema = new Schema({
  name: {type: String, required: true, enum: CITY_NAMES},
  location: {type: locationSchema, required: true},
}, {_id: false});

const offerSchema = new Schema<OfferEntity>({
  title: {
    type: String, required: true, minLength: OfferConstraint.Title.Min, maxLength: OfferConstraint.Title.Max,
  },
  description: {
    type: String, required: true, minLength: OfferConstraint.Description.Min, maxLength: OfferConstraint.Description.Max,
  },
  postDate: {type: Date, required: true},
  city: {type: citySchema, required: true, validate: hasCityCoordinates},
  previewImage: {type: String, required: true, validate: isImageUrl},
  images: {
    type: [String],
    required: true,
    validate: (images: string[]) => images.length === OfferConstraint.Images && images.every(isImageUrl),
  },
  isPremium: {type: Boolean, required: true},
  rating: {
    type: Number,
    required: true,
    default: OfferConstraint.Rating.Min,
    min: OfferConstraint.Rating.Min,
    max: OfferConstraint.Rating.Max,
    validate: (rating: number) => Number.isInteger(rating * OfferConstraint.Rating.Scale),
    get: (rating: number) => Math.max(rating, OfferConstraint.Rating.Min),
  },
  ratingTotal: {type: Number, default: 0, select: false},
  type: {type: String, required: true, enum: Object.values(HousingType)},
  rooms: getIntegerField(OfferConstraint.Rooms),
  guests: getIntegerField(OfferConstraint.Guests),
  price: getIntegerField(OfferConstraint.Price),
  facilities: {
    type: [String],
    required: true,
    enum: Object.values(Facility),
    validate: (facilities: string[]) => facilities.length >= OfferConstraint.MinFacilities &&
      new Set(facilities).size === facilities.length,
  },
  author: {type: Schema.Types.ObjectId, ref: 'User', required: true},
  commentsCount: {type: Number, default: 0},
  location: {type: locationSchema, required: true},
}, {collection: 'offers', timestamps: true, toObject: {getters: true, virtuals: false}});

export const OfferModel = model<OfferEntity>('Offer', offerSchema);
