import {ClassConstructor, plainToInstance} from 'class-transformer';
import {validate, ValidationError} from 'class-validator';
import {NextFunction, Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {HttpError, ValidationErrorDetail} from './http-error.js';
import {Middleware} from './middleware.interface.js';

function collectErrors(errors: ValidationError[], parentPath = ''): ValidationErrorDetail[] {
  const details: ValidationErrorDetail[] = [];
  for (const error of errors) {
    const field = parentPath ? `${parentPath}.${error.property}` : error.property;
    if (error.constraints) {
      for (const message of Object.values(error.constraints)) {
        details.push({field, message});
      }
    }
    if (error.children?.length) {
      details.push(...collectErrors(error.children, field));
    }
  }
  return details;
}

export class ValidateDtoMiddleware implements Middleware {
  constructor(private readonly dto: ClassConstructor<object>) {}

  public async execute(req: Request, _res: Response, next: NextFunction): Promise<void> {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Тело запроса должно быть JSON-объектом.');
    }

    const dtoInstance = plainToInstance(this.dto, req.body, {
      excludeExtraneousValues: true,
      exposeUnsetFields: false,
    });
    const errors = await validate(dtoInstance);
    if (errors.length > 0) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Ошибка валидации запроса.', collectErrors(errors));
    }

    next();
  }
}
