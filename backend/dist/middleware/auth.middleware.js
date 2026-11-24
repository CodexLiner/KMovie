"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrincipalType = exports.AdminRole = void 0;
exports.authenticate = authenticate;
exports.optionalAuthenticate = optionalAuthenticate;
exports.requireAdmin = requireAdmin;
exports.requireSubscriber = requireSubscriber;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = require("../config");
const errors_1 = require("../core/errors");
const enums_1 = require("../core/enums");
Object.defineProperty(exports, "AdminRole", { enumerable: true, get: function () { return enums_1.AdminRole; } });
Object.defineProperty(exports, "PrincipalType", { enumerable: true, get: function () { return enums_1.PrincipalType; } });
function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(new errors_1.UnauthorizedError('Missing or malformed Authorization header'));
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jsonwebtoken_1.default.verify(token, config_1.config.jwt.secret);
        req.user = decoded;
        next();
    }
    catch (err) {
        if (err.name === 'TokenExpiredError') {
            return next(new errors_1.UnauthorizedError('Access token expired'));
        }
        return next(new errors_1.UnauthorizedError('Invalid access token'));
    }
}
function optionalAuthenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next();
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jsonwebtoken_1.default.verify(token, config_1.config.jwt.secret);
        req.user = decoded;
    }
    catch {
        // Ignore invalid or expired token for public/optional authentication routes
    }
    next();
}
function requireAdmin(allowedRoles) {
    return (req, res, next) => {
        if (!req.user || req.user.type !== enums_1.PrincipalType.ADMIN) {
            return next(new errors_1.ForbiddenError('Administrative access required'));
        }
        if (allowedRoles && allowedRoles.length > 0) {
            if (!req.user.role || !allowedRoles.includes(req.user.role)) {
                return next(new errors_1.ForbiddenError(`Insufficient permissions. Required role: ${allowedRoles.join(', ')}`));
            }
        }
        next();
    };
}
function requireSubscriber(req, res, next) {
    if (!req.user || req.user.type !== enums_1.PrincipalType.USER) {
        return next(new errors_1.ForbiddenError('Subscriber access required'));
    }
    next();
}
//# sourceMappingURL=auth.middleware.js.map