import {inject, injectable} from 'inversify';
import {Model} from 'mongoose';
import {Component} from '../../types/component.enum.js';
import {OfferDocument, OfferEntity} from './offer.entity.js';
import {OfferService, OfferView} from './offer-service.interface.js';
import {CreateOfferDto} from './dto/create-offer.dto.js';
import {UpdateOfferDto} from './dto/update-offer.dto.js';
import {SetFavoriteDto} from './dto/set-favorite.dto.js';
import {CommentEntity} from '../comment/comment.entity.js';
import {UserEntity} from '../user/user.entity.js';
import {OfferConstraint, OfferLimit} from './offer.constants.js';

const NEWEST_FIRST = {postDate: -1, _id: -1} as const;
const ROUNDING_OFFSET = 0.5;

@injectable()
export class DefaultOfferService implements OfferService {
  constructor(
    @inject(Component.OfferModel) private readonly model: Model<OfferEntity>,
    @inject(Component.CommentModel) private readonly commentModel: Model<CommentEntity>,
    @inject(Component.UserModel) private readonly userModel: Model<UserEntity>,
  ) {}

  public async create(offer: CreateOfferDto): Promise<OfferDocument> {
    return this.model.create({...offer, ratingTotal: 0, commentsCount: 0});
  }

  public async find(limit: number = OfferLimit.Default, userId?: string): Promise<OfferView[]> {
    const offers = await this.model.find().sort(NEWEST_FIRST).limit(limit).exec();
    return this.attachFavoriteFlags(offers, userId);
  }

  public async exists(documentId: string): Promise<boolean> {
    return (await this.model.exists({_id: documentId})) !== null;
  }

  public async findById(id: string, userId?: string): Promise<OfferView | null> {
    const offer = await this.model.findById(id).exec();
    return offer ? (await this.attachFavoriteFlags([offer], userId))[0] : null;
  }

  public async findPremiumByCity(city: string, userId?: string): Promise<OfferView[]> {
    const offers = await this.model.find({'city.name': city, isPremium: true})
      .sort(NEWEST_FIRST).limit(OfferLimit.Premium).exec();
    return this.attachFavoriteFlags(offers, userId);
  }

  public async findFavorites(userId: string): Promise<OfferView[]> {
    const favoriteIds = await this.getFavoriteIds(userId);
    const offers = await this.model.find({_id: {$in: favoriteIds}}).sort(NEWEST_FIRST).exec();
    return offers.map((offer) => ({...offer.toObject(), isFavorite: true}));
  }

  public async setFavorite(id: string, userId: string, dto: SetFavoriteDto): Promise<OfferView | null> {
    const offer = await this.model.findById(id).exec();
    if (!offer) {
      return null;
    }

    const update = dto.isFavorite ? {$addToSet: {favoriteOffers: id}} : {$pull: {favoriteOffers: id}};
    const result = await this.userModel.updateOne({_id: userId}, update).exec();
    return result.matchedCount ? {...offer.toObject(), isFavorite: dto.isFavorite} : null;
  }

  public async updateById(id: string, dto: UpdateOfferDto): Promise<OfferDocument | null> {
    return this.model.findByIdAndUpdate(id, {$set: dto}, {new: true, runValidators: true}).exec();
  }

  public async deleteById(id: string): Promise<OfferDocument | null> {
    const offer = await this.model.findByIdAndDelete(id).exec();
    if (offer) {
      await this.commentModel.deleteMany({offer: offer._id}).exec();
      await this.userModel.updateMany({favoriteOffers: offer._id}, {$pull: {favoriteOffers: offer._id}}).exec();
    }
    return offer;
  }

  public async addRating(id: string, rating: number): Promise<void> {
    // Сумма оценок сохраняет точность среднего и позволяет атомарно учитывать параллельные оценки.
    await this.model.findByIdAndUpdate(id, [
      {$set: {
        ratingTotal: {$add: [{$ifNull: ['$ratingTotal', 0]}, rating]},
        commentsCount: {$add: [{$ifNull: ['$commentsCount', 0]}, 1]},
      }},
      {$set: {rating: {$divide: [{$floor: {$add: [
        {$multiply: [{$divide: ['$ratingTotal', '$commentsCount']}, OfferConstraint.Rating.Scale]}, ROUNDING_OFFSET,
      ]}}, OfferConstraint.Rating.Scale]}}},
    ]).exec();
  }

  private async getFavoriteIds(userId: string): Promise<string[]> {
    const user = await this.userModel.findById(userId).select('favoriteOffers').lean().exec();
    return user?.favoriteOffers.map(String) ?? [];
  }

  private async attachFavoriteFlags(offers: OfferDocument[], userId?: string): Promise<OfferView[]> {
    const favoriteIds = new Set(userId ? await this.getFavoriteIds(userId) : []);
    return offers.map((offer) => ({
      ...offer.toObject(),
      isFavorite: favoriteIds.has(offer._id.toString()),
    }));
  }
}
