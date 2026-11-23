"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = authenticate;
exports.requireAdmin = requireAdmin;
exports.requireSubscriber = requireSubscriber;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = require("../config");
const errors_1 = require("../core/errors");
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
function requireAdmin(allowedRoles) {
    return (req, res, next) => {
        if (!req.user || req.user.type !== 'ADMIN') {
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
    if (!req.user || req.user.type !== 'USER') {
        return next(new errors_1.ForbiddenError('Subscriber access required'));
    }
    next();
}
//# sourceMappingURL=auth.middleware.js.map