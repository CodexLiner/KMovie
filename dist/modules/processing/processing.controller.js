"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processingRouter = void 0;
const express_1 = require("express");
const processing_service_1 = require("./processing.service");
const response_1 = require("../../core/response");
const auth_middleware_1 = require("../../middleware/auth.middleware");
exports.processingRouter = (0, express_1.Router)();
exports.processingRouter.use(auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)(['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'UPLOADER']));
// Get Job Status & Logs
exports.processingRouter.get('/:id', async (req, res, next) => {
    try {
        const job = await processing_service_1.VideoProcessService.getJobStatus(req.params.id);
        return response_1.ResponseUtil.success(res, job, 200);
    }
    catch (err) {
        next(err);
    }
});
// Retry Failed Processing Job
exports.processingRouter.post('/:id/retry', async (req, res, next) => {
    try {
        const result = await processing_service_1.VideoProcessService.retryJob(req.params.id);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Cancel Processing Job
exports.processingRouter.post('/:id/cancel', async (req, res, next) => {
    try {
        const result = await processing_service_1.VideoProcessService.cancelJob(req.params.id);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
//# sourceMappingURL=processing.controller.js.map