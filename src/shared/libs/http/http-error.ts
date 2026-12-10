import {StatusCodes} from 'http-status-codes';

export type ValidationErrorDetail = {
  field: string;
  message: string;
};

export class HttpError extends Error {
  constructor(
    public readonly status: StatusCodes,
    message: string,
    public readonly details?: ValidationErrorDetail[],
  ) {
    super(message);
  }
}
