/**
 * An error a route deliberately raised, carrying the status it should become.
 *
 * Anything else that reaches the error handler is treated as a 500 and has its
 * message withheld in production, because an unplanned throw is as likely to
 * be a driver message naming a column as it is to be useful to the caller.
 */
export class AppError extends Error {
  readonly statusCode: number;
  readonly details?: unknown;

  constructor(message: string, statusCode = 500, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    Error.captureStackTrace?.(this, AppError);
  }

  /** 4xx messages are written for the caller; 5xx are not. */
  get expose(): boolean {
    return this.statusCode < 500;
  }
}

export const badRequest = (message: string, details?: unknown): AppError =>
  new AppError(message, 400, details);

export const unauthorised = (message = 'Unauthorized'): AppError =>
  new AppError(message, 401);

export const forbidden = (message = 'Forbidden'): AppError =>
  new AppError(message, 403);

export const notFound = (message = 'Not found'): AppError =>
  new AppError(message, 404);

export const conflict = (message: string, details?: unknown): AppError =>
  new AppError(message, 409, details);
