import {NextFunction, Request, Response} from 'express';
import {AuthService} from '../../modules/user/auth.service.js';
import {Middleware} from './middleware.interface.js';

export class ParseTokenMiddleware implements Middleware {
  constructor(private readonly auth: AuthService) {}

  public async execute(request: Request, _response: Response, next: NextFunction): Promise<void> {
    // Повторный вход проверяет учётные данные независимо от срока жизни старого токена.
    if (request.method === 'POST' && /^\/users\/login\/?$/i.test(request.path)) {
      return next();
    }
    const user = await this.auth.getOptionalUser(request);
    if (user) {
      request.user = user;
    }
    next();
  }
}
