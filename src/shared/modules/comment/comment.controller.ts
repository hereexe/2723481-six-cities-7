import {plainToInstance} from 'class-transformer';
import {Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {inject, injectable} from 'inversify';
import {Controller} from '../../libs/http/controller.js';
import {HttpError} from '../../libs/http/http-error.js';
import {ValidateDtoMiddleware} from '../../libs/http/validate-dto.middleware.js';
import {ValidateObjectIdMiddleware} from '../../libs/http/validate-objectid.middleware.js';
import {Component} from '../../types/component.enum.js';
import {OfferService} from '../offer/offer-service.interface.js';
import {AuthService} from '../user/auth.service.js';
import {UserService} from '../user/user-service.interface.js';
import {UserDocument} from '../user/user.entity.js';
import {toUserResponse} from '../user/user.response.js';
import {CommentService} from './comment-service.interface.js';
import {toCommentResponse} from './comment.response.js';
import {CreateCommentBodyDto} from './dto/create-comment-body.dto.js';

const bodyOptions = {excludeExtraneousValues: true, exposeUnsetFields: false};

@injectable()
export class CommentController extends Controller {
  constructor(
    @inject(Component.CommentService) private readonly comments: CommentService,
    @inject(Component.OfferService) private readonly offers: OfferService,
    @inject(Component.UserService) private readonly users: UserService,
    @inject(Component.AuthService) private readonly auth: AuthService,
  ) {
    super();
    this.addRoute({
      method: 'get',
      path: '/offers/:offerId/comments',
      handler: this.index,
      middlewares: [new ValidateObjectIdMiddleware('offerId')],
    });
    this.addRoute({
      method: 'post',
      path: '/offers/:offerId/comments',
      handler: this.create,
      middlewares: [
        new ValidateObjectIdMiddleware('offerId'),
        new ValidateDtoMiddleware(CreateCommentBodyDto),
      ],
    });
  }

  private async index(req: Request, res: Response): Promise<void> {
    const {offerId} = req.params;
    if (!await this.offers.findById(offerId)) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено.');
    }

    const comments = await this.comments.findByOfferId(offerId);
    const authorIds = [...new Set(comments.map((comment) => comment.author.toString()))];
    const authors = new Map<string, UserDocument>();

    await Promise.all(authorIds.map(async (authorId) => {
      const author = await this.users.findById(authorId);
      if (!author) {
        throw new Error('Автор комментария отсутствует в базе данных.');
      }
      authors.set(authorId, author);
    }));

    this.ok(
      res,
      comments.map((comment) => {
        const author = authors.get(comment.author.toString());
        if (!author) {
          throw new Error('Автор комментария отсутствует в базе данных.');
        }
        return toCommentResponse(comment, toUserResponse(req, author));
      }),
    );
  }

  private async create(
    req: Request<Record<string, string>, unknown, CreateCommentBodyDto>,
    res: Response,
  ): Promise<void> {
    const author = await this.auth.requireUser(req);
    const offer = await this.offers.findById(req.params.offerId);
    if (!offer) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено.');
    }

    const body = plainToInstance(CreateCommentBodyDto, req.body, bodyOptions);
    const comment = await this.comments.create({...body, offer: offer._id, author: author._id});
    this.created(res, toCommentResponse(comment, toUserResponse(req, author)));
  }
}
