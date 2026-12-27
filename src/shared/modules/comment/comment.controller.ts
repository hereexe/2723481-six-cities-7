import {Request, Response} from 'express';
import {inject, injectable} from 'inversify';
import {Types} from 'mongoose';
import {Controller} from '../../libs/http/controller.js';
import {HttpMethod} from '../../libs/http/route.interface.js';
import {DocumentExistsMiddleware} from '../../libs/http/document-exists.middleware.js';
import {PrivateRouteMiddleware} from '../../libs/http/private-route.middleware.js';
import {ValidateDtoMiddleware} from '../../libs/http/validate-dto.middleware.js';
import {ValidateObjectIdMiddleware} from '../../libs/http/validate-objectid.middleware.js';
import {Component} from '../../types/component.enum.js';
import {OfferService} from '../offer/offer-service.interface.js';
import {UserDocument} from '../user/user.entity.js';
import {createUserResponse} from '../user/user.response.js';
import {CommentService} from './comment-service.interface.js';
import {createCommentResponse} from './comment.response.js';
import {CreateCommentBodyDto} from './dto/create-comment-body.dto.js';

@injectable()
export class CommentController extends Controller {
  constructor(
    @inject(Component.CommentService) private readonly comments: CommentService,
    @inject(Component.OfferService) private readonly offers: OfferService,
  ) {
    super();
    this.addRoute({
      method: HttpMethod.Get,
      path: '/offers/:offerId/comments',
      handler: this.index,
      middlewares: [
        new ValidateObjectIdMiddleware('offerId'),
        new DocumentExistsMiddleware(this.offers, 'Предложение', 'offerId'),
      ],
    });
    this.addRoute({
      method: HttpMethod.Post,
      path: '/offers/:offerId/comments',
      handler: this.create,
      middlewares: [
        PrivateRouteMiddleware,
        new ValidateObjectIdMiddleware('offerId'),
        new ValidateDtoMiddleware(CreateCommentBodyDto),
        new DocumentExistsMiddleware(this.offers, 'Предложение', 'offerId'),
      ],
    });
  }

  private async index(request: Request, response: Response): Promise<void> {
    const {offerId} = request.params;
    const comments = await this.comments.findByOfferId(offerId);
    Controller.sendOk(
      response,
      comments.map((comment) => {
        if (!comment.author) {
          throw new Error('Автор комментария отсутствует в базе данных.');
        }
        return createCommentResponse(comment, createUserResponse(request, comment.author));
      }),
    );
  }

  private async create(
    request: Request<Record<string, string>, unknown, CreateCommentBodyDto>,
    response: Response,
  ): Promise<void> {
    const author = request.user as UserDocument;
    const comment = await this.comments.create({
      ...request.body,
      offer: new Types.ObjectId(request.params.offerId),
      author: author._id,
    });
    Controller.sendCreated(response, createCommentResponse(comment, createUserResponse(request, author)));
  }
}
