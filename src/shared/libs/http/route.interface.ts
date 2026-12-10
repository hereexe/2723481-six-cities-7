import {RequestHandler} from 'express';
import {Middleware} from './middleware.interface.js';

export interface Route<Body> {
  method: 'get' | 'post' | 'patch' | 'delete' | 'put';
  path: string;
  handler: RequestHandler<Record<string, string>, unknown, Body>;
  middlewares?: Middleware[];
}
