import {UserDocument} from '../shared/modules/user/user.entity.js';

declare module 'express-serve-static-core' {
  interface Request {
    user?: UserDocument;
  }
}
