import {Request, Response} from 'express';
import {inject, injectable} from 'inversify';
import {Controller} from '../../libs/http/controller.js';
import {DocumentExistsMiddleware} from '../../libs/http/document-exists.middleware.js';
import {PrivateRouteMiddleware} from '../../libs/http/private-route.middleware.js';
import {readObjectId} from '../../libs/http/request-id.js';
import {ValidateObjectIdMiddleware} from '../../libs/http/validate-objectid.middleware.js';
import {Component} from '../../types/component.enum.js';
import {OfferService, OfferView} from '../offer/offer-service.interface.js';
import {toOfferResponse, toOfferSummary} from '../offer/offer.response.js';
import {UserService} from '../user/user-service.interface.js';
import {UserDocument} from '../user/user.entity.js';
import {toUserResponse} from '../user/user.response.js';

@injectable()
export class FavoriteController extends Controller {
  constructor(
    @inject(Component.OfferService) private readonly offers: OfferService,
    @inject(Component.UserService) private readonly users: UserService,
  ) {
    super();
    this.addRoute({
      method: 'get',
      path: '/favorites',
      handler: this.index,
      middlewares: [new PrivateRouteMiddleware()],
    });
    this.addRoute({
      method: 'put',
      path: '/favorites/:offerId',
      handler: this.create,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offers, 'Предложение', 'offerId'),
      ],
    });
    this.addRoute({
      method: 'delete',
      path: '/favorites/:offerId',
      handler: this.delete,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offers, 'Предложение', 'offerId'),
      ],
    });
  }

  private async index(req: Request, res: Response): Promise<void> {
    const user = req.user as UserDocument;
    const offers = await this.offers.findFavorites(user._id.toString());
    this.ok(res, offers.map(toOfferSummary));
  }

  private async create(req: Request, res: Response): Promise<void> {
    const offer = await this.setFavorite(req, true);
    const author = await this.users.findById(offer.author.toString());
    if (!author) {
      throw new Error('Автор предложения отсутствует в базе данных.');
    }
    this.ok(res, toOfferResponse(offer, toUserResponse(req, author)));
  }

  private async delete(req: Request, res: Response): Promise<void> {
    await this.setFavorite(req, false);
    this.noContent(res);
  }

  private async setFavorite(req: Request, isFavorite: boolean): Promise<OfferView> {
    const user = req.user as UserDocument;
    const offerId = readObjectId(req.params.offerId);
    const offer = await this.offers.setFavorite(offerId, user._id.toString(), {isFavorite});
    return offer as OfferView;
  }
}
