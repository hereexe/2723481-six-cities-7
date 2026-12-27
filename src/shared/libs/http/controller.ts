import {Router, Response} from 'express';
import asyncHandler from 'express-async-handler';
import {StatusCodes} from 'http-status-codes';
import {injectable} from 'inversify';
import {ControllerInterface} from './controller.interface.js';
import {Route} from './route.interface.js';

@injectable()
export abstract class Controller implements ControllerInterface {
  public readonly router = Router();

  protected addRoute<Body>({method, path, handler, middlewares = []}: Route<Body>): void {
    const middlewareHandlers = middlewares.map((item) => asyncHandler(item.execute.bind(item)));
    this.router[method](path, ...middlewareHandlers, asyncHandler(handler.bind(this)));
  }

  protected static sendOk(response: Response, data: unknown): void {
    response.status(StatusCodes.OK).json(data);
  }

  protected static sendCreated(response: Response, data: unknown): void {
    response.status(StatusCodes.CREATED).json(data);
  }

  protected static sendNoContent(response: Response): void {
    response.status(StatusCodes.NO_CONTENT).end();
  }
}
