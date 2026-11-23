"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResponseUtil = void 0;
class ResponseUtil {
    static success(res, data, statusCode = 200, meta) {
        const body = {
            success: true,
            data,
            ...(meta ? { meta } : {}),
            timestamp: new Date().toISOString(),
        };
        return res.status(statusCode).json(body);
    }
    static error(res, statusCode, code, message, details) {
        const body = {
            success: false,
            error: {
                code,
                message,
                details: details || null,
            },
            timestamp: new Date().toISOString(),
        };
        return res.status(statusCode).json(body);
    }
}
exports.ResponseUtil = ResponseUtil;
//# sourceMappingURL=response.js.map