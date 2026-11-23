"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UnprocessableEntityError = exports.StreamLimitError = exports.ConflictError = exports.NotFoundError = exports.ForbiddenError = exports.UnauthorizedError = exports.ValidationError = exports.AppError = void 0;
const enums_1 = require("./enums");
class AppError extends Error {
    statusCode;
    code;
    details;
    constructor(statusCode, code, message, details = null) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
        Object.setPrototypeOf(this, new.target.prototype);
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
class ValidationError extends AppError {
    constructor(message, details = null) {
        super(400, enums_1.ErrorCode.VALIDATION_FAILED, message, details);
    }
}
exports.ValidationError = ValidationError;
class UnauthorizedError extends AppError {
    constructor(message = 'Authentication required') {
        super(401, enums_1.ErrorCode.UNAUTHORIZED, message);
    }
}
exports.UnauthorizedError = UnauthorizedError;
class ForbiddenError extends AppError {
    constructor(message = 'Access denied') {
        super(403, enums_1.ErrorCode.FORBIDDEN, message);
    }
}
exports.ForbiddenError = ForbiddenError;
class NotFoundError extends AppError {
    constructor(message = 'Resource not found') {
        super(404, enums_1.ErrorCode.RESOURCE_NOT_FOUND, message);
    }
}
exports.NotFoundError = NotFoundError;
class ConflictError extends AppError {
    constructor(message = 'Resource conflict') {
        super(409, enums_1.ErrorCode.RESOURCE_CONFLICT, message);
    }
}
exports.ConflictError = ConflictError;
class StreamLimitError extends AppError {
    constructor(message = 'Concurrent stream limit reached') {
        super(409, enums_1.ErrorCode.STREAM_LIMIT_EXCEEDED, message);
    }
}
exports.StreamLimitError = StreamLimitError;
class UnprocessableEntityError extends AppError {
    constructor(message = 'Unprocessable entity', details = null) {
        super(422, enums_1.ErrorCode.UNPROCESSABLE_ENTITY, message, details);
    }
}
exports.UnprocessableEntityError = UnprocessableEntityError;
//# sourceMappingURL=errors.js.map