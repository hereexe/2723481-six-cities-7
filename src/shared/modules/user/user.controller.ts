import {rm} from 'node:fs/promises';
import {basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {NextFunction, Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {inject, injectable} from 'inversify';
import {mongo} from 'mongoose';
import {Config} from '../../libs/config/config.interface.js';
import {Controller} from '../../libs/http/controller.js';
import {HttpMethod} from '../../libs/http/route.interface.js';
import {DocumentExistsMiddleware} from '../../libs/http/document-exists.middleware.js';
import {HttpError} from '../../libs/http/http-error.js';
import {PrivateRouteMiddleware} from '../../libs/http/private-route.middleware.js';
import {readObjectId} from '../../libs/http/request-id.js';
import {createResponse} from '../../libs/http/response-object.js';
import {UploadFileMiddleware} from '../../libs/http/upload-file.middleware.js';
import {ValidateDtoMiddleware} from '../../libs/http/validate-dto.middleware.js';
import {ValidateObjectIdMiddleware} from '../../libs/http/validate-objectid.middleware.js';
import {Component} from '../../types/component.enum.js';
import {AuthService} from './auth.service.js';
import {CreateUserDto} from './dto/create-user.dto.js';
import {LoginUserDto} from './dto/login-user.dto.js';
import {UserService} from './user-service.interface.js';
import {UserDocument} from './user.entity.js';
import {LoginResponse, createUserResponse} from './user.response.js';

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
      method: HttpMethod.Post,
      path: '/users/register',
      handler: this.register,
      middlewares: [
        {execute: UserController.rejectAuthenticated},
        new ValidateDtoMiddleware(CreateUserDto),
      ],
    });
    this.addRoute({
      method: HttpMethod.Post,
      path: '/users/login',
      handler: this.login,
      middlewares: [new ValidateDtoMiddleware(LoginUserDto)],
    });
    this.addRoute({
      method: HttpMethod.Get,
      path: '/users/login',
      handler: UserController.checkAuth,
      middlewares: [PrivateRouteMiddleware],
    });
    this.addRoute({
      method: HttpMethod.Post,
      path: '/users/:userId/avatar',
      handler: this.uploadAvatar,
      middlewares: [
        PrivateRouteMiddleware,
        new ValidateObjectIdMiddleware('userId'),
        {execute: UserController.authorizeAvatarUpload},
        new DocumentExistsMiddleware(this.users, 'Пользователь', 'userId'),
        new UploadFileMiddleware(this.config.get('UPLOAD_DIRECTORY'), 'avatar'),
      ],
    });
    this.addRoute({
      method: HttpMethod.Get,
      path: '/users/:userId/avatar',
      handler: this.getAvatar,
      middlewares: [
        new ValidateObjectIdMiddleware('userId'),
      ],
    });
    this.addRoute({method: HttpMethod.Get, path: '/static/default-avatar.svg', handler: UserController.getDefaultAvatar});
  }

  private static rejectAuthenticated(request: Request, _response: Response, next: NextFunction): void {
    if (request.user) {
      throw new HttpError(StatusCodes.FORBIDDEN, 'Пользователь уже авторизован.');
    }
    next();
  }

  private async register(request: Request<Request['params'], unknown, CreateUserDto>, response: Response): Promise<void> {
    const {name, email, password, type} = request.body;
    if (typeof email !== 'string' || typeof password !== 'string') {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Передайте email и пароль.');
    }
    if (await this.users.findByEmail(email)) {
      throw new HttpError(StatusCodes.CONFLICT, 'Пользователь с таким email уже существует.');
    }

    try {
      const user = await this.users.create({name, email, password, type}, this.config.get('SALT'));
      Controller.sendCreated(response, createUserResponse(request, user));
    } catch (error) {
      if (error instanceof mongo.MongoServerError && error.code === 11000) {
        throw new HttpError(StatusCodes.CONFLICT, 'Пользователь с таким email уже существует.');
      }
      throw error;
    }
  }

  private async login(request: Request<Request['params'], unknown, LoginUserDto>, response: Response): Promise<void> {
    const {user, token} = await this.auth.login(request.body);
    Controller.sendOk(response, createResponse(LoginResponse, {token, user: createUserResponse(request, user)}));
  }

  private static checkAuth(request: Request, response: Response): void {
    Controller.sendOk(response, createUserResponse(request, request.user as UserDocument));
  }

  private static authorizeAvatarUpload(request: Request, _response: Response, next: NextFunction): void {
    const user = request.user as UserDocument;
    if (user._id.toString() !== readObjectId(request.params.userId)) {
      throw new HttpError(StatusCodes.FORBIDDEN, 'Изменить аватар может только владелец профиля.');
    }
    next();
  }

  private async uploadAvatar(request: Request, response: Response): Promise<void> {
    if (!request.file) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Передайте файл в поле avatar.');
    }

    const userId = readObjectId(request.params.userId);
    let user: UserDocument | null;
    try {
      user = await this.users.updateById(userId, {avatarPath: `/upload/${request.file.filename}`});
      if (!user) {
        throw new HttpError(StatusCodes.NOT_FOUND, 'Пользователь не найден.');
      }
    } catch (error) {
      await rm(request.file.path, {force: true});
      throw error;
    }
    Controller.sendOk(response, createUserResponse(request, user));
  }

  private async getAvatar(request: Request, response: Response): Promise<void> {
    const user = await this.users.findById(readObjectId(request.params.userId));
    if (!user) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Пользователь не найден.');
    }
    const {avatarPath} = user;
    if (avatarPath?.startsWith('/upload/')) {
      response.set('X-Content-Type-Options', 'nosniff').sendFile(basename(avatarPath), {root: this.config.get('UPLOAD_DIRECTORY')});
      return;
    }
    if (avatarPath && /^https?:\/\//i.test(avatarPath)) {
      response.redirect(avatarPath);
      return;
    }
    UserController.getDefaultAvatar(request, response);
  }

  private static getDefaultAvatar(_request: Request, response: Response): void {
    response.sendFile(DEFAULT_AVATAR);
  }
}
