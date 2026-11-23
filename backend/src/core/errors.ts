import { ErrorCode } from './enums';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: ErrorCode | string,
    message: string,
    public readonly details: any = null
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details: any = null) {
    super(400, ErrorCode.VALIDATION_FAILED, message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(401, ErrorCode.UNAUTHORIZED, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Access denied') {
    super(403, ErrorCode.FORBIDDEN, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(404, ErrorCode.RESOURCE_NOT_FOUND, message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'Resource conflict') {
    super(409, ErrorCode.RESOURCE_CONFLICT, message);
  }
}

export class StreamLimitError extends AppError {
  constructor(message: string = 'Concurrent stream limit reached') {
    super(409, ErrorCode.STREAM_LIMIT_EXCEEDED, message);
  }
}

export class UnprocessableEntityError extends AppError {
  constructor(message: string = 'Unprocessable entity', details: any = null) {
    super(422, ErrorCode.UNPROCESSABLE_ENTITY, message, details);
  }
}
