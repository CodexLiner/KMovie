"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tmdbRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const tmdb_service_1 = require("./tmdb.service");
const response_1 = require("../../core/response");
const validation_middleware_1 = require("../../middleware/validation.middleware");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const enums_1 = require("../../core/enums");
exports.tmdbRouter = (0, express_1.Router)();
const TMDBImportSchema = zod_1.z.object({
    tmdbId: zod_1.z.number().int().positive(),
    mediaType: zod_1.z.enum(['movie', 'tv']).optional().default('movie'),
});
// All TMDB routes are restricted to Admin/Editor
exports.tmdbRouter.use(auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]));
// Search TMDB (Multi-term, URL, ID, Type, Language, Year)
exports.tmdbRouter.get('/search', async (req, res, next) => {
    try {
        const query = req.query.query;
        const type = req.query.type || 'all';
        const language = req.query.language;
        const year = req.query.year ? parseInt(req.query.year, 10) : undefined;
        const page = parseInt(req.query.page, 10) || 1;
        if (!query) {
            return response_1.ResponseUtil.error(res, 400, 'BAD_REQUEST', 'Query parameter is required');
        }
        const results = await tmdb_service_1.TMDBService.searchTMDB(query, {
            type,
            language,
            year,
            page,
        });
        return response_1.ResponseUtil.success(res, results, 200);
    }
    catch (err) {
        next(err);
    }
});
// Preview TMDB details before importing (Movie or Web Series)
exports.tmdbRouter.get('/preview/:tmdbId', async (req, res, next) => {
    try {
        const tmdbId = parseInt(req.params.tmdbId, 10);
        const type = req.query.type || 'movie';
        const details = type === 'tv'
            ? await tmdb_service_1.TMDBService.getTVDetails(tmdbId)
            : await tmdb_service_1.TMDBService.getMovieDetails(tmdbId);
        return response_1.ResponseUtil.success(res, details, 200);
    }
    catch (err) {
        next(err);
    }
});
// Import movie or web series from TMDB
exports.tmdbRouter.post('/import', (0, validation_middleware_1.validate)(TMDBImportSchema), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const { tmdbId, mediaType } = req.body;
        const result = mediaType === 'tv'
            ? await tmdb_service_1.TMDBService.importSeries(req.user.sub, tmdbId, ip, req.headers['user-agent'])
            : await tmdb_service_1.TMDBService.importMovie(req.user.sub, tmdbId, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 201);
    }
    catch (err) {
        next(err);
    }
});
// Compare current metadata with live TMDB data
exports.tmdbRouter.get('/compare/:movieId', async (req, res, next) => {
    try {
        const comparison = await tmdb_service_1.TMDBService.compareMetadata(req.params.movieId);
        return response_1.ResponseUtil.success(res, comparison, 200);
    }
    catch (err) {
        next(err);
    }
});
// Refresh metadata of already imported movie
exports.tmdbRouter.post('/refresh/:movieId', async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await tmdb_service_1.TMDBService.refreshMetadata(req.user.sub, req.params.movieId, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
//# sourceMappingURL=tmdb.controller.js.map