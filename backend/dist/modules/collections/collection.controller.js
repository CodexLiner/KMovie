"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.collectionRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const collection_service_1 = require("./collection.service");
const response_1 = require("../../core/response");
const validation_middleware_1 = require("../../middleware/validation.middleware");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const enums_1 = require("../../core/enums");
exports.collectionRouter = (0, express_1.Router)();
const CreateCollectionSchema = zod_1.z.object({
    title: zod_1.z.string().min(1).max(200),
    slug: zod_1.z.string().min(1).max(220),
    description: zod_1.z.string().optional(),
    isFeatured: zod_1.z.boolean().default(false),
    displayOrder: zod_1.z.number().int().default(0),
});
const AddCollectionMovieSchema = zod_1.z.object({
    movieId: zod_1.z.string().uuid(),
    sortOrder: zod_1.z.number().int().default(0),
});
// --- Public Rails for Consumer Android Application ---
exports.collectionRouter.get('/public', async (req, res, next) => {
    try {
        const featured = req.query.featured === 'true';
        const collections = await collection_service_1.CollectionService.listCollections(featured);
        return response_1.ResponseUtil.success(res, collections, 200);
    }
    catch (err) {
        next(err);
    }
});
exports.collectionRouter.get('/public/trending', async (req, res, next) => {
    try {
        const limit = parseInt(req.query.limit, 10) || 10;
        const trending = await collection_service_1.CollectionService.getTrendingRail(limit);
        return response_1.ResponseUtil.success(res, trending, 200);
    }
    catch (err) {
        next(err);
    }
});
exports.collectionRouter.get('/public/latest', async (req, res, next) => {
    try {
        const limit = parseInt(req.query.limit, 10) || 10;
        const latest = await collection_service_1.CollectionService.getLatestReleasesRail(limit);
        return response_1.ResponseUtil.success(res, latest, 200);
    }
    catch (err) {
        next(err);
    }
});
exports.collectionRouter.get('/public/:slug', async (req, res, next) => {
    try {
        const collection = await collection_service_1.CollectionService.getCollectionWithMovies(req.params.slug);
        return response_1.ResponseUtil.success(res, collection, 200);
    }
    catch (err) {
        next(err);
    }
});
// --- Admin Collection Management ---
exports.collectionRouter.post('/admin', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]), (0, validation_middleware_1.validate)(CreateCollectionSchema), async (req, res, next) => {
    try {
        const col = await collection_service_1.CollectionService.createCollection(req.body);
        return response_1.ResponseUtil.success(res, col, 201);
    }
    catch (err) {
        next(err);
    }
});
exports.collectionRouter.post('/admin/:id/movies', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]), (0, validation_middleware_1.validate)(AddCollectionMovieSchema), async (req, res, next) => {
    try {
        const result = await collection_service_1.CollectionService.addMovieToCollection(req.params.id, req.body.movieId, req.body.sortOrder);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
exports.collectionRouter.delete('/admin/:id/movies/:movieId', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]), async (req, res, next) => {
    try {
        const result = await collection_service_1.CollectionService.removeMovieFromCollection(req.params.id, req.params.movieId);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
//# sourceMappingURL=collection.controller.js.map