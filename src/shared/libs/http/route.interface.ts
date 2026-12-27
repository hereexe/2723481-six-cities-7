import {RequestHandler} from 'express';
import {Middleware} from './middleware.interface.js';

export enum HttpMethod {
  Get = 'get',
  Post = 'post',
  Patch = 'patch',
  Remove = 'delete',
  Put = 'put',
}

export interface Route<Body> {
  method: HttpMethod;
  path: string;
  handler: RequestHandler<Record<string, string>, unknown, Body>;
  middlewares?: Middleware[];
}
