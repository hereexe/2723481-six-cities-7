import {mkdir, open, rename, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {NextFunction, Request, Response} from 'express';
import {StatusCodes} from 'http-status-codes';
import {extension} from 'mime-types';
import multer, {diskStorage, MulterError} from 'multer';
import {nanoid} from 'nanoid';
import {HttpError} from './http-error.js';
import {Middleware} from './middleware.interface.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const IMAGE_SIGNATURES = new Map([
  ['image/jpeg', {start: Buffer.from('ffd8ff', 'hex'), end: Buffer.from('ffd9', 'hex')}],
  ['image/png', {start: Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'), end: Buffer.from('49454e44ae426082', 'hex')}],
]);
const IMAGE_ERROR = 'Поддерживаются только изображения JPEG и PNG.';

async function hasImageSignature(file: Express.Multer.File): Promise<boolean> {
  const signature = IMAGE_SIGNATURES.get(file.mimetype);
  if (!signature || file.size <= signature.start.length + signature.end.length) {
    return false;
  }

  const handle = await open(file.path, 'r');
  try {
    const start = Buffer.alloc(signature.start.length);
    const end = Buffer.alloc(signature.end.length);
    await handle.read(start, 0, start.length, 0);
    await handle.read(end, 0, end.length, file.size - end.length);
    return start.equals(signature.start) && end.equals(signature.end);
  } finally {
    await handle.close();
  }
}

export class UploadFileMiddleware implements Middleware {
  constructor(
    private readonly uploadDirectory: string,
    private readonly fieldName: string,
  ) {}

  public async execute(request: Request, response: Response, next: NextFunction): Promise<void> {
    await mkdir(this.uploadDirectory, {recursive: true});
    await this.receiveFile(request, response);
    const file = request.file;
    if (!file) {
      throw new HttpError(StatusCodes.BAD_REQUEST, `Передайте файл в поле ${this.fieldName}.`);
    }

    // До проверки файл скрыт от express.static.
    try {
      if (!await hasImageSignature(file)) {
        throw new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, IMAGE_ERROR);
      }
      const filename = `${nanoid()}.${extension(file.mimetype)}`;
      const path = join(this.uploadDirectory, filename);
      await rename(file.path, path);
      file.filename = filename;
      file.path = path;
    } catch (error) {
      await rm(file.path, {force: true});
      throw error;
    }
    next();
  }

  private receiveFile(request: Request, response: Response): Promise<void> {
    const upload = multer({
      storage: diskStorage({
        destination: this.uploadDirectory,
        filename: (_request, _file, callback) => callback(null, `.${nanoid()}`),
      }),
      limits: {fileSize: MAX_FILE_SIZE, files: 1, fields: 0},
      fileFilter: (_request, file, callback) => {
        if (!IMAGE_SIGNATURES.has(file.mimetype)) {
          return callback(new HttpError(StatusCodes.UNSUPPORTED_MEDIA_TYPE, IMAGE_ERROR));
        }
        callback(null, true);
      },
    }).single(this.fieldName);

    return new Promise((resolve, reject) => {
      upload(request, response, (error?: unknown) => {
        if (!error) {
          return resolve();
        }
        if (error instanceof HttpError) {
          return reject(error);
        }
        const status = error instanceof MulterError && error.code === 'LIMIT_FILE_SIZE'
          ? StatusCodes.REQUEST_TOO_LONG
          : StatusCodes.BAD_REQUEST;
        reject(new HttpError(status, 'Ожидается один файл размером до 5 МБ.'));
      });
    });
  }
}
