"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const user_service_1 = require("./user.service");
const response_1 = require("../../core/response");
const validation_middleware_1 = require("../../middleware/validation.middleware");
const auth_middleware_1 = require("../../middleware/auth.middleware");
exports.userRouter = (0, express_1.Router)();
exports.userRouter.use(auth_middleware_1.authenticate, auth_middleware_1.requireSubscriber);
const UpdateProfileSchema = zod_1.z.object({
    fullName: zod_1.z.string().min(2).optional(),
    avatarUrl: zod_1.z.string().url().optional(),
});
// Get User Profile
exports.userRouter.get('/profile', async (req, res, next) => {
    try {
        const profile = await user_service_1.UserService.getProfile(req.user.sub);
        return response_1.ResponseUtil.success(res, profile, 200);
    }
    catch (err) {
        next(err);
    }
});
// Update Profile
exports.userRouter.patch('/profile', (0, validation_middleware_1.validate)(UpdateProfileSchema), async (req, res, next) => {
    try {
        const profile = await user_service_1.UserService.updateProfile(req.user.sub, req.body);
        return response_1.ResponseUtil.success(res, profile, 200);
    }
    catch (err) {
        next(err);
    }
});
// Continue Watching Feed
exports.userRouter.get('/continue-watching', async (req, res, next) => {
    try {
        const limit = parseInt(req.query.limit, 10) || 10;
        const items = await user_service_1.UserService.getContinueWatching(req.user.sub, limit);
        return response_1.ResponseUtil.success(res, items, 200);
    }
    catch (err) {
        next(err);
    }
});
// Watchlist
exports.userRouter.get('/watchlist', async (req, res, next) => {
    try {
        const items = await user_service_1.UserService.getWatchlist(req.user.sub);
        return response_1.ResponseUtil.success(res, items, 200);
    }
    catch (err) {
        next(err);
    }
});
exports.userRouter.post('/watchlist/:movieId', async (req, res, next) => {
    try {
        const result = await user_service_1.UserService.addToWatchlist(req.user.sub, req.params.movieId);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
exports.userRouter.delete('/watchlist/:movieId', async (req, res, next) => {
    try {
        const result = await user_service_1.UserService.removeFromWatchlist(req.user.sub, req.params.movieId);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Devices
exports.userRouter.get('/devices', async (req, res, next) => {
    try {
        const devices = await user_service_1.UserService.getRegisteredDevices(req.user.sub);
        return response_1.ResponseUtil.success(res, devices, 200);
    }
    catch (err) {
        next(err);
    }
});
exports.userRouter.delete('/devices/:deviceId', async (req, res, next) => {
    try {
        const result = await user_service_1.UserService.removeDevice(req.user.sub, req.params.deviceId);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
//# sourceMappingURL=user.controller.js.map