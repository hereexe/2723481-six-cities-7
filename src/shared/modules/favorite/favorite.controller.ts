import {Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {inject, injectable} from 'inversify';
import {Controller} from '../../libs/http/controller.js';
import {HttpMethod} from '../../libs/http/route.interface.js';
import {DocumentExistsMiddleware} from '../../libs/http/document-exists.middleware.js';
import {HttpError} from '../../libs/http/http-error.js';
import {PrivateRouteMiddleware} from '../../libs/http/private-route.middleware.js';
import {readObjectId} from '../../libs/http/request-id.js';
import {ValidateObjectIdMiddleware} from '../../libs/http/validate-objectid.middleware.js';
import {Component} from '../../types/component.enum.js';
import {OfferService, OfferView} from '../offer/offer-service.interface.js';
import {createOfferResponse, createOfferSummary} from '../offer/offer.response.js';
import {UserService} from '../user/user-service.interface.js';
import {UserDocument} from '../user/user.entity.js';
import {createUserResponse} from '../user/user.response.js';

@injectable()
export class FavoriteController extends Controller {
  constructor(
    @inject(Component.OfferService) private readonly offers: OfferService,
    @inject(Component.UserService) private readonly users: UserService,
  ) {
    super();
    this.addRoute({
      method: HttpMethod.Get,
      path: '/favorites',
      handler: this.index,
      middlewares: [PrivateRouteMiddleware],
    });
    this.addRoute({
      method: HttpMethod.Put,
      path: '/favorites/:offerId',
      handler: this.create,
      middlewares: [
        PrivateRouteMiddleware,
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offers, 'Предложение', 'offerId'),
      ],
    });
    this.addRoute({
      method: HttpMethod.Remove,
      path: '/favorites/:offerId',
      handler: this.remove,
      middlewares: [
        PrivateRouteMiddleware,
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offers, 'Предложение', 'offerId'),
      ],
    });
  }

  private async index(request: Request, response: Response): Promise<void> {
    const user = request.user as UserDocument;
    const offers = await this.offers.findFavorites(user._id.toString());
    Controller.sendOk(response, offers.map(createOfferSummary));
  }

  private async create(request: Request, response: Response): Promise<void> {
    const offer = await this.setFavorite(request, true);
    const author = await this.users.findById(offer.author.toString());
    if (!author) {
      throw new Error('Автор предложения отсутствует в базе данных.');
    }
    Controller.sendOk(response, createOfferResponse(offer, createUserResponse(request, author)));
  }

  private async remove(request: Request, response: Response): Promise<void> {
    await this.setFavorite(request, false);
    Controller.sendNoContent(response);
  }

  private async setFavorite(request: Request, isFavorite: boolean): Promise<OfferView> {
    const user = request.user as UserDocument;
    const offerId = readObjectId(request.params.offerId);
    const offer = await this.offers.setFavorite(offerId, user._id.toString(), {isFavorite});
    if (!offer) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено.');
    }
    return offer;
  }
}
