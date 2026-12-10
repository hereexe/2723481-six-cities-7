import {mkdirSync} from 'node:fs';
import {NextFunction, Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {extension} from 'mime-types';
import multer, {diskStorage, MulterError} from 'multer';
import {nanoid} from 'nanoid';
import {HttpError} from './http-error.js';
import {Middleware} from './middleware.interface.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png']);

export class UploadFileMiddleware implements Middleware {
  constructor(
    private readonly uploadDirectory: string,
    private readonly fieldName: string,
  ) {}

  public execute(req: Request, res: Response, next: NextFunction): void {
    const storage = diskStorage({
      destination: (_req, _file, callback) => {
        mkdirSync(this.uploadDirectory, {recursive: true});
        callback(null, this.uploadDirectory);
      },
      filename: (_req, file, callback) => {
        const fileExtension = extension(file.mimetype);
        const filename = nanoid();
        callback(null, fileExtension ? `${filename}.${fileExtension}` : filename);
      },
    });

    const uploadSingleFileMiddleware = multer({
      storage,
      limits: {fileSize: MAX_FILE_SIZE, files: 1, fields: 0},
      fileFilter: (_req, file, callback) => {
        if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
          callback(new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, 'Поддерживаются изображения JPEG и PNG.'));
          return;
        }
        callback(null, true);
      },
    }).single(this.fieldName);

    uploadSingleFileMiddleware(req, res, (error?: unknown) => {
      if (!error) {
        return next();
      }
      if (error instanceof HttpError) {
        return next(error);
      }
      const status = error instanceof MulterError && error.code === 'LIMIT_FILE_SIZE'
        ? StatusCodes.REQUEST_TOO_LONG
        : StatusCodes.BAD_REQUEST;
      next(new HttpError(status, 'Не удалось загрузить аватар. Ожидается один файл размером до 5 МБ.'));
    });
  }
}
