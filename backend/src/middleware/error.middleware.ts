import { Request, Response, NextFunction } from 'express';
import { AppError } from '../core/errors';
import { ResponseUtil } from '../core/response';
import { logger } from '../core/logger';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (err instanceof AppError) {
    logger.warn(`Handled error [${err.code}] on ${req.method} ${req.originalUrl}: ${err.message}`);
    return ResponseUtil.error(res, err.statusCode, err.code, err.message, err.details);
  }

  logger.error(`Unhandled error on ${req.method} ${req.originalUrl}:`, err);

  const message = process.env.NODE_ENV === 'production' ? 'An unexpected server error occurred' : err.message;
  return ResponseUtil.error(
    res,
    500,
    'INTERNAL_SERVER_ERROR',
    message,
    process.env.NODE_ENV !== 'production' ? err.stack : undefined
  );
}

