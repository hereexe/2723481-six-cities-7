import {NextFunction, Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {HttpError} from './http-error.js';

export class PrivateRouteMiddleware {
  public static execute(request: Request, _response: Response, next: NextFunction): void {
    if (!request.user) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Требуется авторизация.');
    }
    next();
  }
}
