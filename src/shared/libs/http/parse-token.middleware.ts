import {NextFunction, Request, Response} from 'express';
import {AuthService} from '../../modules/user/auth.service.js';
import {Middleware} from './middleware.interface.js';

export class ParseTokenMiddleware implements Middleware {
  constructor(private readonly auth: AuthService) {}

  public async execute(req: Request, _res: Response, next: NextFunction): Promise<void> {
    const user = await this.auth.optionalUser(req);
    if (user) {
      req.user = user;
    }
    next();
  }
}
