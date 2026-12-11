import {fileURLToPath} from 'node:url';
import {NextFunction, Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {inject, injectable} from 'inversify';
import {mongo} from 'mongoose';
import {Config} from '../../libs/config/config.interface.js';
import {Controller} from '../../libs/http/controller.js';
import {DocumentExistsMiddleware} from '../../libs/http/document-exists.middleware.js';
import {HttpError} from '../../libs/http/http-error.js';
import {PrivateRouteMiddleware} from '../../libs/http/private-route.middleware.js';
import {readObjectId} from '../../libs/http/request-id.js';
import {toResponse} from '../../libs/http/response-object.js';
import {UploadFileMiddleware} from '../../libs/http/upload-file.middleware.js';
import {ValidateDtoMiddleware} from '../../libs/http/validate-dto.middleware.js';
import {ValidateObjectIdMiddleware} from '../../libs/http/validate-objectid.middleware.js';
import {Component} from '../../types/component.enum.js';
import {AuthService} from './auth.service.js';
import {CreateUserDto} from './dto/create-user.dto.js';
import {LoginUserDto} from './dto/login-user.dto.js';
import {UserService} from './user-service.interface.js';
import {UserDocument} from './user.entity.js';
import {LoginResponse, toUserResponse} from './user.response.js';

const DEFAULT_AVATAR = fileURLToPath(new URL('../../../../markup/img/avatar.svg', import.meta.url));

@injectable()
export class UserController extends Controller {
  constructor(
    @inject(Component.Config) private readonly config: Config,
    @inject(Component.UserService) private readonly users: UserService,
    @inject(Component.AuthService) private readonly auth: AuthService,
  ) {
    super();
    this.addRoute({
      method: 'post',
      path: '/users/register',
      handler: this.register,
      middlewares: [
        {execute: this.rejectAuthenticated.bind(this)},
        new ValidateDtoMiddleware(CreateUserDto),
      ],
    });
    this.addRoute({
      method: 'post',
      path: '/users/login',
      handler: this.login,
      middlewares: [new ValidateDtoMiddleware(LoginUserDto)],
    });
    this.addRoute({
      method: 'get',
      path: '/users/login',
      handler: this.checkAuth,
      middlewares: [new PrivateRouteMiddleware()],
    });
    this.addRoute({
      method: 'post',
      path: '/users/:userId/avatar',
      handler: this.uploadAvatar,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('userId'),
        {execute: this.authorizeAvatarUpload.bind(this)},
        new DocumentExistsMiddleware(this.users, 'Пользователь', 'userId'),
        new UploadFileMiddleware(this.config.get('UPLOAD_DIRECTORY'), 'avatar'),
      ],
    });
    this.addRoute({
      method: 'get',
      path: '/users/:userId/avatar',
      handler: this.getAvatar,
      middlewares: [
        new ValidateObjectIdMiddleware('userId'),
        new DocumentExistsMiddleware(this.users, 'Пользователь', 'userId'),
      ],
    });
    this.addRoute({method: 'get', path: '/static/default-avatar.svg', handler: this.getDefaultAvatar});
  }

  private async rejectAuthenticated(req: Request, _res: Response, next: NextFunction): Promise<void> {
    if (req.user) {
      throw new HttpError(StatusCodes.FORBIDDEN, 'Пользователь уже авторизован.');
    }
    next();
  }

  private async register(req: Request<Request['params'], unknown, CreateUserDto>, res: Response): Promise<void> {
    const {name, email, password, type} = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Передайте email и пароль.');
    }
    if (await this.users.findByEmail(email)) {
      throw new HttpError(StatusCodes.CONFLICT, 'Пользователь с таким email уже существует.');
    }

    try {
      const user = await this.users.create({name, email, password, type}, this.config.get('SALT'));
      this.created(res, toUserResponse(req, user));
    } catch (error) {
      if (error instanceof mongo.MongoServerError && error.code === 11000) {
        throw new HttpError(StatusCodes.CONFLICT, 'Пользователь с таким email уже существует.');
      }
      throw error;
    }
  }

  private async login(req: Request<Request['params'], unknown, LoginUserDto>, res: Response): Promise<void> {
    const {user, token} = await this.auth.login(req.body);
    this.ok(res, toResponse(LoginResponse, {token, user: toUserResponse(req, user)}));
  }

  private async checkAuth(req: Request, res: Response): Promise<void> {
    this.ok(res, toUserResponse(req, req.user as UserDocument));
  }

  private async authorizeAvatarUpload(req: Request, _res: Response, next: NextFunction): Promise<void> {
    const user = req.user as UserDocument;
    if (user._id.toString() !== readObjectId(req.params.userId)) {
      throw new HttpError(StatusCodes.FORBIDDEN, 'Изменить аватар может только владелец профиля.');
    }
    next();
  }

  private async uploadAvatar(req: Request, res: Response): Promise<void> {
    if (!req.file) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Передайте файл в поле avatar.');
    }

    const userId = readObjectId(req.params.userId);
    const user = await this.users.updateById(userId, {avatarPath: `/upload/${req.file.filename}`});
    if (!user) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Пользователь не найден.');
    }
    this.ok(res, toUserResponse(req, user));
  }

  private async getAvatar(req: Request, res: Response): Promise<void> {
    const avatar = await this.users.findAvatarById(readObjectId(req.params.userId));
    if (!avatar) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Аватар не найден.');
    }
    res.set('X-Content-Type-Options', 'nosniff').type(avatar.contentType).send(avatar.data);
  }

  private getDefaultAvatar(_req: Request, res: Response): void {
    res.sendFile(DEFAULT_AVATAR);
  }
}
