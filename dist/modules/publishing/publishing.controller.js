"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publishingRouter = void 0;
const express_1 = require("express");
const publishing_service_1 = require("./publishing.service");
const response_1 = require("../../core/response");
const validation_middleware_1 = require("../../middleware/validation.middleware");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const enums_1 = require("../../core/enums");
const zod_1 = require("zod");
exports.publishingRouter = (0, express_1.Router)();
exports.publishingRouter.use(auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN]));
const SchedulePublishSchema = zod_1.z.object({
    scheduledAt: zod_1.z.string().datetime(),
});
const UnpublishSchema = zod_1.z.object({
    reason: zod_1.z.string().optional(),
});
// Publish Immediately
exports.publishingRouter.post('/:id/publish', async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await publishing_service_1.PublishingService.publishNow(req.user.sub, req.params.id, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Schedule Future Publishing
exports.publishingRouter.post('/:id/schedule', (0, validation_middleware_1.validate)(SchedulePublishSchema), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await publishing_service_1.PublishingService.schedulePublish(req.user.sub, req.params.id, new Date(req.body.scheduledAt), ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Unpublish Immediately
exports.publishingRouter.post('/:id/unpublish', (0, validation_middleware_1.validate)(UnpublishSchema), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await publishing_service_1.PublishingService.unpublishNow(req.user.sub, req.params.id, req.body.reason, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Archive Movie
exports.publishingRouter.post('/:id/archive', async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await publishing_service_1.PublishingService.archiveMovie(req.user.sub, req.params.id, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Restore Movie from Archive
exports.publishingRouter.post('/:id/restore', async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await publishing_service_1.PublishingService.restoreMovie(req.user.sub, req.params.id, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
//# sourceMappingURL=publishing.controller.js.map