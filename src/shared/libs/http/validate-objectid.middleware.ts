import {NextFunction, Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {isObjectIdOrHexString} from 'mongoose';
import {HttpError} from './http-error.js';
import {Middleware} from './middleware.interface.js';

export class ValidateObjectIdMiddleware implements Middleware {
  constructor(private readonly param: string) {}

  public execute({params}: Request, _response: Response, next: NextFunction): void {
    const objectId = params[this.param];
    if (typeof objectId === 'string' && isObjectIdOrHexString(objectId) && /^[0-9a-fA-F]{24}$/.test(objectId)) {
      return next();
    }
    throw new HttpError(StatusCodes.BAD_REQUEST, `Некорректный идентификатор ${this.param}.`);
  }
}
