"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadRouter = void 0;
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const upload_service_1 = require("./upload.service");
const response_1 = require("../../core/response");
const validation_middleware_1 = require("../../middleware/validation.middleware");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const upload_dto_1 = require("./upload.dto");
const enums_1 = require("../../core/enums");
const memoryUpload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 100 * 1024 * 1024 }, // Max 100MB per chunk
});
exports.uploadRouter = (0, express_1.Router)();
exports.uploadRouter.use(auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR, enums_1.AdminRole.UPLOADER]));
// Initiate Multipart Upload
exports.uploadRouter.post('/initiate', (0, validation_middleware_1.validate)(upload_dto_1.InitiateUploadSchema), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await upload_service_1.UploadService.initiateUpload(req.user.sub, req.body, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 201);
    }
    catch (err) {
        next(err);
    }
});
// Upload Part Chunk
exports.uploadRouter.put('/:id/part/:partNumber', memoryUpload.single('chunk'), async (req, res, next) => {
    try {
        const partNumber = parseInt(req.params.partNumber, 10);
        let buffer;
        if (req.file) {
            buffer = req.file.buffer;
        }
        else if (req.body && Buffer.isBuffer(req.body)) {
            buffer = req.body;
        }
        else {
            if (req.readableEnded) {
                return response_1.ResponseUtil.error(res, 400, 'BAD_REQUEST', 'No binary chunk data received or stream already consumed');
            }
            // Collect raw body stream if sent as application/octet-stream
            buffer = await new Promise((resolve, reject) => {
                const chunks = [];
                req.on('data', (c) => chunks.push(c));
                req.on('end', () => resolve(Buffer.concat(chunks)));
                req.on('error', reject);
            });
        }
        const result = await upload_service_1.UploadService.uploadPart(req.params.id, partNumber, buffer);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Check Progress
exports.uploadRouter.get('/:id/progress', async (req, res, next) => {
    try {
        const result = await upload_service_1.UploadService.getUploadProgress(req.params.id);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Complete Upload
exports.uploadRouter.post('/:id/complete', (0, validation_middleware_1.validate)(upload_dto_1.CompleteUploadSchema), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await upload_service_1.UploadService.completeUpload(req.user.sub, req.params.id, req.body.expectedSha256, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 202);
    }
    catch (err) {
        next(err);
    }
});
// Cancel Upload
exports.uploadRouter.post('/:id/cancel', async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await upload_service_1.UploadService.cancelUpload(req.user.sub, req.params.id, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
//# sourceMappingURL=upload.controller.js.map