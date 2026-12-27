import {Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {inject, injectable} from 'inversify';
import {CITY_NAMES} from '../../../types/city.type.js';
import {Controller} from '../../libs/http/controller.js';
import {HttpMethod} from '../../libs/http/route.interface.js';
import {DocumentExistsMiddleware} from '../../libs/http/document-exists.middleware.js';
import {HttpError} from '../../libs/http/http-error.js';
import {PrivateRouteMiddleware} from '../../libs/http/private-route.middleware.js';
import {readObjectId} from '../../libs/http/request-id.js';
import {ValidateDtoMiddleware} from '../../libs/http/validate-dto.middleware.js';
import {ValidateObjectIdMiddleware} from '../../libs/http/validate-objectid.middleware.js';
import {Component} from '../../types/component.enum.js';
import {UserService} from '../user/user-service.interface.js';
import {UserDocument} from '../user/user.entity.js';
import {createUserResponse} from '../user/user.response.js';
import {CreateOfferBody, OfferBodyDto, UpdateOfferBody} from './dto/offer-body.dto.js';
import {OfferService, OfferView} from './offer-service.interface.js';
import {createOfferResponse, createOfferSummary} from './offer.response.js';

@injectable()
export class OfferController extends Controller {
  constructor(
    @inject(Component.OfferService) private readonly offers: OfferService,
    @inject(Component.UserService) private readonly users: UserService,
  ) {
    super();
    this.addRoute({method: HttpMethod.Get, path: '/offers', handler: this.index});
    this.addRoute({
      method: HttpMethod.Post,
      path: '/offers',
      handler: this.create,
      middlewares: [
        PrivateRouteMiddleware,
        new ValidateDtoMiddleware(OfferBodyDto),
      ],
    });
    this.addRoute({
      method: HttpMethod.Get,
      path: '/offers/:offerId',
      handler: this.show,
      middlewares: [
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offers, 'Предложение', 'offerId'),
      ],
    });
    this.addRoute({
      method: HttpMethod.Patch,
      path: '/offers/:offerId',
      handler: this.update,
      middlewares: [
        PrivateRouteMiddleware,
        new ValidateObjectIdMiddleware('offerId'),
        new ValidateDtoMiddleware(OfferBodyDto, {skipUndefinedProperties: true}),
        new DocumentExistsMiddleware(this.offers, 'Предложение', 'offerId'),
      ],
    });
    this.addRoute({
      method: HttpMethod.Remove,
      path: '/offers/:offerId',
      handler: this.remove,
      middlewares: [
        PrivateRouteMiddleware,
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offers, 'Предложение', 'offerId'),
      ],
    });
    this.addRoute({method: HttpMethod.Get, path: '/cities/:cityName/premium', handler: this.premium});
  }

  private async index(request: Request, response: Response): Promise<void> {
    const {limit} = request.query;
    const count = typeof limit === 'string' && /^\d+$/.test(limit) ? Number(limit) : NaN;
    if (limit !== undefined && (!Number.isSafeInteger(count) || count < 1)) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'limit должен быть положительным целым числом.');
    }
    const offers = await this.offers.find(limit === undefined ? undefined : count, request.user?._id.toString());
    Controller.sendOk(response, offers.map(createOfferSummary));
  }

  private async create(request: Request<Request['params'], unknown, CreateOfferBody>, response: Response): Promise<void> {
    const author = request.user as UserDocument;
    const offer = await this.offers.create({...request.body, postDate: new Date(request.body.postDate), author: author._id});
    Controller.sendCreated(response, createOfferResponse({...offer.toObject(), isFavorite: false}, createUserResponse(request, author)));
  }

  private async show(request: Request, response: Response): Promise<void> {
    const offer = await this.findOffer(request, request.user?._id.toString());
    const author = await this.users.findById(offer.author.toString());
    if (!author) {
      throw new Error('Автор предложения отсутствует в базе данных.');
    }
    Controller.sendOk(response, createOfferResponse(offer, createUserResponse(request, author)));
  }

  private async update(request: Request<Request['params'], unknown, UpdateOfferBody>, response: Response): Promise<void> {
    const author = request.user as UserDocument;
    const offer = await this.findOwnedOffer(request, author);
    if (Object.keys(request.body).length === 0) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Не переданы поля для обновления.');
    }
    const {postDate, ...fields} = request.body;
    const changes = postDate === undefined ? fields : {...fields, postDate: new Date(postDate)};
    const updated = await this.offers.updateById(offer._id.toString(), changes);
    if (!updated) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено.');
    }
    Controller.sendOk(response, createOfferResponse({...updated.toObject(), isFavorite: offer.isFavorite}, createUserResponse(request, author)));
  }

  private async remove(request: Request, response: Response): Promise<void> {
    const author = request.user as UserDocument;
    const offer = await this.findOwnedOffer(request, author);
    await this.offers.deleteById(offer._id.toString());
    Controller.sendNoContent(response);
  }

  private async premium(request: Request, response: Response): Promise<void> {
    const {cityName} = request.params;
    if (!CITY_NAMES.includes(cityName)) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Неизвестный город.');
    }
    const offers = await this.offers.findPremiumByCity(cityName, request.user?._id.toString());
    Controller.sendOk(response, offers.map(createOfferSummary));
  }

  private async findOffer(request: Request, userId?: string): Promise<OfferView> {
    const offer = await this.offers.findById(readObjectId(request.params.offerId), userId);
    if (!offer) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено.');
    }
    return offer;
  }

  private async findOwnedOffer(request: Request, author: UserDocument): Promise<OfferView> {
    const offer = await this.findOffer(request, author._id.toString());
    if (!offer.author.equals(author._id)) {
      throw new HttpError(StatusCodes.FORBIDDEN, 'Изменять или удалять предложение может только автор.');
    }
    return offer;
  }
}
