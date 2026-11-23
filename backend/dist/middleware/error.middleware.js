"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
const errors_1 = require("../core/errors");
const response_1 = require("../core/response");
const logger_1 = require("../core/logger");
function errorHandler(err, req, res, next) {
    if (err instanceof errors_1.AppError) {
        logger_1.logger.warn(`Handled error [${err.code}] on ${req.method} ${req.originalUrl}: ${err.message}`);
        return response_1.ResponseUtil.error(res, err.statusCode, err.code, err.message, err.details);
    }
    logger_1.logger.error(`Unhandled error on ${req.method} ${req.originalUrl}:`, err);
    const message = process.env.NODE_ENV === 'production' ? 'An unexpected server error occurred' : err.message;
    return response_1.ResponseUtil.error(res, 500, 'INTERNAL_SERVER_ERROR', message, process.env.NODE_ENV !== 'production' ? err.stack : undefined);
}
//# sourceMappingURL=error.middleware.js.map