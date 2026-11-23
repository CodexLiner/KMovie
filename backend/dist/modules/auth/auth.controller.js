"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const auth_service_1 = require("./auth.service");
const response_1 = require("../../core/response");
const validation_middleware_1 = require("../../middleware/validation.middleware");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const auth_dto_1 = require("./auth.dto");
const enums_1 = require("../../core/enums");
exports.authRouter = (0, express_1.Router)();
// --- Admin Authentication Routes ---
exports.authRouter.post('/admin/login', (0, validation_middleware_1.validate)(auth_dto_1.AdminLoginSchema), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await auth_service_1.AuthService.adminLogin(req.body.email, req.body.password, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// --- User Registration & Login ---
exports.authRouter.post('/user/register', (0, validation_middleware_1.validate)(auth_dto_1.UserRegisterSchema), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await auth_service_1.AuthService.userRegister({
            ...req.body,
            ipAddress: ip,
        });
        return response_1.ResponseUtil.success(res, result, 201);
    }
    catch (err) {
        next(err);
    }
});
exports.authRouter.post('/user/login', (0, validation_middleware_1.validate)(auth_dto_1.UserLoginSchema), async (req, res, next) => {
    try {
        const result = await auth_service_1.AuthService.userLogin(req.body);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// --- Token Refresh ---
exports.authRouter.post('/token/refresh', (0, validation_middleware_1.validate)(auth_dto_1.TokenRefreshSchema), async (req, res, next) => {
    try {
        const result = await auth_service_1.AuthService.refreshToken(req.body.refreshToken, req.body.deviceId);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// --- User Logout ---
exports.authRouter.post('/logout', auth_middleware_1.authenticate, async (req, res, next) => {
    try {
        const deviceId = req.user?.deviceId || (req.user?.type === 'ADMIN' ? 'admin-portal' : 'default');
        await auth_service_1.AuthService.logout(req.user.sub, deviceId);
        return response_1.ResponseUtil.success(res, { message: 'Successfully logged out' }, 200);
    }
    catch (err) {
        next(err);
    }
});
// --- Admin Audit Logs Listing ---
exports.authRouter.get('/admin/audit-logs', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN]), async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 20;
        const result = await auth_service_1.AuthService.listAdminAuditLogs({
            adminId: req.query.adminId,
            entityType: req.query.entityType,
            entityId: req.query.entityId,
            page,
            limit,
        });
        return response_1.ResponseUtil.success(res, result.items, 200, result.meta);
    }
    catch (err) {
        next(err);
    }
});
// --- User Management (Admin Only) ---
exports.authRouter.get('/admin/users', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN]), async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 20;
        const search = req.query.search;
        const result = await auth_service_1.AuthService.listUsers(page, limit, search);
        return response_1.ResponseUtil.success(res, result.users, 200, result.meta);
    }
    catch (err) {
        next(err);
    }
});
exports.authRouter.patch('/admin/users/:id/status', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN]), (0, validation_middleware_1.validate)(auth_dto_1.UserStatusUpdateSchema), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await auth_service_1.AuthService.updateUserStatus(req.user.sub, req.params.id, req.body.status, req.body.reason, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
//# sourceMappingURL=auth.controller.js.map