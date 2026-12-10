import {NextFunction, Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {HttpError} from './http-error.js';
import {Middleware} from './middleware.interface.js';

export class PrivateRouteMiddleware implements Middleware {
  public async execute(req: Request, _res: Response, next: NextFunction): Promise<void> {
    if (!req.user) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Требуется авторизация.');
    }
    next();
  }
}
