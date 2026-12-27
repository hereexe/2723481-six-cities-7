import {STATUS_CODES} from 'node:http';
import {ErrorRequestHandler} from 'express';
import {StatusCodes} from 'http-status-codes';
import {inject, injectable} from 'inversify';
import {Error as MongooseError} from 'mongoose';
import {Component} from '../../types/component.enum.js';
import {Logger} from '../logger/logger.interface.js';
import {HttpError} from './http-error.js';

@injectable()
export class ExceptionFilter {
  constructor(@inject(Component.Logger) private readonly logger: Logger) {}

  public readonly handleError: ErrorRequestHandler = (error: unknown, request, response, next) => {
    const requestLabel = `${request.method} ${request.path}`;
    const status = ExceptionFilter.getClientStatus(error);

    if (status !== undefined) {
      const message = error instanceof HttpError ? error.message : STATUS_CODES[status] ?? 'Ошибка запроса.';
      this.logger.warn(`${requestLabel} — ${status}: ${message}`);
      if (response.headersSent) {
        return next(error);
      }
      const details = error instanceof HttpError ? error.details : undefined;
      response.status(status).json(details ? {message, details} : {message});
      return;
    }

    this.logger.error(`${requestLabel} — внутренняя ошибка сервера.`, error instanceof Error ? error : undefined);
    if (response.headersSent) {
      return next(error);
    }
    response.status(StatusCodes.INTERNAL_SERVER_ERROR).json({message: 'Внутренняя ошибка сервера.'});
  };

  private static getClientStatus(error: unknown): number | undefined {
    if (error instanceof HttpError) {
      return error.status;
    }
    if (error instanceof MongooseError.ValidationError || error instanceof MongooseError.CastError) {
      return StatusCodes.BAD_REQUEST;
    }
    const status = (error as {status?: unknown} | null)?.status;
    return typeof status === 'number' && status >= StatusCodes.BAD_REQUEST
      && status < StatusCodes.INTERNAL_SERVER_ERROR && Number.isInteger(status) ? status : undefined;
  }
}
