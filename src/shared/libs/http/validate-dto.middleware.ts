import {ClassConstructor, plainToInstance} from 'class-transformer';
import {validate, ValidationError, ValidatorOptions} from 'class-validator';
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
  constructor(
    private readonly dto: ClassConstructor<object>,
    private readonly options: ValidatorOptions = {},
  ) {}

  public async execute(request: Request, _response: Response, next: NextFunction): Promise<void> {
    if (!request.body || typeof request.body !== 'object' || Array.isArray(request.body)) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Тело запроса должно быть JSON-объектом.');
    }

    const dtoInstance = plainToInstance(this.dto, request.body, {exposeUnsetFields: false});
    const errors = await validate(dtoInstance, {...this.options, whitelist: true, forbidNonWhitelisted: true});
    if (errors.length > 0) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Ошибка валидации запроса.', collectErrors(errors));
    }

    request.body = dtoInstance;
    next();
  }
}
