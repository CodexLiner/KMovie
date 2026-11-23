"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.playbackRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const playback_service_1 = require("./playback.service");
const storage_service_1 = require("../storage/storage.service");
const response_1 = require("../../core/response");
const validation_middleware_1 = require("../../middleware/validation.middleware");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const enums_1 = require("../../core/enums");
const errors_1 = require("../../core/errors");
exports.playbackRouter = (0, express_1.Router)();
const CreateSessionSchema = zod_1.z.object({
    movieId: zod_1.z.string().uuid(),
    deviceId: zod_1.z.string().min(3),
});
const HeartbeatSchema = zod_1.z.object({
    sessionToken: zod_1.z.string().min(10),
    currentPositionSeconds: zod_1.z.number().int().nonnegative(),
    durationDeltaSeconds: zod_1.z.number().int().nonnegative().default(30),
});
// 1. Create Playback Session
exports.playbackRouter.post('/session', auth_middleware_1.authenticate, (0, validation_middleware_1.validate)(CreateSessionSchema), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await playback_service_1.PlaybackService.createSession(req.user.sub, req.body.movieId, req.body.deviceId, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// 1b. Create Admin Playback Preview Session (Secure Admin Preview for Published & Unpublished Movies)
exports.playbackRouter.post('/admin/preview-session', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR, enums_1.AdminRole.UPLOADER]), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await playback_service_1.PlaybackService.createAdminPreviewSession(req.user.sub, req.body.movieId, req.body.deviceId || 'admin_preview_device', ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// 2. Stream Master Playlist (m3u8)
exports.playbackRouter.get('/stream/:sessionToken/master.m3u8', async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const playlist = await playback_service_1.PlaybackService.getMasterPlaylist(req.params.sessionToken, ip);
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
        res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
        return res.status(200).send(playlist);
    }
    catch (err) {
        next(err);
    }
});
// 3. Stream Variant Playlist (1080p, 720p, audio_0, etc.)
exports.playbackRouter.get('/stream/:sessionToken/:rendition/index.m3u8', async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const playlist = await playback_service_1.PlaybackService.getVariantPlaylist(req.params.sessionToken, req.params.rendition, ip);
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
        res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
        return res.status(200).send(playlist);
    }
    catch (err) {
        next(err);
    }
});
// 3b. Stream Subtitle Playlist (RFC 8216 WebVTT Media Playlist)
exports.playbackRouter.get('/stream/:sessionToken/subtitles/:subtitleId/index.m3u8', async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const playlist = await playback_service_1.PlaybackService.getSubtitlePlaylist(req.params.sessionToken, req.params.subtitleId, ip);
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
        res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
        return res.status(200).send(playlist);
    }
    catch (err) {
        next(err);
    }
});
// 4. Stream Encrypted Video Segments (.ts)
exports.playbackRouter.get('/stream/:sessionToken/:rendition/:segment', async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const session = await playback_service_1.PlaybackService.validateActiveSession(req.params.sessionToken, ip);
        const segmentStorageKey = `hls/${session.movie_id}/${req.params.rendition}/${req.params.segment}`;
        if (!(await storage_service_1.StorageService.fileExists(segmentStorageKey))) {
            throw new errors_1.NotFoundError('Segment not found');
        }
        res.setHeader('Content-Type', 'video/mp2t');
        res.setHeader('Cache-Control', 'private, max-age=86400, immutable');
        const stream = storage_service_1.StorageService.getReadStream(segmentStorageKey);
        if (!stream) {
            throw new errors_1.NotFoundError('Failed to read segment');
        }
        return stream.pipe(res);
    }
    catch (err) {
        next(err);
    }
});
// 5. Deliver AES-128 Key
exports.playbackRouter.get('/keys/:keyId', async (req, res, next) => {
    try {
        const sessionToken = req.query.token;
        if (!sessionToken) {
            return response_1.ResponseUtil.error(res, 401, 'UNAUTHORIZED', 'Playback session token required');
        }
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const rawKey = await playback_service_1.PlaybackService.deliverEncryptionKey(req.params.keyId, sessionToken, ip);
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Cache-Control', 'no-store, private');
        return res.status(200).send(rawKey);
    }
    catch (err) {
        next(err);
    }
});
// 6. Playback Heartbeat
exports.playbackRouter.post('/heartbeat', (0, validation_middleware_1.validate)(HeartbeatSchema), async (req, res, next) => {
    try {
        const result = await playback_service_1.PlaybackService.processHeartbeat(req.body.sessionToken, req.body.currentPositionSeconds, req.body.durationDeltaSeconds);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// 7. Terminate Session
exports.playbackRouter.post('/stop', async (req, res, next) => {
    try {
        const sessionToken = req.body.sessionToken;
        if (!sessionToken) {
            return response_1.ResponseUtil.error(res, 400, 'BAD_REQUEST', 'sessionToken is required');
        }
        const result = await playback_service_1.PlaybackService.terminateSession(sessionToken);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
//# sourceMappingURL=playback.controller.js.map